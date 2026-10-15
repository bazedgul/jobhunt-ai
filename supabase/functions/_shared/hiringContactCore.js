/**
 * Hiring Contact Discovery - Core Pure Logic (Phase 5)
 * Pure, framework-agnostic. No Deno-specific or Node-specific globals.
 */
export const CONFIDENCE_LEVELS = {
  HIGH: 'high',
  MEDIUM: 'medium',
  LOW: 'low',
};

export const CONFIDENCE_LABELS = {
  high: 'Likely hiring contact',
  medium: 'Likely hiring contact',
  low: 'Unverified suggestion',
};

export function normalizeText(text) {
  if (!text) return '';
  return String(text).replace(/<[^>]*>/g, ' ').replace(/\s+/g, ' ').trim();
}

export function isPrivateIP(hostname) {
  if (!hostname) return true;
  const h = String(hostname).toLowerCase();
  if (h === 'localhost' || h === '127.0.0.1' || h === '[::1]') return true;
  if (h.startsWith('169.254.')) return true;
  if (h.startsWith('::ffff:169.254.')) return true;
  if (h.startsWith('10.')) return true;
  if (h.startsWith('172.')) {
    const p = h.split('.');
    if (p.length >= 2) {
      const s = parseInt(p[1], 10);
      if (!Number.isNaN(s) && s >= 16 && s <= 31) return true;
    }
  }
  if (h.startsWith('192.168.')) return true;
  if (h.startsWith('fc00:') || h.startsWith('fd00:')) return true;
  if (h.startsWith('fe80:')) return true;
  return false;
}

export function isAllowedDomain(hostname, allowedHosts = []) {
  if (!hostname) return false;
  if (isPrivateIP(hostname)) return false;
  const host = String(hostname).toLowerCase();
  for (const ah of allowedHosts) {
    const a = String(ah).toLowerCase();
    if (!a) continue;
    if (a === host) return true;
    if (host.endsWith('.' + a)) return true;
  }
  return false;
}

export function computeConfidence(inferred, extracted) {
  const infTeam = (inferred?.team || '').toLowerCase().trim();
  const infFunc = (inferred?.function || '').toLowerCase().trim();
  const extTeam = (extracted?.team || '').toLowerCase().trim();
  const extFunc = (extracted?.function || '').toLowerCase().trim();
  const extTitle = (extracted?.title || '').toLowerCase().trim();
  const hasDirectTeam = infTeam && extTeam && infTeam === extTeam;
  const hasDirectRole = infFunc && extFunc && infFunc === extFunc;
  const hasStrongTitle = extTitle && infFunc && (extTitle.includes(infFunc) || extTitle.includes('engineer') || extTitle.includes('engineering'));
  if (hasDirectTeam && (hasDirectRole || hasStrongTitle)) return CONFIDENCE_LEVELS.HIGH;
  if (hasStrongTitle || hasDirectRole) return CONFIDENCE_LEVELS.MEDIUM;
  return CONFIDENCE_LEVELS.LOW;
}

export function buildMatchReason(inferred, extracted, confidence) {
  if (confidence === CONFIDENCE_LEVELS.HIGH) return 'Direct public linkage between person and inferred team/role.';
  if (confidence === CONFIDENCE_LEVELS.MEDIUM) return 'Role relevant but specific vacancy responsibility not directly stated.';
  return 'Title/indirect evidence only; no direct team/role linkage stated.';
}

export function matchCandidates(inferred, extractedEntries = []) {
  const res = [];
  for (const e of extractedEntries) {
    const confidence = computeConfidence(inferred, e);
    res.push({
      name: e.name || 'Unknown',
      title: e.title || '',
      source: e.source || 'team_page',
      confidence,
      confidenceLabel: CONFIDENCE_LABELS[confidence],
      evidence_url: e.evidence_url || null,
      match_reason: buildMatchReason(inferred, e, confidence),
    });
  }
  return res;
}

export function rankCandidates(inferred, extractedEntries = []) {
  const seen = new Set();
  const rank = { [CONFIDENCE_LEVELS.HIGH]: 0, [CONFIDENCE_LEVELS.MEDIUM]: 1, [CONFIDENCE_LEVELS.LOW]: 2 };
  return matchCandidates(inferred, extractedEntries)
    .filter((candidate) => candidate.name !== 'Unknown' && candidate.title)
    .filter((candidate) => {
      const key = `${candidate.name.toLowerCase()}|${candidate.title.toLowerCase()}|${candidate.evidence_url || ''}`;
      if (seen.has(key)) return false;
      seen.add(key);
      return true;
    })
    .sort((a, b) => rank[a.confidence] - rank[b.confidence] || a.name.localeCompare(b.name));
}

export function extractPublicCandidates(text, evidenceUrl = '') {
  const source = normalizeText(text);
  const results = [];
  const seen = new Set();
  const title = '(?:Chief|VP|Vice President|Director|Head|Lead|Staff|Senior|Engineering|Product|People|Talent|Recruiting|Recruiter|Hiring|Manager)[^.!?;\n]{0,60}';
  const pattern = new RegExp(`\\b([A-Z][a-z]{1,24}(?:\\s+[A-Z][a-z]{1,24}){1,3})\\s*[—–-]\\s*(${title})`, 'g');
  let match;
  while ((match = pattern.exec(source)) && results.length < 25) {
    const name = match[1].trim();
    const jobTitle = match[2].trim().replace(/\s+/g, ' ');
    const key = `${name.toLowerCase()}|${jobTitle.toLowerCase()}`;
    if (!seen.has(key) && name.split(' ').length >= 2) {
      seen.add(key);
      results.push({ name, title: jobTitle, source: 'team_page', evidence_url: evidenceUrl });
    }
  }
  return results;
}

export function validateInferredTeam(data) {
  if (!data || typeof data !== 'object') return { valid: false, error: 'Invalid inferred team data' };
  const req = ['function', 'team', 'seniority'];
  for (const k of req) {
    if (!data[k] || typeof data[k] !== 'string' || !data[k].trim()) return { valid: false, error: `Missing ${k}` };
  }
  return { valid: true };
}
