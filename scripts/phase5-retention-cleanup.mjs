/**
 * Phase 5 retention cleanup - candidates 90 days, cache TTL
 */
import { createClient } from '@supabase/supabase-js';

const supabaseUrl = process.env.SUPABASE_URL || process.env.VITE_SUPABASE_URL;
const supabaseServiceKey = process.env.SUPABASE_SERVICE_ROLE_KEY || process.env.STAGING_SUPABASE_SERVICE_ROLE_KEY;

if (!supabaseUrl || !supabaseServiceKey) {
  console.error('Missing supabase env');
  process.exit(1);
}

const supabase = createClient(supabaseUrl, supabaseServiceKey, { auth: { persistSession: false } });

async function run() {
  const cutoff = new Date(Date.now() - 90 * 24 * 60 * 60 * 1000).toISOString();
  // candidates older than 90 days
  const { error } = await supabase.from('hiring_manager_candidates').delete().or(`created_at.lt.${cutoff},last_verified_at.lt.${cutoff}`);
  if (error) console.error(error);
  else console.log('Candidates cleaned up older than 90 days');
}

run();
