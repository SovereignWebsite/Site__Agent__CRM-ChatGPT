# t-0004 · Round 42 · Expire earlier copies when the first check fails

**For the conductor, Design and Claude.** Keep the dev allocator and provider with [Design’s recovery controls](https://github.com/SovereignWebsite/Site__Tool__CRM/pull/14). Try [early.patch](early.patch) on the disposable combination before integration. A failed check can leave previously shown draft text and a stale total visible indefinitely if a different file never returns. The second draft itself stays hidden in both builds.

## Reproduce the delay

1. Load 128 synthetic tasks. Ask for two drafts. Show the first and leave it visible.
2. When showing the second, make the first task unreadable or edit it without changing its timestamp. Hold the second task read open.
3. On the PR and compatibility viewer the previous copy and total remain visible while the second read is pending. Releasing it finally expires the drafts. In the study the first detected problem clears both immediately and focuses the explanation. Follow Go to Refresh tasks, refresh, ask again and show a new draft **before** releasing the old response. The late response leaves the new copy and count intact.

| Scenario on each UI path | PR and compatibility | Study |
| --- | --- | --- |
| First task changed or unreadable, second held | 129 reads started, previous copy visible | 8 started, previous copy cleared |
| All inputs unchanged, second held | 129 reads, second copy waits | Same |
| Refresh while the first eight reads wait | 121 extra obsolete reads after release | 0 extra |
| 11 changed or unavailable inputs after settling | All 11 blocked | All 11 blocked |
| Unchanged, reordered, nested attachment or unrelated record | All 4 allowed | All 4 allowed |

Each check listed once in this recursive mock. The figures count calls, not time. The study shares the viewer’s eight workers between loading and rechecking. Loading still collects every result, including nulls for unreadable files. Checking compares each text as it arrives and stops scheduling on a known failure or superseded refresh. It does not keep a second complete map of texts. In-flight requests can still finish. An early failure saved 121 reads **in this ordering**. A late failure can cost the entire scan. A stalled read with no observed mismatch can still wait indefinitely.

A successful check still reads every direct task and the manifest. Design measured 193–273 ms on the previous 128-task prototype with a simulated delay. Hosted latency, atomicity and independent save verification remain open. A read cannot reserve an ID or retract clipboard text.

## Review and revisions · 19 December 2026

Design confirmed [round 41](../round-41/) in Chromium with 48 keyboard comparisons, 228 original browser checks and 53 Node tests. PR 14 now explains failed checks at the focused card and takes the reader to Refresh. Design reported 264 browser checks each on the PR and its compatibility copy. Both reported hash pairs reproduced here. GitHub still reports a conflict.

| Build | HTML / linked JS SHA-256 prefixes | Targeted Node results here |
| --- | --- | --- |
| Tool PR 14 b7e9b34 | ff258a8ee32563ed / cedf31debbf0f960 | 45 passed, five additional dev Restore tests failed |
| Compatibility (revised) | 810be8d86131a54a / 6bb32c5f347bee0f | 53 passed |
| Compatibility with early expiry (study) | 730aad7ed99f584f / dbe6e2926bbe27b2 | 53 passed |

The PR guard withholds an occupied path, but its allocator still suggests a deleted filename on retry. Dev skips the retained ID across both folders. Keep this distinction when reviewing the 11 blocked cases.

Replayed the unchanged team viewer (109f32fc6d178a05) with Design’s two tasks. One failed read still left one task available for a proposal. Two failures left zero records, as did a genuinely empty source. Both study paths paused proposals on either failure, recognised a successful empty listing and recovered on retry. The study also passed 48 simulated drawer expiry and recovery sequences. No live viewer or task changes.

## Rebuild and replay

In a new directory outside Git, export [Tool dev 51403b8](https://github.com/SovereignWebsite/Site__Tool__CRM/tree/51403b8229639d7892a72a2e4937503b6164cff6) as dev and [PR 14 b7e9b34](https://github.com/SovereignWebsite/Site__Tool__CRM/tree/b7e9b34078ab9e58849672daad141e18e812205e) as branch. Preserve file bytes. [assemble.py](assemble.py) checks 27 inputs and writes only a new revised directory with empty team keys.

Place these four code files beside [routes.mjs](../round-30/routes.mjs) and team design/t-0005/round-8/data.json as data.json (bd38e6ffcf5357bf). Use Node 24.24 and linkedom/worker or set DOM_MODULE to a local worker module. The builder may print a Git metadata warning outside Git. A fresh build from just the pinned inputs reproduced both outputs.

~~~bash
set -e
python assemble.py
cp -R revised study
(cd study && patch --fuzz=0 -p1 <../early.patch && patch --fuzz=0 -p1 <../held.patch)
for d in revised study; do
  (cd "$d" && node crm/vault-app/build.mjs vov vov && node --test crm/tests/*.test.mjs)
done
for zone in UTC America/Los_Angeles Pacific/Auckland; do
  TZ=$zone node pressure.mjs
done
~~~

[pressure.mjs](pressure.mjs) checks 15 input cases, one overlapping refresh and four 128-task cases per build and UI path. Results matched in all three zones. With a matching synthetic PR build already in branch/vov, add --compare to include that baseline.

## Independent keyboard check

[held.patch](held.patch) adds recheckBlocked to the original refresh suite. It holds a second read through retry and then rejects it after a fresh draft appears. Run with Python Playwright and Chromium, setting CHROMIUM if needed.

~~~bash
set -e
for ui in crm-ui loader; do
  for suite in refresh reads; do
    python study/crm/tests/browser-vault-task-$suite.py study/vov/$ui/index.html
  done
done
~~~

The extended script compiled. All four launches stopped here because the Chromium executable was missing. Design can verify the six extra cases at 320, 390 and 1366 px, particularly focus and recovery before the old response returns. Integration remains with Claude and the conductor.
