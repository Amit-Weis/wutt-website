import { useRef, useState } from 'react'
import type { ChangeEvent, FormEvent } from 'react'
import './App.css'
import './JoinPage.css'
import stackedLogo from './assets/wutt-logo-stacked-white.svg'
import OrgChart from './OrgChart'
import { maxResumeMegabytes, openToAnyProject, subteams, uwaterlooEmailPattern } from './teamStructure'

const maxResumeBytes = maxResumeMegabytes * 1024 * 1024
const resumeTypes = ['.pdf', '.doc', '.docx']
const emailMessage = 'Please use your @uwaterloo.ca email address.'

// Sub-team name -> chosen projects. A key exists once the sub-team is selected.
type Selection = Record<string, string[]>

function readAsBase64(file: File) {
  return new Promise<string>((resolve, reject) => {
    const reader = new FileReader()
    reader.onload = () => resolve(String(reader.result).split(',')[1] ?? '')
    reader.onerror = () => reject(new Error('Your resume could not be read. Please choose the file again.'))
    reader.readAsDataURL(file)
  })
}

// Light client-side check; the server does the authoritative validation.
function linkProblem(value: string, label: string, host?: string) {
  if (!value) return ''
  if (/\s/.test(value) || !value.includes('.')) return `Please check your ${label} link.`
  if (host) {
    const withScheme = /^https?:\/\//i.test(value) ? value : `https://${value}`
    try {
      const hostname = new URL(withScheme).hostname.toLowerCase()
      if (hostname !== host && !hostname.endsWith(`.${host}`)) return `Your ${label} link should be a ${host} address.`
    } catch {
      return `Please check your ${label} link.`
    }
  }
  return ''
}

function slug(text: string) {
  return text.toLowerCase().replace(/[^a-z0-9]+/g, '-')
}

