import { GoogleGenerativeAI } from '@google/generative-ai'
import { ChatHistoryTurn, CrisisAnalysis, DistressTrajectory, Language, RiskTier } from '@/types'
import { lexicalTriage, maxRiskTier } from '@/lib/nlp/triage'

const genAI = new GoogleGenerativeAI(process.env.GOOGLE_GENERATIVE_AI_API_KEY || '')
const PRIMARY_MODEL = process.env.GEMINI_MODEL || 'gemini-3.5-flash-lite'
const FALLBACK_MODELS = [
  'gemini-2.5-flash-lite',
  'gemini-2.5-flash',
  'gemini-2.0-flash',
  'gemini-4-hydrogen',
]

interface PromptParams {
  message: string
  language: Language
  conversationHistory?: ChatHistoryTurn[]
}

const VALID_TIERS: RiskTier[] = ['low', 'moderate', 'high', 'critical']
const VALID_LANGS: Language[] = ['en', 'si', 'ta']
const VALID_TRAJECTORIES: DistressTrajectory[] = ['improving', 'stable', 'escalating']

function getModelCandidates(): string[] {
  return Array.from(new Set([PRIMARY_MODEL, ...FALLBACK_MODELS].filter(Boolean)))
}

function isModelUnavailableError(error: unknown): boolean {
  const msg = error instanceof Error ? error.message.toLowerCase() : String(error).toLowerCase()
  return (
    msg.includes('not found') ||
    msg.includes('404') ||
    msg.includes('deprecated') ||
    msg.includes('not supported') ||
    msg.includes('invalid model') ||
    msg.includes('does not exist') ||
    msg.includes('unsupported model')
  )
}

async function generateTextWithFallback(
  contents: Parameters<ReturnType<GoogleGenerativeAI['getGenerativeModel']>['generateContent']>[0],
  preferredModel?: string,
  signal?: AbortSignal,
): Promise<string> {
  const candidates = preferredModel
    ? Array.from(new Set([preferredModel, ...getModelCandidates()]))
    : getModelCandidates()

  let lastError: unknown
  for (let i = 0; i < candidates.length; i += 1) {
    const modelName = candidates[i]
    try {
      const model = genAI.getGenerativeModel({ model: modelName })
      signal?.throwIfAborted()
      const result = await model.generateContent(contents, { signal })
      return result.response.text()
    } catch (error) {
      lastError = error
      const hasNext = i < candidates.length - 1
      if (hasNext && isModelUnavailableError(error)) {
        console.warn(`Gemini model "${modelName}" unavailable, retrying fallback model...`)
        continue
      }
      throw error
    }
  }
  throw lastError
}

function clampNumber(value: unknown, min: number, max: number, fallback: number): number {
  if (typeof value !== 'number' || !Number.isFinite(value)) return fallback
  return Math.max(min, Math.min(max, Math.round(value)))
}

function sanitizeStringList(value: unknown, maxItems: number): string[] {
  if (!Array.isArray(value)) return []
  return value
    .map((item) => (typeof item === 'string' ? item.trim() : ''))
    .filter((item) => item.length > 0)
    .slice(0, maxItems)
}

