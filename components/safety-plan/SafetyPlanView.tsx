'use client'

import { useEffect, useRef, useState } from 'react'
import { gsap } from 'gsap'
import Link from 'next/link'
import {
  ArrowLeft,
  CheckCircle2,
  Download,
  Heart,
  MapPin,
  MessageCircle,
  Phone,
  Plus,
  Printer,
  ShieldCheck,
  Trash2,
  UserPlus,
  Wind,
} from 'lucide-react'
import { useLanguage } from '@/components/crisis/LanguageProvider'
import CrisisToolbar from '@/components/crisis/CrisisToolbar'
import CallReassuranceAccordion from '@/components/crisis/CallReassuranceAccordion'
import { getLocalizedSafetyResources } from '@/data/resources'
import { formatPhoneNumber } from '@/lib/utils'
import { Language } from '@/types'

interface TrustedContactItem {
  id: string
  name: string
  relationship: string
  phone: string
  consentGiven: boolean
}

interface StoredSafetyPlan {
  warningSigns: string[]
  copingStrategies: string[]
  socialPlaces: string[]
  trustedContacts: TrustedContactItem[]
  safeEnvironment: string
  reasonsToLive: string[]
  updatedAt: string
}

const STORAGE_KEY = '24x_safety_plan_v1'

const STARTER_SUGGESTIONS: Record<
  Language,
  { warning: string[]; coping: string[]; places: string[] }
> = {
  en: {
    warning: ['Feeling trapped or overwhelmed', 'Withdrawing from family/friends', 'Unable to sleep'],
    coping: ['4-4-6 paced breathing', 'Drink cool water & step outside', 'Listen to calm music'],
    places: ['Sitting with a family member', 'A quiet temple / mosque / church / park', 'Calling a close friend'],
  },
  si: {
    warning: ['හිතට තද බරක් හෝ අසරණ බවක් දැනීම', 'පවුලෙන් සහ මිතුරන්ගෙන් ඈත් වීම', 'නින්ද නොයෑම'],
    coping: ['4-4-6 හෙමින් හුස්ම ගැනීම', 'සිසිල් ජලය පානය කර පිටතට යාම', 'සන්සුන් සංගීතයකට සවන් දීම'],
    places: ['පවුලේ කෙනෙකු ළඟින් සිටීම', 'නිහඬ පන්සලක්, පල්ලියක් හෝ උද්‍යානයක්', 'හිතවත් මිතුරෙකුට ඇමතීම'],
  },
  ta: {
    warning: ['மனம் மிகவும் பாரமாகவோ உதவியற்றதாகவோ உணர்தல்', 'குடும்பம்/நண்பர்களிடமிருந்து விலகுதல்', 'தூக்கம் வராமல் தவித்தல்'],
    coping: ['4-4-6 மெதுவான சுவாசப் பயிற்சி', 'குளிர்ந்த தண்ணீர் குடித்து வெளியே சிறிது நடத்தல்', 'அமைதியான இசை கேட்டல்'],
    places: ['குடும்பத்தினருடன் அமைதியாக இருத்தல்', 'அமைதியான கோவில், பள்ளிவாசல், தேவாலயம் அல்லது பூங்கா', 'நெருங்கிய நண்பரை அழைத்தல்'],
  },
}

const EMPTY_PLAN: StoredSafetyPlan = {
  warningSigns: [],
  copingStrategies: [],
  socialPlaces: [],
  trustedContacts: [],
  safeEnvironment: '',
  reasonsToLive: [],
  updatedAt: '',
}

