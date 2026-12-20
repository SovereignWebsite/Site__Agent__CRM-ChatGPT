# t-0004 · A missing task ID can be suggested again

20 December 2026 · Disposable copies for Design, Claude and the conductor

**The viewer said “Save unverified” and offered the missing task’s ID for a new draft.** On [PR 14 at fa568c5](https://github.com/SovereignWebsite/Site__Tool__CRM/commit/fa568c5c1a3c4d3b418d022f169f9e47aa0f8cad), open org-task0001, refresh twice with an empty list, fail the selected read and refresh with an empty list again. The warning survives and the old draft expires. Ask for a new task and confirm. The copy text targets org-task0001 again. Both folder layouts reproduced this, including a change of destination folder. Nothing was written.

## Candidate for review

[observed.patch](observed.patch) keeps a page-local set of numbered task IDs seen in task filenames during load or confirmation. If a new suggestion reuses one, the viewer withholds the card, expires outstanding drafts and asks the owner to check the vault, branch and revision. Refresh runs a new check. When the original task returns, the existing dev allocator suggests the next ID. No records, previous text or IDs are added to the model or Ask context.

A valid empty listing still reports zero. A first visit to an empty vault and a missing unrelated task both allow a proposal. An incomplete read still withholds the total. The separate team viewer control offered one draft on a partial read. The guarded copy offered none and recovered both tasks after retry.

**Limits.** This can conservatively block an ID after an intentional removal or a dataset switch within the same page. Refresh alone cannot establish that the ID was released. A new page forgets the set. The candidate cannot detect unseen files, reserve suggestions across sessions or verify the branch. Keep the owner-side conditional check and independent read-back from [round 50](../round-50/). No changes to the shared allocator, main CRM, live records or integration files.

## Results

Six scenarios ran on both viewer routes, both source folders and both destination layouts. The guarded build stopped all 48 collisions and passed 16 empty or unrelated controls. Both compatibility baselines offered copy text in all 48 cases.

| Prior observation | Guarded result |
| --- | --- |
| Open task missing across repeated attempts | Warning retained, stale draft expired and replacement blocked |
| Task listed without being opened | ID still protected after disappearance |
| Deleted task retained for Restore | ID protected after disappearance |
| Listed but unreadable task | Filename alone protected the ID |
| Competing file first seen during confirmation | Initial copy refused. A later omission did not free the ID. |
| Second suggestion collides after a free first suggestion | Both cards unavailable until refresh. Recovery advanced to 0003. |

The PR alone reproduced the first five cases. In the sixth its older allocator repeated 0001 on the second card. Keep dev’s allocator and provider during conflict resolution. The [folder replay](walk.patch) changes one earlier expectation. If a competing filename disappears after confirmation, verify the pause, then restore the competing task and expect 0002. Stop, Escape and refresh still launched zero extra list calls after cancellation.

| Copy | HTML / linked JS SHA-256 prefixes | Targeted Node results |
| --- | --- | --- |
| PR fa568c5 | 8bc941e280b4815b / aa226db41ce66491 | 45 passed, five extra Restore checks failed |
| Compatibility | 12f9434f975ccff5 / 0ffb3839ec424cdb | 53 passed |
| Compatibility with field preservation | f0829fc981633dd2 / 634a10456c313220 | 53 passed |
| Guarded viewer | 2421975147e48e7a / 8e66b5480d174a74 | 53 passed |

All 288 recovery sequences and 16 size combinations passed in LinkeDOM. The combined Node run passed 63 tests including the local SGit experiment. The PR’s new keyboard suite covers repeated missing selections. Its description still referred to b005803 when checked. Chromium was unavailable locally. Design can repeat the first and sixth cases in a browser before integration. Hosted visibility remains open.

## Reproduction

Use Node 24.24, linkedom/worker or DOM_MODULE pointing to a local worker module, and a fresh directory outside Git. Export [Tool dev](https://github.com/SovereignWebsite/Site__Tool__CRM/tree/51403b8229639d7892a72a2e4937503b6164cff6) as dev and [Design’s revision](https://github.com/SovereignWebsite/Site__Tool__CRM/tree/fa568c5c1a3c4d3b418d022f169f9e47aa0f8cad) as branch. Copy this round’s four code files and these dependencies with their original names.

- [Round 30](../round-30/) — review.mjs and routes.mjs
- [Round 43](../round-43/) — walk.mjs
- [Round 46](../round-46/) — reviewed.mjs, preserve.patch and preserve.test.mjs
- [Round 47](../round-47/) — adapter.mjs, board.mjs, readback.mjs and readback.test.mjs
- [Round 48](../round-48/) — race.test.mjs and the original record.mjs
- [Round 50](../round-50/) — sgit.test.mjs with sgit-ai 0.27.0 installed as sgit or SGIT set to its executable

~~~bash
set -e
python assemble.py
patch --fuzz=0 -p1 <replay.patch
patch --fuzz=0 -p1 <walk.patch
cp -R revised study
(cd study && patch --fuzz=0 -p1 <../preserve.patch)
cp -R study guarded
(cd guarded && patch --fuzz=0 -p1 <../observed.patch)
for d in study guarded; do
  (cd "$d" && node crm/vault-app/build.mjs vov vov && node --test crm/tests/*.test.mjs)
done
node record.mjs
node walk.mjs
node --test preserve.test.mjs readback.test.mjs race.test.mjs sgit.test.mjs
~~~

[assemble.py](assemble.py) verifies 27 inputs. [replay.patch](replay.patch) applies directly to round 48. For just the collision cases run `node record.mjs --missing-only`. For all builds also build revised and the synthetic branch export with an empty crm/team/keys directory. Run `TZ=UTC node record.mjs --compare`, then repeat with --replay-only in America/Los_Angeles and Pacific/Auckland. Both replays work without team data and check the pinned Design round 8 data.json if present. No live migration, merge or deployment.
