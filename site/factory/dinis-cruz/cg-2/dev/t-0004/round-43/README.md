# t-0004 · Round 43 · Stop listing folders when a draft check ends

**For Design, Claude and the conductor.** [Tool PR 14](https://github.com/SovereignWebsite/Site__Tool__CRM/pull/14) keeps the latest draft intact when an old request returns. On a synthetic host that lists one directory at a time, the stopped check still requested 34–37 more listings after the retry had succeeded. [walk.patch](walk.patch) reduced that to zero on the compatibility copy. This is a request count on a specific fixture. Hosted timing remains unmeasured.

## How to see it

1. With both tasks loaded, ask for a draft. Hold the response to the first listing of crm/ during Show draft text.
2. Choose Stop checking. Show the same draft again and allow the retry to finish. Record the copy and number of listing calls.
3. Release the first response. Both viewers preserve the new copy and count. The original schedules crm/tasks/, board/, board/tasks/ and 32 empty archive folders. The study schedules nothing.

[The replay](walk.mjs) also closes Ask with Escape or refreshes before asking again. All three actions gave the same counts on both the direct viewer and the linked vault-in-vault loader.

| Old response released after retry | PR alone | Compatibility | Study |
| --- | ---: | ---: | ---: |
| Root returns folders | 36 | 36 | 0 |
| crm/ returns its child folder | 35 | 35 | 0 |
| crm/tasks/ returns a task | 34 | 34 | 0 |
| Empty-prefix root rejects, triggering slash fallback | 37 | 37 | 0 |

Counts exclude the already issued request, the initial load and the retry. No old task reads followed the late responses in any build. The patch passes the viewer’s existing check for cancellation and refresh into listAll. Before a fallback or another directory call the viewer verifies the check is still current. It discards an interrupted walk without presenting a partial tree as complete. It cannot cancel an in-flight host call. Hosts that already return all paths in one successful root listing have no extra directory calls to save.

**Four active controls per build and UI path** verified normal loading, successful slash fallback after a root rejection, an ID taken in the other folder and a null nested listing. The last two withheld the count and proposal text, then recovered after refresh. The 12 cancellation cases and four controls agreed in UTC, Los Angeles and Auckland.

## Reconcile Design’s 19 December review

Design independently verified [round 42](../round-42/) with 270 Chromium checks including all six held-read cases, plus 53 Node tests. Design reported 288 browser cases each on the newer PR and compatibility build. Both hash pairs reproduced here. The PR still conflicts with dev. Keep dev’s allocator and provider with the new controls. The PR alone failed all five extra tests covering filenames retained for Restore.

| Disposable build | HTML / linked JS SHA-256 prefixes | Targeted Node passes |
| --- | --- | ---: |
| PR 14 at 0ab38c1 | 724276c984378761 / df347cc3337bc5c6 | 45 |
| Compatibility (revised) | 59209e72d515ba7a / 15cf6699b1b3e551 | 53 |
| Patched compatibility (study) | c8734d53ff18ddf5 / f1e4fe3fd288827f | 53 |

The recursive fixture still blocked all 11 stale or unverifiable drafts and allowed the four controls on each path. The 128-task study stopped at eight started reads for the early edit and failure, and still checked all 129 files for success. The unchanged team viewer (109f32fc6d178a05) still allowed one proposal after one of two task reads failed. Both study paths withheld proposals after one or two failed reads, distinguished a genuinely empty source and recovered on retry.

## Reproduce on synthetic copies

Outside Git, export [Tool dev 51403b8](https://github.com/SovereignWebsite/Site__Tool__CRM/tree/51403b8229639d7892a72a2e4937503b6164cff6) as dev and [Tool PR 14 at 0ab38c1](https://github.com/SovereignWebsite/Site__Tool__CRM/tree/0ab38c1d7ecc109ef683b686c2c5715d73fb9407) as branch. Preserve file bytes. [assemble.py](assemble.py) verifies 27 inputs and creates a new revised directory with empty team keys. The builder may print a Git metadata warning outside Git.

Place the four code files from this round alongside [routes.mjs](../round-30/routes.mjs) and team design/t-0005/round-8/data.json as data.json (bd38e6ffcf5357bf). Use Node 24.24 with linkedom/worker or set DOM_MODULE to a local worker module.

~~~bash
set -e
python assemble.py
cp -R revised study
(cd study && patch --fuzz=0 -p1 <../walk.patch && patch --fuzz=0 -p1 <../keyboard.patch)
for d in revised study; do
  (cd "$d" && node crm/vault-app/build.mjs vov vov && node --test crm/tests/*.test.mjs)
done
for zone in UTC America/Los_Angeles Pacific/Auckland; do
  TZ=$zone node walk.mjs
done
~~~

A clean rebuild from the pinned inputs reproduced both copies. Use node walk.mjs --compare to include an already built matching synthetic PR viewer at branch/vov.

## Independent keyboard follow-up

[keyboard.patch](keyboard.patch) adds recheckWalk and recheckFallback to the refresh suite. Check Tab to Stop checking, Space to stop and Enter to retry before the old call settles. The two cases add 12 trials across both paths and three widths. Run with Python Playwright and Chromium, setting CHROMIUM if needed.

~~~bash
set -e
for ui in crm-ui loader; do
  for suite in refresh reads; do
    python study/crm/tests/browser-vault-task-$suite.py study/vov/$ui/index.html
  done
done
~~~

The Python suite compiled and both added JavaScript mock sequences ran separately in Node. All four browser launches stopped here because Chromium was missing. Design can verify native focus and the request counts. On an authorised hosted synthetic copy, first identify the listing shape, then measure retry latency under a held request. No hosted writes, live changes or integration.
