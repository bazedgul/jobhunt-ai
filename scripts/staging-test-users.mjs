import { createClient } from '@supabase/supabase-js';
import fs from 'fs';

const envFile = '.env.staging';
let url, key;
if (fs.existsSync(envFile)) {
  const c = fs.readFileSync(envFile, 'utf8');
  const get = (k) => {
    const m = c.match(new RegExp(k + '=(.+)'));
    return m ? m[1].trim() : '';
  };
  url = get('STAGING_SUPABASE_URL');
  key = get('STAGING_SUPABASE_SERVICE_ROLE_KEY');
}
if (!url || !key) {
  console.error('staging migrations pending');
  process.exit(0);
}

const supabase = createClient(url, key, { auth: { autoRefreshToken: false, persistSession: false } });

async function checkTables() {
  const { error } = await supabase.from('target_companies').select('id').limit(1);
  if (error) {
    console.error('staging migrations pending');
    process.exit(0);
  }
}
checkTables();
