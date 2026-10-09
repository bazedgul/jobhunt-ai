# JobHunt AI: Advanced Features, Agent Guide

Yeh folder mein 6 feature specs hain. Agent ko **ek waqt mein sirf ek phase** do, aur phase ke acceptance criteria pass hone ke baad hi agla phase shuru karo.

## Files

| File | Feature | Effort | Impact |
|---|---|---|---|
| `07-auto-follow-up-orchestrator.md` | Follow-up Orchestrator | Kam | Foran faida |
| `02-application-win-probability-model.md` | Win-Probability (Stage 1 pehle) | Kam | Time bachata hai |
| `10-visa-relocation-intelligence.md` | Visa / Relocation | Kam-Medium | Wrong jobs se bachata hai |
| `01-hidden-job-market-engine.md` | Hidden Job Market | Zyada | Sab se bara differentiator |
| `03-per-job-proof-page.md` | Proof Page | Medium | Outreach conversion |
| `05-company-intelligence-dossier.md` | Company Dossier | Medium | Interview-to-offer |

## Recommended build order
1. #7 → 2. #2 (Stage 1) → 3. #10 (job tagging) → 4. #1 (Phase 1-4, phir warm-intro) → 5. #3 → 6. #5

## Maujooda system (assumptions, agent pehle verify kare)
- Backend Node.js (`jobAggregator.js`, `jobUtils.js`, `hardFilterEngine.js`, `aiClient.js`, `budgetGuard.js`, `piiStripper.js`, `honestyGuard.js`)
- Database + Auth: Supabase (Postgres + RLS)
- AI router `aiClient.js`: Groq / Gemini / Cerebras, 429 par auto-switch
- Frontend dashboard (Kanban tracker, resume builder, etc.) aur `extension/` (Manifest V3)
- Gmail integration (Google OAuth) already hai
- Tiers: Free / Pro / Master

> **Agent ka pehla kaam:** repo explore kare, upar ki assumptions verify kare, aur actual folder structure ke hisaab se file paths adjust kare. Jahan spec aur repo mein farq ho, repo ke conventions follow karo aur farq report karo.

## Global rules (har feature par lagu)

1. **Saari LLM calls `aiClient.js` se hongi.** Direct provider SDK call nahi.
2. **`piiStripper.js`** har prompt se pehle (phone, email, links redact). Jahan output mein asli contact chahiye wahan placeholder use karo aur baad mein re-inject karo.
3. **`honestyGuard.js`** har generated content par jo candidate ke naam se jaye (proof page, outreach, follow-up). AI skills/companies/projects invent nahi karega.
4. **`budgetGuard.js`**: har nayi AI call is se guzre. Nayi background jobs ke liye alag daily cap rakho.
5. **Supabase RLS**: har nayi table mein `user_id uuid references auth.users` aur RLS policy `user_id = auth.uid()`. Shared/reference tables (e.g. visa pathways) read-only for authenticated.
6. **Migrations**: `supabase/migrations/<timestamp>_<name>.sql`. Rollback note har migration mein comment mein.
7. **Feature flags**: har feature `feature_flags` ya env flag ke peeche, taake tier-wise on/off ho sake.
8. **Scraping rules**: LinkedIn, Glassdoor, Blind scraping **nahi**. `robots.txt` respect karo, per-domain rate limit (kam az kam 1 request / 2 sec), clear `User-Agent`, aur fetch results cache karo.
9. **Background jobs**: ek hi queue/cron mechanism use ho (jo repo mein pehle se hai; warna `node-cron` + `jobs` table, retry with backoff).
10. **Testing**: har phase ke saath unit tests (pure logic) aur kam az kam ek integration test. LLM calls tests mein mock hon.
11. **Observability**: structured logs, `job_runs` table (start, end, status, error) background tasks ke liye.
12. **Har phase ke end par agent yeh report de**: kya bana, kya skip hua, kaunsi files badli, kaise test kiya, known issues.

## Phase prompt template (agent ko dene ke liye)

```
Spec file: <file>.md
Aaj sirf Phase <N> implement karo. Pehle repo explore karo aur spec ke "Tasks"
ke mutabiq plan likho. Phir implement karo, tests likho, aur "Acceptance
criteria" ek ek kar ke verify karo. Phase ke bahar ka koi kaam mat karo.
End par report do: done / skipped / files changed / how tested / open issues.
```
