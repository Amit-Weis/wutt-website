import type { IncomingMessage, ServerResponse } from 'node:http'
import type { ApiHandler, ApiResult } from './email.ts'

const baseHeaders = {
  'Content-Type': 'application/json; charset=utf-8',
  'Cache-Control': 'no-store',
  'X-Content-Type-Options': 'nosniff',
}

// Node http (Vite dev/preview server and `npm start`).
export function toNodeHandler(handler: ApiHandler) {
  return async function nodeHandler(request: IncomingMessage, response: ServerResponse) {
    const result: ApiResult = await handler({
      method: request.method ?? 'GET',
      origin: request.headers.origin,
      host: request.headers.host,
      contentType: request.headers['content-type'],
      // Do not trust caller-supplied X-Forwarded-For headers.
      ip: request.socket.remoteAddress ?? 'unknown',
      body: request.iterator({ destroyOnReturn: false }),
    })
    // Drain anything left unread (e.g. after a 413) so the response can be delivered.
    if (!request.readableEnded) request.resume()
    response.writeHead(result.status, { ...baseHeaders, ...result.headers })
    response.end(JSON.stringify(result.body))
  }
}

// Web Request/Response (Vercel functions).
export function toWebHandler(handler: ApiHandler) {
  return async function webHandler(request: Request): Promise<Response> {
    const result = await handler({
      method: request.method,
      origin: request.headers.get('origin') ?? undefined,
      host: request.headers.get('host') ?? new URL(request.url).host,
      contentType: request.headers.get('content-type') ?? undefined,
      // Set by Vercel's edge network; clients cannot override it.
      ip: request.headers.get('x-real-ip') ?? 'unknown',
      body: request.body as AsyncIterable<Uint8Array> | null,
    })
    return new Response(JSON.stringify(result.body), {
      status: result.status,
      headers: { ...baseHeaders, ...result.headers },
    })
  }
}
