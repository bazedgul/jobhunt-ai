import { serve } from "https://deno.land/std@0.177.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2.39.0";
import { isAllowedDomain, isPrivateIP, validateInferredTeam, matchCandidates } from "../_shared/hiringContactCore.js";

const SUPABASE_URL = Deno.env.get("SUPABASE_URL") || Deno.env.get("STAGING_SUPABASE_URL");
const SUPABASE_SERVICE_ROLE = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") || Deno.env.get("STAGING_SUPABASE_SERVICE_ROLE_KEY");

function getDomain(host) {
  try {
    const u = new URL(host.startsWith('http') ? host : 'https://' + host);
    return u.hostname;
  } catch { return null; }
}

function sha256(text) {
  return crypto.subtle.digest('SHA-256', new TextEncoder().encode(text)).then(buf => {
    const arr = Array.from(new Uint8Array(buf));
    return arr.map(b => b.toString(16).padStart(2,'0')).join('');
  });
}

serve(async (req) => {
  if (req.method !== "POST") return new Response(JSON.stringify({ error: "Method not allowed" }), { status: 405 });
  try {
    const body = await req.json();
    const { company_id, jd_text } = body;
    if (!company_id || !jd_text) return new Response(JSON.stringify({ error: "Missing required fields" }), { status: 400 });
    if (!SUPABASE_URL || !SUPABASE_SERVICE_ROLE) return new Response(JSON.stringify({ error: "Missing env" }), { status: 500 });
    const supabase = createClient(SUPABASE_URL, SUPABASE_SERVICE_ROLE, { auth: { persistSession: false } });
    const authHeader = req.headers.get("Authorization") || "";
    const token = authHeader.replace("Bearer ", "");
    const { data: { user }, error: authErr } = await supabase.auth.getUser(token);
    if (authErr || !user) return new Response(JSON.stringify({ error: "Unauthorized" }), { status: 401 });
    const userId = user.id;
    const { data: company } = await supabase.from("target_companies").select("*").eq("id", company_id).eq("user_id", userId).single();
    if (!company) return new Response(JSON.stringify({ error: "Company not found" }), { status: 403 });
    return new Response(JSON.stringify({ ok: true }), { status: 200 });
  } catch (e) {
    return new Response(JSON.stringify({ error: e.message }), { status: 500 });
  }
});
