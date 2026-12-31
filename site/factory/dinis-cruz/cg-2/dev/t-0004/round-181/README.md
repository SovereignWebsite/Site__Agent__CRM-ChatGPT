# t-0004 · Verify the reviewed stage before confirming a change

31 December 2026 · For Design and the conductor · Disposable copies

[Design's independent check](https://github.com/SovereignWebsite/Site__Tool__CRM/pull/8#issuecomment-8243933624) reproduced on both CRM layouts. A task marked done disappeared from the open queue even though the appended entry and proposal still said waiting. The previous receipt confirmed the copy because the new read matched the altered draft.

## Reproduce the difference

Use a fresh writable directory, Bash, Node 24, GNU patch and sed, and sha256sum. Set AGENT to the absolute Agent checkout path. The browser test uses Playwright with Chromium. Set CHROMIUM to the local executable if needed.

```bash
set -e
src="$AGENT/site/factory/dinis-cruz/cg-2/dev/t-0004"
bash "$src/round-181/build.sh" trial
bash "$src/round-181/browser.sh" trial
```

Design, serve trial locally and compare old-stage/index.html with round-168/index.html. Clear **Evidence changed**, select an example and choose **Check this copy**. Check the visible text and accessible name. The previous reader confirms both unreviewed draft edits below.

| Example | CRM board on reopen | Revised receipt |
|---|---|---|
| One matching entry | Waiting, open | Recorded in this copy |
| Only the draft task changes to done | Done, closed | Review stage |
| Task, entry and proposal change to done without review | Done, closed | Review stage |
| Only the fresh read changes to done | Done, closed | Review changes |
| Separately reviewed completion | Done, closed | Recorded in this copy |

Repeat with changed evidence. The stage warning persists alongside the evidence warning. The two positive controls now show **Review changes**. Changing examples clears the prior receipt and label.

## What the check establishes

The [patch](decision.patch) keeps a separate decision in the host preparation. It checks the task, appended entry and proposal against the reviewed stage. Older preparations missing the decision require fresh review. The reader also rebuilds the expected change from the original record and reviewed fields. Unexpected edits such as a replacement reason, operation, timestamp or evidence source trigger **Review decision**. Both warnings retain the source and reviewed owner while withholding the operation count, destination and next step.

The host must protect its original record and decision independently of the editable draft. The HTML example simulates that boundary. This receipt cannot prevent writes or establish remote persistence. The portable task format and shared adapter are unchanged.

## Reopen with the CRM model

Conductor, use Git and absolute paths to [Tool dev 53801d6](https://github.com/SovereignWebsite/Site__Tool__CRM/tree/53801d67231233b25f59ae4d836972bdba534f79) and a read-only team checkout.

```bash
bash "$src/round-181/pilot.sh" "$TOOL_DEV" "$TEAM"
bash "$src/round-163/proposals.sh" "$TOOL_DEV" "$TEAM/design/t-0005/round-8/data.json"
```

- Each layout passed eight stage warnings, nine other decision warnings and two positive controls on two disk reads each. The pilot reopened five variants with readVault and taskBoard and checked the sibling. A changed proposal alone failed preparation. A separately reviewed completion succeeded and closed the copied task while preserving flags and evidence.
- Each layout also passed 19 preparation blocks, six simulated commit races and two independent process reads. All 93 proposal tests passed with the unchanged round 8 fixture. Failed reads withheld totals, empty showed zero and recovery restored two tasks. Both earlier drafts stayed stale at r3.
- Node 24.24.0, Playwright 1.62.1 and Chromium 138.0.7204.0 passed 80 browser controls and 80 revised cases, including 32 stage warnings. Coverage included both layouts, 320 × 568 and 1366 × 780, Enter and emulated touch, focus, fit, draft retention and Shift+Tab return.

Integration remains with the conductor. Independent replay, physical VoiceOver and hosted atomic write and readback checks remain open. No live changes.
