'use client'

import { useEffect, useId, useRef, useState } from 'react'
import { Wind, Hand, Sparkles, Play, Pause, RotateCcw, Check, X, Droplets } from 'lucide-react'
import { useLanguage } from '@/components/crisis/LanguageProvider'
import { Language } from '@/types'
import { cn } from '@/lib/utils'

export type CalmTab = 'breathing' | 'grounding' | 'tipp'

interface CalmNowModalProps {
  open: boolean
  onClose: () => void
  initialTab?: CalmTab
}

type BreathPhase = 'idle' | 'inhale' | 'hold' | 'exhale'

const PHASE_DURATIONS: Record<Exclude<BreathPhase, 'idle'>, number> = {
  inhale: 4,
  hold: 4,
  exhale: 6,
}

const GROUNDING_STEPS: Record<Language, Array<{ count: number; prompt: string }>> = {
  en: [
    { count: 5, prompt: '5 things you can see around you right now' },
    { count: 4, prompt: '4 things you can physically touch or feel (chair, clothes, floor)' },
    { count: 3, prompt: '3 gentle sounds you can hear nearby or far away' },
    { count: 2, prompt: '2 things you can smell, or notice the air as you breathe' },
    { count: 1, prompt: '1 steady breath or one kind thing you can tell yourself right now' },
  ],
  si: [
    { count: 5, prompt: 'ඔබට දැන් අවටින් පෙනෙන දේවල් 5ක් හඳුනා ගන්න' },
    { count: 4, prompt: 'ඔබට ස්පර්ශ කළ හැකි දේවල් 4ක් දැනෙන්නට හරින්න (පුටුව, ඇඳුම්, පොළොව)' },
    { count: 3, prompt: 'ඔබට ඇසෙන ශබ්ද 3කට සවන් දෙන්න' },
    { count: 2, prompt: 'ඔබට දැනෙන සුවඳ 2ක් හෝ හුස්ම ගන්නා වාතය දැනෙන්නට හරින්න' },
    { count: 1, prompt: 'හෙමින් ගැඹුරු හුස්මක් ගෙන ඔබටම කරුණාවන්ත වචනයක් කියන්න' },
  ],
  ta: [
    { count: 5, prompt: 'இப்போது உங்கள் சுற்றிலும் பார்க்கக்கூடிய 5 பொருள்களைக் கவனியுங்கள்' },
    { count: 4, prompt: 'நீங்கள் தொடக்கூடிய அல்லது உணரக்கூடிய 4 பொருள்கள் (நாற்காலி, உடை, தரை)' },
    { count: 3, prompt: 'அருகிலோ தொலைவிலோ கேட்கும் 3 ஒலிகளைக் கேளுங்கள்' },
    { count: 2, prompt: 'நுகரக்கூடிய 2 வாசனைகள் அல்லது சுவாசிக்கும் காற்றை உணருங்கள்' },
    { count: 1, prompt: 'ஒரு அமைதியான மூச்சு விட்டு உங்களுக்கு நீங்களே அன்பான ஒரு வார்த்தை சொல்லுங்கள்' },
  ],
}

interface TippStep {
  id: string
  badge: string
  title: string
  body: string
}

