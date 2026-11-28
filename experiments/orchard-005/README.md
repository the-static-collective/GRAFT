# ORCHARD 005 — The Sensory Nursery

Local A/B audiovisual probe using original Haunted Toaster timeline state sampling and an intentionally small three-axis proxy renderer. Requires Node 22+, FFmpeg with libx264 and AAC, Python 3; no service or package install. This is not the production Toaster renderer.

## Local use

Starting with an ORCHARD 004 held narrowed study and its exact local WAV source (minimum four seconds):

```sh
node nursery.mjs prepare STUDY.json peace 0 REVIEW.json
```

Select a candidate slot in advance. Review exact study, scores and audio permissions. Edit a local copy of REVIEW.json: set decision=KEEP_FOR_BLIND_STUDY and audio_permission_attested=true only after actual permission. Then:

```sh
node nursery.mjs render STUDY.json REVIEW.json MUSIC.wav NEW_SESSION_DIR
```

The default random secret controls A/B ordering and session identity. Give the participant access only to the participant directory, locally; no key, study file, score identity, or motif label. Open participant/index.html in a browser. The four-second clips use the same decoded sound, while visual topology, motion amplitude and palette bleed follow native timeline states. Visual parameters not represented by this proxy are deliberately ignored. No upload or external transfer is authorized. Local operator retains private-key.json and must not reveal it before response. This is operator-masked, not a double-blind or population study.

Participants voluntarily describe both clips, record KEEP preference or both/neither/unsure/skip, and save a response file. Watching and permission are self-attested. A local participant code is pseudonymous, not an authenticated identity; do not use names or identifiable notes. Keep all files outside git.

```sh
node nursery.mjs receipt NEW_SESSION_DIR/participant/session.json NEW_SESSION_DIR/private-key.json RESPONSE.json NEW_RECEIPT.json
python next_probe.py RECEIPTS.json peace NEXT_PROBE.json
```

RECEIPTS.json is a local array of returned receipts. Every result remains reported, not reviewed truth. Original [MOTIF reasoning spine](https://github.com/the-static-collective/MOTIF/blob/main/motif/reason_spine.py), Git blob e8038ab4504523f6b15ace567d1a22b36583caff, ranks authored follow-up probes for competing semantic correspondence, general preference and generator coupling hypotheses. No automated parameter update. Receipt may be held locally as MEMENTO-style residue; no live MEMENTO admission or write. Negative or unsure reports are preserved.

## Verification and limits

Tests produce actual four-second MP4s with distinct file hashes and equal decoded audio hashes, verify separated blind labels, gate on exact study and audio identities, reject changed timeline and missing consent, and test native MOTIF's no-truth-promotion boundary. CI demo contains synthetic tone and fixture analysis only (the supplied 60-second analysis is not derived from the four-second tone); fixed test ordering is public and **not** a genuine blinded human trial. No real song analysis, production render, human response, learned grammar, or field transport proved. No public broadcast or merge. Real studies need authorized audio and matched native analysis; proxy results alone do not demonstrate emotional meaning. Next: real matched audio analysis, independent human responses, perceptual coding before unmasking, multiple songs and axis-only controls, then reviewed rule revision.
