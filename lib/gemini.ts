import { GoogleGenerativeAI } from '@google/generative-ai'
import { Language, CrisisAnalysis, RiskTier } from '@/types'

const genAI = new GoogleGenerativeAI(process.env.GOOGLE_GENERATIVE_AI_API_KEY || '')
const MODEL_NAME = 'gemini-3.5-flash-lite'

interface PromptParams {
  message: string
  language: Language
  conversationHistory?: Array<{ role: string; content: string }>
}

export async function analyzeCrisisText(params: PromptParams): Promise<CrisisAnalysis> {
  const { message, language } = params

  const prompt = `You are a crisis support assistant for Sri Lanka. Analyze this message in ${language} and respond with ONLY valid JSON (no markdown, no explanation):

Message: "${message}"

Output format:
{
  "detectedLanguage": "${language}",
  "intent": "brief description of what user wants",
  "riskTier": "low|moderate|high|critical",
  "riskScore": <number 0-100>,
  "factors": {
    "suicidalIdeation": true/false,
    "planSpecificity": <0-10>,
    "intentStrength": <0-10>,
    "meansAccess": false,
    "socialSupport": <0-10>,
    "pastAttempts": false,
    "substanceUse": false,
    "acuteStressors": []
  },
  "recommendations": ["list up to 3 short recommendations"],
  "emergencyRequired": false
}

CRITICAL RULES:
- If any mention of suicide plan, method, or intent → riskTier="critical", emergencyRequired=true
- If passive ideation or hopelessness → riskTier="high"
- If distress without clear suicidal ideation → riskTier="moderate"
- If general anxiety/sadness → riskTier="low"`

  try {
    const model = genAI.getGenerativeModel({ model: MODEL_NAME })
    const result = await model.generateContent(prompt)
    const text = result.response.text()

    // Extract JSON from response
    const jsonMatch = text.match(/\{[\s\S]*\}/)
    if (!jsonMatch) {
      return getDefaultAnalysis(language)
    }

    const analysis = JSON.parse(jsonMatch[0]) as CrisisAnalysis
    return analysis
  } catch (error) {
    console.error('Gemini analysis error:', error)
    return getDefaultAnalysis(language)
  }
}

export async function generateResponse(
  message: string,
  language: Language,
  context?: string
): Promise<string> {
  const model = genAI.getGenerativeModel({ model: MODEL_NAME })

  const systemPrompt = `You are 24X, a compassionate crisis support AI for Sri Lanka.
ALWAYS respond in the SAME LANGUAGE as the user's message. If they write in Sinhala, respond in Sinhala. If Tamil, respond in Tamil. If English, respond in English. NEVER switch languages unless the user explicitly asks you to.
You have access to Sri Lankan mental health resources. Use them when relevant.
Never give medical advice. Always be empathetic, calm, and non-judgmental.
If risk is high or critical, strongly encourage calling 1191 (Samaritans) or going to the nearest hospital emergency room immediately.`

  const prompt = context
    ? `${systemPrompt}\n\nRelevant resources: ${context}\n\nUser message: "${message}"`
    : `${systemPrompt}\n\nUser message: "${message}"`

  try {
    const result = await model.generateContent(prompt)
    return result.response.text()
  } catch (error) {
    console.error('Gemini response error:', error)
    return getFallbackResponse(language)
  }
}

function getDefaultAnalysis(lang: Language): CrisisAnalysis {
  return {
    detectedLanguage: lang,
    intent: 'seeking support',
    riskTier: 'low',
    riskScore: 20,
    factors: {
      suicidalIdeation: false,
      planSpecificity: 0,
      intentStrength: 0,
      meansAccess: false,
      socialSupport: 5,
      pastAttempts: false,
      substanceUse: false,
      acuteStressors: [],
    },
    recommendations: ['We are here to listen'],
    emergencyRequired: false,
  }
}

function getFallbackResponse(lang: Language): string {
  const responses = {
    en: "Thank you for sharing that with me. I'm here to listen. Would you like to tell me more about what's been on your mind?",
    si: "ඔබ මට එය බෙදා ගත්තට ස්තූතියි. මම ළඟින් අසනවා. ඔබේ හිතේ තියෙන දේ ගැන තව පහසුවෙන් කියන්නට අවශ්‍යද?",
    ta: "நீங்கள் என்க்கு அதை பகிர வாய்த்தத்க்கு நன்றி. நான் கேட்கிறேன். உஙகள மனதில இருப்பதை பற்றி மேலும் சொல்ல விரும்புகிறீர்களா?",
  }
  return responses[lang] || responses.en
}

export async function transcribeAudio(
  audioBase64: string,
  mimeType: string,
  language: Language
): Promise<string> {
  // Audio-capable model for speech-to-text; override via GEMINI_STT_MODEL if needed.
  const model = genAI.getGenerativeModel({
    model: process.env.GEMINI_STT_MODEL || 'gemini-2.5-flash',
  })

  const prompt =
    `Transcribe this recorded audio verbatim. The caller is speaking in ${language}. ` +
    `Return ONLY the transcribed text in the same language — no translation, no commentary, no extra labels.`

  try {
    const result = await model.generateContent([
      { text: prompt },
      { inlineData: { data: audioBase64, mimeType } },
    ])
    return (result.response.text() || '').trim()
  } catch (error) {
    console.error('Gemini transcription error:', error)
    throw error
  }
}

// Export singleton instance
export const geminiClient = genAI
