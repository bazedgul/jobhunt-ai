import { serve } from "https://deno.land/std@0.177.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2.39.0";
import { isAllowedDomain } from "../_shared/hiringContactCore.js";

const SUPABASE_URL = Deno.env.get("SUPABASE_URL") || Deno.env.get("STAGING_SUPABASE_URL");
const SUPABASE_SERVICE_ROLE = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") || Deno.env.get("STAGING_SUPABASE_SERVICE_ROLE_KEY");

function parseUrl(s) {
  try { return new URL(s); } catch { return null; }
}

serve(async (req) => {
  if (req.method !== "POST") return new Response(JSON.stringify({ error: "Method not allowed" }), { status: 405 });
  try {
    const { company_id, job_ref, jd_text, allowed_hosts = [] } = await req.json();
    if (!company_id || !jd_text) return new Response(JSON.stringify({ error: "Missing required fields" }), { status: 400 });
    const supabase = createClient(SUPABASE_URL, SUPABASE_SERVICE_ROLE, { auth: { autoRefreshToken: false, persistSession: false } });
    const authHeader = req.headers.get("Authorization") || "";
    const token = authHeader.replace("Bearer ", "");
    const { data: { user }, error: authErr } = await supabase.auth.getUser(token);
    if (authErr || !user) return new Response(JSON.stringify({ error: "Unauthorized" }), { status: 401 });
    const userId = user.id;
    const { data: company } = await supabase.from("target_companies").select("*").eq("id", company_id).eq("user_id", userId).single();
    if (!company) return new Response(JSON.stringify({ error: "Company not found" }), { status: 403 });
    const hosts = [...allowed_hosts, company.domain].filter(Boolean);
    // basic rate limit check placeholder
    return new Response(JSON.stringify({ ok: true, company_id, hosts }), { status: 200 });
  } catch (e) {
    return new Response(JSON.stringify({ error: e.message }), { status: 500 });
  }
});
