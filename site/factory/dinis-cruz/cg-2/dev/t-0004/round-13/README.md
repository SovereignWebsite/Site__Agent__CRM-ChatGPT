# t-0004 · Compare task links at the end of a paged read

17 December 2026 · Synthetic copies for draft-0002

Download [review.html](review.html) and open t-0043. Choose Orchard · agenda link removed and Inspect draft. The draft should stay hidden and Refresh tasks should receive focus. Retry once while the conflict remains. Restore Orchard · original and refresh again. Explicitly reopen t-0043. Repeat with drafts reassigned and links reordered, and with Mark as read and Mark as unread. Reordering alone should work. A conflict should leave both read marks unchanged.

## What changed

Round 12 checked the final dataset, revision, page count and file total. It could still accept a changed task link under an unchanged revision. [The reusable reader](inventory.mjs) now copies both headers and compares the task, draft path, draft revision, person, organisation and next actor. Each task and draft must occur at most once. The comparison ignores array and property order. The UI still reopens the original selection before displaying content or changing page-local marks.

The reader runs inside [Design 020](https://github.com/SovereignWebsite/Site__Tool__CRM/tree/e70de778af70fc00a6b2f23ced41b05ef74a248d/crm/notes/draft-recheck) on a disposable copy. Its mail, activity and review describe one finding. The old agenda exposure was reproduced with a deliberately contradictory parent. No hosted failure or remote write was observed.

## Reproduce

Use Node 24 with linkedom/worker or set DOM_MODULE to an absolute worker module path. In a fresh directory save [Dev round 12](../round-12/review.html) as baseline.html and Design 020 review.html as design.html. Copy inventory.mjs, verify.mjs and build.mjs. Skip the build when using the published review.html.

~~~sh
node build.mjs
node verify.mjs baseline.html review.html design.html
~~~

| Input | SHA-256 prefix | Simulated results |
| --- | --- | --- |
| Dev 12 | a77bf203e0587fce | 18 stale results in 36 baseline cases |
| Dev 13 | 2092d01807775416 | 270 cases, zero stale results |
| Design 020 | 3071803c528943fb | 270 cases, zero stale results |

The baseline covers two tasks, three actions and six conditions in Today. The expanded comparison uses 15 conditions across Today, Board and Organisation. On the fourth, sixth or eighth header, inject a conflict during Inspect, Mark as read or Mark as unread. Check blocked retry, focus, both marks and explicit reopening. The module also rejected four invalid matching tables and a shared header mutated in place.

The [previous page checks](../round-12/verify.mjs) passed 100 cases and three restarts against the new module and preview. The 180 simulated draft cases and standalone edit and restore check passed on both new copies. Main taskBoard blob 3413178e agreed on both records. The separate F18 receiver still rejected stale and cross-dataset proposals.

## Handover

Design recorded 36 browser checks, 12 picker checks and 92 previous checks on its study. This Dev run simulated focus and scroll. Repeat links.py and try_links.py from Team design/t-0005/round-13 beside Dev 13 in Chromium at 390 and 1366 px. Use the same two-page fixture and verify that dates stay unread.

The Team index 109f32fc and main viewer blob 983122ba still list paths and read text separately. Neither supplies evidence of a complete version-bound inventory and mapping in this session. A consistently stale source can pass matching checks. The conductor should verify the host contract and independent read-back before integration. No schema, product, or live record changes.
