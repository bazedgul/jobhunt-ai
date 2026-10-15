import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import {
  CONFIDENCE_LABELS,
  CONFIDENCE_LEVELS,
  computeConfidence,
  matchCandidates,
  rankCandidates,
  extractPublicCandidates,
  validateInferredTeam,
} from '../supabase/functions/_shared/hiringContactCore.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, '..');

let passed = 0, failed = 0;
function assert(cond, msg) {
  if (cond) { passed++; }
  else { failed++; console.error('FAIL:', msg); }
}

console.log('--- Phase 5 Core Logic Tests ---');
assert(CONFIDENCE_LABELS.low === 'Unverified suggestion', 'Low label is Unverified suggestion');
assert(CONFIDENCE_LABELS.high === 'Likely hiring contact', 'High label correct');
assert(CONFIDENCE_LABELS.medium === 'Likely hiring contact', 'Medium label correct');

const high = computeConfidence({ team: 'Platform', function: 'Engineering' }, { team: 'Platform', function: 'Engineering', title: 'Engineering Manager' });
assert(high === CONFIDENCE_LEVELS.HIGH, 'High confidence direct match');

const med = computeConfidence({ team: 'Platform', function: 'Engineering' }, { title: 'Staff Engineer' });
assert(med === CONFIDENCE_LEVELS.MEDIUM, 'Medium confidence title match');

const low = computeConfidence({ team: 'Data', function: 'ML' }, { title: 'Office Manager' });
assert(low === CONFIDENCE_LEVELS.LOW, 'Low confidence');

const inferred = { function: 'Engineering', team: 'Platform', seniority: 'senior' };
assert(validateInferredTeam(inferred).valid, 'Valid inferred team');
assert(!validateInferredTeam({}).valid, 'Invalid empty');

const matches = matchCandidates(inferred, [{ name: 'Alex', title: 'Engineering Manager', evidence_url: 'https://example.com/team', source: 'team_page', team: 'Platform', function: 'Engineering' }]);
assert(matches[0].confidence === CONFIDENCE_LEVELS.HIGH, 'Match gives high');
assert(matches[0].confidenceLabel === 'Likely hiring contact', 'Label correct');
assert(!matches[0].confidenceLabel.includes('confirmed'), 'No confirmed wording');
const ranked = rankCandidates(inferred, [
  { name: 'Unknown', title: 'Engineer' },
  { name: 'Alex', title: 'Engineering Manager', evidence_url: 'https://example.com/team', team: 'Platform', function: 'Engineering' },
  { name: 'Alex', title: 'Engineering Manager', evidence_url: 'https://example.com/team', team: 'Platform', function: 'Engineering' },
  { name: 'Sam', title: 'Office Manager', team: 'Data', function: 'ML' },
]);
assert(ranked.length === 2 && ranked[0].name === 'Alex' && ranked[1].name === 'Sam', 'Candidates are deduplicated, filtered, and ranked');
const extracted = extractPublicCandidates('Alex Johnson — VP Engineering. Jane Doe - Head of Product.', 'https://acme.com/team');
assert(extracted.length === 2 && extracted[0].evidence_url.includes('/team'), 'Public candidate extraction keeps clear name/title evidence');

const coreSrc = fs.readFileSync(path.join(ROOT, 'supabase/functions/_shared/hiringContactCore.js'));
const coreStr = coreSrc.toString();
assert(!coreStr.includes('Deno.'), 'No Deno global');
assert(!coreStr.includes('process.'), 'No process global');

console.log(`Phase 5 tests: ${passed} passed, ${failed} failed`);
process.exit(failed === 0 ? 0 : 1);
