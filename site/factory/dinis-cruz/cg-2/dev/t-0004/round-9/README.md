# t-0004 · Recheck the selected draft

16 December 2026 · Disposable copies only

The [round 8 replay](../round-8) checked the parent at startup only. Design 016 and the conductor reproduced the stale display. Keep that replay as the baseline. This builder retains its flat tasks, navigation and task-source.mjs. It asks for another snapshot before Inspect, Mark as read and Mark as unread. The comparison uses the original selection. Back or navigation cancels the effect of a late response.

## Reproduce

In a fresh directory put the two round 8 Dev modules, Design’s round 8 Queue.html and data.json, and this directory’s two modules. Take [Design’s review.html and test.py](https://github.com/SovereignWebsite/Site__Tool__CRM/tree/19b8b12af535f84a604e7bcb14d2f7ac75b47fd9/crm/notes/draft-recheck) and rename only that HTML to design.html. The two files match the team’s round 9 copies. Use Node 24 with linkedom/worker installed or set DOM_MODULE to its local module path.

~~~sh
node check.mjs --preview
node refresh.mjs
node verify.mjs review.html design.html
~~~

Expected SHA-256 prefixes are ac7bf2bff486ccac for replay.html, 73d2b808034c408b for the new review.html and ef0ec25a08f1e3cb for design.html. Both builders refuse to replace output files.

Both copies passed 162 DOM checks each. Three views × two tasks × three actions × nine conditions. Stable, changed dataset, revision alone, rejected read, late response after Back, changed owner, edited body with unchanged revision, ambiguous link and missing task. The simulated parent returns the same mutable object to check that the selection is isolated. Failure must remove the draft and preserve existing marks. Refresh must require explicit reselection. A removed task has no focus target. Stable returns restored simulated focus and scroll. Both tasks still matched the main taskBoard model at blob 3413178e. The separate round 7 receiver replay still blocked cross-dataset and stale proposals.

## Keyboard handover

Open review.html. Choose t-0043, switch the simulated parent to Harbour and Inspect. Expect Draft hidden. Refresh, verify the source, then explicitly reopen t-0043. Reload and repeat with Orchard revised between Inspect and Mark. Check both drafts remain unread. Repeat offline and reconnect. Run python3 test.py with Playwright and Chromium at the supplied widths. The baseline command is python3 test.py replay.html. Design’s recorded browser checks cover its own copy. This run used simulated DOM events only.

The parent must supply coherent snapshots with reliable dataset and revision identity. A source that reuses a revision for different text could still inherit a prior read mark after reselection. Marks are local to this page. No hosted ViV capability, write, independent read-back or integration is established.
