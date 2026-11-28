# ORCHARD 004 — SYNESTHESIA

Controlled local constraint translation, extending the Wandering Bee. Uses the original pinned SIA recipe verifier and Haunted Toaster candidate generator/replay from 003, and its existing local visual-study review. No new dependency, database, network call, rendering or publication.

## Hypotheses, not laws

| Source atom | Typed creative constraint | Hypothesis |
| --- | --- | --- |
| shelter | topology.allowed intersect circle | enclosure proxy |
| peace | motion.amplitude.max <= 0.30 | lower-motion proxy |
| reconciliation | palette.bleed.min >= 0.50 | blending proxy |
| agitation | motion.amplitude.min >= 0.55 | conflict / negative control |

Only operator-selected atoms present in a verified native visual recipe may act. Trace includes original source atom lineage, before/after constraint and explicit hypothesis. A rule never widens the base garment or overrides a conflicting rule. Empty intersections return HOLD_CONFLICT and no treatment. Unknown rules and unevidenced atoms refuse. Already-satisfied constraints are NO_CHANGE. These correspondences are hand-authored, not learned, theological or perceptually verified.

## Run

From this directory, Node 22+:

```sh
node --test synesthesia.test.mjs
node synesthesia.mjs prepare DISCOVERY.json VISUAL_REVIEW.json BASE.json PROFILE.json NEW_REVIEW_DIR
```

Use the original ORCHARD 003 discovery and operator-approved visual review. Choose only the desired available_terms in the resulting constraint-review.template.json (copy to a separate local review file); set decision=KEEP_FOR_CONSTRAINT_STUDY. The study binds the source discovery, prior visual review, selected recipe, original garment and renderer profile by hash.

```sh
node synesthesia.mjs study DISCOVERY.json VISUAL_REVIEW.json ANALYSIS.json BASE.json PROFILE.json MUSIC.mp3 CONSTRAINT_REVIEW.json NEW_STUDY_DIR
```

Requires exact local music bytes and prior attested analysis/permission. Inputs remain local. The output directory must not exist and should be outside a repository. The report contains native baseline, treatment, and each leave-one-rule-out family. Same analysis, profile and root seed across conditions; only the constraint pack changes. Compare by candidate slot rather than positional index, record shortfalls, score/timeline hashes and actual selected axis values. Native replay and score constraints are checked. Seed is shared but the generator derives candidate seeds from baseline identity, so changes may propagate across axes; the ablations measure the total causal effect of a rule within this generator, not an isolated visual variable or a human perceptual effect.

Fixtures use original sparse Toaster test analysis and synthetic music bytes, not a real song or authenticated media consent. No verified analysis-to-audio binding, renderer output, subjective evaluation, field transport, canon admission or broadcast. All results remain HOLD.

Native source lineage and fingerprints inherited from ORCHARD 002/003, verified by the existing workflow. Next: actual local audio analysis, rendered previews and blinded human evaluation of these correspondences; do not infer semantic success from distinct hashes.
