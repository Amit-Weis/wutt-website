import { createHash } from 'node:crypto'

export type EmailConfig = {
  RESEND_API_KEY?: string
  CONTACT_FROM_EMAIL?: string
  CONTACT_TO_EMAIL?: string
}

// A framework-neutral request/response, so the same handlers run in Node (dev server, npm start)
// and as Vercel functions. See server/adapters.ts.
export type ApiRequest = {
  method: string
  origin?: string
  host?: string
  contentType?: string
  ip: string
  body: AsyncIterable<Uint8Array> | null
}
export type ApiResult = { status: number; headers?: Record<string, string>; body: object }
export type ApiHandler = (request: ApiRequest) => Promise<ApiResult>

export const defaultRecipient = 'materov@uwaterloo.ca'
export const emailPattern = /^[^\s@<>]+@[^\s@<>]+\.[^\s@<>]+$/
// Rejects line breaks and control characters (header injection).
// eslint-disable-next-line no-control-regex
export const singleLine = /[\r\n\x00-\x1f\x7f]/
export const submissionIdPattern = /^[a-f0-9-]{36}$/i

const windowMs = 10 * 60 * 1000

export const fail = (status: number, error: string, headers?: Record<string, string>): ApiResult =>
  ({ status, headers, body: { error } })

// Shared request checks: method, same-origin, JSON content type, per-IP rate limit, size cap, and parsing.
export function createJsonReader(maxBodyBytes: number) {
  // Per-process (or per-function-instance) limit. Use a shared store if stricter limits are needed.
  const attempts = new Map<string, { count: number; expires: number }>()

  return async function readJson(request: ApiRequest): Promise<{ data: Record<string, unknown> } | { result: ApiResult }> {
    if (request.method !== 'POST') {
      return { result: fail(405, 'Please submit the form using POST.', { Allow: 'POST' }) }
    }

    if (request.origin) {
      try {
        if (new URL(request.origin).host !== request.host) throw new Error('Origin mismatch')
      } catch {
        return { result: fail(403, 'Please send your message from this website.') }
      }
    }

    if (request.contentType?.split(';')[0].trim() !== 'application/json') {
      return { result: fail(415, 'Please submit the form as JSON.') }
    }

    const now = Date.now()
    for (const [address, entry] of attempts) {
      if (entry.expires <= now) attempts.delete(address)
    }
    const entry = attempts.get(request.ip) ?? { count: 0, expires: now + windowMs }
    if (entry.count >= 5 || (!attempts.has(request.ip) && attempts.size >= 10_000)) {
      return { result: fail(429, 'Too many submissions. Please try again in 10 minutes.', {
        'Retry-After': String(Math.ceil((entry.expires - now) / 1000)),
      }) }
    }
    entry.count += 1
    attempts.set(request.ip, entry)

    let raw: string
    try {
      const chunks: Buffer[] = []
      let size = 0
      for await (const chunk of request.body ?? []) {
        size += chunk.length
        if (size > maxBodyBytes) return { result: fail(413, 'Your submission is too large.') }
        chunks.push(Buffer.from(chunk))
      }
      raw = Buffer.concat(chunks).toString('utf8')
    } catch {
      return { result: fail(400, 'Your submission could not be read. Please try again.') }
    }

    try {
      const parsed: unknown = JSON.parse(raw)
      if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) throw new Error('Invalid body')
      return { data: parsed as Record<string, unknown> }
    } catch {
      return { result: fail(400, 'Please check the form and try again.') }
    }
  }
}

type Email = {
  replyTo: string
  subject: string
  text: string
  attachments?: { filename: string; content: string }[]
}

export async function sendEmail(
  config: EmailConfig,
  sendRequest: typeof fetch,
  email: Email,
  idempotencyKey: string,
): Promise<ApiResult> {
  const { RESEND_API_KEY, CONTACT_FROM_EMAIL } = config
  const to = config.CONTACT_TO_EMAIL || defaultRecipient
  if (!RESEND_API_KEY || !CONTACT_FROM_EMAIL) {
    return fail(503, 'Sending is temporarily unavailable. Please try again later.')
  }

  const payload = JSON.stringify({
    from: CONTACT_FROM_EMAIL,
    to: [to],
    reply_to: email.replyTo,
    subject: email.subject,
    text: email.text,
    ...(email.attachments?.length ? { attachments: email.attachments } : {}),
  })
  const digest = createHash('sha256').update(payload).digest('hex')

  try {
    const result = await sendRequest('https://api.resend.com/emails', {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${RESEND_API_KEY}`,
        'Content-Type': 'application/json',
        'Idempotency-Key': `${idempotencyKey}-${digest}`,
      },
      body: payload,
      signal: AbortSignal.timeout(25_000),
    })
    if (!result.ok) {
      // Never return provider details, credentials, or submitted content to the client.
      console.error(`Email provider returned HTTP ${result.status}.`)
      return fail(502, 'We could not send your submission. Please try again later.')
    }
    const receipt = await result.json() as { id?: string }
    if (!receipt.id) throw new Error('Missing email receipt')
    return { status: 200, body: { success: true } }
  } catch {
    return fail(502, 'We could not confirm your submission was sent. Please try again.')
  }
}
