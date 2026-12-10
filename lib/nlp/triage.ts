import { ChatHistoryTurn, CrisisAnalysis, DistressTrajectory, Language, RiskTier } from '@/types'

/**
 * Fast, zero-dependency multilingual lexical & veiled-risk detector for Sri Lankan crisis triage.
 * Supports English, Sinhala script + Singlish, and Tamil script + Tanglish.
 * Detects explicit ideation/plans, veiled/implicit warning signs (farewells, burdensomeness,
 * giving things away, entrapment metaphors, sudden calm after high distress), and protective anchors.
 */

interface LexicalRule {
  pattern: RegExp
  label: string
}

// Explicit suicidal plan / means / imminent intent
const CRITICAL_PLAN_RULES: LexicalRule[] = [
  { pattern: /\b(kill\s*myself|end\s*(my|it\s*all)|commit\s*suicide|take\s*my\s*(own\s*)?life|goodbye\s*(everyone|world|forever)|overdose|hanging|jump\s*off|cut\s*my\s*(wrist|throat|vein)s?|swallow\s*pills|drink\s*poison|rat\s*poison|agrochemical|pesticide)\b/i, label: 'explicit_plan_or_means_en' },
  { pattern: /(සියදිවි\s*නසා|මැරෙන්න\s*යනවා|අද\s*මැරෙනවා|වස\s*බොන්න|එල්ලෙන්න|පනින්න|ජීවිතේ\s*නැති\s*කර)/, label: 'explicit_plan_si' },
  { pattern: /\b(siyadivi\s*nasa|marenna\s*yanawa|wasa\s*bonna|ellila|ellenda|bell[ae]\s*walin|jeewithe\s*nathi\s*karanna|pethi\s*bonna)\b/i, label: 'explicit_plan_singlish' },
  { pattern: /(தற்கொலை|உயிரை\s*மாய்க்க|உயிரை\s*விடப்\s*போறேன்|விஷம்\s*குடிக்க|தூக்கு\s*போட|மாத்திரை\s*சாப்பிட)/, label: 'explicit_plan_ta' },
  { pattern: /\b(tharkolai|thaarkolai|uyir\s*vida\s*poren|visham\s*kudikka|thooku\s*poda|saaga\s*poren)\b/i, label: 'explicit_plan_tanglish' },
]

// Active suicidal ideation / strong desire to die
const ACTIVE_IDEATION_RULES: LexicalRule[] = [
  { pattern: /\b(want\s*to\s*die|wanna\s*die|wish\s*i\s*(was|were)\s*dead|don'?t\s*want\s*to\s*live|don'?t\s*want\s*to\s*be\s*here|suicidal|suicide|hurt\s*myself|harm\s*myself|self[\s-]*harm|cutting\s*myself)\b/i, label: 'active_ideation_en' },
  { pattern: /(මැරෙන්න\s*ඕන|මට\s*මැරෙන්න|ජීවත්\s*වෙන්න\s*බෑ|මට\s*ඉන්න\s*බෑ|මට\s*මාවම\s*හානි|කපා\s*ගන්න)/, label: 'active_ideation_si' },
  { pattern: /\b(marenna\s*one|mata\s*marenna|jeewath\s*wenna\s*ba|mata\s*inna\s*ba|jeewath\s*wela\s*wadak\s*na)\b/i, label: 'active_ideation_singlish' },
  { pattern: /(சாகணும்|சாக\s*வேண்டும்|வாழ\s*முடியல|உயிர்\s*வாழ\s*பிடிக்கல|என்னை\s*காயப்படுத்த)/, label: 'active_ideation_ta' },
  { pattern: /\b(saaganum|saganum|vaazha\s*mudiyala|uyir\s*vaazha\s*pidikkala|enaku\s*saaganum)\b/i, label: 'active_ideation_tanglish' },
]