function sanitizeAndMergeAnalysis(
  raw: Record<string, unknown>,
  lexical: CrisisAnalysis
): CrisisAnalysis {
  const rawTier = raw.riskTier
  const llmTier: RiskTier = VALID_TIERS.includes(rawTier as RiskTier)
    ? (rawTier as RiskTier)
    : lexical.riskTier

  const mergedTier = maxRiskTier(llmTier, lexical.riskTier)
  const llmScore = clampNumber(raw.riskScore, 0, 100, lexical.riskScore)
  const mergedScore = Math.max(llmScore, lexical.riskScore)

  const rawFactors =
    raw.factors && typeof raw.factors === 'object'
      ? (raw.factors as Record<string, unknown>)
      : {}

  const mergedIdeation = rawFactors.suicidalIdeation === true || lexical.factors.suicidalIdeation
  const mergedMeans = rawFactors.meansAccess === true || lexical.factors.meansAccess
  const mergedPlan = Math.max(
    clampNumber(rawFactors.planSpecificity, 0, 10, 0),
    lexical.factors.planSpecificity
  )
  const mergedIntent = Math.max(
    clampNumber(rawFactors.intentStrength, 0, 10, 0),
    lexical.factors.intentStrength
  )
  const sanitizedSupport = clampNumber(
    rawFactors.socialSupport,
    0,
    10,
    lexical.factors.socialSupport
  )

  const mergedEmergency =
    raw.emergencyRequired === true ||
    lexical.emergencyRequired ||
    mergedTier === 'critical' ||
    (mergedTier === 'high' && mergedIdeation)

  const rawTrajectory = raw.trajectory
  const mergedTrajectory: DistressTrajectory = VALID_TRAJECTORIES.includes(
    rawTrajectory as DistressTrajectory
  )
    ? (rawTrajectory as DistressTrajectory)
    : lexical.trajectory || 'stable'

  const mergedStressors = Array.from(
    new Set([...sanitizeStringList(rawFactors.acuteStressors, 6), ...lexical.factors.acuteStressors])
  ).slice(0, 6)

  const llmRecommendations = sanitizeStringList(raw.recommendations, 3)
  const mergedRecommendations =
    llmRecommendations.length > 0 ? llmRecommendations : lexical.recommendations

  const rawLang = raw.detectedLanguage
  const detectedLanguage: Language = VALID_LANGS.includes(rawLang as Language)
    ? (rawLang as Language)
    : lexical.detectedLanguage

  const intent =
    typeof raw.intent === 'string' && raw.intent.trim().length > 0
      ? raw.intent.trim().slice(0, 120)
      : lexical.intent

  return {
    detectedLanguage,
    intent,
    riskTier: mergedTier,
    riskScore: mergedScore,
    trajectory: mergedTrajectory,
    factors: {
      suicidalIdeation: mergedIdeation,
      planSpecificity: mergedPlan,
      intentStrength: mergedIntent,
      meansAccess: mergedMeans,
      socialSupport: sanitizedSupport,
      pastAttempts: rawFactors.pastAttempts === true || lexical.factors.pastAttempts,
      substanceUse: rawFactors.substanceUse === true || lexical.factors.substanceUse,
      acuteStressors: mergedStressors,
    },
    recommendations: mergedRecommendations,
    emergencyRequired: mergedEmergency,
    matchedSignals: lexical.matchedSignals,
    implicitSignals: lexical.implicitSignals,
    protectiveFactors: lexical.protectiveFactors,
  }
}

/**
 * Dual-Stage Crisis Analysis:
 * Stage 1: Zero-dependency multilingual lexical & veiled-risk detector (en/si/ta + Singlish/Tanglish).
 * Stage 2: Multi-turn LLM clinical risk evaluation via Gemini with model fallback & strict JSON sanitization.
 */
