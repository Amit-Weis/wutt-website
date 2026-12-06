import assert from 'node:assert/strict'
import { createServer } from 'node:http'
import type { AddressInfo } from 'node:net'
import { test } from 'node:test'
import type { TestContext } from 'node:test'
import { toNodeHandler, toWebHandler } from './adapters.ts'
import { createJoinApi, maxResumeBytes } from './join.ts'

const config = {
  RESEND_API_KEY: 'test-server-only-key',
  CONTACT_FROM_EMAIL: 'contact@example.com',
}
const pdf = Buffer.from('%PDF-1.7\n% test resume\n').toString('base64')
const valid = {
  name: ' Applicant ',
  email: 'a2applicant@uwaterloo.ca',
  program: 'Mechatronics Engineering, 1B',
  interests: [
    { subteam: 'Software', projects: ['Computer Vision', 'Autonomy'] },
    { subteam: 'Electrical', projects: ['Not sure yet / open to anything'] },
  ],
  github: 'github.com/applicant',
  linkedin: 'https://www.linkedin.com/in/applicant',
  website: 'applicant.dev',
  comments: ' I have built a line-following robot. ',
  resume: { filename: 'resume.pdf', data: pdf },
  submissionId: '00000000-0000-4000-8000-000000000002',
}

function provider(sent: { headers: Headers; body: Record<string, unknown> }[]): typeof fetch {
  return async (_url, init) => {
    sent.push({ headers: new Headers(init?.headers), body: JSON.parse(String(init?.body)) })
    return new Response(JSON.stringify({ id: 'email-456' }), { status: 200, headers: { 'Content-Type': 'application/json' } })
  }
}

async function setup(t: TestContext, options: { missingConfig?: boolean } = {}) {
  const sent: { headers: Headers; body: Record<string, unknown> }[] = []
  const handler = toNodeHandler(createJoinApi(options.missingConfig ? {} : config, provider(sent)))
  const server = createServer((req, res) => { void handler(req, res) })
  await new Promise<void>(resolve => server.listen(0, '127.0.0.1', resolve))
  t.after(() => new Promise<void>((resolve, reject) => {
    server.close(error => error ? reject(error) : resolve())
    server.closeAllConnections()
  }))
  const url = `http://127.0.0.1:${(server.address() as AddressInfo).port}/api/join`
  const post = (body: unknown = valid) => fetch(url, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  })
  return { url, post, sent }
}

test('sends the application to materov@uwaterloo.ca by default, with interests, links and the resume', async t => {
  const { post, sent } = await setup(t)
  const response = await post()
  assert.equal(response.status, 200)
  assert.deepEqual(await response.json(), { success: true })
  assert.equal(sent.length, 1)
  const { body } = sent[0]
  const text = String(body.text)
  assert.deepEqual(body.to, ['materov@uwaterloo.ca'])
  assert.equal(body.reply_to, valid.email)
  assert.equal(body.subject, 'WUTT application: Applicant (Software, Electrical)')
  assert.match(text, /- Software: Computer Vision, Autonomy\n- Electrical: Not sure yet \/ open to anything/)
  assert.match(text, /GitHub: https:\/\/github\.com\/applicant/)
  assert.match(text, /LinkedIn: https:\/\/www\.linkedin\.com\/in\/applicant/)
  assert.match(text, /Personal website: https:\/\/applicant\.dev\//)
  assert.match(text, /I have built a line-following robot\.$/)
  assert.deepEqual(body.attachments, [{ filename: 'resume.pdf', content: pdf }])
})

test('resume, links, program and comments are optional', async t => {
  const { post, sent } = await setup(t)
  const minimal = { ...valid, program: '', comments: '', github: '', linkedin: undefined, website: undefined, resume: undefined }
  const response = await post(minimal)
  assert.equal(response.status, 200)
  assert.equal(sent[0].body.attachments, undefined)
  assert.match(String(sent[0].body.text), /Resume: not provided/)
  assert.match(String(sent[0].body.text), /GitHub: Not given/)
})

test('accepts upper-case uwaterloo addresses', async t => {
  const { post } = await setup(t)
  assert.equal((await post({ ...valid, email: 'Someone@UWaterloo.ca' })).status, 200)
})

for (const [label, body] of [
  ['blank name', { ...valid, name: ' ' }],
  ['non-uwaterloo email', { ...valid, email: 'someone@gmail.com' }],
  ['look-alike email domain', { ...valid, email: 'someone@uwaterloo.ca.evil.com' }],
  ['no interests', { ...valid, interests: [] }],
  ['unknown sub-team', { ...valid, interests: [{ subteam: 'Marketing', projects: ['Website'] }] }],
  ['sub-team without projects', { ...valid, interests: [{ subteam: 'Software', projects: [] }] }],
  ['project from another sub-team', { ...valid, interests: [{ subteam: 'Software', projects: ['Claw'] }] }],
  ['duplicate sub-team', { ...valid, interests: [valid.interests[0], valid.interests[0]] }],
  ['GitHub link on another site', { ...valid, github: 'https://gitlab.com/applicant' }],
  ['LinkedIn look-alike', { ...valid, linkedin: 'https://linkedin.com.evil.io/in/x' }],
  ['javascript: website', { ...valid, website: 'javascript:alert(1)' }],
  ['overlong comments', { ...valid, comments: 'x'.repeat(3001) }],
  ['resume with a disallowed extension', { ...valid, resume: { filename: 'resume.exe', data: pdf } }],
  ['resume whose contents do not match its extension', { ...valid, resume: { filename: 'resume.pdf', data: Buffer.from('MZ fake').toString('base64') } }],
  ['resume that is not base64', { ...valid, resume: { filename: 'resume.pdf', data: '%%%%' } }],
  ['missing submission ID', { ...valid, submissionId: '' }],
] as const) {
  test(`rejects ${label} before contacting Resend`, async t => {
    const { post, sent } = await setup(t)
    assert.equal((await post(body)).status, 400)
    assert.equal(sent.length, 0)
  })
}

test('rejects resumes over the size limit', async t => {
  const { post, sent } = await setup(t)
  const big = Buffer.alloc(maxResumeBytes + 3)
  big.write('%PDF-')
  const response = await post({ ...valid, resume: { filename: 'resume.pdf', data: big.toString('base64') } })
  assert.ok(response.status === 400 || response.status === 413)
  assert.equal(sent.length, 0)
})

test('missing credentials fail without contacting Resend', async t => {
  const { post, sent } = await setup(t, { missingConfig: true })
  assert.equal((await post()).status, 503)
  assert.equal(sent.length, 0)
})

test('the Vercel (web) adapter sends applications and enforces same-origin', async () => {
  const sent: { headers: Headers; body: Record<string, unknown> }[] = []
  const handler = toWebHandler(createJoinApi(config, provider(sent)))
  const request = (origin: string) => new Request('https://wutt.info/api/join', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Origin: origin, 'X-Real-IP': '203.0.113.7' },
    body: JSON.stringify(valid),
  })
  const ok = await handler(request('https://wutt.info'))
  assert.equal(ok.status, 200)
  assert.equal(ok.headers.get('Cache-Control'), 'no-store')
  assert.deepEqual(await ok.json(), { success: true })
  assert.equal((await handler(request('https://another-site.example'))).status, 403)
  assert.equal(sent.length, 1)
})