const TIPP_STEPS: Record<Language, { intro: string; steps: TippStep[] }> = {
  en: {
    intro: 'DBT TIPP rapidly lowers intense physical panic or urge spikes by calming your body first:',
    steps: [
      {
        id: 'temp',
        badge: 'T',
        title: 'Temperature — Cool water reset (30s)',
        body: 'Splash cool water on your face or hold a cool wet cloth over your eyes and cheeks while leaning forward slightly. This naturally slows your heart rate.',
      },
      {
        id: 'paced',
        badge: 'P',
        title: 'Paced exhale — Longer out-breath',
        body: 'Inhale gently for 4 seconds, then breathe out slowly for 6–8 seconds. A longer exhale signals safety to your nervous system.',
      },
      {
        id: 'muscle',
        badge: 'P',
        title: 'Paired muscle release',
        body: 'Tighten your shoulders and fists gently as you breathe in for 5 seconds, then drop your shoulders completely as you breathe out.',
      },
    ],
  },
  si: {
    intro: 'DBT TIPP මගින් දැඩි කලබලය හෝ හදිසි පීඩනය ඉක්මනින් අඩු කිරීමට පළමුව ශරීරය සන්සුන් කරයි:',
    steps: [
      {
        id: 'temp',
        badge: 'T',
        title: 'සිසිල් ජලයෙන් මුහුණ තෙමන්න (තත්පර 30)',
        body: 'සිසිල් ජලයෙන් මුහුණ සෝදන්න හෝ සිසිල් තෙත රෙද්දක් ඇස් සහ කම්මුල් මත තබන්න. මෙය ස්වභාවිකවම හෘද ස්පන්දන වේගය අඩු කරයි.',
      },
      {
        id: 'paced',
        badge: 'P',
        title: 'දිගු හුස්ම පිට කිරීම',
        body: 'තත්පර 4ක් හෙමින් හුස්ම ගෙන තත්පර 6–8ක් හෙමින් පිට කරන්න. දිගු හුස්ම පිට කිරීම ඔබේ ස්නායු පද්ධතියට ආරක්ෂිත බව දැනුම් දෙයි.',
      },
      {
        id: 'muscle',
        badge: 'P',
        title: 'මාංශ පේශි ලිහිල් කිරීම',
        body: 'හුස්ම ගන්නා අතර උරහිස් සහ අත් මිටි තත්පර 5ක් මදක් තද කර, හුස්ම පිට කරන විට සම්පූර්ණයෙන්ම ලිහිල් කරන්න.',
      },
    ],
  },
  ta: {
    intro: 'DBT TIPP முதலில் உடலை அமைதிப்படுத்தி தீவிர பதற்றத்தையும் உடல் நடுக்கத்தையும் விரைவாகக் குறைக்கிறது:',
    steps: [
      {
        id: 'temp',
        badge: 'T',
        title: 'குளிர் நீர் அமைதி (30 விநாடிகள்)',
        body: 'குளிர்ந்த நீரால் முகத்தைக் கழுவவும் அல்லது ஈரமான குளிர் துணியைக் கண்கள் மற்றும் கன்னங்களில் வைக்கவும். இது இதயத் துடிப்பை இயல்பாகக் குறைக்கும்.',
      },
      {
        id: 'paced',
        badge: 'P',
        title: 'நீண்ட மூச்சு வெளிவிடுதல்',
        body: '4 விநாடிகள் மெதுவாக மூச்சை உள்ளிழுத்து, 6–8 விநாடிகள் மெதுவாக வெளிவிடுங்கள். நீண்ட வெளிமூச்சு நரம்பு மண்டலத்திற்கு அமைதிச் செய்தியைத் தரும்.',
      },
      {
        id: 'muscle',
        badge: 'P',
        title: 'தசைத் தளர்வுப் பயிற்சி',
        body: 'மூச்சை உள்ளிழுக்கும்போது தோள்களையும் கைகளையும் 5 விநாடிகள் லேசாக இறுக்கி, மூச்சை வெளிவிடும்போது முழுமையாகத் தளர்த்துங்கள்.',
      },
    ],
  },
}