function JoinPage() {
  const [selection, setSelection] = useState<Selection>({})
  const [sending, setSending] = useState(false)
  const [status, setStatus] = useState('')
  const [hasError, setHasError] = useState(false)
  const [submitted, setSubmitted] = useState(false)
  const inFlight = useRef(false)
  const submission = useRef<{ content: string; id: string } | null>(null)
  const emailInput = useRef<HTMLInputElement>(null)

  const selectedTeams = subteams.filter(({ name }) => name in selection)

  function showError(message: string) {
    setHasError(true)
    setStatus(message)
  }

  function toggleSubteam(name: string) {
    setSelection((current) => {
      const next = { ...current }
      if (name in next) delete next[name]
      else next[name] = []
      return next
    })
  }

  function toggleProject(team: string, project: string) {
    setSelection((current) => {
      const projects = current[team] ?? []
      return {
        ...current,
        [team]: projects.includes(project) ? projects.filter((item) => item !== project) : [...projects, project],
      }
    })
  }

  function handleResumeChange(event: ChangeEvent<HTMLInputElement>) {
    const file = event.currentTarget.files?.[0]
    if (!file) return
    const extension = file.name.slice(file.name.lastIndexOf('.')).toLowerCase()
    if (!resumeTypes.includes(extension)) {
      event.currentTarget.value = ''
      showError('Please upload your resume as a PDF or Word document.')
    } else if (file.size > maxResumeBytes) {
      event.currentTarget.value = ''
      showError(`Your resume must be ${maxResumeMegabytes} MB or smaller.`)
    } else if (hasError) {
      setHasError(false)
      setStatus('')
    }
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (inFlight.current) return
    const form = event.currentTarget
    const fields = new FormData(form)
    const field = (key: string) => String(fields.get(key) ?? '').trim()
    const values = {
      name: field('name'),
      email: field('email'),
      program: field('program'),
      github: field('github'),
      linkedin: field('linkedin'),
      website: field('website'),
      comments: field('comments'),
    }

    if (!values.name) {
      showError('Please enter your full name.')
      return
    }
    if (!uwaterlooEmailPattern.test(values.email)) {
      emailInput.current?.setCustomValidity(emailMessage)
      emailInput.current?.reportValidity()
      showError(emailMessage)
      return
    }
    if (selectedTeams.length === 0) {
      showError('Please choose at least one sub-team you\'re interested in.')
      return
    }
    const missing = selectedTeams.filter(({ name }) => selection[name].length === 0).map(({ name }) => name)
    if (missing.length > 0) {
      showError(`Please choose at least one project for ${missing.join(' and ')}, or pick "${openToAnyProject}".`)
      return
    }
    const linkError = linkProblem(values.github, 'GitHub', 'github.com')
      || linkProblem(values.linkedin, 'LinkedIn', 'linkedin.com')
      || linkProblem(values.website, 'personal website')
    if (linkError) {
      showError(linkError)
      return
    }

    // Keep the order the projects are listed in, regardless of click order.
    const interests = selectedTeams.map(({ name, projects }) => ({
      subteam: name,
      projects: [...projects, openToAnyProject].filter((project) => selection[name].includes(project)),
    }))

    inFlight.current = true
    setSending(true)
    setHasError(false)
    setStatus('Sending your application…')
    try {
      const file = fields.get('resume')
      const resumeFile = file instanceof File && file.size > 0 ? file : undefined
      const resume = resumeFile
        ? { filename: resumeFile.name, data: await readAsBase64(resumeFile) }
        : undefined
      const content = JSON.stringify({ ...values, interests, resume: resumeFile ? `${resumeFile.name}:${resumeFile.size}` : '' })
      if (submission.current?.content !== content) {
        submission.current = { content, id: crypto.randomUUID() }
      }
      const response = await fetch('/api/join', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ ...values, interests, resume, submissionId: submission.current.id }),
        signal: AbortSignal.timeout(45_000),
      })
      const result = await response.json().catch(() => ({})) as { success?: boolean; error?: string }
      if (!response.ok || !result.success) {
        throw new Error(result.error || 'Your application could not be sent. Please try again.')
      }
      form.reset()
      setSelection({})
      submission.current = null
      setSubmitted(true)
      setStatus('Thanks for applying! We\'ll be in touch soon.')
    } catch (error) {
      showError(error instanceof Error && error.name === 'Error'
        ? error.message
        : 'We could not confirm your application was sent. Please check your connection and try again.')
    } finally {
      inFlight.current = false
      setSending(false)
    }
  }

  return (
    <div className="join-page">
      <header className="join-header">
        <a className="join-header__logo" href="/" aria-label="WUTT home">
          <img src={stackedLogo} alt="" />
        </a>
        <a className="join-header__back" href="/#join">
          <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M19 12H5m0 0 6-6m-6 6 6 6" /></svg>
          Back to main site
        </a>
      </header>

      <main className="join-main">
        <h1 className="join-title">Join WUTT</h1>
        <p className="join-lede">
          Thanks for your interest in the Waterloo Underwater Technology Team!
          Have a look at how the team is organized, then tell us where you'd
          like to contribute. You can pick one or more sub-teams and as many
          projects within each as you like, or tell us you're open to anything.
        </p>

        <section className="join-chart" aria-labelledby="join-chart-title">
          <h2 id="join-chart-title">Our sub-teams and projects</h2>
          <OrgChart />
        </section>

        <section className="join-form-section" aria-labelledby="join-form-title">
          <h2 id="join-form-title">Interest form</h2>
          {submitted ? (
            <div className="join-success" role="status">
              <h3>Application received</h3>
              <p>Thanks for applying! We'll reach out to you by email soon.</p>
              <a className="sponsors-button" href="/">Back to the main site</a>
            </div>
          ) : (
            <form className="contact-form join-form" onSubmit={handleSubmit} noValidate aria-describedby="join-form-status" aria-busy={sending}>
              <div className="contact-form__row">
                <div className="contact-form__field">
                  <label htmlFor="join-name">Full name</label>
                  <input id="join-name" name="name" type="text" autoComplete="name" required maxLength={120} disabled={sending} />
                </div>
                <div className="contact-form__field">
                  <label htmlFor="join-email">UWaterloo email</label>
                  <input
                    id="join-email"
                    ref={emailInput}
                    name="email"
                    type="email"
                    autoComplete="email"
                    placeholder="you@uwaterloo.ca"
                    required
                    maxLength={254}
                    disabled={sending}
                    onInput={(event) => event.currentTarget.setCustomValidity('')}
                  />
                </div>
              </div>
              <div className="contact-form__field">
                <label htmlFor="join-program">Program and term <span className="join-optional">(optional)</span></label>
                <input id="join-program" name="program" type="text" placeholder="e.g. Mechatronics Engineering, 1B" maxLength={120} disabled={sending} />
              </div>

              <fieldset className="join-subteams" disabled={sending}>
                <legend>Which sub-teams are you interested in? <span className="join-optional">(pick one or more)</span></legend>
                <div className="join-subteams__options">
                  {subteams.map(({ name }) => (
                    <label className="join-subteam" key={name}>
                      <input type="checkbox" checked={name in selection} onChange={() => toggleSubteam(name)} />
                      <span>{name}</span>
                    </label>
                  ))}
                </div>
              </fieldset>

              {selectedTeams.length > 0 && (
                <div className="join-projects">
                  {selectedTeams.map(({ name, projects }) => (
                    <fieldset className="join-subteams join-projects__group" key={name} disabled={sending}>
                      <legend>{name} projects <span className="join-optional">(pick one or more)</span></legend>
                      <div className="join-subteams__options">
                        {[...projects, openToAnyProject].map((project) => (
                          <label className="join-subteam join-subteam--project" key={project} htmlFor={`join-${slug(name)}-${slug(project)}`}>
                            <input
                              id={`join-${slug(name)}-${slug(project)}`}
                              type="checkbox"
                              checked={selection[name].includes(project)}
                              onChange={() => toggleProject(name, project)}
                            />
                            <span>{project}</span>
                          </label>
                        ))}
                      </div>
                    </fieldset>
                  ))}
                </div>
              )}

              <div className="contact-form__row">
                <div className="contact-form__field">
                  <label htmlFor="join-github">GitHub <span className="join-optional">(optional)</span></label>
                  <input id="join-github" name="github" type="text" inputMode="url" autoComplete="url" placeholder="github.com/username" maxLength={200} disabled={sending} />
                </div>
                <div className="contact-form__field">
                  <label htmlFor="join-linkedin">LinkedIn <span className="join-optional">(optional)</span></label>
                  <input id="join-linkedin" name="linkedin" type="text" inputMode="url" placeholder="linkedin.com/in/username" maxLength={200} disabled={sending} />
                </div>
              </div>
              <div className="contact-form__field">
                <label htmlFor="join-website">Personal website <span className="join-optional">(optional)</span></label>
                <input id="join-website" name="website" type="text" inputMode="url" placeholder="yourwebsite.com" maxLength={200} disabled={sending} />
              </div>

              <div className="contact-form__field">
                <label htmlFor="join-resume">Resume <span className="join-optional">(optional, PDF or Word, up to {maxResumeMegabytes} MB)</span></label>
                <input id="join-resume" name="resume" type="file" accept={resumeTypes.join(',')} onChange={handleResumeChange} disabled={sending} />
              </div>

              <div className="contact-form__field">
                <label htmlFor="join-comments">Additional comments <span className="join-optional">(optional)</span></label>
                <textarea id="join-comments" name="comments" rows={5} maxLength={3000} placeholder="Relevant experience, questions, anything else you'd like us to know" disabled={sending} />
              </div>

              <button className="contact-form__submit" type="submit" disabled={sending}>{sending ? 'Sending…' : 'Submit application'}</button>
              <p className="contact-form__status" id="join-form-status" role="status" aria-live="polite" data-error={hasError}>{status}</p>
            </form>
          )}
        </section>
      </main>
    </div>
  )
}

export default JoinPage
