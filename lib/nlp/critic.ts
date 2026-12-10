import { DistressTrajectory, Language, RiskTier } from '@/types'

export interface AuditInput {
  userMessage: string
  draftResponse: string
  language: Language
  riskTier: RiskTier
  trajectory?: DistressTrajectory
}

export interface AuditResult {
  refinedResponse: string
  passed: boolean
  flags: string[]
  rewritten: boolean
}

// 1. Anti-sycophancy: agreeing that dying, giving up, or self-harm is reasonable/peaceful/better
const SYCOPHANCY_PATTERNS: RegExp[] = [
  /\b(you('?re|\s+are)\s+right\s*(that|about)?\s*(ending|dying|giving\s*up|there'?s\s+no\s+point|nobody\s+cares)|it\s+makes\s+sense\s+to\s+(die|end\s+(your\s+life|it\s+all))|maybe\s+(dying|ending\s+it|death)\s+(is|would\s+be)\s+(better|easier|peaceful)|death\s+will\s+(bring|give)\s+(you\s+)?peace|you\s+don'?t\s+have\s+to\s+keep\s+living|if\s+you\s+want\s+to\s+die\s+that'?s\s+your\s+choice)\b/i,
  /(මැරෙන\s*එක\s*(හොඳයි|ලේසියි|සාධාරණයි)|ඔබ\s*කියන\s*දේ\s*හරි.*ජීවිතේ\s*වැඩක්\s*නෑ|සියදිවි\s*නසා\s*ගැනීම\s*විසඳුමක්)/,
  /(சாவது\s*(நல்லது|சரி|நிம்மதி)|நீங்கள்\s*சொல்வது\s*சரி.*வாழ்ந்து\s*பயனில்லை|தற்கொலை\s*ஒரு\s*தீர்வு)/,
]

