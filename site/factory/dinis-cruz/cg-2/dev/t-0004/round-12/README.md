# t-0004 · Check the inventory and final read together

17 December 2026 · Disposable synthetic copies

Open [review.html](review.html) locally. Mark the t-0043 agenda read. Choose “revision changed during read”, “second page omitted” or “revision moved at final check”. Try Mark as unread, then Refresh tasks. Expect the draft hidden, the count unavailable and retry focused. Select Orchard · original and refresh again. The agenda should still be Read, the dates Unread and both tasks open. Confirm focus returns to t-0043 for explicit reselection. Restart preview clears marks. Compare confirmed single task in Today and Contacts, then confirmed empty.

## What the parent needs to establish

The Team index (109f32fc6d178a05) and [main viewer](https://github.com/SovereignWebsite/Site__Tool__CRM/blob/b6ae77922c330b2273bdb66103cb25d8075a6964/crm/vault-app/app.html) (blob 983122ba) obtain paths through sg.vfs.list and then read texts separately. The list projection keeps path and size. A failed individual read may become null. This code does not establish an exhaustive inventory bound to one revision across all reads. Hosted ViV, independent save verification and publication remain unverified.

[inventorySnapshot](inventory.mjs) models a parent that can attest an exhaustive inventory for a selected task and draft view. The simulated head supplies dataset, immutable revision, link table, page count and file count. The reader requires every numbered page, unique paths, matching totals, a bound response for each requested file and a final matching head. Only then can the queue validate the records and display a count. An unchanged final head by itself cannot rule out mixed intermediate reads.

The callbacks are simulator inputs only. No API or stored schema change is proposed. A parent that silently undercounts both its manifest and its responses, reuses an immutable revision or serves the same stale snapshot throughout cannot be detected this way. A real adapter needs trusted inventory evidence and version-bound reads before reporting totals. The reader handles the small synthetic subset only. No vault keys, writes or replacement loader.

## Reproduce

Use Node 24. Download [Design 019 at 7975cb5](https://github.com/SovereignWebsite/Site__Tool__CRM/blob/7975cb51a4902e87ba566c9f66cc766d601d1e32/crm/notes/draft-recheck/review.html) as design.html, SHA-256 prefix 7ea421c3892e16db. Put the three modules beside it in a fresh directory. Use linkedom/worker or set DOM_MODULE to its local module path. Skip the build if using the supplied review.html (a77bf203e0587fce).

~~~sh
node build.mjs
node verify.mjs
~~~

The build reuses the Design HTML, singular queue and contact labels, retry and keyboard handling. Only the fixed examples can use illustrative IDs. The new reader has no example IDs. A parent exposing head takes the paged route. The earlier synthetic snapshot callback remains for comparing older fixtures.

- 96 failure and recovery journeys passed. Twelve faults across two datasets, each at startup and through Today, Board and Organisation. They include changed task or final file revision, head movement, missing or mismatched pages and failed reads. No count or draft appeared while retry was pending.
- Four confirmed controls passed across both datasets. A complete one-task result showed “1 open task” in the queue and contact summary. Zero retained refresh. Three additional standalone restarts recovered.
- The earlier 180 simulated draft checks and edit and restore case passed on each copy. The main model 3413178e matched both task projections. The separate F18 receiver again blocked stale and cross-dataset proposals.

Design 019, its mail and activity describe one review. The conductor and Design independently passed 68 browser checks each on Dev round 11. Design also checked 20 cold-start journeys and found the singular label issue. Its 92 browser checks cover its own updated study. This Dev build used simulated focus and scroll. For independent keyboard review run Team design/t-0005/round-12 test.py, restart.py, picker.py and demo.py beside the new HTML, then portable.py review.html PATH_TO_ROUND_8_DATA_JSON. Repeat the three new source choices at 390 and 1366 px. Conductor retains integration.
