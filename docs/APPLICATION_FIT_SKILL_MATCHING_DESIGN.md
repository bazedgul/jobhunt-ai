# Application Fit Skill-Matching Design Note

Phase 2 design decision for `Estimated Application Fit`.

- Required and preferred skills are extracted separately. Required skills are the primary fit signal; preferred skills are supplementary and never rescue an explicit required-skill failure.
- Skill aliases are normalized deterministically before comparison: `React.js`, `ReactJS`, and `react` become `react`; equivalent Node, Next, TypeScript, PostgreSQL, AWS, and GCP spellings use the same rule.
- A missing required skill reduces required-skill match by one unit per missing skill. The scorer will expose matched and missing lists; it will not silently convert unknown extraction into zero.
- Transferable skills are not automatically counted in Stage 1. They may appear as a separately labeled suggestion in a later phase, never as a direct match.
- Embedding similarity is not used in the initial release. It may be added only behind an explicit versioned fallback, with an evidence threshold and tests showing that exact/alias matching remains preferred.
- If required skills cannot be extracted or evaluated, the required feature is `unknown` and the final scorer must return `review_manually`, not a fabricated score.

This is a deterministic baseline, not an empirically calibrated skills model.