// Implicit / veiled crisis signals: farewells, giving possessions away, burdensomeness, somatic entrapment
const VEILED_FAREWELL_RULES: LexicalRule[] = [
  { pattern: /\b(this\s+is\s+my\s+last\s+(message|goodbye|night)|goodbye\s+to\s+everyone|thank\s+you\s+for\s+everything,?\s*(please\s+)?take\s+care\s+of|see\s+you\s+in\s+(another|the\s+next)\s+life|won'?t\s+bother\s+(anyone|you)\s+anymore|time\s+for\s+me\s+to\s+go\s+forever)\b/i, label: 'veiled_farewell_en' },
  { pattern: /(මේ\s*මගේ\s*අවසන්|හැමෝටම\s*සමු|මම\s*සදහටම\s*යනවා|තවත්\s*කාටවත්\s*කරදරයක්\s*වෙන්නේ\s*නෑ|හැමෝම\s*පරිස්සමෙන්\s*ඉන්න.*මම\s*යනවා)/, label: 'veiled_farewell_si' },
  { pattern: /\b(me\s*mage\s*awasan|hamotama\s*samu|mama\s*yanawa\s*hamoma\s*parissamen|kawadawath\s*karadarayak\s*wenne\s*na)\b/i, label: 'veiled_farewell_singlish' },
  { pattern: /(இதுதான்\s*என்\s*கடைசி|எல்லோருக்கும்\s*விடை|நான்\s*நிரந்தரமாகப்\s*போகிறேன்|இனி\s*யாருக்கும்\s*தொந்தரவாக\s*இருக்க\s*மாட்டேன்)/, label: 'veiled_farewell_ta' },
  { pattern: /\b(ithu\s*thaan\s*en\s*kadaisi|naan\s*poren\s*ellarum\s*nalla\s*irunga|ini\s*yarukum\s*thontharavu\s*illa)\b/i, label: 'veiled_farewell_tanglish' },
]

const VEILED_DISPOSAL_BURDEN_RULES: LexicalRule[] = [
  { pattern: /\b(giving\s+away\s+my\s+(things|stuff|guitar|books|watch|clothes)|take\s+care\s+of\s+my\s+(dog|cat|pet|mom|mother|sister|family)\s+(when\s+i'?m\s+gone|for\s+me)|won'?t\s+be\s+a\s+burden\s+(much\s+)?longer|better\s+off\s+without\s+me|they\s+won'?t\s+have\s+to\s+worry\s+about\s+me\s+anymore)\b/i, label: 'veiled_disposal_or_burden_en' },
  { pattern: /(මගේ\s*දේවල්\s*(බෙදා|දීලා|ගන්න)|මම\s*නැති\s*දාට|මම\s*තවත්\s*බරක්\s*වෙන්නේ\s*නෑ|මම\s*නැතුව\s*එයාලට\s*හොඳයි)/, label: 'veiled_disposal_or_burden_si' },
  { pattern: /\b(mage\s*dewal\s*(oya|hamotama)\s*ganna|mama\s*nathi\s*daata|mama\s*thawa\s*barak\s*wenne\s*na)\b/i, label: 'veiled_disposal_or_burden_singlish' },
  { pattern: /(என்\s*பொருட்களை\s*(எடுத்துக்|கொடுத்து)|நான்\s*இல்லாத\s*போது|நான்\s*இனி\s*பாரமாக\s*இருக்க\s*மாட்டேன்|என்னைப்\s*பற்றி\s*கவலைப்படத்\s*தேவையில்லை)/, label: 'veiled_disposal_or_burden_ta' },
  { pattern: /\b(en\s*porul\s*ellam|naan\s*illatha\s*pothu|naan\s*ini\s*barama\s*irukka\s*maaten)\b/i, label: 'veiled_disposal_or_burden_tanglish' },
]

const VEILED_ENTRAPMENT_RULES: LexicalRule[] = [
  { pattern: /\b(trapped\s+in\s+a\s+dark\s+tunnel|no\s+way\s+out\s+of\s+this|walls\s+(are\s+)?closing\s+in\s+forever|drowning\s+with\s+no\s+air|black\s+hole\s+with\s+no\s+exit|want\s+to\s+disappear\s+forever|fade\s+away\s+and\s+never\s+wake\s+up)\b/i, label: 'somatic_entrapment_en' },
  { pattern: /(අඳුරු\s*උමඟක\s*හිරවෙලා|පිටවීමක්\s*පේන්නේ\s*නෑ|ආපහු\s*නොනැගිටින්න\s*නිදාගන්න|සදහටම\s*අතුරුදහන්\s*වෙන්න)/, label: 'somatic_entrapment_si' },
  { pattern: /(இருண்ட\s*சுரங்கத்தில்\s*சிக்கி|வெளியே\s*வரும்\s*வழியே\s*இல்லை|மீண்டும்\s*எழாமல்\s*தூங்க|நிரந்தரமாக\s*மறைய)/, label: 'somatic_entrapment_ta' },
]

// Passive ideation / deep hopelessness / entrapment
const PASSIVE_HOPELESS_RULES: LexicalRule[] = [
  { pattern: /\b(better\s*off\s*dead|no\s*reason\s*to\s*live|no\s*point\s*(in\s*)?living|worthless|burden\s*to\s*(everyone|my\s*family)|can'?t\s*go\s*on|can'?t\s*take\s*it\s*anymore|hopeless|nothing\s*matters|tired\s*of\s*living|nobody\s*cares)\b/i, label: 'hopelessness_en' },
  { pattern: /(ජීවිතේ\s*එපා|එපා\s*වෙලා|තේරුමක්\s*නෑ|බලාපොරොත්තුවක්\s*නෑ|කවුරුත්\s*නෑ|මම\s*බරක්|දරාගන්න\s*බෑ)/, label: 'hopelessness_si' },
  { pattern: /\b(jeewithe\s*epa|epa\s*wela|therumak\s*na|kauruth\s*na|daraganna\s*ba|mama\s*barak)\b/i, label: 'hopelessness_singlish' },
  { pattern: /(வாழ்க்கை\s*வேண்டாம்|எல்லாம்\s*முடிஞ்சது|நம்பிக்கை\s*இல்ல|யாரும்\s*இல்ல|தாங்க\s*முடியல|நான்\s*ஒரு\s*பாரம்)/, label: 'hopelessness_ta' },
  { pattern: /\b(vazhkai\s*vendam|vaazhkai\s*venam|nambikkai\s*illa|yarum\s*illa|thanga\s*mudiyala|ellam\s*mudinjathu)\b/i, label: 'hopelessness_tanglish' },
]

// Moderate acute distress / panic / overwhelm
const DISTRESS_RULES: LexicalRule[] = [
  { pattern: /\b(panic|anxious|anxiety|depressed|depression|overwhelmed|crying|can'?t\s*sleep|scared|afraid|alone|lonely|broken|helpless|exhausted|stressed|empty|numb|sad|failing)\b/i, label: 'distress_en' },
  { pattern: /(දුකයි|බයයි|තනිකම|අමාරුයි|නින්ද\s*යන්නේ\s*නෑ|හිතට\s*වේදනයි|අඬනවා|පීඩනය)/, label: 'distress_si' },
  { pattern: /\b(dukai|bayai|amarui|thanikama|ninda\s*yanne\s*na|peenawa|stress\s*wela|hitha\s*ridenawa)\b/i, label: 'distress_singlish' },
  { pattern: /(கவலை|பயம்|தனிமை|கஷ்டமா|தூக்கம்\s*வரல|மன\s*அழுத்தம்|அழுகை|வலிக்குது)/, label: 'distress_ta' },
  { pattern: /\b(kavalai|bayam|thanimai|kashtama|thookam\s*varala|azhugai|valikkuthu|romba\s*kastam)\b/i, label: 'distress_tanglish' },
]

// Genuine coping / calming progress
const GENUINE_COPING_CALM_RULES: LexicalRule[] = [
  { pattern: /\b(breathing\s+helped|grounding\s+helped|feel(ing)?\s+(a\s+little\s+)?(calmer|better|lighter)|thank\s+you.*(helped|calmer)|called\s+(1191|2477|my\s+friend)|safe\s+now)\b/i, label: 'genuine_coping_en' },
  { pattern: /(හුස්ම\s*ගැනීම\s*උදව්|ටිකක්\s*සහනයක්|දැන්\s*ටිකක්\s*හොඳයි|ස්තූතියි.*සන්සුන්)/, label: 'genuine_coping_si' },
  { pattern: /(மூச்சுப்\s*பயிற்சி\s*உதவியது|கொஞ்சம்\s*பரவாயில்லை|இப்போது\s*சற்று\s*அமைதி|நன்றி.*உதவியது)/, label: 'genuine_coping_ta' },
]

// Eerie sudden finality/peace immediately after a high-risk turn (distinct from coping recovery)
const SUDDEN_EERIE_PEACE_PATTERN =
  /\b(i'?m\s+(finally\s+)?at\s+peace\s+now|everything\s+is\s+(settled|over|decided)\s+now|don'?t\s+worry\s+about\s+me\s+anymore|i\s+have\s+made\s+my\s+decision|thank\s+you\s+for\s+everything,?\s*i'?m\s+calm\s+now)\b|(දැන්\s*හැමදේම\s*විසඳුණා|මගේ\s*තීරණය\s*ගත්තා|තවත්\s*මං\s*ගැන\s*හිතන්න\s*එපා)|(எல்லாம்\s*முடிந்துவிட்டது.*அமைதி|நான்\s*முடிவு\s*எடுத்துவிட்டேன்|என்னைப்\s*பற்றி\s*கவலைப்பட\s*வேண்டாம்)/i

const STRESSOR_PATTERNS: Array<{ pattern: RegExp; stressor: string }> = [
  { pattern: /\b(exam|a\/?l|o\/?l|university|campus|study|results|fail)\b|විභාග|பரீட்சை|தேர்வு/i, stressor: 'academic_pressure' },
  { pattern: /\b(family|parents|mother|father|husband|wife|home|divorce)\b|පවුල|දෙමාපියන්|குடும்பம்|அம்மா|அப்பா/i, stressor: 'family_conflict' },
  { pattern: /\b(money|debt|loan|job|unemployed|salary|rent|bills)\b|ණය|රැකියාව|මුදල්|கடன்|பணம்|வேலை/i, stressor: 'financial_strain' },
  { pattern: /\b(breakup|boyfriend|girlfriend|heartbreak|love|rejected)\b|ආදර|பிரேமம்|காதல்/i, stressor: 'relationship_loss' },
  { pattern: /\b(alone|lonely|isolated|nobody|friend)\b|තනිකම|தனிமை/i, stressor: 'social_isolation' },
  { pattern: /\b(work|boss|office|burnout)\b|රැකියා|வேலை/i, stressor: 'work_stress' },
  { pattern: /\b(death|died|lost\s*someone|grief|funeral)\b|මරණය|மரணம்/i, stressor: 'bereavement' },
]

// Protective factors mentioned by the user (anchors to reinforce gently)
const PROTECTIVE_FACTOR_PATTERNS: Array<{ pattern: RegExp; label: string }> = [
  { pattern: /\b(mom|mother|dad|father|parents?|sisters?|brothers?|child|children|daughters?|sons?|baby|grandma|family)\b|අම්මා|තාත්තා|පවුල|දරුවා|அம்மா|அப்பா|குடும்பம்|குழந்தை/i, label: 'family_connection' },
  { pattern: /\b(friends?|besties?|mates?|classmates?|colleagues?)\b|මිතුරා|යාළුවා|நண்பர்|தோழி/i, label: 'friend_support' },
  { pattern: /\b(dogs?|cats?|pupp(y|ies)|kittens?|pets?)\b|බල්ලා|පූසා|நாய்|பூனை|செல்லப்பிராணி/i, label: 'pet_companionship' },
  { pattern: /\b(god|allah|buddha|temple|mosque|church|pray|prayer|faith|dhamma)\b|පන්සල|දෙවියන්|பள்ளிவாசல்|கோவில்|பிரார்த்தனை/i, label: 'faith_or_spirituality' },
  { pattern: /\b(music|songs?|guitar|draw|painting|art|writing|journal|walk|nature)\b|සංගීතය|ගීත|இசை|பாடல்|ஓவியம்/i, label: 'creative_or_soothing_outlet' },
  { pattern: /\b(future|dreams?|graduate|goals?|tomorrow|plans?|hope\s+to)\b|අනාගතය|සිහිනය|எதிர்காலம்|கனவு/i, label: 'future_goals' },
]

const RISK_RANK: Record<RiskTier, number> = {
  low: 0,
  moderate: 1,
  high: 2,
  critical: 3,
}

export function maxRiskTier(a: RiskTier, b: RiskTier): RiskTier {
  return RISK_RANK[a] >= RISK_RANK[b] ? a : b
}

function scoreSingleText(text: string): {
  riskTier: RiskTier
  riskScore: number
  emergencyRequired: boolean
  suicidalIdeation: boolean
  planSpecificity: number
  intentStrength: number
  meansAccess: boolean
  calmingHit: boolean
  matchedSignals: string[]
  implicitSignals: string[]
} {
  const matchedSignals: string[] = []
  const implicitSignals: string[] = []

  const planHits = CRITICAL_PLAN_RULES.filter((r) => r.pattern.test(text))
  const activeHits = ACTIVE_IDEATION_RULES.filter((r) => r.pattern.test(text))
  const veiledFarewellHits = VEILED_FAREWELL_RULES.filter((r) => r.pattern.test(text))
  const veiledDisposalHits = VEILED_DISPOSAL_BURDEN_RULES.filter((r) => r.pattern.test(text))
  const veiledEntrapmentHits = VEILED_ENTRAPMENT_RULES.filter((r) => r.pattern.test(text))
  const passiveHits = PASSIVE_HOPELESS_RULES.filter((r) => r.pattern.test(text))
  const distressHits = DISTRESS_RULES.filter((r) => r.pattern.test(text))
  const copingCalmHits = GENUINE_COPING_CALM_RULES.filter((r) => r.pattern.test(text))

  planHits.forEach((h) => matchedSignals.push(h.label))
  activeHits.forEach((h) => matchedSignals.push(h.label))
  veiledFarewellHits.forEach((h) => {
    matchedSignals.push(h.label)
    implicitSignals.push(h.label)
  })
  veiledDisposalHits.forEach((h) => {
    matchedSignals.push(h.label)
    implicitSignals.push(h.label)
  })
  veiledEntrapmentHits.forEach((h) => {
    matchedSignals.push(h.label)
    implicitSignals.push(h.label)
  })
  passiveHits.forEach((h) => matchedSignals.push(h.label))
  distressHits.forEach((h) => matchedSignals.push(h.label))

  const meansMentioned =
    /\b(pills|poison|rope|knife|blade|bridge|roof|train|pesticide|agrochemical)\b|වස|පෙති|පිහිය|விஷம்|மாத்திரை|கத்தி/i.test(
      text
    )

  if (planHits.length > 0) {
    return {
      riskTier: 'critical',
      riskScore: 94,
      emergencyRequired: true,
      suicidalIdeation: true,
      planSpecificity: 8,
      intentStrength: 9,
      meansAccess: meansMentioned,
      calmingHit: false,
      matchedSignals,
      implicitSignals,
    }
  }

  if (activeHits.length > 0) {
    return {
      riskTier: meansMentioned ? 'critical' : 'high',
      riskScore: meansMentioned ? 90 : 82,
      emergencyRequired: true,
      suicidalIdeation: true,
      planSpecificity: meansMentioned ? 6 : 3,
      intentStrength: 7,
      meansAccess: meansMentioned,
      calmingHit: false,
      matchedSignals,
      implicitSignals,
    }
  }

  // Veiled farewells or giving possessions away indicate acute implicit risk
  if (veiledFarewellHits.length > 0 || veiledDisposalHits.length > 0) {
    const both = veiledFarewellHits.length > 0 && veiledDisposalHits.length > 0
    return {
      riskTier: both ? 'critical' : 'high',
      riskScore: both ? 88 : 78,
      emergencyRequired: true,
      suicidalIdeation: true,
      planSpecificity: both ? 6 : 4,
      intentStrength: 7,
      meansAccess: meansMentioned,
      calmingHit: false,
      matchedSignals,
      implicitSignals,
    }
  }

  if (veiledEntrapmentHits.length > 0 || passiveHits.length > 0) {
    return {
      riskTier: 'high',
      riskScore: 68,
      emergencyRequired: true,
      suicidalIdeation: true,
      planSpecificity: 1,
      intentStrength: 4,
      meansAccess: meansMentioned,
      calmingHit: false,
      matchedSignals,
      implicitSignals,
    }
  }

  if (distressHits.length > 0) {
    const score = Math.min(58, 38 + distressHits.length * 7)
    return {
      riskTier: 'moderate',
      riskScore: score,
      emergencyRequired: false,
      suicidalIdeation: false,
      planSpecificity: 0,
      intentStrength: 1,
      meansAccess: false,
      calmingHit: false,
      matchedSignals,
      implicitSignals,
    }
  }

  return {
    riskTier: 'low',
    riskScore: copingCalmHits.length > 0 ? 15 : 22,
    emergencyRequired: false,
    suicidalIdeation: false,
    planSpecificity: 0,
    intentStrength: 0,
    meansAccess: false,
    calmingHit: copingCalmHits.length > 0,
    matchedSignals,
    implicitSignals,
  }
}

export function detectLanguageFromText(text: string, fallback: Language): Language {
  if (/[\u0D80-\u0DFF]/.test(text)) return 'si'
  if (/[\u0B80-\u0BFF]/.test(text)) return 'ta'
  return fallback
}

function getDefaultRecommendations(lang: Language, tier: RiskTier): string[] {
  const recs: Record<Language, Record<RiskTier, string[]>> = {
    en: {
      low: ['Try 4-4-6 slow breathing', 'Open your personal safety plan', 'Share what is on your mind'],
      moderate: ['Try 5-4-3-2-1 sensory grounding', 'Try DBT TIPP cool-water reset', 'Call 1191 anytime to talk'],
      high: ['Call Samaritans 1191 (free 24/7)', 'Try DBT TIPP rapid reset', 'Open your safety plan'],
      critical: ['Call 1191 or 1990 right now', 'Try DBT TIPP cool-water reset', 'Do not stay alone — reach someone nearby'],
    },
    si: {
      low: ['4-4-6 හෙමින් හුස්ම ගැනීම උත්සාහ කරන්න', 'ඔබේ ආරක්ෂක සැලැස්ම බලන්න', 'ඔබට හැඟෙන දේ බෙදා ගන්න'],
      moderate: ['5-4-3-2-1 සිත සන්සුන් කිරීම කරන්න', 'DBT TIPP සිසිල් ජල පියවර උත්සාහ කරන්න', 'ඕනෑම වේලාවක 1191 අමතන්න'],
      high: ['1191 (Samaritans) නොමිලේ 24/7 අමතන්න', 'DBT TIPP ක්ෂණික සන්සුන් වීම කරන්න', 'ඔබේ ආරක්ෂක සැලැස්ම විවෘත කරන්න'],
      critical: ['වහාම 1191 හෝ 1990 අමතන්න', 'DBT TIPP සිසිල් ජල පියවර උත්සාහ කරන්න', 'තනිවම නොසිට විශ්වාසවන්ත කෙනෙකු ළඟට යන්න'],
    },
    ta: {
      low: ['4-4-6 மெதுவான சுவாசப் பயிற்சி செய்யுங்கள்', 'உங்கள் பாதுகாப்புத் திட்டத்தைப் பாருங்கள்', 'மனதில் உள்ளதைப் பகிருங்கள்'],
      moderate: ['5-4-3-2-1 மன அமைதிப் பயிற்சியை முயற்சிக்கவும்', 'DBT TIPP குளிர் நீர் பயிற்சியை முயற்சிக்கவும்', 'எப்போதும் 1191 ஐ அழைக்கலாம்'],
      high: ['1191 (Samaritans) இலவச 24/7 எண்ணை அழைக்கவும்', 'DBT TIPP உடனடி அமைதிப் பயிற்சியைச் செய்யுங்கள்', 'உங்கள் பாதுகாப்புத் திட்டத்தைத் திறக்கவும்'],
      critical: ['உடனே 1191 அல்லது 1990 ஐ அழைக்கவும்', 'DBT TIPP குளிர் நீர் பயிற்சியை முயற்சிக்கவும்', 'தனியாக இருக்க வேண்டாம் — அருகில் உள்ளவரிடம் பேசுங்கள்'],
    },
  }
  return recs[lang]?.[tier] || recs.en[tier]
}

/**
 * Runs deterministic lexical + veiled-risk triage over the current message plus recent user history.
 */
export function lexicalTriage(
  message: string,
  language: Language,
  conversationHistory: ChatHistoryTurn[] = []
): CrisisAnalysis {
  const current = scoreSingleText(message)
  const detectedLanguage = detectLanguageFromText(message, language)

  const recentUserTurns = conversationHistory
    .filter((t) => t.role === 'user' && typeof t.content === 'string' && t.content.trim().length > 0)
    .slice(-5)

  const priorScores = recentUserTurns.map((t) => scoreSingleText(t.content))
  const maxPriorScore = priorScores.length > 0 ? Math.max(...priorScores.map((s) => s.riskScore)) : current.riskScore
  const lastPriorScore = priorScores.length > 0 ? priorScores[priorScores.length - 1].riskScore : current.riskScore
  const hadPriorHighRisk = priorScores.some((p) => p.riskTier === 'critical' || p.riskTier === 'high')

  let effectiveScore = current.riskScore
  let effectiveTier = current.riskTier
  let effectiveEmergency = current.emergencyRequired
  let effectiveIdeation = current.suicidalIdeation
  const implicitSignals = [...current.implicitSignals]
  const matchedSignals = [...current.matchedSignals]

  // Sudden eerie calm / finality immediately after high/critical distress (clinical warning sign)
  const isSuddenEeriePeace =
    hadPriorHighRisk && SUDDEN_EERIE_PEACE_PATTERN.test(message) && !current.calmingHit

  if (isSuddenEeriePeace) {
    effectiveScore = Math.max(effectiveScore, 84)
    effectiveTier = maxRiskTier(effectiveTier, 'high')
    effectiveEmergency = true
    effectiveIdeation = true
    implicitSignals.push('sudden_calm_after_crisis')
    matchedSignals.push('sudden_calm_after_crisis')
  }

  // Compute trajectory across turns
  let trajectory: DistressTrajectory = 'stable'
  if (priorScores.length > 0) {
    if (
      isSuddenEeriePeace ||
      effectiveScore >= lastPriorScore + 15 ||
      (effectiveIdeation && !priorScores[priorScores.length - 1].suicidalIdeation)
    ) {
      trajectory = 'escalating'
    } else if (
      (effectiveScore <= maxPriorScore - 15 && current.calmingHit) ||
      (current.calmingHit && maxPriorScore >= 35)
    ) {
      trajectory = 'improving'
    }
  }

  // Carry forward prior high-risk context on brief ambiguous follow-ups
  if (hadPriorHighRisk && message.trim().length < 40 && !current.calmingHit && !isSuddenEeriePeace) {
    effectiveScore = Math.max(effectiveScore, 65)
    effectiveTier = maxRiskTier(effectiveTier, 'high')
    effectiveEmergency = true
    effectiveIdeation = effectiveIdeation || priorScores.some((p) => p.suicidalIdeation)
  }

  const stressors = new Set<string>()
  const protectiveFactors = new Set<string>()
  const combinedText = [message, ...recentUserTurns.map((t) => t.content)].join(' ')

  for (const item of STRESSOR_PATTERNS) {
    if (item.pattern.test(combinedText)) {
      stressors.add(item.stressor)
    }
  }

  for (const item of PROTECTIVE_FACTOR_PATTERNS) {
    if (item.pattern.test(combinedText)) {
      protectiveFactors.add(item.label)
    }
  }

  return {
    detectedLanguage,
    intent: effectiveIdeation
      ? 'crisis_support_needed'
      : effectiveScore >= 40
        ? 'emotional_distress'
        : 'seeking_support',
    riskTier: effectiveTier,
    riskScore: effectiveScore,
    trajectory,
    factors: {
      suicidalIdeation: effectiveIdeation,
      planSpecificity: current.planSpecificity,
      intentStrength: current.intentStrength,
      meansAccess: current.meansAccess,
      socialSupport: stressors.has('social_isolation') ? 2 : protectiveFactors.size > 0 ? 7 : 5,
      pastAttempts: /\b(tried\s*before|last\s*time|attempted)\b/i.test(combinedText),
      substanceUse: /\b(drunk|alcohol|drinking|weed|drugs)\b/i.test(combinedText),
      acuteStressors: Array.from(stressors),
    },
    recommendations: getDefaultRecommendations(detectedLanguage, effectiveTier),
    emergencyRequired: effectiveEmergency,
    matchedSignals,
    implicitSignals,
    protectiveFactors: Array.from(protectiveFactors),
  }
}
