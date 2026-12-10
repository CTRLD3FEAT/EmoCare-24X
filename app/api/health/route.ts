import { NextResponse } from 'next/server'

export const dynamic = 'force-dynamic'

export async function GET() {
  return NextResponse.json({
    ok: true,
    service: '24x',
    timestamp: new Date().toISOString(),
    capabilities: {
      geminiConfigured: Boolean(process.env.GOOGLE_GENERATIVE_AI_API_KEY),
      cloudTtsConfigured: Boolean(process.env.GOOGLE_CLOUD_TTS_API_KEY),
    },
  })
}
