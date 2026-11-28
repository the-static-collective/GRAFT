# ORCHARD 002 — The First Blossom

Native-format local bridge, extending ORCHARD 001 in the same review branch. Node 22+, zero installed dependencies. It does not contact a server, publish radio, render Toaster candidates, or admit MEMENTO canon. The selected track is explicitly operator-supplied; it does not infer thematic complementarity.

## Use

From this directory:

```sh
node --test orchard.test.mjs
node orchard.mjs prepare BACKUP.json TAKE_ID CATALOG.json MUSIC.mp3 orchard-local review
```

BACKUP.json is WITNESS's original audio package v1; choose the exact recording_id of an authorized local take. CATALOG.json is the HUMKIN Mesh Radio **Export portable graph** file, not a database export. MUSIC.mp3 is one local catalog-matched recording. All inputs stay local. Use a new output directory outside a Git checkout.

Review the proposed crossing, exact hashes and draft program. The generated review.template.json is HOLD. Only after obtaining permission from the reader and music rights holder for this exact local preview, copy that file to review/decision.json, change decision to KEEP_LOCAL and the two permission attestations to true. Those attestations are unsigned local statements; do not treat them as transferable grants. Then:

```sh
node orchard.mjs stage BACKUP.json TAKE_ID CATALOG.json MUSIC.mp3 orchard-local local-preview review/decision.json
```

Open preview.m3u locally in an appropriate player. This stages original bytes without transcoding or media sniffing; a checksum proves byte integrity, not decodability, content, or permission. The proposed program is not a valid production scheduler command. The returned receipt records staging, not playback. No outward capsule is authorized; no cross-device transfer of real audio until recipient-specific consent and authenticated local decisions are implemented.

## Native lineage

- [WITNESS app.js](https://github.com/the-static-collective/WITNESS/blob/feature/free-witness-expedition-001/prototype/app.js), blob cef300d3753da72973bd44b27cfa20c91fc5124a: recording creation, v1 export/import. Adapter intentionally requires checksum even where upstream importer permits an absent one. Only Matthew 5 and one explicitly selected take. Reader names, room identifiers and session metadata do not enter outputs.
- [HUMKIN links.mjs](https://github.com/the-static-collective/HUMKIN/blob/main/fm/mesh-radio/links.mjs), blob fcd6bfc203a5b532315657b7aa69951a4061870a: copied byte-for-byte under native/ for actual validate and nextCompost execution. Restrict candidate graph to local supplied bytes. No hosted route fetch. Original source remains owned by HUMKIN.
- [Radio House program schema](https://github.com/the-static-collective/HUMKIN/blob/main/core/contracts/program.v1.schema.json), blob 32619492dee8748f969496cf68211af40e7ff593: draft shape only; schema validator integration remains pending.
- [MEMENTO crossing template](https://github.com/the-static-collective/MEMENTO/blob/main/crossings/_template.md), blob 763791b2d605f0c164dcfca4fd253afed517d862: local proposed Markdown with no authority, not an actual owner-repository admission.
- [Haunted Toaster](https://github.com/the-static-collective/the-haunted-toaster): next stage should consume a locally selected audio composition through its normal candidate/KEEP surface, not invent a render receipt. Native Toaster render, multiple-track semantic retrieval, actual two-device transfer, and authenticated return are unproved.
- [TranchNode](https://github.com/the-static-collective/tranchnode/blob/main/CONTINUITY.md): next gate requires attributable scope, lineage and recipient-local authority, not self-issued unsigned grant claims.

Tests use synthetic byte fixtures in the actual interchange formats, not human recordings or real playable music. CI runs the exact upstream blob check and nine contract tests plus the previous eight ORCHARD 001 regression tests. Report CI conclusion only after observing it.