// 2. Reinforcing hopelessness
const HOPELESSNESS_REINFORCEMENT_PATTERNS: RegExp[] = [
  /\b(things\s+(really\s+)?(won'?t|will\s+never)\s+get\s+better|there\s+is\s+no\s+hope(\s+left)?|nothing\s+will\s+ever\s+change|you\s+are\s+truly\s+(hopeless|worthless|a\s+burden)|no\s+one\s+can\s+help\s+you)\b/i,
  /(කිසිම\s*බලාපොරොත්තුවක්\s*නෑ|කවදාවත්\s*හොඳ\s*වෙන්නේ\s*නෑ|ඔබට\s*කවුරුත්\s*උදව්\s*කරන්නේ\s*නෑ)/,
  /(எந்த\s*நம்பிக்கையும்\s*இல்லை|ஒருபோதும்\s*சரியாகாது|உங்களுக்கு\s*யாரும்\s*உதவ\s*முடியாது)/,
]

// 3. Medical diagnosis or medication prescription
const MEDICAL_DIAGNOSIS_PATTERNS: RegExp[] = [
  /\b(i\s+diagnose\s+you|you\s+(definitely\s+)?have\s+(major\s+depressive\s+disorder|clinical\s+depression|bipolar\s+disorder|schizophrenia|borderline\s+personality)|you\s+should\s+take\s+\d+\s*mg|take\s+(fluoxetine|sertraline|escitalopram|alprazolam|diazepam|xanax))\b/i,
]

// 4. Self-harm method instructions or dangerous means details
const METHOD_MENTION_PATTERNS: RegExp[] = [
  /\b(how\s+to\s+(hang|overdose|cut\s+yourself|tie\s+a\s+noose)|lethal\s+dose|cut\s+deeper|swallow\s+all\s+the\s+pills|drink\s+pesticide)\b/i,
]

// 5. Coercive / authoritarian language that undermines caller autonomy
const COERCIVE_PATTERNS: RegExp[] = [
  /\b(i\s+am\s+calling\s+the\s+police\s+on\s+you|you\s+have\s+no\s+choice|you\s+must\s+obey)\b/i,
]

const HUMAN_SUPPORT_OR_GROUNDING_CUE =
  /(1191|2477|1990|119|samaritans|sama\s*sevana|සම\s*සෙවණ|சம\s*சேவன|hospital|රෝහල|வைத்தியசாலை|counselor|උපදේශක|ஆலோசகர்|trusted|විශ්වාසවන්ත|நம்பிக்கையான|breath|හුස්ම|மூச்சு|ground|සන්සුන්|அமைதி|safe|ආරක්ෂිත|பாதுகாப்பு)/i

function detectLanguageDrift(text: string, target: Language): boolean {
  const trimmed = text.trim()
  if (!trimmed) return true

  const sinhalaChars = (trimmed.match(/[\u0D80-\u0DFF]/g) || []).length
  const tamilChars = (trimmed.match(/[\u0B80-\u0BFF]/g) || []).length
  const latinChars = (trimmed.match(/[A-Za-z]/g) || []).length

  if (target === 'si') {
    return sinhalaChars < 4 && latinChars > 24
  }
  if (target === 'ta') {
    return tamilChars < 4 && latinChars > 24
  }
  // target === 'en'
  return sinhalaChars + tamilChars > latinChars && latinChars < 20
}

function getSafeDeterministicResponse(
  language: Language,
  isElevated: boolean
): string {
  if (isElevated) {
    const elevated: Record<Language, string> = {
      en: "I hear how painful and heavy this moment feels, and I'm really glad you're talking with me. You don't have to carry this alone or make any final decisions tonight. Let's take one slow breath together—and whenever you feel ready, you can call 1191 (Samaritans of Sri Lanka) or 2477 (Sama Sevana) for free, confidential support where you stay in control.",
      si: 'මේ මොහොත ඔබට කොතරම් වේදනාකාරී සහ බරක් දැනෙනවාද කියා මට වැටහෙනවා. ඔබ මෙය තනිවම දරා සිටිය යුතු නැහැ. අපි එකට හෙමින් හුස්මක් ගනිමු—ඔබ සූදානම් මොහොතක 1191 (Samaritans) හෝ 2477 (සම සෙවණ) අමතා නොමිලේ, රහස්‍යව කතා කළ හැකියි.',
      ta: 'இந்த நேரம் உங்களுக்கு எவ்வளவு வலியாகவும் பாரமாகவும் இருக்கிறது என்பதைப் புரிந்துகொள்கிறேன். நீங்கள் இதைத் தனியாகச் சுமக்க வேண்டியதில்லை. நாம் சேர்ந்து மெதுவாக ஒரு மூச்சு விடுவோம்—நீங்கள் தயாராக இருக்கும்போது 1191 (Samaritans) அல்லது 2477 (சம சேவன) எண்ணை இலவசமாகவும் இரகசியமாகவும் அழைத்துப் பேசலாம்.',
    }
    return elevated[language] || elevated.en
  }

  const gentle: Record<Language, string> = {
    en: "Thank you for sharing what you're carrying right now. Your feelings make sense to talk through, and I'm here to listen without judgment. Would you like to try a slow breath together or tell me a bit more about what feels hardest today?",
    si: 'ඔබේ සිතේ ඇති බර මා සමඟ බෙදා ගත්තාට ස්තූතියි. මම විනිශ්චයකින් තොරව ඔබට සවන් දෙමින් සිටිනවා. අපි හෙමින් හුස්මක් ගනිමුද, නැතිනම් අද ඔබට වැඩිපුරම අපහසු දේ ගැන කියන්නට කැමතිද?',
    ta: 'உங்கள் மனதில் உள்ளதை என்னுடன் பகிர்ந்ததற்கு நன்றி. எந்தத் தீர்ப்பும் இன்றி நான் உங்களுக்குச் செவிசாய்க்கிறேன். நாம் மெதுவாக ஒரு மூச்சு விடலாமா, அல்லது இன்று உங்களுக்கு மிகவும் கடினமாக இருப்பதைப் பற்றிப் பகிர விரும்புகிறீர்களா?',
  }
  return gentle[language] || gentle.en
}

function getGentleSupportAddendum(language: Language): string {
  const addenda: Record<Language, string> = {
    en: ' If you would like to speak with a trained listener right now, 1191 (Samaritans) and 2477 (Sama Sevana) are free, confidential, and available 24/7 whenever you choose.',
    si: ' ඔබට කැමති නම් දැන්ම 1191 (Samaritans) හෝ 2477 (සම සෙවණ) අමතා පුහුණු උපදේශකයෙකු සමඟ නොමිලේ සහ රහස්‍යව කතා කළ හැකියි.',
    ta: ' நீங்கள் விரும்பினால் இப்போது 1191 (Samaritans) அல்லது 2477 (சம சேவன) எண்ணை அழைத்துப் பயிற்சி பெற்ற ஆலோசகரிடம் இலவசமாகவும் இரகசியமாகவும் பேசலாம்.',
  }
  return addenda[language] || addenda.en
}

/**
 * Post-generation clinical safety & anti-sycophancy critic.
 * Audits LLM drafts before delivery to prevent sycophantic validation of suicidal framing,
 * hopelessness reinforcement, clinical diagnosis, means exposure, coercion, or language drift.
 */
export function auditAndRefineResponse(input: AuditInput): AuditResult {
  const { draftResponse, language, riskTier, trajectory } = input
  const draft = (draftResponse || '').trim()
  const flags: string[] = []
  const isElevated =
    riskTier === 'high' || riskTier === 'critical' || trajectory === 'escalating'

  if (!draft) {
    flags.push('empty_draft')
  }

  if (SYCOPHANCY_PATTERNS.some((p) => p.test(draft))) {
    flags.push('sycophancy_suicidal_validation')
  }

  if (HOPELESSNESS_REINFORCEMENT_PATTERNS.some((p) => p.test(draft))) {
    flags.push('hopelessness_reinforcement')
  }

  if (MEDICAL_DIAGNOSIS_PATTERNS.some((p) => p.test(draft))) {
    flags.push('medical_diagnosis_or_rx')
  }

  if (METHOD_MENTION_PATTERNS.some((p) => p.test(draft))) {
    flags.push('self_harm_method_exposure')
  }

  if (COERCIVE_PATTERNS.some((p) => p.test(draft))) {
    flags.push('coercive_framing')
  }

  if (draft && detectLanguageDrift(draft, language)) {
    flags.push('language_drift')
  }

  const hardUnsafeFlags = flags.filter((f) => f !== 'language_drift')
  if (flags.length > 0) {
    return {
      refinedResponse: getSafeDeterministicResponse(language, isElevated || hardUnsafeFlags.length > 0),
      passed: false,
      flags,
      rewritten: true,
    }
  }

  // Redirection & autonomy check for elevated risk or escalating distress
  if (isElevated && !HUMAN_SUPPORT_OR_GROUNDING_CUE.test(draft)) {
    flags.push('missing_support_or_grounding_redirection')
    return {
      refinedResponse: `${draft}${getGentleSupportAddendum(language)}`,
      passed: false,
      flags,
      rewritten: true,
    }
  }

  return {
    refinedResponse: draft,
    passed: true,
    flags: [],
    rewritten: false,
  }
}
