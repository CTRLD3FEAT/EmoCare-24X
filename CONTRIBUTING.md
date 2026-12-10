# Contributing to EmoCare 24X

**Access:** you're a collaborator on your own GitHub account (no shared creds). Clone:

```bash
git clone git@github.com:CTRLD3FEAT/24X.git && cd 24X
npm install
cp .env.example .env.local   # then put your Gemini key in .env.local
npm run dev                  # http://localhost:3000
```

> 🚫 **Never commit `.env.local`** — it's git-ignored. Only `.env.example` is tracked.

**Workflow** (`main` is protected — always via PR):
```bash
git checkout main && git pull origin main
git checkout -b yourname/task      # e.g. sara/tts-fix
git commit -am "Short imperative message"
git push origin yourname/task      # then open a PR on GitHub → get 1 review → merge
```

**Rules of thumb:**
- You only ever push **your own** branch (`yourname/task`). Never push to `main` — it's protected.
- When your branch is ready, open a PR → the repo owner reviews & **merges it into `main`** for you.
- One logical commit at a time · no secrets in diffs · keep `main` clean. 
