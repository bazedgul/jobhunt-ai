import { serve } from "https://deno.land/std@0.177.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2.39.0";
import { fetchRobots, isAllowedByRobots, safeFetch } from "../_shared/safeFetch.js";
import {
  buildCacheRecord,
  buildTeamPageUrls,
  decideCache,
  decideRateLimit,
  isOwnedCompany,
  sanitizeHtmlToText,
  sha256Hex,
} from "../_shared/hiringContactFetchCore.js";

const SUPABASE_URL = Deno.env.get("SUPABASE_URL") || Deno.env.get("STAGING_SUPABASE_URL");
const SUPABASE_SERVICE_ROLE = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") || Deno.env.get("STAGING_SUPABASE_SERVICE_ROLE_KEY");
const ACTION = "hiring_contacts_fetch";
const USER_AGENT = "JobHuntAI-HiringContacts/1.0 (+https://jobhunt-ai.com/bot)";
const MAX_PAGE_BYTES = 200000;
const CACHE_TTL_DAYS = 7;

function json(body: Record<string, unknown>, status = 200, headers: Record<string, string> = {}) {
  return new Response(JSON.stringify(body), { status, headers: { "content-type": "application/json; charset=utf-8", ...headers } });
}

function isUuid(value: unknown) {
  return typeof value === "string" && /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(value);
}

async function applyRateLimit(supabase: any, userId: string) {
  const { data: rows, error: readError } = await supabase
    .from("edge_rate_limits").select("id, count, window_start").eq("user_id", userId).eq("action", ACTION)
    .order("window_start", { ascending: false }).limit(1);
  if (readError) return { ok: false, reason: "rate_limit_unavailable" };

  const row = rows?.[0] || null;
  const decision = decideRateLimit(row);
  if (!decision.allowed) return { ok: false, reason: "rate_limited", retryAfterSeconds: decision.retryAfterSeconds };

  const payload = { user_id: userId, action: ACTION, count: decision.nextCount, window_start: decision.windowStart, updated_at: new Date().toISOString() };
  const write = decision.operation === "insert"
    ? supabase.from("edge_rate_limits").insert(payload)
    : supabase.from("edge_rate_limits").update(payload).eq("id", row.id).eq("user_id", userId);
  const { error: writeError } = await write;
  return writeError ? { ok: false, reason: "rate_limit_unavailable" } : { ok: true };
}

serve(async (req) => {
  if (req.method !== "POST") return json({ ok: false, reason: "method_not_allowed" }, 405);
  if (!SUPABASE_URL || !SUPABASE_SERVICE_ROLE) return json({ ok: false, reason: "service_unavailable" }, 503);

  const authHeader = req.headers.get("Authorization") || "";
  const token = authHeader.startsWith("Bearer ") ? authHeader.slice(7).trim() : "";
  if (!token) return json({ ok: false, reason: "unauthorized" }, 401);

  let body: { company_id?: unknown };
  try { body = await req.json(); } catch { return json({ ok: false, reason: "invalid_json" }, 400); }
  if (!isUuid(body.company_id)) return json({ ok: false, reason: "invalid_company_id" }, 400);

  try {
    const supabase = createClient(SUPABASE_URL, SUPABASE_SERVICE_ROLE, { auth: { persistSession: false, autoRefreshToken: false } });
    const { data: authData, error: authError } = await supabase.auth.getUser(token);
    const user = authData?.user;
    if (authError || !user) return json({ ok: false, reason: "unauthorized" }, 401);

    const { data: company, error: companyError } = await supabase
      .from("target_companies").select("id, user_id, domain").eq("id", body.company_id).eq("user_id", user.id).maybeSingle();
    if (companyError) return json({ ok: false, reason: "company_lookup_failed" }, 503);
    if (!isOwnedCompany(company, user.id)) return json({ ok: false, reason: "company_not_found" }, 404);
    if (!company.domain) return json({ ok: false, reason: "company_domain_missing" }, 422);

    const rate = await applyRateLimit(supabase, user.id);
    if (!rate.ok) {
      const headers = rate.reason === "rate_limited" ? { "retry-after": String(rate.retryAfterSeconds) } : {};
      return json({ ok: false, reason: rate.reason }, rate.reason === "rate_limited" ? 429 : 503, headers);
    }

    const urls = buildTeamPageUrls(company.domain);
    if (!urls.length) return json({ ok: false, reason: "company_domain_not_allowed" }, 422);

    // A missing robots file allows access; server/network/timeout errors fail closed.
    const robots = await fetchRobots(urls[0], { allowedRootDomain: company.domain, maxBytes: 65536, timeoutMs: 10000, totalTimeoutMs: 15000, userAgent: USER_AGENT });
    if (!robots.ok) return json({ ok: false, reason: "robots_unavailable" }, 503);

    const entries: Array<Record<string, unknown>> = [];
    const errors: Array<Record<string, string>> = [];
    for (const url of urls) {
      if (!isAllowedByRobots(robots.robotsText, new URL(url).pathname, USER_AGENT)) {
        errors.push({ url, reason: "robots_disallowed" });
        continue;
      }

      const urlHash = await sha256Hex(url);
      const { data: cached, error: cacheReadError } = await supabase
        .from("team_page_cache")
        .select("url, content_hash, cleaned_text, http_status, fetched_at, last_verified_at, ttl_days, byte_size")
        .eq("user_id", user.id).eq("company_id", company.id).eq("url_hash", urlHash).maybeSingle();
      if (cacheReadError) return json({ ok: false, reason: "cache_unavailable" }, 503);

      const cache = decideCache(cached);
      if (cache.hit) {
        entries.push({ url: cached.url, cleaned_text: cached.cleaned_text, http_status: cached.http_status, cache_hit: true, fetched_at: cached.fetched_at });
        continue;
      }

      const fetched = await safeFetch(url, { allowedRootDomain: company.domain, maxBytes: MAX_PAGE_BYTES, timeoutMs: 10000, totalTimeoutMs: 15000, userAgent: USER_AGENT });
      if (!fetched.ok) {
        errors.push({ url, reason: fetched.reason });
        continue;
      }

      const cleaned = sanitizeHtmlToText(new TextDecoder().decode(fetched.body), { maxBytes: MAX_PAGE_BYTES });
      const record = await buildCacheRecord({ userId: user.id, companyId: company.id, url, cleanedText: cleaned.cleanedText, httpStatus: fetched.status, ttlDays: CACHE_TTL_DAYS });
      const { error: cacheWriteError } = await supabase.from("team_page_cache").upsert(record, { onConflict: "user_id,url_hash" });
      if (cacheWriteError) {
        errors.push({ url, reason: "cache_write_failed" });
        continue;
      }
      entries.push({ url, cleaned_text: record.cleaned_text, http_status: fetched.status, cache_hit: false, fetched_at: record.fetched_at, truncated: cleaned.truncated });
    }

    // AI inference deliberately begins in Chunk 3; this is untrusted public-page text only.
    return json({ ok: true, entries, errors, ai_inference: "not_run" });
  } catch {
    return json({ ok: false, reason: "request_failed" }, 500);
  }
});
