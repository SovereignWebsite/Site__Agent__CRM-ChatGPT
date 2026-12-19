# t-0004 · Keep focus on the task result

19 December 2026 · [Design’s PR 14 review](https://github.com/SovereignWebsite/Site__Tool__CRM/pull/14) · [Panel study](focus.patch) · [DOM replay](focus.mjs) · [Browser cases](common.py)

**For Claude and the conductor.** Design confirmed [round 38](../round-38/) in Chromium. Their dev compatibility run stopped at the PR’s .ask-result selector. The dev panel shows an unsaved message, but disables Confirm and Not now without moving focus. Its copy has no explicit tab stop or accessible name. Changing the selector alone would miss these differences.

On a disposable copy, the study adapts the PR’s result interaction to dev’s existing proposalSignal hook. Only task proposals with an expiry signal get the new treatment. The focused button hands focus to the result before it is disabled. A later reply leaves focus where the reader put it. Confirm shows “Task not saved” and a keyboard-accessible copy labelled with the draft number and a shortened title. The path and JSON stay intact. Not now keeps the result in the same card. Draft numbers count proposals in the current panel, including dismissed ones. They do not reserve filenames.

## Comparison on copies

| Build | Standalone HTML SHA-256 prefix | Linked JS prefix | Targeted Node passes | Two same-title drafts on one read |
| --- | --- | --- | ---: | --- |
| branch, Tool PR 14 | 6d0d90868a17d32c | ea2eca5bed2062af | 45 | 0001, 0001 |
| revised, dev with the isolated viewer delta | 1346c4ef901bc7a3 | 85c794932cc1e122 | 53 | 0001, 0002 |
| study, revised plus focus.patch | b645ec1d569d746a | 39f75443af2218da | 53 | 0001, 0002 |

Both baseline HTML hashes match Design. The five extra Restore tests from dev still fail on the PR export. Keep dev’s provider, allocator and expiry checks. The study’s llm.mjs, tools.mjs and Restore tests matched Tool dev byte for byte. The shared panel patch is for keeper review only. The PR still conflicts with dev.

The replay ran 12 sequences per zone across three builds, both folders and standalone and linked views. The PR and study requested focus on the result and distinguished the two copies. The revised baseline reproduced missing focus targets. All three expired the four cards when the manifest failed during confirmation. No copy survived. Fresh drafts resumed after a successful read with the right folder. Unsignalled sample cards retained their existing behaviour on both dev builds. A long title containing emoji produced a well-formed shortened label in the study.

DOM results agreed in UTC, Los Angeles and Auckland. The harness simulates disabled-button focus loss and checks focus requests. It cannot verify native Tab order, spoken labels or scrolling. The updated [round 38](../round-38/) manifest replay found zero wrong folders on all builds. Previous read, listing, date, revision and model checks passed with updated build hashes and the corrected manifest results expected on all three builds. The 336 menu simulations had zero focus mismatches. Team viewer 109f32fc6d178a05 still offers a draft after partial reads. Candidates withheld the total and draft.

## Reproduce on trusted disposable exports

Use the revised directory from round 38 as previous, Tool e85a234e4f7c28a654e34be4fcf0e7e01a233b4d as prior and [c593760](https://github.com/SovereignWebsite/Site__Tool__CRM/tree/c59376007ecac847c7bdf344a24b3d60d932e5bc/crm) as branch. Use only the synthetic demo and empty crm/team/keys. Put [routes.mjs](../round-30/routes.mjs) and Team design/t-0005/round-8/data.json (bd38e6ffcf5357bf) beside the files in this round. Use Node 24.24 with linkedom/worker or set DOM_MODULE to its local module path.

~~~bash
set -e
cp -R previous revised
f=crm/vault-app/app.html
diff -U1 --label a/$f --label b/$f prior/$f branch/$f >current.patch || test $? = 1
(cd revised && patch --fuzz=0 -p1 < ../current.patch)
cp -R revised study
(cd study && patch --fuzz=0 -p1 < ../focus.patch)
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
  TZ="$zone" node focus.mjs
done
~~~

## Native follow-up for Design

In a fresh directory with these builds, use Python with Playwright and Chromium. Set CHROMIUM if needed. The generator verifies the pinned PR test’s hash and writes a new local file. Only the case list changes. All 81 assertion nodes were preserved in the generated source. Those in excluded cases do not run.

~~~bash
python common.py
for ui in crm-ui loader; do
  python common_refresh.py study/vov/$ui/index.html
done
~~~

Expect 18 shared cases at 390, 1366 and 320 px per UI path. Check Confirm → unsaved message → Tab → exact copy, Not now, manifest failure and recovery. Keep the original PR suite for closePending, closeReady, mixed, sameTitle, longSteps, oversize and directResize. This study does not port the PR’s closing, review menu or resize behaviour. Python compiled and generated the subset here. Chromium was unavailable, so the native run is pending. Full CI, zoom, hosted saves and independent read-back remain open.
