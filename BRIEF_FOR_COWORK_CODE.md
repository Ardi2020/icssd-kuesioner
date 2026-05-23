# BRIEF — Build Questionnaire Web App for ICSSD-SEA 2026 Research

**For:** Cowork Code (Claude Code)
**Working Folder:** `C:\Users\asmul\Documents\Projects\ICSSD Kuesioner`
**Status:** Greenfield (empty folder)
**Owner:** Asmuliardi Muluk (PhD Candidate, Universitas Andalas)
**Deadline:** Working MVP in 3-5 days, live on Vercel

---

## 1. CONTEXT (read this first)

This app is the **data collection instrument** for an academic research paper titled:

> *"Beyond Technology Acceptance: AI Adoption, Resistance, and Perceived Sustainability Contribution Across Indonesian Social Groups — A Mixed-Method SEM-PLS Multi-Group Study"*

The paper is targeted at the ICSSD-SEA 2026 conference proceedings (Scopus/WoS indexed). The abstract has been submitted (23 May 2026). Data collection via this questionnaire is the next critical step.

**Research design summary:**
- Cross-sectional online survey, bilingual (Indonesian primary, English toggle)
- Target n≥300 respondents, stratified into 3 groups: Teachers, University Students, Non-Academic Professionals
- 9 latent constructs, 42 items total (38 Likert + 4 quality control)
- Data analysis: PLS-SEM with Multi-Group Analysis (MGA) using SmartPLS 4
- Distribution: WhatsApp, LinkedIn, mailing lists (Ardi's network)

**Why this matters:**
This is a PhD-related research project funded by LPDP EQUITY (Contract No. 4304/B3/DT.03.08/2025). The questionnaire must be respondent-friendly (low literacy general public Indonesia), academically rigorous (no data integrity issues), and deployable fast (deadline-driven).

---

## 2. REFERENCE FILES — READ BEFORE STARTING

These files contain the **complete specification** for what to build. They live in the parent project folder:

**Critical references (READ THESE FIRST):**

1. **Question bank (complete bilingual content):**
   `C:\Users\asmul\Documents\Claude\Projects\Paper ICSSD-SEA 2026\questionnaire-app\data\question-bank.json`
   — 42 items in ID/EN, scale labels, sections, validation rules, exclusion criteria. **COPY THIS FILE INTO YOUR PROJECT — do not modify.**

2. **Database schema (Drizzle ORM for Neon Postgres):**
   `C:\Users\asmul\Documents\Claude\Projects\Paper ICSSD-SEA 2026\questionnaire-app\db\schema.ts`
   — Wide-table responses, sessions, audit_log. **COPY THIS FILE INTO YOUR PROJECT — do not modify structure unless necessary.**

3. **Project README & full spec:**
   `C:\Users\asmul\Documents\Claude\Projects\Paper ICSSD-SEA 2026\questionnaire-app\README.md`
   — Stack, env vars, ethical notes, response quality logic.

4. **Construct mapping (which items belong to which construct):**
   `C:\Users\asmul\Documents\Claude\Projects\Paper ICSSD-SEA 2026\Construct_Source_Mapping_v1.csv`
   — Reference for which Likert items map to which latent construct (PE, EE, SI, FC, HM, AIA, AAV, BI, PAICS).

5. **There's already a boilerplate** at `C:\Users\asmul\Documents\Claude\Projects\Paper ICSSD-SEA 2026\questionnaire-app\` with 35 files. **Treat it as reference / inspiration, not final code.** You can copy useful patterns but ensure you produce a clean, working, production-ready version in this new folder.

---

## 3. STACK (NON-NEGOTIABLE)

| Layer | Choice | Rationale |
|---|---|---|
| Framework | Next.js 14 (App Router, TypeScript) | Modern, Vercel-native, server actions |
| Styling | Tailwind CSS | Fast, utility-first |
| UI primitives | shadcn/ui (Radix) | Accessible, customizable |
| Forms | React Hook Form + Zod | Type-safe validation |
| Database | Neon Postgres (serverless) | Free tier, Vercel-friendly |
| ORM | Drizzle | Type-safe, lightweight |
| i18n | Simple JSON-based (no next-intl) | Bilingual ID/EN only, lightweight |
| Browser fingerprint | @fingerprintjs/fingerprintjs (open-source) | Anti-double-submit |
| Hosting | Vercel | Free tier sufficient |
| Domain | TBD (Ardi will configure later) | Subdomain on vercel.app initially |

---

## 4. CORE FEATURES (MVP — must have)

### F1. Bilingual interface (ID primary, EN toggle)
- Default language: Indonesian
- Toggle in top-right corner
- Persists via URL query param `?lang=en` or browser language detection
- All text comes from `question-bank.json` — NO hardcoded UI strings except a tiny i18n.ts file for buttons (Submit, Next, Back, Continue)

### F2. Sequential survey flow
- Landing page → Informed Consent (required) → Demographics → 9 construct sections → 2 attention checks (interleaved per JSON order) → Closing/Thank You
- Progress bar visible at all times (% completion)
- "Next" button only enabled when current section is fully completed
- Back button allowed (don't lose data)
- Auto-redirect to `/ineligible` if `demo_group === 'other'`

### F3. Likert 7-point items
- Numbers 1-7 with anchor labels visible (Strongly Disagree → Strongly Agree)
- Mobile: stack labels below numbers (don't truncate)
- Touch target ≥44×44px
- Keyboard navigation supported (Tab, Arrow keys)
- Visual feedback on selection

### F4. Anti-double-submit & abuse prevention
- Generate UUID `sessionId` on first page load, store in cookie + localStorage
- Capture browser fingerprint via FingerprintJS
- On submit: check `(ip_hash + fingerprint)` combination in last 24 hours
- If duplicate detected → reject with friendly message + log to audit_log
- Submit button disabled after click
- Disable browser back navigation after final submit

### F5. Quality control
- Attention check 1 (after HM section): "Pilih Setuju (6)" — must equal 6
- Attention check 2 (after BI section): "Saya menjawab dengan jujur..." — must be 5-7
- Auto-classify status: valid / failed_attention_check / incomplete / too_fast / duplicate / opt_out
- Only `valid` responses count toward target n=300

### F6. Data persistence
- Server actions for submit
- Save to Neon `responses` table (wide format, see schema.ts)
- Track session start time → calculate `durationSeconds` on submit
- Reject if `durationSeconds < 180` (too rushed)

### F7. Mobile-first responsive
- Indonesian general public will mostly access via HP
- Test viewports: 360px (small mobile), 768px (tablet), 1024px+ (desktop)
- Large font option toggle (+20% size) for low-literacy respondents
- Sticky language toggle + progress bar at top

### F8. Admin export (CSV)
- Endpoint: `GET /api/export?token=<ADMIN_TOKEN>`
- Bearer auth via env var
- Returns CSV in SmartPLS-ready format:
  - One row per response
  - Columns: all 38 Likert items + demographics + group + status
  - Numeric values only (Likert 1-7, categorical as codes)
  - UTF-8 encoded

### F9. Admin stats (JSON)
- Endpoint: `GET /api/stats?token=<ADMIN_TOKEN>`
- Returns: total responses, breakdown by group, breakdown by status, count of valid

---

## 5. DESIGN PRINCIPLES (read carefully)

1. **Indonesian primary, accessible to low-literacy.** Use simple Bahasa Indonesia. Avoid jargon. Test on grandma's hypothetical use.

2. **Mobile-first, fat fingers friendly.** Min touch target 44×44px. Don't make people zoom or scroll horizontally.

3. **Academic credibility.** Clean look. Universitas Andalas colors subtle (deep navy #1a3a6b + warm accent OK, but don't go overboard). No marketing fluff.

4. **No dark patterns.** Make withdrawal easy. Make consent explicit. No pre-checked boxes.

5. **Privacy first.** Don't collect PII. Hash IP. Store fingerprint hash only. Audit log purges after 90 days.

6. **Anti-fragility.** Survive bad network. If submit fails, queue locally and retry. Show clear error states.

7. **Vibe-coding friendly.** Don't over-engineer. Use shadcn primitives as-is. Keep folder structure flat where possible.

---

## 6. PROJECT STRUCTURE (target)

```
ICSSD Kuesioner/
├── README.md                          ← project overview + setup
├── package.json
├── tsconfig.json
├── next.config.mjs
├── tailwind.config.ts
├── postcss.config.js
├── drizzle.config.ts
├── .env.example
├── .gitignore
│
├── data/
│   └── question-bank.json             ← COPY from reference
│
├── db/
│   ├── schema.ts                      ← COPY from reference
│   ├── client.ts                      ← Neon serverless client
│   └── migrations/                    ← Drizzle migrations
│
├── lib/
│   ├── i18n.ts                        ← simple ID/EN switcher (UI chrome only)
│   ├── fingerprint.ts                 ← FingerprintJS wrapper
│   ├── ip-hash.ts                     ← server-side IP hashing
│   ├── validation.ts                  ← Zod schemas
│   ├── attention-check.ts             ← exclusion logic
│   ├── export-csv.ts                  ← SmartPLS CSV export
│   └── utils.ts                       ← cn() etc.
│
├── components/
│   └── ui/                            ← shadcn primitives (button, input, etc.)
│
├── app/
│   ├── layout.tsx
│   ├── globals.css
│   ├── page.tsx                       ← landing (consent)
│   ├── [locale]/
│   │   ├── layout.tsx
│   │   ├── page.tsx                   ← localized landing
│   │   ├── survey/
│   │   │   ├── page.tsx               ← main survey
│   │   │   └── components/
│   │   │       ├── LikertItem.tsx
│   │   │       ├── ProgressBar.tsx
│   │   │       ├── LanguageToggle.tsx
│   │   │       ├── DemographicForm.tsx
│   │   │       └── ConstructSection.tsx
│   │   ├── completed/
│   │   │   └── page.tsx               ← thank-you
│   │   └── ineligible/
│   │       └── page.tsx               ← exit page
│   └── api/
│       ├── submit/route.ts
│       ├── export/route.ts
│       └── stats/route.ts
│
└── public/                            ← favicons, og image
```

---

## 7. ENV VARS (Neon + Vercel)

```bash
# Database (Neon)
DATABASE_URL="postgresql://user:pass@ep-xxx.neon.tech/dbname?sslmode=require"

# Anti-abuse
IP_HASH_SALT="generate-random-32-byte-string"

# Admin
ADMIN_TOKEN="generate-random-token-for-export-and-stats"

# Optional
NEXT_PUBLIC_APP_URL="https://icssd-kuesioner.vercel.app"
```

**Setup steps:**
1. Sign up Neon at https://neon.tech (free tier)
2. Create project: `icssd-kuesioner`
3. Copy connection string to `DATABASE_URL`
4. Generate random strings for `IP_HASH_SALT` and `ADMIN_TOKEN`

---

## 8. DEPLOYMENT (Vercel)

```bash
# Initial setup
cd "C:\Users\asmul\Documents\Projects\ICSSD Kuesioner"
npm install
cp .env.example .env.local   # fill in values

# Database migrations
npx drizzle-kit generate
npx drizzle-kit push

# Local test
npm run dev    # http://localhost:3000

# Deploy
npm install -g vercel
vercel link    # create new project
vercel env add DATABASE_URL    # add each env var via CLI or dashboard
vercel env add IP_HASH_SALT
vercel env add ADMIN_TOKEN
vercel --prod
```

**Ardi's Vercel team ID:** `team_FMjM4cMWaml3k9iA6dQszIHN`
**Project name target:** `icssd-kuesioner` (NEW project, don't reuse questionnaire-app-ashy)

---

## 9. ACCEPTANCE CRITERIA (Definition of Done)

- [ ] Local dev server runs on `npm run dev` without errors
- [ ] All 42 items render correctly in both Indonesian and English
- [ ] Language toggle persists across page navigation
- [ ] Demographics section captures all 6 fields (group, age, gender, education, location, ai_freq)
- [ ] Selecting `demo_group === 'other'` redirects to `/ineligible`
- [ ] Likert items: touch-friendly on 360px viewport
- [ ] Progress bar updates accurately based on completion %
- [ ] Submit creates row in `responses` table with all 38 items + metadata
- [ ] Duplicate IP+fingerprint within 24h is rejected
- [ ] Attention check failures correctly flag `status='failed_attention_check'`
- [ ] Duration <180s correctly flags `status='too_fast'`
- [ ] `/api/export?token=...` returns valid CSV with all responses
- [ ] `/api/stats?token=...` returns JSON breakdown
- [ ] Deployed to Vercel production URL
- [ ] Internal pilot test with 5 friends completes successfully
- [ ] No PII collected or stored (verify schema)

---

## 10. TIMELINE & PRIORITIES

| Day | Milestone |
|---|---|
| Day 1 | Project setup + Neon DB + Drizzle migrations + schema verification |
| Day 2 | Landing + Consent + Demographics + Language toggle |
| Day 3 | Construct sections + Likert component + Progress bar + Attention checks |
| Day 4 | Submit logic + Server actions + Anti-double-submit + Validation |
| Day 5 | Admin endpoints + Vercel deploy + Internal pilot test |

After Day 5 → Soft launch to Ardi's network.

---

## 11. ETHICAL NOTES (IMPORTANT — read before coding)

- **No PII:** No name, email, phone, exact location, IP address (only hashed)
- **Informed consent:** REQUIRED before any data collection. Cannot bypass.
- **Voluntary withdrawal:** Page-close anytime = no data saved
- **Data retention:** Audit log purges after 90 days
- **Ethical clearance:** Ardi will verify scope of existing clearance (No. 202/UN.16.2/KEP-FK/2026) BEFORE going live publicly. App technical readiness OK to proceed; just don't share the URL publicly until Ardi confirms.

---

## 12. DELIVERABLES

When done, present:
1. `README.md` updated with setup instructions
2. Vercel deployment URL (private until pilot complete)
3. `BUILD_COMPLETE.md` listing files created, decisions made, known issues
4. Quick screencast or screenshots of full flow on mobile (optional but helpful)

---

## 13. CONTACT & ESCALATION

If you hit blockers:
- Question about research design / construct logic → ASK Ardi (the user)
- Question about question wording → CHECK question-bank.json first, then ASK
- Technical blocker (e.g., Neon connection issue) → DEBUG with `npm run db:studio` and Neon dashboard

**Do not change:**
- Question wording in `question-bank.json` (validated instruments, must match adapted scale)
- Construct codes (PE, EE, SI, FC, HM, AIA, AAV, BI, PAICS) — used in analysis
- Schema column names (used by export-csv for SmartPLS)

**Free to change:**
- UI design (within design principles section 5)
- File organization
- Component naming
- Tailwind utility patterns

---

## 14. SUCCESS METRIC

The questionnaire is "successful" when:
- ≥300 valid responses collected within 2-3 weeks of soft launch
- Distribution across 3 groups: ≥80 per group minimum
- Dropout rate <30%
- Average completion time 8-12 minutes
- Zero duplicate submissions in final dataset
- CSV exports cleanly to SmartPLS 4 without manual cleanup

---

*End of brief. Ready to start? Begin by reading the 4 reference files in Section 2.*
