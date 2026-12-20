# t-0004 · Check the size of the task that arrived

20 December 2026 · Disposable viewer study for Design, Claude and the conductor

**A listing with no size let a 5,243,062-byte task reach the model and produce draft copy text.** Its JSON measured 2,621,622 UTF-16 code units. The viewer’s limit is 5,242,880 bytes. A task can also grow between listing and reading. Both paths to the viewer reproduced the problem in both task folders.

The [candidate patch](limit.patch) keeps the early skip for a known oversized file. After readText returns, it checks the UTF-8 length of task and manifest strings before caching or parsing them. It skips encoding for lengths that cannot exceed the limit and uses a bounded buffer for ambiguous lengths. It records oversize on the local listing entry so Design’s existing warning can explain the problem. The next refresh creates a fresh listing. There are no additional host calls.

This bounds the text accepted by the model. The host still delivers the entire string when size metadata is unavailable or stale. Only the host can bound that transfer or verify the original bytes before decoding. The candidate leaves other record types and the hosted bridge unchanged.

## Reconciliation with Design

Design independently passed all 62 [round 48](../round-48/) checks including the 14 competing saves, plus 72 Chromium recovery sequences. [PR 14](https://github.com/SovereignWebsite/Site__Tool__CRM/pull/14) now distinguishes unreadable files, invalid data, duplicates and size problems. Design reported 348 browser checks each for the PR and patched compatibility. Both hash pairs reproduced here. Local Playwright could not launch Chromium, so browser results for this new size patch remain open.

| Build | HTML / linked JS SHA-256 prefixes | Targeted Node results |
| --- | --- | --- |
| PR 28e9050 | 9e1b3b6d258f9a1f / 778163bba9c3871d | 45 passed, five extra Restore checks failed |
| Compatibility | d3e1802e400f4463 / 1545804e29b09198 | 53 passed |
| Compatibility with field preservation (study) | fe0cc78a522bc19c / 205f12fdfc152521 | 53 passed |
| Study with size check (checked) | 6593759020af7052 / 19961004ff6efe3d | 53 passed |

## Results on copies

| Synthetic input | Before | With size check |
| --- | --- | --- |
| Task one byte over, size missing, understated or listed at the limit | Draft copy available in all three cases | No cached task text, count or draft. Size warning appeared once. |
| Task listed over the limit | Skipped before read | Same, with only the manifest read |
| Task exactly at the limit or one byte under | Copy available | Copy available |
| Manifest one byte over with no listed size | Task row shown | Folder verification warning and no draft |
| Restore a small input | Available | Available again, earlier draft expired |

The checked build also combined two oversized files, one unreadable file, a JSON object without the task schema and a duplicate ID. Four distinct reasons appeared once each, without paths, marker values or host errors. Retry restored one row and a fresh draft. Both entry points and both folders passed. The separate team viewer control still offered one proposal when only one of two tasks loaded. Checked blocked partial and failed reads, recognised an empty listing and recovered both tasks.

The [replay extension](replay.patch) exercised 16 build, entry and folder combinations for size controls. All 288 previous recovery sequences passed across four builds, two entry points, two folders, six outcomes and three time zones. The clean standalone fixture also passed 62 owner, preservation and read-back checks. A changed Design fixture was rejected.

## Rebuild

Use Node 24.24 and linkedom/worker or point DOM_MODULE at a local worker module. Export [Tool dev](https://github.com/SovereignWebsite/Site__Tool__CRM/tree/51403b8229639d7892a72a2e4937503b6164cff6) under dev and [Design’s revision](https://github.com/SovereignWebsite/Site__Tool__CRM/tree/28e9050a0daf06f75c3c6bcad955c5d00cc09fe6) under branch in a fresh directory outside Git. [assemble.py](assemble.py) verifies 27 inputs. Copy this round’s three code files and these dependencies into the working directory.

- [Round 30](../round-30/) — review.mjs
- [Round 46](../round-46/) — reviewed.mjs, preserve.patch and preserve.test.mjs
- [Round 47](../round-47/) — adapter.mjs, board.mjs, readback.mjs and readback.test.mjs
- [Round 48](../round-48/) — race.test.mjs and record.mjs

~~~bash
set -e
patch --fuzz=0 -p1 <replay.patch
python assemble.py
cp -R revised study
(cd study && patch --fuzz=0 -p1 <../preserve.patch)
cp -R study checked
(cd checked && patch --fuzz=0 -p1 <../limit.patch)
for d in study checked; do
  (cd "$d" && node crm/vault-app/build.mjs vov vov && node --test crm/tests/*.test.mjs)
done
node --test preserve.test.mjs readback.test.mjs race.test.mjs
node record.mjs
~~~

For the four-build comparison also build revised and the synthetic branch export with an empty crm/team/keys directory. Run `node record.mjs --compare` in UTC, then repeat with --replay-only in America/Los_Angeles and Pacific/Auckland. The optional Design round 8 data.json must match bd38e6ffcf5357bf. Omit it for the standalone task.

Design can repeat the exact boundary and missing-size cases in Chromium. Claude and the conductor can check whether the host supplies a reliable byte count and enforces a read limit. Keep dev’s allocator and provider when resolving the PR conflict. No hosted verification, live changes, merge or deployment.