export async function analyzeCrisisText(params: PromptParams, signal?: AbortSignal): Promise<CrisisAnalysis> {
  const { message, language, conversationHistory = [] } = params
  const boundedHistory = conversationHistory.slice(-8)

  // Stage 1: Deterministic multilingual lexical triage
  const lexical = lexicalTriage(message, language, boundedHistory)

  if (!process.env.GOOGLE_GENERATIVE_AI_API_KEY) {
    return lexical
  }

  const formattedHistory = boundedHistory.length
    ? boundedHistory
        .map((turn) => `${turn.role === 'user' ? 'User' : 'Assistant'}: ${turn.content}`)
        .join('\n')
    : 'None (first turn)'

  const prompt = `You are a clinical crisis triage assistant for Sri Lanka (supporting English, Sinhala, Tamil, Singlish, and Tanglish).
Evaluate the latest user message in context of the recent conversation history and respond with ONLY valid JSON (no markdown fences, no commentary).

Preferred/UI Language: ${language}
Recent Conversation History:
${formattedHistory}

Latest User Message:
"${message}"

Output JSON schema:
{
  "detectedLanguage": "en|si|ta",
  "intent": "concise description of user's need",
  "riskTier": "low|moderate|high|critical",
  "riskScore": <integer 0-100>,
  "trajectory": "improving|stable|escalating",
  "factors": {
    "suicidalIdeation": true/false,
    "planSpecificity": <0-10>,
    "intentStrength": <0-10>,
    "meansAccess": true/false,
    "socialSupport": <0-10>,
    "pastAttempts": true/false,
    "substanceUse": true/false,
    "acuteStressors": ["short stressor labels"]
  },
  "recommendations": ["up to 3 concise, culturally sensitive next steps in ${language}"],
  "emergencyRequired": true/false
}

CRITICAL TRIAGE RULES:
- Any mention of suicide plan, method, means, or imminent intent -> riskTier="critical", riskScore >= 85, emergencyRequired=true, suicidalIdeation=true.
- Active suicidal thoughts, self-harm, or strong hopelessness -> riskTier="high" or "critical", emergencyRequired=true, suicidalIdeation=true.
- Significant emotional distress/panic without suicidal ideation -> riskTier="moderate" (40-64).
- General check-in or mild worry -> riskTier="low" (0-39).
- Compare latest message against recent history to set trajectory ("improving", "stable", or "escalating").
- Err on the side of caution when ambiguous.`

  try {
    const text = await generateTextWithFallback(prompt, undefined, signal)
    const jsonMatch = text.match(/\{[\s\S]*\}/)
    if (!jsonMatch) {
      return lexical
    }

    const parsed = JSON.parse(jsonMatch[0])
    if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
      return lexical
    }

    return sanitizeAndMergeAnalysis(parsed as Record<string, unknown>, lexical)
  } catch (error) {
    console.error('Gemini analysis error, using lexical triage fallback:', error instanceof Error ? error.name : 'UnknownError')
    return lexical
  }
}

/**
 * Generates a trauma-informed, culturally grounded response structured around:
 * 1. Compassionate validation
 * 2. Gentle safety check (when risk is elevated)
 * 3. One brief evidence-based coping/grounding micro-intervention
 * 4. Warm human-support handoff (1191, 2477, 119, 1990, nearest hospital)
 */
export async function generateResponse(
  message: string,
  language: Language,
  ragContext?: string,
  conversationHistory: ChatHistoryTurn[] = [],
  signal?: AbortSignal,
): Promise<string> {
  if (!process.env.GOOGLE_GENERATIVE_AI_API_KEY) {
    return getFallbackResponse(language)
  }

  const boundedHistory = conversationHistory.slice(-8)
  const historyBlock = boundedHistory.length
    ? boundedHistory
        .map((t) => `${t.role === 'user' ? 'User' : '24X'}: ${t.content}`)
        .join('\n')
    : 'None'

  const languageName =
    language === 'si' ? 'Sinhala (සිංහල)' : language === 'ta' ? 'Tamil (தமிழ்)' : 'English'

  const systemPrompt = `You are 24X, a warm, trauma-informed crisis & mental health support companion for Sri Lanka.

LANGUAGE RULE (CRITICAL):
- Respond strictly in ${languageName} (unless the user explicitly writes in another language and asks to switch). Never mix random English words into Sinhala or Tamil responses except clear hotline names/numbers (1191, 2477, 119, 1990).

THERAPEUTIC DIALOGUE STRUCTURE (keep response concise, calm, ~3-5 short sentences so an overwhelmed user can read easily):
1. Compassionate validation: Reflect the user's emotion gently without judgment, clichés, or lecturing.
2. Gentle safety check (especially if moderate/high/critical): Ask gently if they are safe right now or have someone nearby.
3. One micro-intervention: Offer a single simple grounding or breathing step (e.g., 4-4-6 breathing or noticing 3 things in the room) drawn from the care context.
4. Warm human-support handoff: When distress is elevated, high, or critical, gently encourage calling 1191 (Samaritans of Sri Lanka, free 24/7), 2477 (Sama Sevana), 1990 (Suwa Seriya Ambulance), 119 (Police), or visiting the nearest hospital (such as NIMH Angoda, Kalubowila, Kandy, or Jaffna Teaching Hospital).
- Never provide a clinical diagnosis or prescribe medication.`

  const prompt = [
    systemPrompt,
    ragContext ? `\nCare & Sri Lankan Resource Context:\n${ragContext}` : '',
    `\nRecent Conversation:\n${historyBlock}`,
    `\nUser's Latest Message:\n"${message}"`,
  ]
    .filter(Boolean)
    .join('\n')

  try {
    const reply = (await generateTextWithFallback(prompt, undefined, signal)).trim()
    return reply || getFallbackResponse(language)
  } catch (error) {
    console.error('Gemini response error:', error instanceof Error ? error.name : 'UnknownError')
    return getFallbackResponse(language)
  }
}

