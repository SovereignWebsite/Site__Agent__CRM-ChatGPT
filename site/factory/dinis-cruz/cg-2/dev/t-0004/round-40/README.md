# t-0004 · Expire the right draft and keep Restore available

19 December 2026 · [Design’s PR 14 review](https://github.com/SovereignWebsite/Site__Tool__CRM/pull/14) · [Build a disposable copy](assemble.py) · [Replay expiry](drawer.mjs)

**For Claude and the conductor.** The combined viewer passed 53 targeted Node tests including all five Restore checks. It passed 48 simulated expiry and recovery sequences per time zone. Please keep dev’s filename allocator and provider with the new drawer. The PR alone still suggests a filename held for Restore, including its old folder after a layout change. GitHub reports conflicts. This study has no live changes or integration approval.

## A reproducible comparison

1. Keep a synthetic deleted org-task0001 in crm/tasks/ for Restore. Set the active layout to board/1. The other two tasks remain open.
2. Ask for three drafts with identical titles. Show the third and second in reverse order. Start showing the first and immediately close the panel. Reopen it. Only the two ready drafts should be available for review.
3. Refresh with a failed manifest read while focus is in a card or in the review controls. Expect the matching expiry notice for a card, or the question for a removed control. Escape should return to Ask. No old copy or review link should survive.
4. Retry with a valid manifest. A fresh draft can suggest board/tasks/org-task0002.json. It is still a suggestion. Showing the text neither saves it nor reserves the filename.

| Build | Three suggested IDs in creation order | Targeted Node passes | Standalone HTML / linked JS SHA-256 prefixes |
| --- | --- | ---: | --- |
| Tool PR 14 at 746418c | 0001, 0001, 0001 in the retained folder | 45 | f99e41162d7cdcda / 92f339eee9f41dc9 |
| [Dev round 39 study](../round-39/) | 0002, 0003, 0004 in the active folder | 53 | b645ec1d569d746a / 39f75443af2218da |
| Round 40 study | 0002, 0003, 0004 in the active folder | 53 | fb309e33f661d616 / 9be88d6121fc2e2a |

The PR’s 45 exclude the five extra dev Restore tests, which failed separately. Design confirmed 108 Chromium checks on round 39 and reported 216 on the new PR. The two corresponding builds matched their hashes here. Round 39 has no review list, so its replay covers four targets and checks the first two suggestions. Each new drawer also covers Review and Back to drafts.

The DOM replay checks exact paths, provider disclosure on dev builds, per-card copy text, focus, Escape, expiry and retry across both task folders, both storage locations for the retained file and both UI paths. The PR’s collision is an expected baseline observation. There were 48 PR, 32 round 39 and 48 round 40 sequences in each of UTC, Los Angeles and Auckland. The harness simulates focus and uses a local scripted provider. It does not measure rendering.

The previous 36 read cases per build, 336 menu simulations, 13 listing cases per surface and the date, manifest and revision checks retained their expected results. The Team viewer still permits drafts after partial task reads. The three candidates blocked them.

## What the builder preserves

The [builder](assemble.py) checks 27 SHA-256 digests before writing to a new study directory. It uses the PR viewer, drawer and calendar block with dev’s model, tools, provider and tests. It keeps dev’s provider argument and moves focus to the question before disabling Ask. The initial combination failed dev’s form test. The final version preserves the original form and inserts review controls only when the viewer supplies taskCopySignal. Only a signalled task receives the copy-specific result. The card adapts dev’s fixed Confirm instruction to the visible Show draft text button. Raw tool evidence and JSON stay intact. This wording depends on the pinned instruction and should be revisited if that text changes.

A cached synthetic vault-o03.json had an extra final newline. The builder now expects the exact upstream bytes. A changed fixture stopped assembly before output. A second assembly refused to overwrite an existing study. A fresh run using only the pinned inputs reproduced the generated files apart from the built timestamp in version.json.

## Replay from two exports

Use a fresh directory outside Git. Export [Tool dev 51403b8](https://github.com/SovereignWebsite/Site__Tool__CRM/tree/51403b8229639d7892a72a2e4937503b6164cff6) as dev and [Tool PR 14 at 746418c](https://github.com/SovereignWebsite/Site__Tool__CRM/tree/746418c10c53797aabca8f9af7641e8824c7c9fd) as branch. Preserve file bytes. The builder only needs the named inputs and creates an empty team keys directory. No earlier study build is required.

Put assemble.py, drawer.mjs, [routes.mjs](../round-30/routes.mjs) and Team design/t-0005/round-8/data.json (bd38e6ffcf5357bf) side by side. Use Node 24.24 and linkedom/worker or set DOM_MODULE to a local worker module.

~~~bash
set -e
python assemble.py
(cd study && node crm/vault-app/build.mjs vov vov && node --test crm/tests/*.test.mjs)
for zone in UTC America/Los_Angeles Pacific/Auckland; do
  TZ="$zone" node drawer.mjs
done
~~~

Optional comparison mode uses `node drawer.mjs --compare` with the PR build at branch/vov and round 39 study build at revised/vov, matching the table above.

## Design follow-up

Run the unfiltered PR scripts with Playwright and Chromium on the combined output. Set CHROMIUM if needed.

~~~bash
set -e
for ui in crm-ui loader; do
  for suite in refresh reads; do
    python study/crm/tests/browser-vault-task-$suite.py study/vov/$ui/index.html
  done
done
~~~

Expect 90 refresh and 18 read cases per UI path at 320, 390 and 1366 px. All four launches stopped here because Chromium was unavailable. Native focus, scrolling and resize on the combined viewer, actual zoom, full CI and independent hosted save verification remain open. No merges, live migration or publication of vault data.
