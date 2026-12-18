# BATTLESTAR 001 — fleet inspection

Stacked on GRAFT ATTEND-001 (73944d911e8fabb600533eb4e6b848b61ca49508), not a replacement for it. Eleven exact public source pins across seven independently owned repositories were reread through the GitHub API on 2026-12-18 and matched their blob IDs. The manifest records nine documented relationships and three proposed crossings. It does not assert compatible revisions or rerun historical experiments.

## Use locally

Place trusted local Git checkouts named reLATTE, GRAFT, free-graph, CANNON, GHoT, static-workbench and static-os under a common parent. They need the pinned commit objects, not necessarily the pinned branch checked out. From this GRAFT branch:

```sh
python3 fleet/fleet_inspect.py status /path/to/repos
python3 fleet/fleet_inspect.py packet /path/to/repos > fleet-packet.json
python3 /path/to/repos/free-graph/scripts/fg.py validate fleet-packet.json
```

Review and use the exact Free Graph source at ec0ad8743c5faac3f3675760bbafcbcb1df846c1 for the last command. The inspector does not execute that tool automatically. It reads exact Git blobs, checks their Git object IDs and computes SHA-256 of the bytes. Absent pins stay unresolved; packet emission fails if any source is missing. It doesn't fetch, switch branches, execute donor code, sign receipts, or modify repositories. Use trusted checkouts; this is not a hostile-repository sandbox. The JSON output is public-source metadata, not a complete source archive.

## Next executable crossing

Reuse GRAFT ATTEND's actual source traversal and CANNON 009's local GHoT hash to reLATTE HOLD, with exact donor versions from their existing workflows. Revalidate separately before attempting a common pin set. Carry the resulting candidate and receipt to the Workbench proposal table, preserving a receiver-local decision rather than automatic admission. Only then consider bundling the reviewed seam in Static OS WHOLE-BODY and boot testing. No hardware execution, signatures, admission, running services, or OS deployment in BATTLESTAR 001.

No new CI workflow or scheduled operation. Local test:
`python3 -m unittest discover -s fleet -p 'test_*.py'`.
