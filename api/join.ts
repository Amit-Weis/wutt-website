// Vercel function for POST /api/join.
import { toWebHandler } from '../server/adapters.ts'
import { createJoinApi } from '../server/join.ts'

export const POST = toWebHandler(createJoinApi(process.env))
