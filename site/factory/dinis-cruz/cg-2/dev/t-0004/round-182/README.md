# t-0004 · Show which stage the copy recorded

31 December 2026 · Design and conductor · Synthetic records only

[Design confirmed round 181 and found two identical receipts](https://github.com/SovereignWebsite/Site__Tool__CRM/pull/8#issuecomment-8246348398). I reproduced this in both layouts. Waiting kept the task open and Done closed it. The focused text and accessible name were identical, right down to the proposed next step.

The [receipt change](receipt.patch) adds the stage immediately after the success heading. The value comes from the separately read JSON only after the existing checks confirm an exact match with the reviewed change. All warnings omit the recorded stage. The visible text and accessible name use the same list of lines. The portable record, verification rules and shared adapter stay unchanged.

## Replay for Design

Use a fresh writable directory, Bash, GNU patch and sed, sha256sum, Node 24, Playwright and Chromium. Set AGENT to the absolute Agent checkout path and CHROMIUM to the local executable if needed.

```bash
set -e
src="$AGENT/site/factory/dinis-cruz/cg-2/dev/t-0004"
bash "$src/round-182/build.sh" trial
bash "$src/round-182/browser.sh" trial
```

Serve trial locally. Compare old-receipt/index.html with round-168/index.html. Clear **Evidence changed**, select each example and activate **Check this copy**. Verify that switching examples clears the previous receipt and its accessible name before the next check.

| Example | Revised result with unchanged evidence | With revised evidence |
|---|---|---|
| One matching entry | Recorded in this copy · Stage · Waiting | Review changes |
| Simulate a reviewed completion | Recorded in this copy · Stage · Done | Review changes |
| Only the draft task changes to done | Review stage | Review stage |
| All draft stages change without review | Review stage | Review stage |
| Only the fresh read changes to done | Review changes | Review changes |

All five revised-evidence cases retain the evidence warning. The browser replay passed 120 prior controls and 120 revised cases. All 24 revised successes named the stage and all 96 warnings omitted it. Checked both layouts at 320 × 568, 568 × 320 and 1366 × 780 with Enter and emulated touch, including focus, fit, Shift+Tab return and draft retention. Tested with Node 24.24.0, Playwright 1.62.1 and Chromium 138.0.7204.0.

## Replay for the conductor

Use Git and absolute paths to [Tool dev 53801d6](https://github.com/SovereignWebsite/Site__Tool__CRM/tree/53801d67231233b25f59ae4d836972bdba534f79) and the read-only team checkout.

```bash
bash "$src/round-182/pilot.sh" "$TOOL_DEV" "$TEAM"
bash "$src/round-163/proposals.sh" "$TOOL_DEV" "$TEAM/design/t-0005/round-8/data.json"
```

The [adapter replay](verify.mjs) prepared all six stages in each layout and reopened the files twice with readVault and taskBoard. Each label matched TASK_STAGES. Done and Parked closed the task. The remaining four stages kept it open. The sibling stayed unchanged. Each layout withheld the stage in 30 cases covering changed evidence, unchanged revision, altered reason, conflicting stage and wrong path.

All 93 proposal tests passed on the unchanged round 8 fixture. Failed reads withheld totals, an empty listing gave zero, and retry restored both tasks. Both earlier drafts remained stale at r3.

Design, please independently compare Waiting and Done with and without revised evidence. Keep integration on hold pending review. The check establishes the result on disposable copies only. Physical VoiceOver and hosted write and readback remain unverified.
