# WUTT website

## Contact and join email setup

Requires Node.js 22.18+ (Node.js 24 recommended). The contact form posts to
`/api/contact` and the interest form at `/join` posts to `/api/join` (with an
optional PDF/Word resume up to 3 MB, sent as an attachment). Both send email
through [Resend](https://resend.com); only the server reads the API key. No
additional dependencies are needed.

The same handlers (`server/contact.ts`, `server/join.ts`) run in three places:

| Where | Entry point |
| --- | --- |
| `npm run dev` / `npm run preview` | Vite middleware in `vite.config.ts` |
| Vercel | Functions in `api/` (compiled with `api/tsconfig.json`), `/join` rewrite in `vercel.json` |
| Any Node host | `npm run build && npm start` (`server/index.ts`) |

### Environment variables

```dotenv
RESEND_API_KEY=your_resend_key
CONTACT_FROM_EMAIL=WUTT <website@wutt.info>
CONTACT_TO_EMAIL=materov@uwaterloo.ca
```

Locally, put them in the ignored `.env` file and restart `npm run dev`. On Vercel,
add them under Project → Settings → Environment Variables (Production), then
redeploy. If `CONTACT_TO_EMAIL` is unset, both forms send to
`materov@uwaterloo.ca`. Without `RESEND_API_KEY` and `CONTACT_FROM_EMAIL` the
forms show "Sending is temporarily unavailable". Never prefix these with `VITE_`
or commit `.env`.

### One-time Resend setup

1. Create a Resend account and an API key (Sending access is enough).
2. Pick a sender:
   - **Quickest:** if the Resend account is registered with `materov@uwaterloo.ca`,
     `CONTACT_FROM_EMAIL=onboarding@resend.dev` works immediately, because that
     sender may only email the account's own address.
   - **Recommended:** in Resend → Domains, add `wutt.info` and copy the DNS
     records it shows (SPF/DKIM TXT records, and MX for the bounce subdomain)
     into the domain's DNS at Netfirms. Once verified, use any address on it,
     e.g. `CONTACT_FROM_EMAIL=WUTT <website@wutt.info>`.
3. Set the environment variables above and redeploy.

See [Resend's sender restrictions](https://resend.com/docs/knowledge-base/403-error-resend-dev-domain).

### Behaviour

- The visitor's email is used as `reply_to`, so replying goes straight to them.
- The interest form requires a `@uwaterloo.ca` address, at least one sub-team and
  at least one project per chosen sub-team; GitHub, LinkedIn, website, program,
  resume and comments are optional. Sub-teams and projects live in
  `src/teamStructure.ts` and are validated on the server.
- Resumes must be PDF/DOC/DOCX (checked by extension and file signature) and at
  most 3 MB, which keeps requests under Vercel's 4.5 MB function body limit.
- Each endpoint validates fields, caps request bodies, and limits each client IP
  to five submissions per ten minutes. The limiter is held in memory, per process
  or per function instance, so it is a best-effort guard rather than a hard limit.
- Retries for an unchanged submission reuse Resend's idempotency key to avoid
  duplicate emails. Provider acceptance is reported as success; it does not
  confirm inbox delivery.
- Run `npm test` for API tests using a mocked email provider (no real emails).

## Vite template reference

This template provides a minimal setup to get React working in Vite with HMR and some ESLint rules.

Currently, two official plugins are available:

- [@vitejs/plugin-react](https://github.com/vitejs/vite-plugin-react/blob/main/packages/plugin-react) uses [Oxc](https://oxc.rs)
- [@vitejs/plugin-react-swc](https://github.com/vitejs/vite-plugin-react/blob/main/packages/plugin-react-swc) uses [SWC](https://swc.rs/)

## React Compiler

The React Compiler is not enabled on this template because of its impact on dev & build performances. To add it, see [this documentation](https://react.dev/learn/react-compiler/installation).

## Expanding the ESLint configuration

If you are developing a production application, we recommend updating the configuration to enable type-aware lint rules:

```js
export default defineConfig([
  globalIgnores(['dist']),
  {
    files: ['**/*.{ts,tsx}'],
    extends: [
      // Other configs...

      // Remove tseslint.configs.recommended and replace with this
      tseslint.configs.recommendedTypeChecked,
      // Alternatively, use this for stricter rules
      tseslint.configs.strictTypeChecked,
      // Optionally, add this for stylistic rules
      tseslint.configs.stylisticTypeChecked,

      // Other configs...
    ],
    languageOptions: {
      parserOptions: {
        project: ['./tsconfig.node.json', './tsconfig.app.json'],
        tsconfigRootDir: import.meta.dirname,
      },
      // other options...
    },
  },
])

```

You can also install [eslint-plugin-react-x](https://npmx.dev/package/eslint-plugin-react-x) and [eslint-plugin-react-dom](https://npmx.dev/package/eslint-plugin-react-dom) for React-specific lint rules:

```js
// eslint.config.js
import reactX from 'eslint-plugin-react-x'
import reactDom from 'eslint-plugin-react-dom'

export default defineConfig([
  globalIgnores(['dist']),
  {
    files: ['**/*.{ts,tsx}'],
    extends: [
      // Other configs...
      // Enable lint rules for React
      reactX.configs['recommended-typescript'],
      // Enable lint rules for React DOM
      reactDom.configs.recommended,
    ],
    languageOptions: {
      parserOptions: {
        project: ['./tsconfig.node.json', './tsconfig.app.json'],
        tsconfigRootDir: import.meta.dirname,
      },
      // other options...
    },
  },
])

```
