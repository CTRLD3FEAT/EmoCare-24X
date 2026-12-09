import { WebSocketServer } from 'ws'
import { readFileSync, existsSync } from 'fs'
import { createLiveBridge } from './bridge'

// tsx does not load Next's .env.local (Next-only behavior). Load it manually so
// `npm run live` has GOOGLE_GENERATIVE_AI_API_KEY without extra flags.
// Only fills variables that are not already set — real env vars always win.
function loadDotEnv() {
  if (process.env.GOOGLE_GENERATIVE_AI_API_KEY || !existsSync('.env.local')) return
  const lines = readFileSync('.env.local', 'utf8').split(/\r?\n/)
  for (const line of lines) {
    const m = line.match(/^\s*([A-Za-z_][A-Za-z0-9_]*)\s*=\s*(.*)\s*$/)
    if (!m) continue
    let value = m[2]
    if ((value.startsWith('"') && value.endsWith('"')) || (value.startsWith("'") && value.endsWith("'"))) {
      value = value.slice(1, -1)
    }
    if (process.env[m[1]] === undefined) process.env[m[1]] = value
  }
}
loadDotEnv()

const PORT = Number(process.env.LIVE_PORT || 3005)

const wss = new WebSocketServer({ port: PORT })

wss.on('connection', (ws) => {
  console.log('[live] browser connected')
  createLiveBridge(ws, {
    lang: 'en',
    onTranscript: (text, isUser) => console.log(`[${isUser ? 'you' : 'ai'}] ${text}`),
    onError: (msg) => console.error('[live] error:', msg)
  })
  ws.on('close', () => console.log('[live] client disconnected'))
})

console.log(`[live] Gemini Live bridge on ws://localhost:${PORT}`)
