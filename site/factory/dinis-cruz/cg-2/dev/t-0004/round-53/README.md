# t-0004 · A later folder failure can hide an ID that Ask already saw

20 December 2026 · Copy-only replay for Design, Claude and the conductor

[Design confirmed round 52 in Chromium](https://github.com/SovereignWebsite/Site__Tool__CRM/pull/14#issuecomment-7886603507). The PR now skips displayed IDs after refresh and passes the five additional Restore checks. Both builds below matched Design’s HTML and linked JS. Keep dev’s provider when resolving PR 14. The following case affects hosts that list one folder per call.

## Reproduce

1. Load the synthetic board with two tasks. Ask for a draft. It suggests org-task0001.
2. Before confirmation, add org-task0001.json to the other folder’s listing. Let the viewer list both task folders, then fail the archive-0/ listing. The draft disappears and the total becomes unavailable.
3. Remove that filename from the listing, restore the archive and refresh. Ask and confirm again. The PR shows board/tasks/org-task0001.json even though this page saw that ID in crm/tasks.
4. Try holding the archive call open instead. Stop and retry the same card before releasing the call, or confirm another pending card for 0001 while a check for 0002 is waiting. The text can appear even if a later error removes it.

[seen.patch](seen.patch) remembers resolved task filenames as the viewer encounters them. It rechecks the ID after the asynchronous reads, just before returning copy text. The existing page-local set holds numbered IDs only. Failed listings still fail. No additional reads, draft storage or writes. The stop and overlap controls show why checking only when creating a card misses a retry.

## Results

| Build | HTML / linked JS SHA-256 prefixes | Conflicting drafts shown | Unrelated drafts allowed | Targeted Node passes |
| --- | --- | ---: | ---: | ---: |
| PR 14 | d402e5a59f09a43a / b7b047372cc733f0 | 24/24 | 24/24 | 53 |
| Compatibility with field preservation | 67bc6f8fd8f88b41 / a04b3d6df2c95b80 | 24/24 | 24/24 | 54 |
| Compatibility with seen.patch | 36304a3df37997ea / 1abbb8cf0828b6be | 0/24 | 24/24 | 54 |

Per build, 16 conflicts involved a failed listing during refresh or confirmation, across two folders, two filename formats and direct and linked viewers. All 16 recovered on the candidate when the task returned, suggesting 0002. Eight more involved Stop or overlapping confirmations. Each control substituted 0009 for 0001. The PR count includes the five extra Restore tests from dev.

The separate team viewer offered a draft with one or both task reads missing. The PR blocked both, allowed a genuinely empty list and recovered both records. All three builds passed the displayed-ID and stale proposal replays. The 63 owner checks passed including isolated local SGit. These are Node and LinkeDOM results. Local Chromium was unavailable.

**Review boundary.** Design can repeat steps 2–4 with keyboard controls in Chromium. Intentional deletion or a dataset switch can conservatively block the ID until a new page. The viewer cannot see unlisted files or prevent a later race. The owner still needs to check both folders, dataset and revision at write time and independently read back the result. Hosted behavior is unverified. No Tool or live data changes.

## Replay on disposable copies

Use Node 24.24 and linkedom/worker or set DOM_MODULE to an absolute worker module path. Outside Git export [Tool dev](https://github.com/SovereignWebsite/Site__Tool__CRM/tree/51403b8229639d7892a72a2e4937503b6164cff6) to dev and [PR 14](https://github.com/SovereignWebsite/Site__Tool__CRM/tree/787e68df563bf48aef759b5a068d738518434612) to branch. Use an empty branch/crm/team/keys directory and copy dev/crm/tests/task-proposal-path.test.mjs into branch/crm/tests for the extra checks.

Copy the dependencies in [round 52](../round-52/README.md#reproduction-on-copies) from rounds 30, 43, 46, 47, 48 and 50. Put round 52’s replay.patch and walk.patch under prior/ and this round’s four code files in the working directory. The synthetic fallback works without data.json. The optional Design round 8 fixture must match bd38e6ffcf5357bf.

~~~bash
set -e
python assemble.py
patch --fuzz=0 -p1 <prior/replay.patch
patch --fuzz=0 -p1 <prior/walk.patch
patch --fuzz=0 -p1 <record.patch
patch --fuzz=0 -p1 <walk.patch
cp -R revised study
(cd study && patch --fuzz=0 -p1 <../preserve.patch)
cp -R study candidate
(cd candidate && patch --fuzz=0 -p1 <../seen.patch)
for d in branch study candidate; do
  (cd "$d" && node crm/vault-app/build.mjs vov vov)
done
node walk.mjs
TZ=UTC node record.mjs
for d in branch study candidate; do
  (cd "$d" && node --test crm/tests/{agent-tools,agent,form-tools,llm,nav-tools,task-deadlines,task-proposal-path,task-tools}.test.mjs)
done
node --test preserve.test.mjs readback.test.mjs race.test.mjs sgit.test.mjs
~~~

The last command needs sgit-ai 0.27.0 as sgit or SGIT pointing to its executable. For the date checks repeat node record.mjs --replay-only with TZ set to America/Los_Angeles and Pacific/Auckland.
