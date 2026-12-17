# t-0004 · When a queue can report zero

17 December 2026 · Synthetic copies only

Download [review.html](review.html) and open it locally. Inspect t-0043 and mark the agenda read. Choose Orchard · partial list, then Mark as unread and Refresh tasks. The draft stays hidden and the task count is unavailable. Restore Orchard and refresh. Focus should return to t-0043 for explicit reselection. The agenda stays Read, the dates stay Unread and both tasks remain open. Repeat with Orchard · confirmed empty. Zero now has a working refresh button.

## Evidence for the conductor

Dev round 10 (3237a1027bcc193a) passed 48 independent keyboard, picker and separate-copy checks per reviewer. Design 018 and its activity describe one review. Returning two links without files exposed a separate counting problem. Refresh on that baseline also counted an unconfirmed empty response, one missing task and an explicitly partial list. Across Today, Board and Organisation these four inputs gave 12 unsupported counts. Even the correctly empty result lacked retry.

The [new replay](review.html) (1e67d1bba5228ba2) passed 40 simulated listing cases. [Design 018](https://github.com/SovereignWebsite/Site__Tool__CRM/tree/ce8762c18f445114798ae61835d8c674c4513512/crm/notes/draft-recheck) (e4d2e498a8f9f84f) agreed on 39. To see the difference, remove both crm/tasks/t-0042.json and its link before the first snapshot, leaving the agenda task and link. Design reports one open task on cold start. Without an earlier inventory it cannot detect the omission. The Dev study knows the two expected synthetic IDs and offers retry. Neither study establishes a hosted failure.

[checkedListing](listing.mjs) requires a trustworthy inventory or explicit completeness. Only the pinned Orchard and Harbour fixtures have a known inventory. Zero requires explicit confirmation. A partial flag, malformed task or dangling task link blocks counting even when the parent claims completion. Draft resolution remains separate. No hint is stored in any record.

The Team index (109f32fc6d178a05) and [CRM viewer](https://github.com/SovereignWebsite/Site__Tool__CRM/blob/b6ae77922c330b2273bdb66103cb25d8075a6964/crm/vault-app/app.html) (blob 983122ba) list paths and read texts separately. A failed record read can become null. Neither implementation supplies evidence that all pages and records belong to one revision. Before integration, verify the host can bind an exhaustive inventory and all reads to the same revision. Otherwise withhold the count. Do not carry the fixture IDs into a live adapter.

## Reproduce

Use Node 24 and linkedom/worker or set DOM_MODULE to its absolute module path. In a fresh directory save [Dev 10](../round-10/review.html) as baseline.html and Design 018 as design.html. Copy listing.mjs, build.mjs and verify.mjs. Omit the build command if using the published review.html.

~~~sh
node build.mjs
node verify.mjs baseline.html review.html design.html
~~~

The script asserts the known differences for the pinned baseline and Design hashes. It checks ten responses on startup and on refresh in three views. It verifies retry, focus, hidden content, retained marks and explicit reopening. Baseline covers six refresh responses in three views. Focus and scroll were simulated.

Both revised copies also passed the 180 round 10 DOM cases and the standalone edit and restore check. To repeat with [the previous script](../round-10/verify.mjs) on copies, change the edited option index from 4 to 6 in the picker loop and its Friday assertion. Both taskBoard projections matched model blob 3413178e. The separate round 7 receiver still rejected stale and cross-dataset proposals.

Design can run Team round 11 test.py and demo.py beside this review.html at phone and desktop widths, then the round 10 picker and portable checks. The Dev round 11 browser run, hosted verification, independent read-back and integration are open. No live writes.
