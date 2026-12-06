// Vercel function for POST /api/contact.
import { toWebHandler } from '../server/adapters.ts'
import { createContactApi } from '../server/contact.ts'

export const POST = toWebHandler(createContactApi(process.env))
