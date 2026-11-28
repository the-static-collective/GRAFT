# ORCHARD 003 — The Wandering Bee

A local bounded discovery and native visual-score experiment. Extends ORCHARD 001–002. No dependency install, network, credentials, real corpus upload, render, radio publication or canon admission.

## Run

From this directory, using Node 22+:

```sh
node --test bee.test.mjs
node bee.mjs wander CATALOG.json INTENT.json NEW_REVIEW_DIR [SIA_OBSERVATIONS.json]
```

The optional final argument is a JSON array of original SIA observation objects, not newly fabricated evidence. CATALOG is a native HUMKIN Linkblocks portable graph. INTENT is a local human-authored passage/question:

```json
{"schema":"orchard.intent/v0","passage":"matthew.5.9","terms":["peace","mercy"],"seed":42,"associations":[]}
```

Optional associations have recording_id (exact sha256: identity), passage (same as intent), origin (memento-association, autodisco-lineage, or owner-note), and ref (local source reference). These are unverified operator-supplied leads, not live MEMENTO/Auto Disco reads. SIA observations are content-hash verified; only exact externalId=recording_id matches participate, which is a source claim rather than independent identity attestation.

The Bee scores shared catalog title/album tokens (2 each), source-observation title/motif/style/subject tokens (2 each), and presence of at least one association claim (1). It retains up to four positive candidates and one zero-evidence seeded exploratory candidate if available. Weights are heuristic, not probability; no lyrics/audio analysis, synonym or model-based semantic ranking, playability check, rights check, or assurance of actual complementarity. Native SIA compose() produces a visual recipe only for candidates with matching verified observations. Without an observation the recipe remains null. The discovery file is HOLD, includes source references and potentially private metadata, and stays local.

## Native Toaster handoff

Inspect discovery, choose one recording and verify permission for local visual study. Supply an actual local music file matching that candidate hash, plus an independently obtained compatible Toaster analysis for that recording, constraints and profile. Edit a copy of visual-review.template.json, setting recording_id, decision=KEEP_FOR_VISUAL_STUDY, music_permission_attested=true, analysis_binding=operator-attested-local-analysis, and analysis_sha256 to the digest of the exact analysis JSON. To calculate the latter:

```sh
node --input-type=module -e 'import {digest} from "../orchard-002/orchard.mjs"; import {readFileSync} from "node:fs"; console.log(digest(JSON.parse(readFileSync(process.argv[1],"utf8"))))' ANALYSIS.json
node bee.mjs family DISCOVERY.json REVIEW.json ANALYSIS.json CONSTRAINTS.json PROFILE.json MUSIC.mp3 NEW_STUDY_DIR
```

This calls original Toaster generateCandidateSet() and replayCandidateFamily() for six actual candidate score artifacts and resolved timelines. The chosen discovery/recording/recipe identities derive the root seed; SIA motif semantics are **not** translated into visual grammar yet. The analysis-to-audio binding and rights are unsigned operator attestations, not verified from decoding. The native fixture/profile/constraints bundled here are for tests, not actual song analysis. The result is HOLD; it is not the product UI six-up, a rendered video, a KEEP-authorized render or a broadcast segment. A separate real preview/render and owner continuation gate remain required.

## Lineage and tests

Byte-for-byte originals from [SIA src](https://github.com/the-static-collective/SIA/tree/main/src) (five modules) and [Haunted Toaster generation](https://github.com/the-static-collective/the-haunted-toaster/tree/main/src/full-measure/src/generation) (seven modules plus three original input files). Exact Git blob pins are in .github/workflows/orchard-002.yml; upstream files remain unmodified. Native HUMKIN Linkblocks from 002 remains the catalog validator. MEMENTO [UNDERSTORY](https://github.com/the-static-collective/MEMENTO/tree/main/understory) and [Auto Disco lineage](https://github.com/the-static-collective/the-autodisco/blob/main/server.ts) inspired the optional explicit claim input; no native live lookup or write. This is an experimental donor cut, not a production migration. Test media and observations are synthetic. Native fixture analysis is original upstream test data. Test report must be read from CI, not inferred from the presence of the workflow.

Next: connect actual owner-exported associations, map SIA motifs to typed Toaster constraints with explicit evidence and ablation, ingest real authorized analysis, use native rendering surface, and return a verified local playback/field-crossing receipt. Never treat metadata, checksums or discovery ranking as authority.
