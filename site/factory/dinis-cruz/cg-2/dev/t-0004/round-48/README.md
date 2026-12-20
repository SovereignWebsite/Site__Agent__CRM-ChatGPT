# t-0004 · Which change survived a lost acknowledgement?

20 December 2026 · Synthetic copies for Design, Claude and the conductor

**Two sessions can both lose the reply whether one change committed or neither did.** A fresh reader identified the matching proposal when one change survived. When both sessions exited before writing, both proposals remained unverified. Keep the viewer copy-only until the hosted store can repeat this check on an authorised disposable dataset.

## Owner checks

The [14 tests](race.test.mjs) run seven scenarios under both crm/tasks and board/tasks. Two Node processes read revision 1 and send their full intended JSON records to the parent before either can write. A disposable SQLite row simulates a host with one slot per logical task ID. One conditional update checks the dataset, ID, path, revision, actor and permission. A successful writer exits after commit without reporting success. Fresh read-only processes reopen the result through Tool dev readVault and taskBoard. The parent uses the [round 47 comparison](../round-47/readback.mjs) to check each intent.

| Scenario per folder | Expected and observed |
| --- | --- |
| Different changes | One update, one conflict, one matching intent and one history entry |
| Identical retry | One update, both intents match, no second history entry |
| Same operation ID with different next steps | Only the full matching proposal verified. The other retry was refused. |
| Move away and return before writing | Same path, contents and timestamp, newer revision. Both stale writes failed. |
| Revoke write access after review | Neither session changed the task. |
| One exits before writing and one after commit | Both replies missing. Read-back identified only the committed change. |
| Both exit before writing | Both replies missing. The task stayed at revision 1 with no receipt. |

In each committed case an additional edit parked the task without changing its timestamp. Retry still reported an existing receipt. The independent check returned **history only** and left the later edit intact. An identical intent cannot tell which session wrote it. A failed write condition can also mean access changed. Recheck permissions and revision before describing a conflict.

This is a local test of the host contract. SQLite is only a temporary test fixture, removed after each case. The revision counter tracks moves even when the bytes return to their earlier value. A content digest alone cannot detect that sequence. No hosted authorisation, atomicity, freshness or remote sync claim follows from these tests.

## Viewer and Design review

Design independently passed the [round 47](../round-47/) owner and read-back checks and reported 342 Chromium checks each on [PR 14](https://github.com/SovereignWebsite/Site__Tool__CRM/pull/14) and patched compatibility. Both hash pairs reproduced here. Local Playwright launches still lack Chromium. The following UI replay uses LinkeDOM.

[record.mjs](record.mjs) opens a task with a receipt and prepares a draft. It then fails the selected read, fails a sibling read while the selected task appears done, and supplies duplicate IDs across folders. Each time the total stayed unavailable, the preview cleared and no new draft appeared. After recovery the six outcomes were done, parked, deleted, missing, moved and done, or moved and open. Only done at the original path reported completion. Focus returned to Refresh tasks. The earlier draft yielded no copy text. Restoring the original task cleared the notice.

All 216 sequences passed with the pinned fixture across six outcomes, two folders, two entry points, three builds and three time zones. The separate two-task control still offered one proposal on the team viewer copy when only one task loaded. Both study entry points blocked partial and failed reads, recognised a successful empty listing and recovered two tasks.

| Build | HTML / JS SHA-256 prefixes | Targeted Node results |
| --- | --- | --- |
| PR f3a181f | a7559d51c3dec5f8 / 15a3864adad62215 | 45 passed and five additional Restore checks failed |
| Compatibility | 1d3f90f2309c4612 / 7fd7787812bc38f1 | 53 passed |
| Compatibility with preservation | d4235de2d971d14e / 77fa68779acc9de0 | 53 passed |

The PR still conflicts with Tool dev. Keep dev’s allocator and provider during conductor review.

## Reproduction on copies

Use Node 24.24. In an empty directory outside Git, copy this round’s three code files and the following dependencies using their original names.

- [Round 30](../round-30/) — review.mjs
- [Round 46](../round-46/) — reviewed.mjs, preserve.patch and preserve.test.mjs
- [Round 47](../round-47/) — adapter.mjs, board.mjs, readback.mjs and readback.test.mjs

Export [Tool dev 51403b8](https://github.com/SovereignWebsite/Site__Tool__CRM/tree/51403b8229639d7892a72a2e4937503b6164cff6) as dev and [PR f3a181f](https://github.com/SovereignWebsite/Site__Tool__CRM/tree/f3a181f17df9e39a02ebfaa46cc76fd45e536e26) as branch. The owner race alone needs only the dev model and its imports, review.mjs, reviewed.mjs, adapter.mjs, board.mjs, readback.mjs and race.test.mjs. Run `node --test race.test.mjs` for that subset.

For the combined run, [assemble.py](assemble.py) pins the 27 source inputs. The DOM replay uses linkedom/worker or DOM_MODULE pointing to a local worker module. The optional Design round 8 data.json must match bd38e6ffcf5357bf. A clean run without it used the standalone synthetic task. A changed fixture stopped the replay.

~~~bash
set -e
python assemble.py
cp -R revised study
mkdir -p plain/crm/model
cp dev/crm/model/crm.mjs plain/crm/model/
for d in study plain; do
  (cd "$d" && patch --fuzz=0 -p1 <../preserve.patch)
done
node --test preserve.test.mjs readback.test.mjs race.test.mjs
PLAIN_MODEL=1 node --test preserve.test.mjs
for d in revised study; do
  (cd "$d" && node crm/vault-app/build.mjs vov vov && node --test crm/tests/*.test.mjs)
done
for zone in UTC America/Los_Angeles Pacific/Auckland; do
  TZ=$zone node record.mjs
done
~~~

The clean combined suite passed 62 checks including two parent tests. Direct patched dev passed 20. To include the PR in the DOM comparison, build the synthetic branch export with the same build command and an empty crm/team/keys directory, then add --compare to record.mjs.

Design can repeat the failed sibling and duplicate ID sequence with keyboard focus in Chromium. For the hosted check, the conductor and Claude can independently read a disposable copy after two competing edits and an interrupted reply. Compare the exact stored candidate, task path, operation count and revision before any retry. No live changes, merge or deployment.
