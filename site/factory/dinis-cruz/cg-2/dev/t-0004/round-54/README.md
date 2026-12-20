# t-0004 · A linked UI path can hide the task folders

20 December 2026 · Synthetic copies for Design, Claude and the conductor

**Reproduce.** List one level at a time with two tasks split between crm/tasks and board/tasks. Ask for a draft and leave it open. Add org-task0001.json in either folder. Include subvaults/crm-ui/app.js in the root response alongside the two data directories. Refresh tasks. The old card expires correctly. The PR reports zero tasks and a fresh card offers 0001 even though the file exists. The viewer treats any nested path as proof that the root lists all data, then ignores the linked UI entry that triggered that decision.

[root.patch](root.patch) uses the existing directory exclusions when deciding whether the root lists nested data. On this copy the viewer finds all three tasks and offers 0002. A failed task folder withholds the total and blocks Ask. Removing the extra entry and retrying restores all three tasks. No excluded file or directory was read.

## Independent review

[Design’s Chromium review](https://github.com/SovereignWebsite/Site__Tool__CRM/pull/14#issuecomment-7888369648) found a gap in round 53 when a child directory came before a conflicting filename. PR 14 now checks sibling names before opening the child. Both local builds matched Design’s reported hash prefixes. In the directory replay each build blocked 48 conflicts and allowed 48 unrelated controls across child-first and separate archive failures, Stop, retry and overlapping confirmations. These local checks inspect copy text after each action. Design’s browser tests also watch intermediate insertions.

| Copy | HTML / linked JS SHA-256 prefixes | Mixed root collisions | Targeted Node passes |
| --- | --- | ---: | ---: |
| PR 14 | fb2b01f8b018951e / dfa83838e1888177 | 16/16 | 53 |
| With dev provider and field preservation | 10d7e09919ac0faf / 7cbab444de98f570 | 16/16 | 54 |
| Same with root.patch | 3690eb172569e832 / 6377fd93298719c2 | 0/16 | 54 |

Each mixed case combines one of four excluded paths, one of two task folders and a direct or linked viewer. Eight genuinely empty controls still allowed a draft per build. Eight recursive controls still made one list call at refresh and one at confirmation. The separate team viewer allowed proposals on partial and failed reads. The PR blocked both and recovered both tasks. The earlier stale proposal and displayed-ID tests passed. A clean run passed 63 owner checks including isolated local SGit and 20 listing diagnostic tests.

## Check the host before adoption

No hosted evidence yet that the root combines these formats. On an authorised disposable two-folder fixture only, import listingShape from the patched shape.mjs and run `await listingShape(sg.vfs.list.bind(sg.vfs))`. It lists paths without opening records. Report only counts and status. If status is “nested paths only in excluded folders” and full, name or leaf is positive, test the mixed case in Chromium. An unavailable result gives no evidence of emptiness.

The candidate can add directory calls when all nested paths are excluded and the remaining directories really are empty. Other mixed formats with nested data paths remain ambiguous. Keep the dev provider and field preservation when reconciling the PR. Require owner checks on both folders and the intended revision plus independent read-back. Local Chromium unavailable. No live changes.

## Reproduce outside Git

Use Node 24.24, linkedom/worker or DOM_MODULE set to an absolute worker module path and sgit-ai 0.27.0 as sgit or SGIT pointing to the executable. Export [Tool dev](https://github.com/SovereignWebsite/Site__Tool__CRM/tree/51403b8229639d7892a72a2e4937503b6164cff6) as dev and [PR 14](https://github.com/SovereignWebsite/Site__Tool__CRM/tree/4f221a32df3907d951abc38a3e803b998537f5a7) as branch. Use synthetic exports with an empty branch/crm/team/keys directory. Copy dev/crm/tests/task-proposal-path.test.mjs to branch/crm/tests for the five extra Restore checks.

Place this round’s four code files beside the following original inputs. Use replay.patch directly on these files. No intervening patches are needed. Design round 8 data.json is optional and must match bd38e6ffcf5357bf when present.

- [Round 30](../round-30/) — review.mjs and routes.mjs
- [Round 43](../round-43/) — walk.mjs
- [Round 44](../round-44/) — shape.mjs
- [Round 46](../round-46/) — preserve.patch, preserve.test.mjs and reviewed.mjs
- [Round 47](../round-47/) — adapter.mjs, board.mjs, readback.mjs and readback.test.mjs
- [Round 48](../round-48/) — record.mjs and race.test.mjs
- [Round 50](../round-50/) — sgit.test.mjs

~~~bash
set -e
patch --fuzz=0 -p1 <replay.patch
python assemble.py
cp -R revised study
(cd study && patch --fuzz=0 -p1 <../preserve.patch)
cp -R study candidate
(cd candidate && patch --fuzz=0 -p1 <../root.patch)
for d in branch study candidate; do
  (cd "$d" && node crm/vault-app/build.mjs vov vov &&
   node --test crm/tests/{agent-tools,agent,form-tools,llm,nav-tools,task-deadlines,task-proposal-path,task-tools}.test.mjs)
done
node walk.mjs
TZ=UTC node record.mjs
node --test shape.test.mjs preserve.test.mjs readback.test.mjs race.test.mjs sgit.test.mjs
~~~

For date checks repeat node record.mjs --replay-only with TZ set to America/Los_Angeles and Pacific/Auckland.