export default function CalmNowModal({
  open,
  onClose,
  initialTab = 'breathing',
}: CalmNowModalProps) {
  const { language, t } = useLanguage()
  const dialogRef = useRef<HTMLDialogElement>(null)
  const titleId = useId()

  const [tab, setTab] = useState<CalmTab>(initialTab)
  const [running, setRunning] = useState(false)
  const [breathing, setBreathing] = useState({
    phase: 'idle' as BreathPhase,
    secondsLeft: PHASE_DURATIONS.inhale,
    cycles: 0,
  })
  const { phase, secondsLeft, cycles } = breathing
  const [checkedSteps, setCheckedSteps] = useState<number[]>([])
  const [checkedTipp, setCheckedTipp] = useState<string[]>([])

  useEffect(() => {
    setTab(initialTab)
  }, [initialTab])

  useEffect(() => {
    const dialog = dialogRef.current
    if (!dialog) return

    if (open && !dialog.open) {
      dialog.showModal()
    } else if (!open && dialog.open) {
      dialog.close()
    }
  }, [open])

  useEffect(() => {
    const dialog = dialogRef.current
    if (!dialog) return

    const handleClose = () => {
      setRunning(false)
      onClose()
    }

    let pressedOutside = false
    const isOutside = (e: PointerEvent) => {
      const r = dialog.getBoundingClientRect()
      return e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom
    }
    const handlePointerDown = (e: PointerEvent) => {
      pressedOutside = isOutside(e)
    }
    const handlePointerUp = (e: PointerEvent) => {
      if (pressedOutside && isOutside(e)) {
        dialog.close()
      }
      pressedOutside = false
    }

    dialog.addEventListener('close', handleClose)
    dialog.addEventListener('pointerdown', handlePointerDown)
    dialog.addEventListener('pointerup', handlePointerUp)
    return () => {
      dialog.removeEventListener('close', handleClose)
      dialog.removeEventListener('pointerdown', handlePointerDown)
      dialog.removeEventListener('pointerup', handlePointerUp)
    }
  }, [onClose])

  useEffect(() => {
    if (!running || !open) return

    const timer = window.setInterval(() => {
      setBreathing((current) => {
        if (current.secondsLeft > 1) {
          return { ...current, secondsLeft: current.secondsLeft - 1 }
        }
        const nextPhase =
          current.phase === 'inhale' ? 'hold' :
          current.phase === 'hold' ? 'exhale' : 'inhale'
        return {
          phase: nextPhase,
          secondsLeft: PHASE_DURATIONS[nextPhase],
          cycles: current.cycles + (current.phase === 'exhale' ? 1 : 0),
        }
      })
    }, 1000)

    return () => window.clearInterval(timer)
  }, [running, open])

  const startBreathing = () => {
    if (phase === 'idle') {
      setBreathing({ phase: 'inhale', secondsLeft: PHASE_DURATIONS.inhale, cycles: 0 })
    }
    setRunning(true)
  }

  const pauseBreathing = () => setRunning(false)

  const resetBreathing = () => {
    setRunning(false)
    setBreathing({ phase: 'idle', secondsLeft: PHASE_DURATIONS.inhale, cycles: 0 })
  }

  const toggleStep = (count: number) => {
    setCheckedSteps((prev) =>
      prev.includes(count) ? prev.filter((item) => item !== count) : [...prev, count]
    )
  }

  const toggleTipp = (id: string) => {
    setCheckedTipp((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    )
  }

  const phaseLabel =
    phase === 'inhale'
      ? t.breath_inhale
      : phase === 'hold'
        ? t.breath_hold
        : phase === 'exhale'
          ? t.breath_exhale
          : t.breath_ready

  const circleScale =
    phase === 'inhale'
      ? 'scale-110 bg-teal/25 border-teal'
      : phase === 'hold'
        ? 'scale-110 bg-mist border-deep-teal'
        : phase === 'exhale'
          ? 'scale-90 bg-mist/60 border-teal/50'
          : 'scale-100 bg-mist/50 border-border'

  const groundingList = GROUNDING_STEPS[language] || GROUNDING_STEPS.en
  const tippContent = TIPP_STEPS[language] || TIPP_STEPS.en

  return (
    <dialog
      ref={dialogRef}
      aria-labelledby={titleId}
      className="w-[min(94vw,34rem)] rounded-2xl bg-surface text-ink border border-border p-0 shadow-xl backdrop:bg-black/50"
    >
      <div className="p-5 sm:p-6 space-y-4">
        <div className="flex items-start justify-between gap-3">
          <div>
            <h1 id={titleId} className="text-lg font-bold text-ink">
              {t.calm_title}
            </h1>
            <p className="text-xs sm:text-sm text-muted mt-0.5">{t.calm_subtitle}</p>
          </div>
          <button
            type="button"
            onClick={() => dialogRef.current?.close()}
            aria-label={t.close}
            className="rounded-full p-2 text-muted hover:text-ink hover:bg-mist transition-colors"
            autoFocus
          >
            <X size={18} aria-hidden="true" />
          </button>
        </div>

        {/* Mode Tabs */}
        <div
          role="tablist"
          aria-label={t.calm_now}
          className="grid grid-cols-3 gap-1.5 p-1 rounded-xl bg-sand border border-border"
        >
          <button
            type="button"
            role="tab"
            aria-selected={tab === 'breathing'}
            onClick={() => setTab('breathing')}
            className={cn(
              'flex items-center justify-center gap-1.5 py-2 px-2 rounded-lg text-[11px] sm:text-xs font-medium transition-colors',
              tab === 'breathing' ? 'bg-teal text-teal-foreground shadow-sm' : 'text-ink hover:bg-mist/60'
            )}
          >
            <Wind size={14} aria-hidden="true" />
            <span>{t.tab_breathing}</span>
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={tab === 'grounding'}
            onClick={() => setTab('grounding')}
            className={cn(
              'flex items-center justify-center gap-1.5 py-2 px-2 rounded-lg text-[11px] sm:text-xs font-medium transition-colors',
              tab === 'grounding' ? 'bg-teal text-teal-foreground shadow-sm' : 'text-ink hover:bg-mist/60'
            )}
          >
            <Hand size={14} aria-hidden="true" />
            <span>{t.tab_grounding}</span>
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={tab === 'tipp'}
            onClick={() => setTab('tipp')}
            className={cn(
              'flex items-center justify-center gap-1.5 py-2 px-2 rounded-lg text-[11px] sm:text-xs font-medium transition-colors',
              tab === 'tipp' ? 'bg-teal text-teal-foreground shadow-sm' : 'text-ink hover:bg-mist/60'
            )}
          >
            <Sparkles size={14} aria-hidden="true" />
            <span>{t.tab_tipp}</span>
          </button>
        </div>

        {/* 4-4-6 Breathing */}
        {tab === 'breathing' && (
          <div className="flex flex-col items-center text-center py-3 space-y-5">
            <div className="relative flex items-center justify-center h-44 w-44">
              <div
                className={cn(
                  'h-36 w-36 rounded-full border-2 flex flex-col items-center justify-center transition-transform duration-1000 ease-in-out motion-reduce:transition-none',
                  circleScale
                )}
              >
                <span className="text-3xl font-bold text-deep-teal tabular-nums">
                  {phase === 'idle' ? '4-4-6' : secondsLeft}
                </span>
                <span className="text-xs font-medium text-ink mt-1 px-3">{phaseLabel}</span>
              </div>
            </div>

            <div className="flex items-center gap-2">
              {!running ? (
                <button
                  type="button"
                  onClick={startBreathing}
                  className="inline-flex items-center gap-2 rounded-full bg-teal hover:bg-deep-teal text-teal-foreground px-5 py-2.5 text-sm font-semibold transition-colors"
                >
                  <Play size={15} aria-hidden="true" />
                  <span>{t.breath_start}</span>
                </button>
              ) : (
                <button
                  type="button"
                  onClick={pauseBreathing}
                  className="inline-flex items-center gap-2 rounded-full bg-mist hover:bg-border text-ink px-5 py-2.5 text-sm font-semibold transition-colors"
                >
                  <Pause size={15} aria-hidden="true" />
                  <span>{t.breath_pause}</span>
                </button>
              )}
              <button
                type="button"
                onClick={resetBreathing}
                aria-label={t.breath_reset}
                className="inline-flex items-center gap-1.5 rounded-full border border-border bg-sand hover:bg-mist text-ink px-4 py-2.5 text-sm font-medium transition-colors"
              >
                <RotateCcw size={14} aria-hidden="true" />
                <span>{t.breath_reset}</span>
              </button>
            </div>

            <p className="text-xs text-muted">
              {t.breath_cycles}: <strong className="text-ink">{cycles}</strong>
            </p>
          </div>
        )}

        {/* 5-4-3-2-1 Grounding */}
        {tab === 'grounding' && (
          <div className="space-y-2.5 py-1">
            {groundingList.map((step) => {
              const checked = checkedSteps.includes(step.count)
              return (
                <button
                  key={step.count}
                  type="button"
                  onClick={() => toggleStep(step.count)}
                  aria-pressed={checked}
                  className={cn(
                    'w-full flex items-center gap-3 p-3 rounded-xl border text-left transition-colors',
                    checked
                      ? 'bg-mist border-teal text-ink'
                      : 'bg-sand/60 border-border text-ink hover:border-teal/50'
                  )}
                >
                  <span
                    className={cn(
                      'w-8 h-8 rounded-full flex items-center justify-center text-sm font-bold shrink-0',
                      checked ? 'bg-teal text-teal-foreground' : 'bg-surface border border-border text-deep-teal'
                    )}
                  >
                    {checked ? <Check size={15} aria-hidden="true" /> : step.count}
                  </span>
                  <span className={cn('text-xs sm:text-sm leading-relaxed', checked && 'line-through opacity-80')}>
                    {step.prompt}
                  </span>
                </button>
              )
            })}
          </div>
        )}

        {/* DBT TIPP Rapid Reset */}
        {tab === 'tipp' && (
          <div className="space-y-3 py-1">
            <p className="text-xs text-muted leading-relaxed flex items-start gap-2">
              <Droplets size={15} className="text-teal shrink-0 mt-0.5" aria-hidden="true" />
              <span>{tippContent.intro}</span>
            </p>

            <div className="space-y-2.5">
              {tippContent.steps.map((step) => {
                const checked = checkedTipp.includes(step.id)
                return (
                  <button
                    key={step.id}
                    type="button"
                    onClick={() => toggleTipp(step.id)}
                    aria-pressed={checked}
                    className={cn(
                      'w-full flex items-start gap-3 p-3.5 rounded-xl border text-left transition-colors',
                      checked
                        ? 'bg-mist border-teal text-ink'
                        : 'bg-sand/60 border-border text-ink hover:border-teal/50'
                    )}
                  >
                    <span
                      className={cn(
                        'w-7 h-7 rounded-full flex items-center justify-center text-xs font-bold shrink-0 mt-0.5',
                        checked ? 'bg-teal text-teal-foreground' : 'bg-surface border border-border text-deep-teal'
                      )}
                    >
                      {checked ? <Check size={14} aria-hidden="true" /> : step.badge}
                    </span>
                    <div className="space-y-1">
                      <p className="text-xs sm:text-sm font-semibold text-ink">{step.title}</p>
                      <p className="text-xs text-muted leading-relaxed">{step.body}</p>
                    </div>
                  </button>
                )
              })}
            </div>
          </div>
        )}
      </div>
    </dialog>
  )
}