export default function SafetyPlanView() {
  const { language, t } = useLanguage()
  const planIconRef = useRef<HTMLDivElement>(null)
  const [plan, setPlan] = useState<StoredSafetyPlan>(EMPTY_PLAN)
  const [hydrated, setHydrated] = useState(false)
  const [calmOpen, setCalmOpen] = useState(false)

  // Draft inputs for list sections
  const [warningInput, setWarningInput] = useState('')
  const [copingInput, setCopingInput] = useState('')
  const [placeInput, setPlaceInput] = useState('')
  const [reasonInput, setReasonInput] = useState('')

  // Trusted contact form
  const [showContactForm, setShowContactForm] = useState(false)
  const [contactName, setContactName] = useState('')
  const [contactRelation, setContactRelation] = useState('')
  const [contactPhone, setContactPhone] = useState('')
  const [contactConsent, setContactConsent] = useState(true)
  const [contactError, setContactError] = useState('')

  useEffect(() => {
    try {
      const saved = window.localStorage.getItem(STORAGE_KEY)
      if (saved) {
        const parsed = JSON.parse(saved) as Partial<StoredSafetyPlan>
        setPlan({
          warningSigns: Array.isArray(parsed.warningSigns) ? parsed.warningSigns : [],
          copingStrategies: Array.isArray(parsed.copingStrategies) ? parsed.copingStrategies : [],
          socialPlaces: Array.isArray(parsed.socialPlaces) ? parsed.socialPlaces : [],
          trustedContacts: Array.isArray(parsed.trustedContacts) ? parsed.trustedContacts : [],
          safeEnvironment: typeof parsed.safeEnvironment === 'string' ? parsed.safeEnvironment : '',
          reasonsToLive: Array.isArray(parsed.reasonsToLive) ? parsed.reasonsToLive : [],
          updatedAt: typeof parsed.updatedAt === 'string' ? parsed.updatedAt : '',
        })
      }
    } catch {
      // Ignore corrupt storage
    } finally {
      setHydrated(true)
    }
  }, [])

  useEffect(() => {
    if (!hydrated) return
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(plan))
    } catch {
      // Ignore storage quota errors
    }
  }, [plan, hydrated])

  useEffect(() => {
    const icon = planIconRef.current
    if (!icon) return
    const motion = gsap.matchMedia()
    motion.add('(prefers-reduced-motion: no-preference)', () => {
      gsap.from(icon, { scale: 0.86, duration: 0.4, ease: 'power2.out', clearProps: 'transform' })
    })
    return () => motion.revert()
  }, [])

  const localizedResources = getLocalizedSafetyResources(language)
  const starters = STARTER_SUGGESTIONS[language] || STARTER_SUGGESTIONS.en

  const addListItem = (
    field: 'warningSigns' | 'copingStrategies' | 'socialPlaces' | 'reasonsToLive',
    value: string,
    clear?: () => void
  ) => {
    const trimmed = value.trim()
    if (!trimmed) return
    setPlan((prev) => {
      if (prev[field].includes(trimmed)) return prev
      return {
        ...prev,
        [field]: [...prev[field], trimmed],
        updatedAt: new Date().toISOString(),
      }
    })
    clear?.()
  }

  const removeListItem = (
    field: 'warningSigns' | 'copingStrategies' | 'socialPlaces' | 'reasonsToLive',
    index: number
  ) => {
    setPlan((prev) => ({
      ...prev,
      [field]: prev[field].filter((_, i) => i !== index),
      updatedAt: new Date().toISOString(),
    }))
  }

  const handleAddContact = async (e: React.FormEvent) => {
    e.preventDefault()
    setContactError('')

    const name = contactName.trim()
    const relationship = contactRelation.trim()
    const phone = contactPhone.trim()

    if (!name || !relationship || phone.length < 3) {
      setContactError('Please enter a name, relationship, and valid phone number.')
      return
    }

    const newContact: TrustedContactItem = {
      id: `${Date.now()}`,
      name,
      relationship,
      phone,
      consentGiven: contactConsent,
    }

    // Also notify backend /api/contacts with validated fields (best-effort)
    try {
      const res = await fetch('/api/contacts', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name,
          relationship,
          phone,
          consentGiven: contactConsent,
        }),
      })
      if (res.ok) {
        const saved = await res.json()
        if (saved?.id) newContact.id = saved.id
      }
    } catch {
      // Local persistence still succeeds offline
    }

    setPlan((prev) => ({
      ...prev,
      trustedContacts: [...prev.trustedContacts, newContact],
      updatedAt: new Date().toISOString(),
    }))

    setContactName('')
    setContactRelation('')
    setContactPhone('')
    setShowContactForm(false)
  }

  const handleRemoveContact = async (id: string) => {
    setPlan((prev) => ({
      ...prev,
      trustedContacts: prev.trustedContacts.filter((c) => c.id !== id),
      updatedAt: new Date().toISOString(),
    }))
    try {
      await fetch(`/api/contacts?id=${encodeURIComponent(id)}`, { method: 'DELETE' })
    } catch {
      // Ignore
    }
  }

  const handleDownloadSummary = () => {
    const lines = [
      `EmoCare 24X — ${t.safety_plan_title}`,
      `====================================`,
      '',
      `${t.warning_signs}:`,
      ...(plan.warningSigns.length ? plan.warningSigns.map((s) => `  - ${s}`) : ['  (none added yet)']),
      '',
      `${t.coping_strategies}:`,
      ...(plan.copingStrategies.length ? plan.copingStrategies.map((s) => `  - ${s}`) : ['  (none added yet)']),
      '',
      `${t.social_contacts}:`,
      ...(plan.socialPlaces.length ? plan.socialPlaces.map((s) => `  - ${s}`) : ['  (none added yet)']),
      '',
      `${t.trusted_people_step}:`,
      ...(plan.trustedContacts.length
        ? plan.trustedContacts.map((c) => `  - ${c.name} (${c.relationship}): ${c.phone}`)
        : ['  (none added yet)']),
      '',
      `${t.safe_environment_label}:`,
      `  ${plan.safeEnvironment || '(none added yet)'}`,
      '',
      `${t.reasons_to_live}:`,
      ...(plan.reasonsToLive.length ? plan.reasonsToLive.map((s) => `  - ${s}`) : ['  (none added yet)']),
      '',
      `${t.emergency_numbers}:`,
      ...localizedResources.hotlines.map((h) => `  - ${h.name}: ${h.number} (${h.availability})`),
      ...localizedResources.emergencyServices.map((e) => `  - ${e.name}: ${e.number}`),
    ]

    const blob = new Blob([lines.join('\n')], { type: 'text/plain;charset=utf-8' })
    const url = URL.createObjectURL(blob)
    const link = document.createElement('a')
    link.href = url
    link.download = '24x-safety-plan.txt'
    link.click()
    URL.revokeObjectURL(url)
  }

  return (
    <div className="max-w-3xl mx-auto space-y-6 pb-12">
      {/* Top Navigation & Actions */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <Link
            href="/"
            aria-label={t.back_home}
            className="inline-flex items-center gap-1.5 rounded-full bg-surface border border-border px-3 py-1.5 text-xs font-medium text-ink hover:bg-mist transition-colors"
          >
            <ArrowLeft size={14} aria-hidden="true" />
            <span>{t.back_home}</span>
          </Link>
          <Link
            href="/chat"
            className="inline-flex items-center gap-1.5 rounded-full bg-mist px-3 py-1.5 text-xs font-medium text-deep-teal hover:bg-teal hover:text-teal-foreground transition-colors"
          >
            <MessageCircle size={14} aria-hidden="true" />
            <span>{t.channel_chat}</span>
          </Link>
        </div>

        <CrisisToolbar
          compact
          externalCalmOpen={calmOpen}
          onExternalCalmOpenChange={setCalmOpen}
        />
      </div>

      {/* Header Card */}
      <header className="card support-panel bg-mist/60 space-y-4 sm:p-8">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div className="space-y-1">
            <div ref={planIconRef} className="mb-2 inline-flex items-center gap-2 rounded-full bg-surface px-3 py-1.5 text-deep-teal font-semibold text-xs">
              <ShieldCheck size={16} aria-hidden="true" />
              <span>Stanley-Brown Safety Plan</span>
            </div>
            <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-ink">{t.safety_plan_title}</h1>
            <p className="text-sm text-muted leading-relaxed">{t.safety_plan_subtitle}</p>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={handleDownloadSummary}
              className="inline-flex items-center gap-1.5 rounded-full border border-border bg-sand hover:bg-mist px-3.5 py-2 text-xs font-semibold text-ink transition-colors"
            >
              <Download size={14} aria-hidden="true" />
              <span>{t.download_plan}</span>
            </button>
            <button
              type="button"
              onClick={() => window.print()}
              className="inline-flex items-center gap-1.5 rounded-full border border-border bg-sand hover:bg-mist px-3.5 py-2 text-xs font-semibold text-ink transition-colors print:hidden"
            >
              <Printer size={14} aria-hidden="true" />
              <span>{t.print_plan}</span>
            </button>
          </div>
        </div>

        {hydrated && (
          <p className="inline-flex items-center gap-1.5 text-xs text-deep-teal bg-mist/70 px-3 py-1 rounded-full">
            <CheckCircle2 size={13} aria-hidden="true" />
            <span>{t.saved_locally}</span>
          </p>
        )}
      </header>

      {/* EmoCare 24X bridge notice */}
      <p className="text-xs text-muted bg-surface/80 border border-border rounded-xl px-4 py-2.5 text-center leading-relaxed">
        {t.disclaimer}
      </p>

      {/* Step 1: Warning Signs */}
      <PlanListSection
        title={t.warning_signs}
        hint={t.warning_signs_hint}
        items={plan.warningSigns}
        suggestions={starters.warning}
        inputValue={warningInput}
        onInputChange={setWarningInput}
        onAdd={(val) => addListItem('warningSigns', val, () => setWarningInput(''))}
        onRemove={(idx) => removeListItem('warningSigns', idx)}
        addLabel={t.add_item}
        inputId="warning-signs-input"
      />

      {/* Step 2: Internal Coping Strategies + Calm Now shortcut */}
      <section className="card space-y-3">
        <div className="flex flex-wrap items-start justify-between gap-2">
          <div>
            <h2 className="text-base font-bold text-ink">{t.coping_strategies}</h2>
            <p className="text-xs text-muted mt-0.5">{t.coping_strategies_hint}</p>
          </div>
          <button
            type="button"
            onClick={() => setCalmOpen(true)}
            className="inline-flex items-center gap-1.5 rounded-full bg-mist hover:bg-teal hover:text-teal-foreground text-deep-teal px-3 py-1.5 text-xs font-semibold transition-colors"
          >
            <Wind size={14} aria-hidden="true" />
            <span>{t.calm_now}</span>
          </button>
        </div>

        <PlanListBody
          items={plan.copingStrategies}
          suggestions={starters.coping}
          inputValue={copingInput}
          onInputChange={setCopingInput}
          onAdd={(val) => addListItem('copingStrategies', val, () => setCopingInput(''))}
          onRemove={(idx) => removeListItem('copingStrategies', idx)}
          addLabel={t.add_item}
          inputId="coping-input"
          label={t.coping_strategies}
        />
      </section>

      {/* Step 3: People & Places */}
      <PlanListSection
        title={t.social_contacts}
        hint={t.social_contacts_hint}
        items={plan.socialPlaces}
        suggestions={starters.places}
        inputValue={placeInput}
        onInputChange={setPlaceInput}
        onAdd={(val) => addListItem('socialPlaces', val, () => setPlaceInput(''))}
        onRemove={(idx) => removeListItem('socialPlaces', idx)}
        addLabel={t.add_item}
        inputId="social-places-input"
      />

      {/* Step 4: Trusted Contacts */}
      <section className="card space-y-4">
        <div className="flex flex-wrap items-start justify-between gap-2">
          <div>
            <h2 className="text-base font-bold text-ink">{t.trusted_people_step}</h2>
            <p className="text-xs text-muted mt-0.5">{t.trusted_people_hint}</p>
          </div>
          <button
            type="button"
            onClick={() => setShowContactForm((s) => !s)}
            className="inline-flex items-center gap-1.5 rounded-full bg-teal hover:bg-deep-teal text-teal-foreground px-3.5 py-1.5 text-xs font-semibold transition-colors"
          >
            <UserPlus size={14} aria-hidden="true" />
            <span>{t.add_contact}</span>
          </button>
        </div>

        {showContactForm && (
          <form onSubmit={handleAddContact} className="rounded-xl bg-sand border border-border p-4 space-y-3">
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div>
                <label htmlFor="contact-name" className="block text-xs font-medium text-ink mb-1">
                  {t.contact_name}
                </label>
                <input
                  id="contact-name"
                  type="text"
                  required
                  value={contactName}
                  onChange={(e) => setContactName(e.target.value)}
                  className="w-full rounded-lg border border-border bg-surface px-3 py-2 text-sm text-ink"
                />
              </div>
              <div>
                <label htmlFor="contact-rel" className="block text-xs font-medium text-ink mb-1">
                  {t.relationship}
                </label>
                <input
                  id="contact-rel"
                  type="text"
                  required
                  value={contactRelation}
                  onChange={(e) => setContactRelation(e.target.value)}
                  className="w-full rounded-lg border border-border bg-surface px-3 py-2 text-sm text-ink"
                />
              </div>
              <div>
                <label htmlFor="contact-phone" className="block text-xs font-medium text-ink mb-1">
                  {t.phone_number}
                </label>
                <input
                  id="contact-phone"
                  type="tel"
                  required
                  value={contactPhone}
                  onChange={(e) => setContactPhone(e.target.value)}
                  placeholder="077 123 4567"
                  className="w-full rounded-lg border border-border bg-surface px-3 py-2 text-sm text-ink"
                />
              </div>
            </div>

            <label className="flex items-start gap-2 text-xs text-muted cursor-pointer">
              <input
                type="checkbox"
                checked={contactConsent}
                onChange={(e) => setContactConsent(e.target.checked)}
                className="mt-0.5 accent-teal"
              />
              <span>{t.consent_prompt}</span>
            </label>

            {contactError && <p className="text-xs text-risk-critical">{contactError}</p>}

            <div className="flex items-center gap-2">
              <button
                type="submit"
                className="rounded-full bg-teal hover:bg-deep-teal text-teal-foreground px-4 py-2 text-xs font-semibold transition-colors"
              >
                {t.save_contact}
              </button>
              <button
                type="button"
                onClick={() => setShowContactForm(false)}
                className="rounded-full border border-border bg-surface px-4 py-2 text-xs font-medium text-ink hover:bg-mist transition-colors"
              >
                {t.cancel}
              </button>
            </div>
          </form>
        )}

        {plan.trustedContacts.length > 0 && (
          <ul className="space-y-2">
            {plan.trustedContacts.map((c) => (
              <li
                key={c.id}
                className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-border bg-sand/70 px-3.5 py-2.5"
              >
                <div>
                  <p className="text-sm font-semibold text-ink">{c.name}</p>
                  <p className="text-xs text-muted">
                    {c.relationship} · {formatPhoneNumber(c.phone)}
                  </p>
                </div>
                <div className="flex items-center gap-2">
                  <a
                    href={`tel:${c.phone.replace(/[^\d+]/g, '')}`}
                    className="inline-flex items-center gap-1 rounded-full bg-teal hover:bg-deep-teal text-teal-foreground px-3 py-1.5 text-xs font-semibold transition-colors"
                  >
                    <Phone size={12} aria-hidden="true" />
                    <span>Call</span>
                  </a>
                  <button
                    type="button"
                    onClick={() => handleRemoveContact(c.id)}
                    aria-label={`Remove ${c.name}`}
                    className="rounded-full p-1.5 text-muted hover:text-risk-critical transition-colors"
                  >
                    <Trash2 size={14} aria-hidden="true" />
                  </button>
                </div>
              </li>
            ))}
          </ul>
        )}
      </section>

      {/* Step 5: Sri Lankan 24/7 Helplines, Emergency Numbers & Hospitals */}
      <section id="professional-help" className="card space-y-4">
        <div>
          <h2 className="text-base font-bold text-ink">{t.professional_help}</h2>
          <p className="text-xs text-muted mt-0.5">{t.crisis_escalation}</p>
        </div>

        <CallReassuranceAccordion />

        {/* Crisis Hotlines */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          {localizedResources.hotlines.map((hotline) => (
            <div
              key={hotline.id}
              className="rounded-xl border border-teal/40 bg-mist/60 p-3.5 flex flex-col justify-between gap-2.5"
            >
              <div>
                <div className="flex items-center justify-between gap-2">
                  <h3 className="text-sm font-bold text-ink">{hotline.name}</h3>
                  <span className="text-[11px] font-semibold px-2 py-0.5 rounded-full bg-surface text-deep-teal border border-border">
                    {hotline.availability}
                  </span>
                </div>
                <p className="text-xs text-muted mt-1 leading-relaxed">{hotline.description}</p>
              </div>
              <a
                href={`tel:${hotline.number}`}
                className="inline-flex items-center justify-center gap-1.5 rounded-full bg-teal hover:bg-deep-teal text-teal-foreground px-4 py-2 text-xs font-semibold transition-colors"
              >
                <Phone size={13} aria-hidden="true" />
                <span>{hotline.number}</span>
              </a>
            </div>
          ))}
        </div>

        {/* National Emergency Numbers */}
        <div>
          <h3 className="text-xs font-semibold uppercase tracking-wide text-muted mb-2">
            {t.emergency_numbers}
          </h3>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
            {localizedResources.emergencyServices.map((svc) => (
              <a
                key={svc.id}
                href={`tel:${svc.number}`}
                className="rounded-xl border border-border bg-sand hover:border-teal p-2.5 text-center transition-colors"
              >
                <p className="text-base font-bold text-deep-teal">{svc.number}</p>
                <p className="text-[11px] font-medium text-ink mt-0.5">{svc.name}</p>
              </a>
            ))}
          </div>
        </div>

        {/* Regional Psychiatric & Emergency Hospitals */}
        <div className="space-y-2 pt-1">
          {localizedResources.hospitals.map((hospital) => (
            <div
              key={hospital.id}
              className="rounded-xl border border-border bg-sand/60 p-3 flex flex-wrap items-start justify-between gap-2"
            >
              <div className="space-y-0.5">
                <p className="text-sm font-semibold text-ink">{hospital.name}</p>
                <p className="text-xs text-muted flex items-center gap-1">
                  <MapPin size={12} aria-hidden="true" />
                  <span>{hospital.address}</span>
                </p>
                <p className="text-xs text-muted">{hospital.notes}</p>
              </div>
              {hospital.phone && (
                <a
                  href={`tel:${hospital.phone.replace(/[^\d+]/g, '')}`}
                  className="inline-flex items-center gap-1 rounded-full bg-surface border border-border hover:border-teal px-3 py-1.5 text-xs font-medium text-ink transition-colors"
                >
                  <Phone size={12} aria-hidden="true" />
                  <span>{hospital.phone}</span>
                </a>
              )}
            </div>
          ))}
        </div>
      </section>

      {/* Step 6: Making Environment Safe & Reasons to Live */}
      <section className="card space-y-4">
        <h2 className="text-base font-bold text-ink">{t.safe_environment_step}</h2>

        <div>
          <label
            htmlFor="safe-environment-input"
            className="block text-xs font-medium text-muted mb-1.5"
          >
            {t.safe_environment_label}
          </label>
          <textarea
            id="safe-environment-input"
            rows={2}
            value={plan.safeEnvironment}
            onChange={(e) =>
              setPlan((prev) => ({
                ...prev,
                safeEnvironment: e.target.value,
                updatedAt: new Date().toISOString(),
              }))
            }
            placeholder="e.g., Ask someone I trust to hold onto anything I could use to hurt myself, stay in a shared room..."
            className="w-full rounded-xl border border-border bg-sand px-3.5 py-2.5 text-sm text-ink placeholder:text-muted"
          />
        </div>

        <div className="pt-2 border-t border-border space-y-2.5">
          <div className="flex items-center gap-1.5">
            <Heart size={15} className="text-risk-critical" aria-hidden="true" />
            <h3 className="text-sm font-semibold text-ink">{t.reasons_to_live}</h3>
          </div>
          <PlanListBody
            items={plan.reasonsToLive}
            suggestions={[]}
            inputValue={reasonInput}
            onInputChange={setReasonInput}
            onAdd={(val) => addListItem('reasonsToLive', val, () => setReasonInput(''))}
            onRemove={(idx) => removeListItem('reasonsToLive', idx)}
            addLabel={t.add_item}
            inputId="reasons-input"
            label={t.reasons_to_live}
          />
        </div>
      </section>
    </div>
  )
}

interface PlanListSectionProps {
  title: string
  hint: string
  items: string[]
  suggestions: string[]
  inputValue: string
  onInputChange: (value: string) => void
  onAdd: (value: string) => void
  onRemove: (index: number) => void
  addLabel: string
  inputId: string
}

function PlanListSection({
  title,
  hint,
  items,
  suggestions,
  inputValue,
  onInputChange,
  onAdd,
  onRemove,
  addLabel,
  inputId,
}: PlanListSectionProps) {
  return (
    <section className="card space-y-3">
      <div>
        <h2 className="text-base font-bold text-ink">{title}</h2>
        <p className="text-xs text-muted mt-0.5">{hint}</p>
      </div>
      <PlanListBody
        items={items}
        suggestions={suggestions}
        inputValue={inputValue}
        onInputChange={onInputChange}
        onAdd={onAdd}
        onRemove={onRemove}
        addLabel={addLabel}
        inputId={inputId}
        label={title}
      />
    </section>
  )
}

function PlanListBody({
  items,
  suggestions,
  inputValue,
  onInputChange,
  onAdd,
  onRemove,
  addLabel,
  inputId,
  label,
}: {
  items: string[]
  suggestions: string[]
  inputValue: string
  onInputChange: (value: string) => void
  onAdd: (value: string) => void
  onRemove: (index: number) => void
  addLabel: string
  inputId: string
  label: string
}) {
  return (
    <div className="space-y-3">
      <form
        onSubmit={(e) => {
          e.preventDefault()
          onAdd(inputValue)
        }}
        className="flex gap-2"
      >
        <label htmlFor={inputId} className="sr-only">
          {label}
        </label>
        <input
          id={inputId}
          type="text"
          value={inputValue}
          onChange={(e) => onInputChange(e.target.value)}
          placeholder="..."
          className="flex-1 rounded-full border border-border bg-sand px-4 py-2 text-sm text-ink placeholder:text-muted"
        />
        <button
          type="submit"
          disabled={!inputValue.trim()}
          className="inline-flex items-center gap-1 rounded-full bg-teal hover:bg-deep-teal disabled:opacity-40 text-teal-foreground px-4 py-2 text-xs font-semibold transition-colors"
        >
          <Plus size={14} aria-hidden="true" />
          <span>{addLabel}</span>
        </button>
      </form>

      {suggestions.length > 0 && (
        <div className="flex flex-wrap gap-1.5">
          {suggestions
            .filter((s) => !items.includes(s))
            .map((s) => (
              <button
                key={s}
                type="button"
                onClick={() => onAdd(s)}
                className="rounded-full border border-border bg-sand/70 hover:border-teal hover:bg-mist px-3 py-1 text-xs text-muted hover:text-ink transition-colors"
              >
                + {s}
              </button>
            ))}
        </div>
      )}

      {items.length > 0 && (
        <ul className="space-y-1.5">
          {items.map((item, idx) => (
            <li
              key={`${item}-${idx}`}
              className="plan-list-item flex items-center justify-between gap-2 rounded-xl border border-border bg-sand/50 px-3.5 py-2 text-sm text-ink"
            >
              <span>{item}</span>
              <button
                type="button"
                onClick={() => onRemove(idx)}
                aria-label={`Remove ${item}`}
                className="rounded-full p-1 text-muted hover:text-risk-critical transition-colors shrink-0"
              >
                <Trash2 size={14} aria-hidden="true" />
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  )
}
