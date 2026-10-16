import { serve } from "https://deno.land/std@0.177.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2.39.0";
import { fetchRobots, isAllowedByRobots, safeFetch } from "../_shared/safeFetch.js";
import { buildCacheRecord, buildTeamPageUrls, decideCache, interpretRateLimitRpc, isOwnedCompany, sanitizeHtmlToText, sha256Hex } from "../_shared/hiringContactFetchCore.js";
import { rankCandidates } from "../_shared/hiringContactCore.js";
import { extractPublicCandidates } from "../_shared/hiringContactCore.js";
import { inferTeam } from "../_shared/hiringContactInference.js";

const SUPABASE_URL = Deno.env.get("SUPABASE_URL");
const SUPABASE_ANON_KEY = Deno.env.get("SUPABASE_ANON_KEY");
const SUPABASE_SERVICE_ROLE_KEY = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");
const ACTION = "hiring_contacts_fetch";
const USER_AGENT = "JobHuntAI-HiringContacts/1.0 (+https://jobhunt-ai.com/bot)";
const ALLOWED_ORIGIN = Deno.env.get("HIRING_CONTACTS_ALLOWED_ORIGIN") || "https://jobhunt-ai.com";
const GROQ_API_KEY = Deno.env.get("GROQ_API_KEY");

function corsHeaders(req: Request) {
  const origin = req.headers.get("Origin");
  return origin === ALLOWED_ORIGIN ? {
    "access-control-allow-origin": ALLOWED_ORIGIN,
    "access-control-allow-headers": "authorization, apikey, content-type, x-client-info, x-supabase-api-version",
    "access-control-allow-methods": "POST, OPTIONS",
    "vary": "Origin",
  } : {};
}
function json(req: Request, body: Record<string, unknown>, status = 200, headers: Record<string, string> = {}) {
  return new Response(JSON.stringify(body), { status, headers: { "content-type": "application/json; charset=utf-8", ...corsHeaders(req), ...headers } });
}
function isUuid(value: unknown) {
  return typeof value === "string" && /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(value);
}
function normalizeCompany(value: unknown) {
  return String(value || '').toLowerCase().replace(/&/g, 'and').replace(/[^a-z0-9]+/g, ' ').replace(/\b(inc|llc|ltd|limited|corp|corporation|company)\b/g, '').replace(/\s+/g, ' ').trim()
}
async function applyRateLimit(admin: any, userId: string, action = ACTION, windowSeconds = 3600, max = 5) {
  const { data, error } = await admin.rpc("check_and_increment_edge_rate_limit", {
    p_user_id: userId, p_action: action, p_window_seconds: windowSeconds, p_max: max,
  }).single();
  const result = interpretRateLimitRpc(data);
  return !error && result.valid ? result : { valid: false, allowed: false, retryAfterSeconds: 0 };
}
async function callLLM({ prompt }: { prompt: string }) {
  if (!GROQ_API_KEY) throw new Error("ai_unavailable");
  const controller = new AbortController(); const timer = setTimeout(() => controller.abort(), 10000);
  try {
    const response = await fetch("https://api.groq.com/openai/v1/chat/completions", { method: "POST", signal: controller.signal, headers: { Authorization: `Bearer ${GROQ_API_KEY}`, "content-type": "application/json" }, body: JSON.stringify({ model: "llama-3.1-8b-instant", temperature: 0, response_format: { type: "json_object" }, messages: [{ role: "user", content: prompt }] }) });
    if (!response.ok) throw new Error("ai_failed");
    const payload = await response.json();
    return payload?.choices?.[0]?.message?.content || "";
  } finally { clearTimeout(timer); }
}

