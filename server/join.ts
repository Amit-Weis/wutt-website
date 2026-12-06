import { openToAnyProject, subteams, uwaterlooEmailPattern } from '../src/teamStructure.ts'
import { createJsonReader, fail, sendEmail, singleLine, submissionIdPattern } from './email.ts'
import type { ApiHandler, EmailConfig } from './email.ts'

// Vercel functions accept request bodies up to 4.5 MB; base64 grows a file by 4/3,
// so 3 MB of resume plus the text fields stays safely under that.
export const maxResumeBytes = 3 * 1024 * 1024
const maxBodyBytes = Math.ceil(maxResumeBytes * 4 / 3) + 40_000
const base64Pattern = /^[A-Za-z0-9+/]+={0,2}$/

const resumeSignatures: Record<string, (bytes: Buffer) => boolean> = {
  '.pdf': bytes => bytes.subarray(0, 5).toString('latin1') === '%PDF-',
  '.doc': bytes => bytes.subarray(0, 8).equals(Buffer.from([0xd0, 0xcf, 0x11, 0xe0, 0xa1, 0xb1, 0x1a, 0xe1])),
  '.docx': bytes => bytes.subarray(0, 4).equals(Buffer.from([0x50, 0x4b, 0x03, 0x04])),
}

function readResume(value: unknown): { filename: string; content: string } | null | undefined {
  if (value === undefined || value === null || value === '') return undefined
  if (typeof value !== 'object' || Array.isArray(value)) return null
  const { filename, data } = value as Record<string, unknown>
  if (typeof filename !== 'string' || typeof data !== 'string') return null
  const name = filename.trim().replace(/[\\/]/g, '_')
  const extension = name.slice(name.lastIndexOf('.')).toLowerCase()
  const matchesSignature = resumeSignatures[extension]
  if (!name || name.length > 200 || singleLine.test(name) || !matchesSignature) return null
  if (!data || data.length % 4 !== 0 || !base64Pattern.test(data)) return null
  const bytes = Buffer.from(data, 'base64')
  if (bytes.length === 0 || bytes.length > maxResumeBytes || !matchesSignature(bytes)) return null
  return { filename: name, content: data }
}

// Each entry: a sub-team and one or more of its projects (or "open to anything").
function readInterests(value: unknown): { subteam: string; projects: string[] }[] | null {
  if (!Array.isArray(value) || value.length === 0 || value.length > subteams.length) return null
  const seen = new Set<string>()
  const interests: { subteam: string; projects: string[] }[] = []
  for (const item of value) {
    if (!item || typeof item !== 'object' || Array.isArray(item)) return null
    const { subteam: name, projects } = item as Record<string, unknown>
    const team = subteams.find(entry => entry.name === name)
    if (!team || seen.has(team.name)) return null
    seen.add(team.name)
    const allowed: readonly string[] = [...team.projects, openToAnyProject]
    if (!Array.isArray(projects) || projects.length === 0 || projects.length > allowed.length) return null
    if (projects.some(project => typeof project !== 'string' || !allowed.includes(project))) return null
    if (new Set(projects).size !== projects.length) return null
    interests.push({ subteam: team.name, projects: projects as string[] })
  }
  return interests
}

// Optional profile links. Accepts "github.com/me" as well as full URLs; returns null when invalid.
function readLink(value: unknown, hosts?: string[]): string | null | undefined {
  if (value === undefined || value === null) return undefined
  if (typeof value !== 'string') return null
  const trimmed = value.trim()
  if (!trimmed) return undefined
  if (trimmed.length > 200 || /\s/.test(trimmed)) return null
  try {
    const url = new URL(/^https?:\/\//i.test(trimmed) ? trimmed : `https://${trimmed}`)
    if (url.protocol !== 'https:' && url.protocol !== 'http:') return null
    if (!url.hostname.includes('.')) return null
    const host = url.hostname.toLowerCase()
    if (hosts && !hosts.some(allowed => host === allowed || host.endsWith(`.${allowed}`))) return null
    return url.href
  } catch {
    return null
  }
}

export function createJoinApi(config: EmailConfig, sendRequest: typeof fetch = fetch): ApiHandler {
  const readJson = createJsonReader(maxBodyBytes)

  return async function joinApi(request) {
    const read = await readJson(request)
    if ('result' in read) return read.result
    const { data } = read

    const text = (key: string) => typeof data[key] === 'string' ? (data[key] as string).trim() : ''
    const name = text('name')
    const email = text('email')
    const program = text('program')
    const comments = text('comments')
    const submissionId = typeof data.submissionId === 'string' ? data.submissionId : ''

    if (!name || name.length > 120 || singleLine.test(name)
      || program.length > 120 || singleLine.test(program)
      || comments.length > 3000
      || !submissionIdPattern.test(submissionId)) {
      return fail(400, 'Enter your name. Program can be up to 120 characters and comments up to 3,000.')
    }
    if (email.length > 254 || !uwaterlooEmailPattern.test(email)) {
      return fail(400, 'Please use your @uwaterloo.ca email address.')
    }

    const interests = readInterests(data.interests)
    if (!interests) {
      return fail(400, 'Choose at least one sub-team, and at least one project for each sub-team you pick.')
    }

    const github = readLink(data.github, ['github.com'])
    const linkedin = readLink(data.linkedin, ['linkedin.com'])
    const website = readLink(data.website)
    if (github === null || linkedin === null || website === null) {
      return fail(400, 'Please check your GitHub, LinkedIn and website links.')
    }

    const resume = readResume(data.resume)
    if (resume === null) {
      return fail(400, 'Please upload your resume as a PDF or Word document, up to 3 MB.')
    }

    const teamNames = interests.map(({ subteam }) => subteam)
    return sendEmail(config, sendRequest, {
      replyTo: email,
      subject: `WUTT application: ${name} (${teamNames.join(', ')})`,
      text: [
        `Name: ${name}`,
        `Email: ${email}`,
        `Program and term: ${program || 'Not given'}`,
        '',
        'Interested in:',
        ...interests.map(({ subteam, projects }) => `- ${subteam}: ${projects.join(', ')}`),
        '',
        `GitHub: ${github ?? 'Not given'}`,
        `LinkedIn: ${linkedin ?? 'Not given'}`,
        `Personal website: ${website ?? 'Not given'}`,
        `Resume: ${resume ? `attached (${resume.filename})` : 'not provided'}`,
        '',
        'Additional comments:',
        comments || 'None',
      ].join('\n'),
      attachments: resume ? [resume] : undefined,
    }, `join-${submissionId}`)
  }
}
