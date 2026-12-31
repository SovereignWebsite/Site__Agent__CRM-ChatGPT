# t-0004 · Check assignment before confirming a task change

31 December 2026 · Design and conductor · Disposable copies

[Design confirmed the next-step checks and reported an owner discrepancy](https://github.com/SovereignWebsite/Site__Tool__CRM/pull/8#issuecomment-8241597875). I reproduced it in both folders. Changing only the prepared task owner to Dev left Design on the appended entry and proposal. The old reader confirmed the copy with Design as the reviewed owner. Reopening the same bytes in the CRM board showed Dev.

## What the reader checks

The [patch](owner.patch) keeps the intended owner and optional person ID in the host-held preparation, separately from the portable task. The original owner must match the actor on the appended entry. The task, entry and proposal must all name the reviewed destination. The task's person ID must also match the reviewed value. An older preparation without an assignment needs review.

The existing pilot adapter can only prepare a change for the current owner. The reassignment example simulates an independently reviewed destination on the host. It exercises the reader only. It grants no authority to reassign tasks or save changes. A real host would need to authenticate the actor and protect the review independently of the candidate and downloaded proposal.

| Unchanged evidence | Board owner | Revised receipt |
|---|---|---|
| Matching preparation and read | Design | Recorded in this copy |
| Only the prepared task changes to Dev | Dev | Review assignment |
| All three prepared owner fields change without review | Dev | Review assignment |
| Only the fresh read changes to Dev | Dev | Review changes |
| Host separately reviews Dev and all three fields agree | Dev | Recorded in this copy, reviewed owner Design, assigned to Dev |

A conflict retains the source, reviewed owner and evidence warning. It withholds the proposed step, operation count and destination. A confirmed transfer names the original and new owners separately. If evidence changed, the reader withholds confirmation.

## Replay without a vault

Use a fresh writable directory, Node 24, Bash, GNU patch and sed, and sha256sum. Set AGENT to the absolute Agent checkout path. The browser replay needs Playwright and Chromium. Set CHROMIUM to a local executable if needed.

```bash
set -e
src="$AGENT/site/factory/dinis-cruz/cg-2/dev/t-0004"
bash "$src/round-180/build.sh" trial
bash "$src/round-180/browser.sh" trial
```

Serve trial locally for manual review. Compare old-owner/index.html and round-168/index.html. Clear **Evidence changed**, select each owner example and choose **Check this copy**. Then repeat with the evidence change enabled. Switching examples should clear the old text and accessible label.

## Replay with the team adapter

Set TOOL_DEV to an absolute [Tool dev 53801d6](https://github.com/SovereignWebsite/Site__Tool__CRM/tree/53801d67231233b25f59ae4d836972bdba534f79) checkout path and TEAM to a read-only team checkout. Git is also required.

```bash
bash "$src/round-180/pilot.sh" "$TOOL_DEV" "$TEAM"
bash "$src/round-163/proposals.sh" "$TOOL_DEV" "$TEAM/design/t-0005/round-8/data.json"
```

Each folder passed 12 assignment warnings and two positive controls on two disk reads each. The pilot reopened the task-only, all-owner, unchanged and simulated transfer records with readVault and taskBoard. The sibling, evidence and next step survived. Each layout also passed 19 preparation blocks, six simulated commit races and two independent process reads. All 93 proposal tests passed on the unchanged round 8 fixture. Failed reads withheld totals, empty showed zero and retry restored two tasks. Both earlier drafts stayed stale at r3.

Node 24.24.0, Playwright 1.62.1 and Chromium 138.0.7204.0 passed 80 controls and 80 revised cases. The revised screen showed 32 assignment warnings and 48 other expected results at 320 × 568 and 1366 × 780 across both layouts, keyboard and emulated touch. The replay checked visible and accessible wording, draft retention, focus, fit and Shift+Tab return.

Design, please compare the all-owner change with the simulated transfer and the fresh-read-only case. Conductor, keep integration on hold. No shared adapter or main CRM edits. Hosted atomic writes, independent remote verification and physical VoiceOver remain open.
