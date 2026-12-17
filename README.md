# The Inspire Business Academy Sadiqabad

Bilingual (English + Urdu RTL) academy operations, public catalogue, student assessment portal, and AI-assisted administration platform for **The Inspire Business Academy Sadiqabad**.

- **Campus Address:** Main Street, Mehrabad, near National Grammar School, Shimla Point, Plus Code 843F+42G, Sadiqabad, Punjab, Pakistan
- **WhatsApp / Phone:** +92 309 3534289
- **Signatory:** Mr. Adeel Bhatti

## Core Academy Rules & Architecture

1. **10 Approved Category A Course Tracks** (`Computer Basics`, `MS Office [Excel, Word, PowerPoint]`, `Graphic Design`, `Video Editing`, `Web Development`, `Bilingual Typing & Office Automation`, `YouTube`, `Facebook`, `AI Website Development`, `Android App Development`). Category B Daily Typing Practice is separate and not an 11th course.
2. **4 Fixed PKT Batches** (Mon–Fri; Sat/Sun & declared holidays off):
   - Batch 1: 10:00 AM – 12:00 PM (Girls)
   - Batch 2: 12:00 PM – 2:00 PM (Boys)
   - Batch 3: 2:00 PM – 4:00 PM (Girls)
   - Batch 4: 5:00 PM – 7:00 PM (Boys — Block 2 is 25m **Maghrib Prayer**; Batches 1–3 Block 2 is **Revision**)
3. **Unified 35/40/25 Composite Formula**:
   - Typing 35% (50% English + 50% Urdu)
   - Assessments & Diary 40% (30% Daily Lecture Tests + 10% Daily Diary)
   - Attendance & Punctuality 25% (15% Attendance + 10% Punctuality)
4. **Security & Privacy Boundaries**:
   - Single-use activation/reset links (no stored plaintext passwords).
   - Server-side Batch Admin scope isolation (`batch_admin` strictly locked to `assigned_batch_id`).
   - Daily Test answer keys withheld server-side until 7:00 PM PKT final batch close.
   - Public certificate verification returns only 4 minimal fields (`valid`, `studentName`, `credentialTitle`, `issueDate`).

## Local Development & Verification

```bash
npm install
npm run dev          # Express + Vite SPA on http://localhost:3000
npm run lint         # TypeScript check
npm run build        # Production Vite build -> dist/
npx tsx --test src/domain/academy.test.ts server/api.test.ts
```

## Production Targets (Cloudflare Workers + R2 + Supabase)

- **Database Schema:** `supabase/migrations/0001_initial_schema.sql` & `src/types/database.types.ts`
- **Edge Entrypoint:** `worker/index.ts` & `wrangler.jsonc` (`npx wrangler deploy` after `npm run build`)
- Configure secrets (`SUPABASE_URL`, `SUPABASE_ANON_KEY`, `SUPABASE_SERVICE_ROLE_KEY`, `TURNSTILE_SECRET_KEY`, `AI_GATEWAY_BASE_URL`, `AI_GATEWAY_TOKEN`, `GEMINI_API_KEY`) in Cloudflare Secrets / environment variables rather than source control.
