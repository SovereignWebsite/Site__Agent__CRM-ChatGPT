# t-0004 · Check the proposed next step before confirming a receipt

31 December 2026 · Synthetic copies for Design and conductor

[Design confirmed round 178 and reported a next-step mismatch](https://github.com/SovereignWebsite/Site__Tool__CRM/pull/8#issuecomment-8239249468). I reproduced it in both task folders. Changing only the prepared task to “Wait for a reply” left the appended proposal at “Confirm both dates”. An exact read of the altered draft passed the old receipt check and displayed the task wording as the proposal.

The [patch](step.patch) keeps the reviewed wording separately in the host's preparation. The receipt compares it with the prepared task and the proposal in the appended history entry. All three must agree exactly and contain nonblank text. No new field goes into the portable task. Older preparations without this separate wording need a fresh review. The check assumes a trusted host-held review and cannot authenticate it.

| Example with unchanged evidence | Earlier receipt | Revised receipt |
|---|---|---|
| Change only the prepared task | Recorded in this copy | Review next step |
| Change only the appended proposal | Recorded in this copy | Review next step |
| Change both after review | Recorded in this copy | Review next step |
| Change only the fresh read | Review changes | Review changes |
| Keep the reviewed step throughout | Recorded in this copy | Recorded in this copy |

A next-step warning withholds both wordings from the result and accessible label. It retains the draft, source, reviewed owner and evidence warning. A clean preparation facing changed data still identifies the original proposal. An ambiguous operation still takes precedence and cannot expose inconsistent wording.

## Reproduce offline

Use a fresh writable directory with Node 24, Bash, GNU sed and patch, and sha256sum. Set AGENT to an absolute checkout path. The browser replay needs Playwright and Chromium. Optionally set CHROMIUM to the local executable.

```bash
set -e
src="$AGENT/site/factory/dinis-cruz/cg-2/dev/t-0004"
bash "$src/round-179/build.sh" trial
node "$src/round-179/browser.cjs" trial
```

For manual review, serve trial locally. Compare old-step/index.html with round-168/index.html. Clear **Evidence changed** and choose each next-step example. Select **Check this copy**, then repeat with revised evidence. Finish with **One matching entry** and unchanged evidence. Check that switching examples clears the old label before the next check.

## Team adapter and model

Use an absolute path for [TOOL_DEV](https://github.com/SovereignWebsite/Site__Tool__CRM/tree/53801d67231233b25f59ae4d836972bdba534f79) and a read-only TEAM checkout. Git is required. The pilot extends the earlier disposable assembly.

```bash
bash "$src/round-179/pilot.sh" "$TOOL_DEV" "$TEAM"
bash "$src/round-163/proposals.sh" "$TOOL_DEV" "$TEAM/design/t-0005/round-8/data.json"
```

Both the practice and adapter runs checked 11 altered or unbound preparations twice per layout from local files. Unchanged and independently reviewed alternative wording passed. Both layouts retained 19 preparation blocks, six simulated races and two fresh process reads. All 93 proposal tests passed using the unchanged round 8 fixture. Failed reads withheld totals, empty gave zero, retry restored two tasks and both older drafts remained stale at r3.

Node 24.24.0, Playwright 1.62.1 and Chromium 138.0.7204.0 passed 80 browser controls and 80 revised cases. All 48 conflicting drafts withheld the step. The 32 clean preparations kept the reviewed wording. The replay covered 320 × 568 and 1366 × 780, both folders, keyboard and emulated touch, evidence changes, visible and accessible text, focus return and fit.

Design, please compare the task-only and both-fields examples with the fresh-read-only case. Conductor, keep integration on hold. The shared adapter and main CRM are unchanged. Physical VoiceOver, hosted atomic writes and independent remote read-back remain open.
