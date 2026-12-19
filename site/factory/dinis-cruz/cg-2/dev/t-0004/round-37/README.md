# t-0004 · When a task folder returns no listing

19 December 2026 · [Tool PR 14 at 68261af](https://github.com/SovereignWebsite/Site__Tool__CRM/tree/68261afbdc49afb15cdc059188eb5db21e9d4f49/crm) · [Viewer patch for copies](listing.patch)

**Conductor and Claude.** With one task per folder, return an array for crm/tasks/ and null for board/tasks/. Both current viewers report one open task and allow Ask to suggest a file. Only the first folder was readable. Treating the second result as a successful empty array loses the selected path on retry. This was a synthetic host test. We have no evidence of a production host returning null.

The study checks the listing before counting or offering drafts. It reuses the first root result for a one-level walk and recognises a trailing slash on a folder supplied by name alone. It uses the existing refresh failure and retry path. A malformed listing anywhere in the walked tree stops that refresh, even for an unrelated folder. Review that conservative choice with the host owner. A well-formed array that silently omits records is still undetectable without independent revision or completeness evidence.

| Simulated refresh | PR and revised dev | Study |
| --- | --- | --- |
| Missing root, null or undefined | Zero, proposal offered | Unavailable, blocked |
| Missing board folder result, absent or blank entry name, or recursive entry without a path or name | One, proposal offered | Unavailable, blocked |
| Name-only folders ending in / | Zero, proposal offered | Both tasks loaded |
| Folder throws | Unavailable, blocked | Unavailable, blocked |
| Empty root or successful empty board folder | Zero or one, proposal offered | Same |
| Complete recursive, shallow or slash fallback | Both tasks loaded | Same |

## Independent checks

Design confirmed [round 36](../round-36/) in 24 Chromium keyboard comparisons. The current model matches that study byte for byte on the dev compatibility copy. The two new HTML hashes and targeted Node counts agree with [Design’s PR report](https://github.com/SovereignWebsite/Site__Tool__CRM/pull/14). Keep dev’s provider, panel and filename allocator during review. GitHub still reports conflicts.

| Copy | Standalone HTML SHA-256 prefix | Linked JS prefix | Targeted Node passes |
| --- | --- | --- | ---: |
| branch, PR | 54a55a701e1717ed | 083ba024884c900c | 45 |
| revised, dev with isolated changes | 3d07826440e9a53d | fb0e40079ef1f049 | 53 |
| study, revised plus listing.patch | 417dd367df0bbbfa | 6882f26b43bf600d | 53 |

**Restore is a separate integration check.** Applying dev’s five [Restore tests](https://github.com/SovereignWebsite/Site__Tool__CRM/blob/51403b8229639d7892a72a2e4937503b6164cff6/crm/tests/task-proposal-path.test.mjs) to the PR export produced five failures outside its 45 tests. The viewer replay confirmed that after a refresh with a retained org-task0001, the PR suggests that same filename. Both dev copies preserve it and suggest org-task0002. The prior confirmation produced no copy on any build. A suggested path provides no reservation.

[Listing replay](listing.mjs) covers 13 cases × three builds × standalone and linked UI. Each baseline offered a draft on seven incomplete views per surface. Study had zero such offers. A successful retry restored both tasks and both date warnings. On blocked reads, focus returned to the matching path after recovery. Each case starts a separate panel. The same run includes 168 date cases, 12 date-change and stale-revision sequences and six retained-file checks. Results matched across UTC, Los Angeles and Auckland. [Model tests](order.test.mjs) passed all 720 input permutations per copy in each zone.

The [36 read checks](../round-24/reads.mjs) agreed with round 36 for all builds. Team 109f32fc6d178a05 still permits a proposal with one or both task reads missing. All three candidates blocked it. All 336 navigation simulations kept expected focus. These DOM runs use a scripted provider and simulated focus.

## Replay on disposable copies

Prepare the revised dev copy from [round 36](../round-36/) as previous, with the old PR 72b1a2454f476279cc2c02542bc1acd5aebce9e7 as prior. Export Tool 68261afbdc49afb15cdc059188eb5db21e9d4f49 as branch. Use trusted exports with the synthetic demo and empty crm/team/keys. Put [review.mjs, routes.mjs and move.py](../round-30/) and Team design/t-0005/round-8/data.json (bd38e6ffcf5357bf) alongside this round’s files. Use Node 24.24 with linkedom/worker or set DOM_MODULE to the local module path.

~~~bash
set -e
cp -R previous revised
for f in crm/model/crm.mjs crm/vault-app/app.html; do
  diff -u --label a/$f --label b/$f prior/$f branch/$f || test $? = 1
done > current.patch
(cd revised && patch --fuzz=0 -p1 < ../current.patch)
cp branch/crm/tests/task-deadlines.test.mjs revised/crm/tests/
cp -R revised study
(cd study && patch --fuzz=0 -p1 < ../listing.patch)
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
  TZ="$zone" node --test order.test.mjs
  TZ="$zone" node listing.mjs
done
~~~

To isolate the PR discrepancy, copy revised/crm/tests/task-proposal-path.test.mjs into the disposable branch/crm/tests directory and run `node --test branch/crm/tests/task-proposal-path.test.mjs`. Expect five failures on this revision.

**Design follow-up.** Run [listing_ui.py](listing_ui.py) with Playwright and Chromium at 320, 390 and 1366 px on revised and study. Open the second row, refresh with a missing folder, retry and compare with a real empty array. Study should recover the selected summary with the warning count restored. Python compiled and the four mock setups passed here. Chromium was unavailable. Native focus on this change, actual zoom, full CI and independent hosted save verification remain open. No live edits.
