import react from '@vitejs/plugin-react'
import type { Connect } from 'vite'
import { defineConfig, loadEnv } from 'vite'
import { toNodeHandler } from './server/adapters.ts'
import { createContactApi } from './server/contact.ts'
import { createJoinApi } from './server/join.ts'

// https://vite.dev/config/
export default defineConfig(({ mode }) => {
  const env = { ...loadEnv(mode, process.cwd(), ''), ...process.env }
  const routes: Record<string, ReturnType<typeof toNodeHandler>> = {
    '/api/contact': toNodeHandler(createContactApi(env)),
    '/api/join': toNodeHandler(createJoinApi(env)),
  }
  const api: Connect.NextHandleFunction = (request, response, next) => {
    const handler = routes[request.url?.split('?')[0] ?? '']
    if (!handler) return next()
    void handler(request, response).catch(next)
  }
  return {
    plugins: [react(), {
      name: 'email-api',
      configureServer(server) {
        server.middlewares.use(api)
      },
      configurePreviewServer(server) {
        server.middlewares.use(api)
      },
    }],
  }
})
