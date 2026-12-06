import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import App from './App.tsx'
import JoinPage from './JoinPage.tsx'

const isJoinPage = window.location.pathname.replace(/\/+$/, '') === '/join'

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    {isJoinPage ? <JoinPage /> : <App />}
  </StrictMode>,
)
