# BATTLESTAR 002 — one useful act

**Intention:** inspect recovered branch source and retain reviewable evidence. This is a candidate host-level crossing, not a whole-OS release.

BATTLESTAR 001 verifies eleven exact source objects across the seven repositories and constructs a Free Graph packet. 002 invokes the pinned native Free Graph validator, then binds that exact packet ID in the purpose of CANNON's original two-entry Branch Work 009 plan. Native CANNON verifies the original planZ and CANNON Git objects, runs the pinned GHoT local system.hash of the source-report digest, and calls native reLATTE's signed crossing and HOLD. A separate verifier rereads source, GHoT records, transport, signatures and receiver journal. The wrapper renders the result as a portable review.html and JSON record.

The GHoT operation hashes the CANNON report digest (which binds the plan and graph ID), not the entire source collection directly. GHoT's underlying receipt is unsigned; reLATTE signs its crossing and receiver receipts. No canon selection, remote work or real owner identity is established.

## Run locally (Linux/Python 3.10+, Node 24, Git)
Use fresh trusted checkouts under a separate parent directory with the names in fleet/manifest.json, plus planZ. Preserve the user's existing working trees. All listed pins must be locally available; no fetch is performed by the runner. Exact runtime checkout heads are in PINS at the top of one_act.py. reLATTE requires its runtime dependency json-canonicalize 3.0.1 installed from a trusted source; this is not a fully escrowed dependency closure. Checkouts must be clean except installed reLATTE node_modules. Native verification needs the original absolute output location and local source objects.

From the candidate GRAFT branch:

    python3 fleet/fleet_inspect.py status /path/to/trusted-repos
    python3 -m unittest discover -s fleet -p 'test_*.py'
    python3 fleet/one_act.py run /path/to/trusted-repos /path/to/new-review
    python3 fleet/one_act.py verify /path/to/trusted-repos /path/to/new-review

Open new-review/review.html in a browser. No web service or account needed. The HTML is a rendering, not an independent cryptographic verifier. A failed run can retain partial output; do not publish it or overwrite it. Use a new destination for another run.

**Never publish native-private or local-home.** They may contain instance signing keys, local paths and journals. Do not upload the entire output. No original user data is needed for this specimen. Trusted pinned programs run locally with a reduced environment, but this is not an OS/network security sandbox. No automatic service startup or remote dispatch.

## Scope
GRAFT, Free Graph, CANNON, GHoT and reLATTE have executable roles. Workbench and Static OS enter as exact source witnesses and as the proposed receiving surfaces only. The portable page is NOT a native Workbench plugin and does not prove a booted OS. Next gate: import the reviewed result into Workbench as evidence-only, then add an explicit launch door in the Whole Body candidate and test actual host/boot persistence.

A one-shot development workflow is restricted to this branch and its workflow file. No schedule, persistent server, artifact upload, deployment, or additional source publication is requested.

## December 18 verification and receiving door
The bounded GitHub verification run at https://github.com/the-static-collective/GRAFT/actions/runs/50356438192 completed successfully on commit fe89e4cbe4a508a173c4344797f6513f2b0019ad. Logs record 5 passing wrapper tests, 11 fleet source records, 12 relations, actual local system.hash, receiver HOLD, 0 reported remote effects and cold signature verification true. No user-machine execution or physical boot is established.

The Workbench receiving door is now implemented on https://github.com/the-static-collective/static-workbench/tree/feat/battlestar-review-001 (4b641157ed9db46287f9141d06b3bdc6afaf886c), descended from the actual Whole Body HOUSE pin. Choose Review recovered work and select review.json; file remains browser-local and explicitly UNVERIFIED on import. Its route and browser tests have not been executed. The Static OS candidate https://github.com/the-static-collective/static-os/tree/integration/battlestar-review-002 updates HOUSE/ELF and triad pins without changing bundled organ versions. No new image/package build or boot test. The runner remains host-level and manual. Existing mains are unchanged.
