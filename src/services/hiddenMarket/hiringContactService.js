import { supabase } from '../../lib/supabase.js'

export async function inferHiringContacts({ companyId, jdText }) {
  if (!companyId || !jdText?.trim()) return { data: null, error: new Error('Company and job description are required') }
  const { data, error } = await supabase.functions.invoke('hiring-contacts', {
    body: { company_id: companyId, jd_text: jdText.trim() },
  })
  return { data, error }
}
