import { validateInferredTeam, matchCandidates, CONFIDENCE_LABELS } from '../supabase/functions/_shared/hiringContactCore.js';

const inferred = { function: 'Engineering', team: 'Platform', seniority: 'senior' };
const v = validateInferredTeam(inferred);
if (!v.valid) process.exit(1);
const matches = matchCandidates(inferred, [
  { name: 'Alex', title: 'Engineering Manager', evidence_url: 'https://example.com/team', team: 'Platform', function: 'Engineering' },
  { name: 'Bob', title: 'Staff Engineer', team: 'Platform' },
  { name: 'Cathy', title: 'Office Manager' }
]);
const labels = matches.map(m => m.confidenceLabel);
if (labels[0] !== 'Likely hiring contact') process.exit(2);
if (labels[2] !== 'Unverified suggestion') process.exit(3);
console.log('ok');
