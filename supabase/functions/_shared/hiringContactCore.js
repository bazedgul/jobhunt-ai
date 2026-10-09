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

export function isAllowedDomain(hostname, allowedHosts = []) {
  if (!hostname) return false;
  const host = String(hostname).toLowerCase();
  if (host === 'localhost') return false;
  if (host === '127.0.0.1' || host === '[::1]') return false;
  if (host.startsWith('169.254.')) return false;
  if (host.startsWith('::ffff:169.254.')) return false;
  if (host.startsWith('10.')) return false;
  if (host.startsWith('172.')) {
    const p = host.split('.');
    const s = parseInt(p[1], 10);
    if (s >= 16 && s <= 31) return false;
  }
  if (host.startsWith('192.168.')) return false;
  if (host.startsWith('fc00:') || host.startsWith('fd00:')) return false;
  if (host.startsWith('fe80:')) return false;
  for (const ah of allowedHosts) {
    const a = String(ah).toLowerCase();
    if (a === host) return true;
    if (host.endsWith('.' + a)) return true;
  }
  return false;
}

export function computeConfidence(inferred, extracted) {
  const infTeam = (inferred?.team || '').toLowerCase();
  const infFunc = (inferred?.function || '').toLowerCase();
  const extTeam = (extracted?.team || '').toLowerCase();
  const extFunc = (extracted?.function || '').toLowerCase();
  const extTitle = (extracted?.title || '').toLowerCase();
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

export function validateInferredTeam(data) {
  if (!data || typeof data !== 'object') return { valid: false, error: 'Invalid inferred team data' };
  const req = ['function', 'team', 'seniority'];
  for (const k of req) {
    if (!data[k] || typeof data[k] !== 'string') return { valid: false, error: `Missing ${k}` };
  }
  return { valid: true };
}