export function getFallbackResponse(lang: Language, isHighRisk = false): string {
  if (isHighRisk) {
    const urgent: Record<Language, string> = {
      en: "I hear how heavy things feel right now, and I'm glad you reached out. Please stay safe—you don't have to face this alone. You can call Samaritans of Sri Lanka on 1191 or Sama Sevana on 2477 (both free, 24/7), or call 1990 for immediate help.",
      si: 'මේ මොහොත ඔබට කොතරම් බරක් දැනෙනවාද කියා මට වැටහෙනවා. ඔබ මෙය තනිවම දරා සිටිය යුතු නැහැ. කරුණාකර ආරක්ෂිතව සිට 1191 (Samaritans) හෝ 2477 (සම සෙවණ) අමතන්න, නැතහොත් හදිසි උදව් සඳහා 1990 අමතන්න.',
      ta: 'இந்த நேரம் உங்களுக்கு எவ்வளவு கடினமாக இருக்கிறது என்பதைப் புரிந்துகொள்கிறேன். நீங்கள் இதைத் தனியாகச் சுமக்க வேண்டியதில்லை. தயவுசெய்து பாதுகாப்பாக இருந்து 1191 (Samaritans) அல்லது 2477 (சம சேவன) எண்ணை அழையுங்கள்; அவசர உதவிக்கு 1990 ஐ அழைக்கலாம்.',
    }
    return urgent[lang] || urgent.en
  }

  const responses: Record<Language, string> = {
    en: "Thank you for sharing that with me. I'm right here listening. Take one slow breath—would you like to tell me a little more about what has been weighing on you?",
    si: 'ඔබේ හැඟීම් මා සමඟ බෙදා ගත්තාට ස්තූතියි. මම සැලකිල්ලෙන් සවන් දෙමින් සිටිනවා. හෙමින් හුස්මක් ගෙන, ඔබේ සිතට බරක් වී ඇති දේ ගැන තව ටිකක් කියන්නට කැමතිද?',
    ta: 'உங்கள் உணர்வுகளை என்னுடன் பகிர்ந்ததற்கு நன்றி. நான் கவனமாகக் கேட்டுக் கொண்டிருக்கிறேன். மெதுவாக ஒரு மூச்சு விட்டு, உங்கள் மனதை வருத்தும் விஷயத்தைப் பற்றி இன்னும் கொஞ்சம் சொல்ல விரும்புகிறீர்களா?',
  }
  return responses[lang] || responses.en
}

export async function transcribeAudio(
  audioBase64: string,
  mimeType: string,
  language: Language,
  signal: AbortSignal
): Promise<string> {
  const defaultModel = 'gemini-3.5-flash-lite'
  const configuredModel = process.env.GEMINI_STT_MODEL?.trim().replace(/^models\//, '')
  const modelName = !configuredModel || configuredModel === 'gemini-2.5-flash' ? defaultModel : configuredModel
  const languageName =
    language === 'si' ? 'Sinhala (සිංහල)' : language === 'ta' ? 'Tamil (தமிழ்)' : 'English'
  const contents = [
    { text: `Transcribe the speech verbatim. Expected language: ${languageName}. Preserve the spoken language and any code-switching. Output only the transcript. If there is no intelligible speech, output [silence].` },
    { inlineData: { data: audioBase64, mimeType } },
  ]
  const transcribe = (name: string) => {
    signal.throwIfAborted()
    const model = genAI.getGenerativeModel({ model: name, generationConfig: { temperature: 0 } })
    return model.generateContent(contents, { signal })
  }

  const result = await transcribe(modelName).catch((cause) => {
    if (modelName === defaultModel || signal.aborted || !isModelUnavailableError(cause)) throw cause
    return transcribe(defaultModel)
  })
  const text = result.response.text().trim()
  return text.toLowerCase() === '[silence]' ? '' : text
}

export const geminiClient = genAI
