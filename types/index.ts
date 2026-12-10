/**
 * Core TypeScript types for the EmoCare 24X Suicide Prevention System
 */

// Language support
export type Language = 'en' | 'si' | 'ta'

// Risk tiers
export type RiskTier = 'low' | 'moderate' | 'high' | 'critical'

// Distress trajectory across multi-turn conversation
export type DistressTrajectory = 'improving' | 'stable' | 'escalating'

// Non-identifying client-side voice pacing cue
export type VoiceProsodyCue = 'steady' | 'rapid_agitated' | 'slow_fatigued' | 'hesitant_paused'

// Conversation states
export type ConversationState =
  | 'greeting'
  | 'assessment'
  | 'riskEvaluation'
  | 'safetyPlanning'
  | 'resourceMatching'
  | 'escalation'
  | 'followUp'
  | 'closed'

// Message types
export interface Message {
  id: string
  role: 'user' | 'assistant' | 'system'
  content: string
  timestamp: Date
  language: Language
}

export interface ChatHistoryTurn {
  role: 'user' | 'assistant' | 'system'
  content: string
}

// Conversation session
export interface ConversationSession {
  id: string
  userId?: string
  riskTier: RiskTier
  messages: Message[]
  state: ConversationState
  createdAt: Date
  lastUpdated: Date
  safetyPlanGenerated?: boolean
  contactedTrustedPerson?: boolean
}

// Crisis analysis results
export interface CrisisAnalysis {
  detectedLanguage: Language
  intent: string
  riskTier: RiskTier
  riskScore: number // 0-100
  trajectory?: DistressTrajectory
  factors: RiskFactors
  recommendations: string[]
  emergencyRequired: boolean
  matchedSignals?: string[]
  implicitSignals?: string[]
  protectiveFactors?: string[]
}

export interface RiskFactors {
  suicidalIdeation: boolean
  planSpecificity: number // 0-10 scale
  intentStrength: number // 0-10 scale
  meansAccess: boolean
  socialSupport: number // 0-10 scale
  pastAttempts: boolean
  substanceUse: boolean
  acuteStressors: string[]
}

// RAG resource types
export interface ResourceDoc {
  id: string
  type: 'hotline' | 'hospital' | 'psychologist' | 'cultural-framework' | 'faith-based'
  language: Language
  category: string
  content: string
  embedding?: number[]
  meta: {
    region?: string
    tags: string[]
    contact?: string
    address?: string
    hours?: string
    emergency?: boolean
    accessibleForDisabled?: boolean
    affordable?: boolean
  }
}

export interface RetrievedContext {
  resources: ResourceDoc[]
  culturalFramework?: string
  emotionalnote?: string
}

// RAG queries
export interface RAGQuery {
  query: string
  lang: Language
  context?: {
    riskTier: RiskTier
    conversationState: ConversationState
  }
}

// Safety plan
export interface SafetyPlan {
  id: string
  sessionId: string
  generatedAt: Date
  personalizedWarningSigns: string[]
  copingStrategies: string[]
  socialContacts: string[]
  professionalHelp: ResourceDoc[]
  safeEnvironment: string
  reasonsToLive: string[]
  emergencyNumbers: ResourceDoc[]
}

// Trusted contacts
export interface TrustedContact {
  id: string
  userId?: string
  name: string
  relationship: string
  phone: string
  email?: string
  createdAt: Date
  consentGiven: boolean
  consentTimestamp: Date
  isActive: boolean
}

// Contact notification
export interface ContactNotification {
  id: string
  sessionId: string
  contactId: string
  sentAt: Date
  status: 'sent' | 'failed' | 'pending'
  message: string
  channel: 'sms' | 'whatsapp' | 'call'
}

// AI model outputs
export interface GeminiResponse {
  response: string
  detectedLanguage: Language
  riskAssessment?: CrisisAnalysis
  retrievedContext?: RetrievedContext
  timestamp: Date
}
