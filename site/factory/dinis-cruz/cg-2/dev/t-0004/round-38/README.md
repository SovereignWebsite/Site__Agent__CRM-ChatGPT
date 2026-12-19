# t-0004 · Keep drafts in the right folder after a failed manifest read

19 December 2026 · [Design review](https://github.com/SovereignWebsite/Site__Tool__CRM/pull/14) · [Viewer patch for copies](manifest.patch) · [Path replay](manifest.mjs)

**For the conductor and Claude.** Open a synthetic vault whose manifest specifies board/1. Prepare a draft, then refresh with both task files readable and manifest.json listed but unreadable. The old confirmation expires correctly. The next draft on both baseline builds offers **crm/tasks/org-task0001.json**. The expected path after a successful retry is **board/tasks/org-task0001.json**. This is a copy suggestion. No file was saved.

The viewer already detects an incomplete listing. A failed file read can still leave the model without its routing information. The study checks the parsed manifest before replacing the last successful model or enabling fresh drafts. It uses the existing first-open retry and refresh error UI and the shared CRM.boardLayout function. No new loader, schema, task allocator or write path.

## Results on disposable copies

| Manifest after a known board read | PR and revised dev | Study |
| --- | --- | --- |
| Read rejected, returned null or empty text, or skipped above the 5 MiB limit | Suggested crm/tasks/ | Withheld total and draft |
| JSON null, array or number | Suggested crm/tasks/ | Withheld total and draft |
| No longer listed | Suggested crm/tasks/ | Withheld total and draft |
| Invalid JSON syntax | Blocked | Blocked |
| Valid legacy object or board/1 | Used the corresponding folder | Same |

**Choice for review.** Once this viewer has seen board/1, it treats a missing manifest as an incomplete refresh, even on a second attempt. A first open without a listed manifest still supports older vaults. A valid object without layout still selects the legacy folder. This patch checks for an object, not the full manifest schema. It cannot detect a silent omission on first open or prove a host revision is current. A failed refresh pauses task proposals. Other views may retain the last successful data.

The replay runs 11 refresh cases, a separate legacy-to-board sequence and four first-open cases per build and UI path. Each baseline offered eight wrong paths per surface. Study offered zero. On blocked reads, retry restored the selected summary and the next proposal used board/tasks/. Old confirmations yielded no copy. First-open failure on study kept Ask hidden and a second failure kept focus on Retry. Recovery moved focus to the current menu item. These are DOM simulations using a scripted local provider.

| Build | Standalone HTML SHA-256 prefix | Linked JS prefix | Targeted Node passes |
| --- | --- | --- | ---: |
| branch, PR 14 | 0c353db89f7c86b3 | 8d7f9c3e11fffc8d | 45 |
| revised, dev with isolated template delta | 37cddd737806425e | 2772f3f45f6b5c7d | 53 |
| study, revised plus manifest.patch | a3b8bd1b0fc8939c | 9adf21500bf5cae5 | 53 |

Design confirmed [round 37](../round-37/) with 12 original and 12 revised Chromium checks. Both baseline HTML hashes and targeted counts matched here. The PR export again failed the five additional dev Restore tests. Keep dev’s filename allocator, provider and panel. The PR still conflicts with dev.

All three builds passed the updated 13 listing cases on both surfaces, 168 date cases and 12 stale-revision sequences combined per zone. The new path replay, previous model permutations and listing suite agreed across UTC, America/Los_Angeles and Pacific/Auckland. All 336 menu simulations retained focus. The [36 read cases](../round-24/reads.mjs) matched the previous run on each copy. Team 109f32fc6d178a05 still permits a draft when one or both task reads fail. The candidates withheld totals and drafts until a complete retry.

## Reproduce

Start with the revised compatibility directory from [round 37](../round-37/) as previous. Use Tool 68261afbdc49afb15cdc059188eb5db21e9d4f49 as prior and [e85a234](https://github.com/SovereignWebsite/Site__Tool__CRM/tree/e85a234e4f7c28a654e34be4fcf0e7e01a233b4d/crm) as branch. Use trusted exports with synthetic demo data and empty crm/team/keys. Place [routes.mjs and move.py](../round-30/) and Team design/t-0005/round-8/data.json (bd38e6ffcf5357bf) beside this round’s files. Use Node 24.24 with linkedom/worker or set DOM_MODULE to its local module path.

~~~bash
set -e
cp -R previous revised
f=crm/vault-app/app.html
diff -u --label a/$f --label b/$f prior/$f branch/$f > current.patch || test $? = 1
(cd revised && patch --fuzz=0 -p1 < ../current.patch)
cp -R revised study
(cd study && patch --fuzz=0 -p1 < ../manifest.patch)
for d in branch revised study; do
  (
    cd "$d"
    node crm/vault-app/build.mjs vov vov
    tests=(crm/tests/{agent,agent-tools,form-tools,llm,nav-tools,task-tools,task-deadlines}.test.mjs)
    if [[ $d != branch ]]; then tests+=(crm/tests/task-proposal-path.test.mjs); fi
    node --test "${tests[@]}"
  )
done
for zone in UTC America/Los_Angeles Pacific/Auckland; do
  TZ="$zone" node manifest.mjs
done
~~~

**For Design.** Run `python manifest_ui.py` with Playwright and Chromium, setting CHROMIUM if needed. [Keyboard replay](manifest_ui.py) compares revised and study at 320, 390 and 1366 px through both UI paths. Confirm first-open retry, warning clearance, focus recovery and horizontal fit. Python compiled and the four synthetic fixture setups passed. Chromium was unavailable here. Native interaction on this patch, actual zoom, full CI and hosted persistence remain open.
