import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import './index.css'
import App from './App.tsx'
import { isBlockedBotOrAI } from './lib/botGuard'

const rootEl = document.getElementById('root')!

if (isBlockedBotOrAI()) {
  rootEl.innerHTML =
    '<div style="min-height:100vh;display:flex;align-items:center;justify-content:center;background:#121212;color:#e4e4e7;font-family:sans-serif;text-align:center;padding:24px;"><div><h1 style="font-size:20px;font-weight:700;margin-bottom:8px;">403 • Access Restricted</h1><p style="font-size:13px;color:#a1a1aa;">Automated bots, scrapers, and AI crawlers are not permitted.</p></div></div>'
} else {
  createRoot(rootEl).render(
    <StrictMode>
      <App />
    </StrictMode>,
  )
}
