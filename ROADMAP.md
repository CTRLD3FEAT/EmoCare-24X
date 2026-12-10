# EmoCare 24X — Roadmap

A living document. Anything that lands on `main` via a merged PR updates this file —
edit the status marker, don't just add a new note.

Legend: ✅ shipped · 🔨 in progress · 📋 planned · ⏳ post-hackathon

---

## Where we are

The **MVP is built and on `main`**: multi-lingual Gemini crisis chat (Sinhala/Tamil/English),
cultural RAG, four-tier risk assessment, and cross-platform voice
(Chrome realtime STT · Firefox/Safari "Hold to Talk" MediaRecorder · text everywhere,
cloud TTS with automatic browser fallback).

Hackathon target: **submit a working, deployed prototype by Dec 10.**

---

## Phase 0 — Hackathon submission (🔨, deadline Dec 10)

The gaps between "built locally" and "judges can click a link and watch a demo."

- [ ] **Deploy to Vercel** — production URL, `GOOGLE_GENERATIVE_AI_API_KEY` set in Vercel env
- [ ] **Trusted-contact notification flow** — pre-crisis consent UI + critical-tier trigger (SMS/voice via Twilio, sandbox for demo)
- [ ] **Post-crisis safety-plan view** — personalised plan after a moderate/high-risk session
- [ ] **Voice: cloud TTS** — fix `GOOGLE_CLOUD_TTS_API_KEY` (billing + API on the key's GCP project); browser fallback already covers us
- [ ] **Demo video** — 2–3 min: landing → language switch → chat → risk tier → resource match → safety plan
- [ ] **Judges-ready README** — problem, demo walkthrough, adoption path

> ⚠️ **Non-negotiables:** no secrets in the repo or in Vercel public logs. `.env.local`
> stays git-ignored; Vercel env vars hold the real keys.

---

## Phase 1 — Stabilise the MVP (⏳, right after submission)

Make what we demoed actually hold up under real use.

- [ ] **Persistent storage** — move off in-memory ChromaDB (`CHROMA_IN_MEMORY=true`) to a real store so resources and sessions survive restarts
- [ ] **Session continuity** — resume a caller's conversation across reloads / channel switches
- [ ] **Language QA with native speakers** — review Sinhala/Tamil output for tone and accuracy; document the review process (rubric item: "how you checked language quality")
- [ ] **Guardrails & safety audit** — constrained generation, escalation-on-uncertainty, review of hallucination risk in crisis responses
- [ ] **Observability** — log risk-tier outcomes and resource matches (low-cardinality metrics) for monitoring
- [ ] **Real data handling pass** — review PHI: what's stored, retained, and who can see it

---

## Phase 2 — WhatsApp Business API (⏳)

The most natural channel for Sri Lankan users.

- [ ] WhatsApp Business Cloud API integration (text + media)
- [ ] Map the crisis-chat flow onto the WhatsApp conversation model
- [ ] Trusted-contact + safety-plan flows over WhatsApp

---

## Phase 3 — SMS / USSD fallback (⏳)

Feature-phone reach (~40% of the country), no data required.

- [ ] SMS crisis line (short, tiered responses)
- [ ] USSD menu for non-smartphone users
- [ ] Twilio outbound delivery to trusted contacts in production

---

## Phase 4 — IVR phone line (⏳, highest effort)

- [ ] Telephony IVR with 3-language voice navigation
- [ ] DTMF keypad flow + call-to-chat handoff
- [ ] Integration with the public hotlines (1191, 2477, NIMH)

---

## Long-term / institutional

- [ ] **Ministry of Health / NIMH partnership path** — position EmoCare 24X as digitising access to existing public services, not replacing them
- [ ] **Community resource curation** — a maintained, culturally-reviewed resource corpus
- [ ] **Outcomes tracking** — anonymised follow-up to measure whether reach actually improves

---

## How this roadmap is maintained

1. Every merged PR that adds or completes a feature updates its checkbox here.
2. New phases are added at the bottom; nothing is silently deleted — move it to
   "deferred" with a one-line reason instead.
3. The owner approves all merges to `main` (see `CONTRIBUTING.md`), so the roadmap
   changes are reviewed like any other code.
