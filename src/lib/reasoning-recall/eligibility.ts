/**
 * Eligibility (Recall 2.0): the pure gate deciding whether a question may
 * enter the eligible pool of a recall session.
 *
 * Eligible = ACTIVE ∧ VERIFIED ∧ !excluded ∧ manualPriority ≠ IGNORE
 *            ∧ any source link with cohortDay ≤ cutoff
 *            ∧ any source link matching the subject scope
 *
 * The study-day cutoff is explicit (cohortDay), never inferred from
 * timestamps; cumulative scope means every day ≤ cutoff counts.
 */

export interface SourceLinkInfo {
  cohortDay: number;
  subject: string | null;
}

export interface EligibilityInput {
  status: string; // ACTIVE | ARCHIVED
  verificationStatus: string; // VERIFIED | NEEDS_VERIFICATION | NEEDS_REVIEW | INVALID | REJECTED
  excluded: boolean;
  manualPriority: string; // HIGH | NORMAL | LOW | IGNORE
  sourceLinks: SourceLinkInfo[];
  cutoffDay: number;
  /** null or "ALL" = everything; otherwise the canonical subject name. */
  subjectScope: string | null;
}

/** True when the source link's cohort day is within the cumulative scope. */
export function inCumulativeScope(link: SourceLinkInfo, cutoffDay: number): boolean {
  return link.cohortDay <= cutoffDay;
}

/**
 * True when any source link's subject matches the scope. A null/"ALL" scope
 * matches everything; a concrete scope never matches null-subject sources.
 */
export function scopeMatches(subjects: (string | null)[], scope: string | null): boolean {
  if (scope == null || scope === "ALL") return true;
  return subjects.some((s) => s !== null && s === scope);
}

export function isEligible(q: EligibilityInput): boolean {
  if (q.status !== "ACTIVE") return false;
  if (q.verificationStatus !== "VERIFIED") return false;
  if (q.excluded) return false;
  if (q.manualPriority === "IGNORE") return false;
  if (!q.sourceLinks.some((l) => inCumulativeScope(l, q.cutoffDay))) return false;
  return scopeMatches(
    q.sourceLinks.map((l) => l.subject),
    q.subjectScope,
  );
}