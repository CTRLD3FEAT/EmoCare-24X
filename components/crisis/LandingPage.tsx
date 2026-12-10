'use client'

import { useEffect, useRef } from 'react'
import Image from 'next/image'
import Link from 'next/link'
import { ArrowDown, ArrowRight, ArrowUpRight, Heart, HeartPulse, Headphones, MessageCircle, Phone, ShieldCheck } from 'lucide-react'
import { gsap } from 'gsap'
import 'luxscroll/dist/lux-scroll.css'
import { cn } from '@/lib/utils'
import { useLanguage } from '@/components/crisis/LanguageProvider'
import CrisisToolbar from '@/components/crisis/CrisisToolbar'
import heroImage from '@/public/highland-lake.jpg'

const languages = [
  { code: 'en', label: 'English' },
  { code: 'si', label: 'සිංහල' },
  { code: 'ta', label: 'தமிழ்' },
] as const

export default function LandingPage() {
  const { language, setLanguage, t } = useLanguage()
  const landingRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    const root = landingRef.current
    if (!root) return
    const motion = gsap.matchMedia()

    motion.add('(prefers-reduced-motion: no-preference)', () => {
      const artwork = root.querySelector('[data-hero-artwork]')
      if (artwork) {
        gsap.fromTo(artwork, { scale: 1.035 }, {
          scale: 1,
          duration: 1.2,
          ease: 'power2.out',
          clearProps: 'transform',
        })
      }

      if (!('IntersectionObserver' in window)) return
      const cards = root.querySelectorAll<HTMLElement>('.channel-card')
      const observer = new IntersectionObserver((entries) => {
        for (const { target, isIntersecting } of entries) {
          if (!isIntersecting) continue
          target.classList.add('lux-animate')
          observer.unobserve(target)
        }
      })
      // LuxScroll 1.0 ships the reveal stylesheet. Its JS entry is empty.
      cards.forEach((card) => {
        if (card.getBoundingClientRect().top < window.innerHeight) return
        card.setAttribute('data-lux', '')
        observer.observe(card)
      })
      return () => {
        observer.disconnect()
        cards.forEach((card) => {
          card.removeAttribute('data-lux')
          card.classList.remove('lux-animate')
        })
      }
    })
    return () => motion.revert()
  }, [])

  const channels = [
    { href: '/chat', icon: MessageCircle, label: t.channel_chat, description: t.channel_chat_desc, tone: 'chat' },
    { href: '/voice', icon: Headphones, label: t.channel_voice, description: t.channel_voice_desc, tone: 'voice' },
    { href: '/safety', icon: ShieldCheck, label: t.channel_safety, description: t.channel_safety_desc, tone: 'safety' },
  ]

  return (
    <div className="landing" ref={landingRef}>
      <header className="landing-header">
        <div className="landing-container landing-nav">
          <Link href="/" className="landing-brand" aria-label={t.app_name}>
            <span className="landing-brand-icon"><HeartPulse size={21} aria-hidden="true" /></span>
            <span>24<span className="text-deep-teal">X</span></span>
          </Link>

          <div className="landing-languages" role="group" aria-label={t.select_language}>
            {languages.map(({ code, label }) => (
              <button
                key={code}
                type="button"
                lang={code}
                aria-pressed={language === code}
                onClick={() => setLanguage(code)}
                className={cn(language === code && 'is-selected')}
              >
                {label}
              </button>
            ))}
          </div>

          <CrisisToolbar showLanguageToggle={false} className="landing-tools" />
        </div>
      </header>

      <main className="landing-container">
        <section className="landing-hero" aria-labelledby="landing-title">
          <div className="landing-hero-copy">
            <p className="landing-eyebrow">
              <span aria-hidden="true" />
              {t.resources_available}
            </p>
            <h1 id="landing-title">{t.hero_title}</h1>
            <p className="landing-intro">{t.tagline}</p>
            <div className="landing-actions">
              <Link href="/chat" className="landing-primary">
                <MessageCircle size={18} aria-hidden="true" />
                {t.start_chat}
                <ArrowRight size={17} aria-hidden="true" />
              </Link>
              <a href="#support-options" className="landing-secondary">
                {t.explore_support}
                <ArrowDown size={16} aria-hidden="true" />
              </a>
            </div>
          </div>
          <div className="landing-art" aria-hidden="true">
            <Image src={heroImage} alt="" fill priority unoptimized data-hero-artwork />
          </div>
        </section>

        <aside className="landing-help" aria-label={t.get_help_now}>
          <div className="landing-help-copy">
            <span className="landing-help-icon"><Phone size={18} aria-hidden="true" /></span>
            <div>
              <h2>{t.get_help_now}</h2>
              <p>{t.disclaimer}</p>
            </div>
          </div>
          <div className="landing-help-links">
            <a href="tel:1191">{t.call_samaritans}<ArrowUpRight size={15} aria-hidden="true" /></a>
            <a href="tel:2477">{t.call_sama_sevana}<ArrowUpRight size={15} aria-hidden="true" /></a>
          </div>
        </aside>

        <section id="support-options" tabIndex={-1} className="landing-options" aria-labelledby="channels-title">
          <h2 id="channels-title">{t.choose_channel}</h2>
          <div className="channel-grid">
            {channels.map(({ href, icon: Icon, label, description, tone }) => (
              <Link key={href} href={href} className="channel-card" data-tone={tone}>
                <div className="channel-card-top" aria-hidden="true">
                  <span className="channel-icon"><Icon size={23} strokeWidth={1.8} /></span>
                  <ArrowUpRight size={21} className="channel-arrow" />
                </div>
                <div>
                  <h3>{label}</h3>
                  <p>{description}</p>
                </div>
              </Link>
            ))}
          </div>
        </section>
      </main>

      <footer className="landing-container landing-footer">
        <span className="landing-footer-brand"><Heart size={16} aria-hidden="true" /> 24X</span>
        <Link href="/safety#professional-help">{t.resources_available}<ArrowUpRight size={15} aria-hidden="true" /></Link>
      </footer>
    </div>
  )
}

