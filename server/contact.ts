import { createJsonReader, emailPattern, fail, sendEmail, singleLine, submissionIdPattern } from './email.ts'
import type { ApiHandler, EmailConfig } from './email.ts'

const maxBodyBytes = 24_000

export function createContactApi(config: EmailConfig, sendRequest: typeof fetch = fetch): ApiHandler {
  const readJson = createJsonReader(maxBodyBytes)

  return async function contactApi(request) {
    const read = await readJson(request)
    if ('result' in read) return read.result
    const { data } = read

    const name = typeof data.name === 'string' ? data.name.trim() : ''
    const email = typeof data.email === 'string' ? data.email.trim() : ''
    const message = typeof data.message === 'string' ? data.message.trim() : ''
    const submissionId = typeof data.submissionId === 'string' ? data.submissionId : ''
    if (!name || name.length > 120 || singleLine.test(name)
      || email.length > 254 || !emailPattern.test(email)
      || !message || message.length > 5000
      || !submissionIdPattern.test(submissionId)) {
      return fail(400, 'Enter a name, a valid email address, and a message (up to 5,000 characters).')
    }

    return sendEmail(config, sendRequest, {
      replyTo: email,
      subject: 'WUTT website contact message',
      text: `Name: ${name}\nEmail: ${email}\n\n${message}`,
    }, `contact-${submissionId}`)
  }
}
