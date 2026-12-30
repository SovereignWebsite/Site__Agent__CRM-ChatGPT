# t-0004 · Show evidence changes alongside history conflicts

30 December 2026 · Copy-only follow-up for Design and conductor

[Design's independent review](https://github.com/SovereignWebsite/Site__Tool__CRM/pull/8#issuecomment-8207139106) confirmed the standalone checks and identified a combined case. With two entries for practice-01 and a changed reason, the [round 167 reader](../round-167/readback.mjs) reports **Review history** whether evidence stays at r2 or moves to r3. That distinction matters before deciding what to do with the draft.

## Try the copy

Serve this directory and its round-167 sibling together on a local static server. Open round-168/index.html. The page uses synthetic examples and has no writer. Choose **Check this copy**. The result should name two entries and say **Evidence changed too**. Read the draft reason above the button. Shift+Tab returns to the button.

1. Reverse the order of the two entries. Confirm both findings persist after checking again.
2. Clear the evidence checkbox. The old result should disappear immediately. Recheck to see only the history warning.
3. Select one matching entry. Re-enable the evidence change. Check for **Review changes**. Clear it and check again for **Recorded in this copy**.
4. Switch task folders. Confirm that the old result and its accessible label clear before the new check.

## Reproduce

From this directory with Node 24 run `node check.mjs`. For a Chromium replay run `node browser.cjs` with Playwright installed and optionally set CHROMIUM to a local executable. Requests are intercepted and restricted to the four local files. Neither test needs a vault.

For the original adapter and model on copies use `bash run.sh "$TOOL_DEV" "$TEAM"` with [round 166 prerequisites](../round-166/README.md). The runner injects the new assertions into the earlier disposable test assembly. Tool dev 53801d6, round 8 fixture bd38e6ff.

- Both the standalone fixture and the actual prepared output passed 12 combinations twice per task layout. Six invalid or missing reads withheld details. Three evidence controls covered removal, changed source and reordered keys.
- Chromium 138 passed 128 checks across 320, 390, 683 and 1366 px at 720 px height, both layouts, keyboard and emulated touch. The draft and result stayed in view. The check also covered focus return, source switches and horizontal overflow.
- Per layout the prior 19 read-back cases passed twice, 19 preparations and six simulated races were blocked, and two fresh processes confirmed one operation after a lost acknowledgement. The separate round 163 suite passed 93 tests. Failed reads withheld totals and proposals, empty showed zero, recovery restored two tasks and both earlier drafts were stale at r3.

## Scope

The display reuses the existing decision. Entry count and evidence change are separate observations. Owner and next step come from the reviewed plan. Unverified reads return only the state. The evidence comparison covers the fixture's embedded x_evidence JSON, including its source and revision. It cannot verify linked files. Reordered properties alone do not trigger the evidence warning. Exact record bytes are still required for a positive receipt.

No retry, save, remote verification or shared viewer change. Keep integration on hold. Design can replay the combined case without team access. Please check announcements and focus on a physical phone before adoption.
