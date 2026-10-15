# Phase 5 Edge Hardening / Chunk 3 Report

## Delivered

- Atomic `check_and_increment_edge_rate_limit` RPC in migration 020, with `SECURITY DEFINER`, fixed `search_path`, service-role-only execute grant, and rollback notes.
- Hiring-contact Edge Function uses the caller JWT for auth, company ownership, and cache reads. The service-role client is limited to cache writes and rate-limit RPC calls.
- Supabase-provided `SUPABASE_URL`, `SUPABASE_ANON_KEY`, and `SUPABASE_SERVICE_ROLE_KEY` are read directly; no `STAGING_*` fallback is used.
- Restrictive configurable CORS with OPTIONS handling; default origin is `https://jobhunt-ai.com` and `*` is not allowed.
- `inferTeam` with redacted JD prompting, bounded one-retry JSON parsing, hand-written validation, evidence substring checks, seniority enum, and a 20,000-character JD cap.
- Server-side OpenAI-compatible Groq caller with daily per-user RPC-backed cap. Candidate/user data is not sent; only JD text and company domain/name are used.

## Files

- `supabase/migrations/020_edge_rate_limit_rpc.sql`
- `supabase/functions/hiring-contacts/index.ts`
- `supabase/functions/_shared/hiringContactInference.js`
- `scripts/test-hiring-contact-inference.mjs`

## Tests and limitations

Node inference tests cover fixture extraction, missing evidence, retry behavior, prompt delimiting, contact redaction, enum rejection, and length caps. Existing phase tests and the production build were run before handoff. Matching and candidate computation are intentionally not included in this chunk. The Edge Function's provider call requires a deployed Supabase secret and is not live-tested.

## Secrets

Set manually:

- `GROQ_API_KEY` — server-side AI provider key for inference.

Auto-injected by Supabase:

- `SUPABASE_URL`
- `SUPABASE_ANON_KEY`
- `SUPABASE_SERVICE_ROLE_KEY`

Secrets are never returned or logged.

## Deploy draft (do not run yet)

```sh
supabase db push --project-ref <ref>
supabase functions deploy hiring-contacts --project-ref <ref>
supabase secrets set GROQ_API_KEY=... --project-ref <ref>
```