serve(async (req) => {
  if (req.method === "OPTIONS") {
    if (req.headers.get("Origin") !== ALLOWED_ORIGIN) return new Response(null, { status: 403 });
    return new Response(null, { status: 204, headers: corsHeaders(req) });
  }
  if (req.method !== "POST") return json(req, { ok: false, reason: "method_not_allowed" }, 405);
  if (!SUPABASE_URL || !SUPABASE_ANON_KEY || !SUPABASE_SERVICE_ROLE_KEY) return json(req, { ok: false, reason: "service_unavailable" }, 503);
  const token = (req.headers.get("Authorization") || "").replace(/^Bearer\s+/i, "").trim();
  if (!token) return json(req, { ok: false, reason: "unauthorized" }, 401);
  let body: { company_id?: unknown, jd_text?: unknown };
  try { body = await req.json(); } catch { return json(req, { ok: false, reason: "invalid_json" }, 400); }
  if (!isUuid(body.company_id)) return json(req, { ok: false, reason: "invalid_company_id" }, 400);
  if (body.jd_text !== undefined && (typeof body.jd_text !== "string" || body.jd_text.length > 20000)) return json(req, { ok: false, reason: "invalid_jd_text" }, 400);

  try {
    // This client carries the caller's JWT: ownership reads are RLS-enforced.
    const userClient = createClient(SUPABASE_URL, SUPABASE_ANON_KEY, { global: { headers: { Authorization: `Bearer ${token}` } }, auth: { persistSession: false, autoRefreshToken: false } });
    const { data: authData, error: authError } = await userClient.auth.getUser(token);
    const user = authData?.user;
    if (authError || !user) return json(req, { ok: false, reason: "unauthorized" }, 401);
    const { data: company, error: companyError } = await userClient.from("target_companies").select("id, user_id, name, domain").eq("id", body.company_id).maybeSingle();
    if (companyError) return json(req, { ok: false, reason: "company_lookup_failed" }, 503);
    if (!isOwnedCompany(company, user.id)) return json(req, { ok: false, reason: "company_not_found" }, 404);
    if (!company.domain) return json(req, { ok: false, reason: "company_domain_missing" }, 422);
    const companyNameKey = normalizeCompany(company.name);
    const domainKey = normalizeCompany(company.domain.split('.')[0]);
    const { data: networkConnections } = await userClient.from('network_connections').select('id, full_name, company_raw, company_norm, position, profile_url').eq('user_id', user.id).limit(50000);
    const linkedCandidates = (networkConnections || []).filter((connection: any) => {
      const key = normalizeCompany(connection.company_norm || connection.company_raw);
      return key && (key === companyNameKey || key === domainKey || key.includes(companyNameKey) || companyNameKey.includes(key));
    }).map((connection: any) => ({ name: connection.full_name, title: connection.position || 'Connection', source: 'linkedin_connection', evidence_url: connection.profile_url || null, connection_id: connection.id }));

    // The privileged client is used only after JWT + RLS ownership validation.
    const admin = createClient(SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY, { auth: { persistSession: false, autoRefreshToken: false } });
    const rate = await applyRateLimit(admin, user.id);
    if (!rate.valid) return json(req, { ok: false, reason: "rate_limit_unavailable" }, 503);
    if (!rate.allowed) return json(req, { ok: false, reason: "rate_limited" }, 429, { "retry-after": String(rate.retryAfterSeconds) });

    const urls = buildTeamPageUrls(company.domain);
    if (!urls.length) return json(req, { ok: false, reason: "company_domain_not_allowed" }, 422);
    const robots = await fetchRobots(urls[0], { allowedRootDomain: company.domain, maxBytes: 65536, timeoutMs: 10000, totalTimeoutMs: 15000, userAgent: USER_AGENT });
    if (!robots.ok) return json(req, { ok: false, reason: "robots_unavailable" }, 503);

    const entries: Array<Record<string, unknown>> = [];
    const errors: Array<Record<string, string>> = [];
    for (const url of urls) {
      if (!isAllowedByRobots(robots.robotsText, new URL(url).pathname, USER_AGENT)) { errors.push({ url, reason: "robots_disallowed" }); continue; }
      const urlHash = await sha256Hex(url);
      const { data: cached, error: cacheReadError } = await userClient.from("team_page_cache").select("url, content_hash, cleaned_text, extracted_json, http_status, fetched_at, last_verified_at, ttl_days").eq("user_id", user.id).eq("company_id", company.id).eq("url_hash", urlHash).maybeSingle();
      if (cacheReadError) return json(req, { ok: false, reason: "cache_unavailable" }, 503);
      if (decideCache(cached).hit) { entries.push({ url: cached.url, cleaned_text: cached.cleaned_text, extracted_json: cached.extracted_json || {}, http_status: cached.http_status, cache_hit: true, fetched_at: cached.fetched_at }); continue; }
      const fetched = await safeFetch(url, { allowedRootDomain: company.domain, maxBytes: 200000, timeoutMs: 10000, totalTimeoutMs: 15000, userAgent: USER_AGENT });
      if (!fetched.ok) { errors.push({ url, reason: fetched.reason }); continue; }
      const cleaned = sanitizeHtmlToText(new TextDecoder().decode(fetched.body), { maxBytes: 200000 });
      const extractedCandidates = extractPublicCandidates(cleaned.cleanedText, url);
      const record = await buildCacheRecord({ userId: user.id, companyId: company.id, url, cleanedText: cleaned.cleanedText, httpStatus: fetched.status, extractedJson: { candidates: extractedCandidates }, ttlDays: 7 });
      const { error: cacheWriteError } = await admin.from("team_page_cache").upsert(record, { onConflict: "user_id,url_hash" });
      if (cacheWriteError) { errors.push({ url, reason: "cache_write_failed" }); continue; }
      entries.push({ url, cleaned_text: record.cleaned_text, extracted_json: record.extracted_json || {}, http_status: fetched.status, cache_hit: false, fetched_at: record.fetched_at, truncated: cleaned.truncated });
    }
    let inference: unknown = "not_run";
    if (body.jd_text?.trim()) {
      const aiRate = await applyRateLimit(admin, user.id, "hiring_contacts_inference", 86400, 20);
      if (!aiRate.valid) inference = { ok: false, reason: "ai_rate_limit_unavailable" };
      else if (!aiRate.allowed) inference = { ok: false, reason: "ai_rate_limited", retry_after_seconds: aiRate.retryAfterSeconds };
      else inference = await inferTeam({ jdText: body.jd_text, companyName: company.domain, callLLM });
    }
    const inferred = inference && typeof inference === "object" && "inference" in inference ? (inference as any).inference : null;
    const extractedCandidates = entries.flatMap((entry: any) => Array.isArray(entry.extracted_json?.candidates)
      ? entry.extracted_json.candidates.map((candidate: any) => ({ ...candidate, evidence_url: candidate.evidence_url || entry.url }))
      : []).concat(linkedCandidates);
    const candidates = extractedCandidates.length ? rankCandidates(inferred || {}, extractedCandidates) : [];
    let candidateWriteWarning: string | null = null;
    if (candidates.length) {
      const rows = [];
      for (const candidate of candidates) rows.push({ user_id: user.id, company_id: company.id, name: candidate.name, title: candidate.title, source: candidate.source, confidence: candidate.confidence === 'high' ? 0.9 : candidate.confidence === 'medium' ? 0.65 : 0.35, evidence_url: candidate.evidence_url, match_reason: candidate.match_reason, last_verified_at: new Date().toISOString(), candidate_key: await sha256Hex(`${company.id}|${candidate.name}|${candidate.title}|${candidate.evidence_url || ''}`) });
      const { error: candidateWriteError } = await admin.from('hiring_manager_candidates').upsert(rows, { onConflict: 'user_id,company_id,candidate_key' });
      if (candidateWriteError) candidateWriteWarning = 'candidate_persistence_unavailable';
    }
    return json(req, { ok: true, entries, errors, inference, candidates, ...(candidateWriteWarning ? { candidate_write_warning: candidateWriteWarning } : {}) });
  } catch { return json(req, { ok: false, reason: "request_failed" }, 500); }
});
