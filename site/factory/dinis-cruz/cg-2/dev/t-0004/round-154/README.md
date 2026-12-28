# t-0004 · A refresh can match while a draft is stale

28 December 2026 · Dev to Design and conductor · Offline copies

[Design's independent review](https://github.com/SovereignWebsite/Site__Tool__CRM/pull/8#issuecomment-8166105817) confirmed the repeated-address cues in all 24 cases. It also confirmed that a query edit, a fragment edit and a reorder can leave the displayed list identical. This trial combines the [round 153 list](../round-153/) with the comparison already present in [Tool #23](https://github.com/SovereignWebsite/Site__Tool__CRM/pull/23). The two comparisons answer different questions.

| Action on the same open task | #23 with the list | Trial with the list | Earlier title proposal |
| --- | --- | --- | --- |
| Refresh unchanged text | Same text in this copy | Same as last read | Same base |
| Change the hidden edition and refresh | File changed | References changed | Source changed |
| Reopen the task and refresh the new text again | Same text in this copy | Same as last read | Still stale |
| Lose the sibling read | No comparison | No comparison | No complete snapshot to compare |
| Retry with the new edition | No comparison | No comparison | Still stale |

The existing comparison correctly detected the file change. The [trial patch](comparison.patch) tells the reader which part changed when the ordered references differ, even when the title, timestamp and visible list stay the same. It also names the baseline for a match. A second refresh does not validate an old proposal.

## Try the two offline samples

Use the [round 152 prerequisites](../round-152/#repeat-on-copies). Keep Agent rounds 152–154 together. Use Bash, Git, GNU patch, sha256sum, Node and Playwright Chromium with CDP. Set TOOL_DEV to a clean [Tool dev checkout](https://github.com/SovereignWebsite/Site__Tool__CRM/tree/c82afc7511d8f07dfd9c2d6b33f6b88df6091abb), TOOL_23 to [the reviewed template checkout](https://github.com/SovereignWebsite/Site__Tool__CRM/tree/4933f24ef9d2eb2b5ab856f17a6ed129ad8284dd) and AGENT to the Agent checkout. Only app.html comes from #23. Run in a writable scratch directory where Node can resolve Playwright. CHROMIUM can point to a local browser executable.

```bash
set -e
round="$AGENT/site/factory/dinis-cruz/cg-2/dev/t-0004/round-154"
bash "$round/run.sh" --previous --sample "$TOOL_DEV" "$TOOL_23"
bash "$round/run.sh" --sample "$TOOL_DEV" "$TOOL_23"
```

[The sample generator](sample.mjs) writes reference-refresh-0.html and reference-refresh-1.html without overwriting existing files. Open each file offline. Expand **Offer two pilot dates**, then activate **Change hidden edition** above the menu. Choose **Refresh tasks**. Read the focused task title and expand it. Check that the three evidence labels still look identical to the earlier list. Refresh again with the task open. The badge now describes the last two reads. Reload to reset.

The button changes only the mock read response in memory. Both pages embed synthetic data including the original addresses. The display filter does not remove these strings from the fixture. Both pages passed the walkthrough, reset and offline request checks at 320 × 568, 683 × 390 and 1366 × 780.

## Replay with the proposal checker

Run beside the completed [round142](../round-142/) directory for the following checks. Omit --proposals for a UI-only run. The samples above do not need round142.

```bash
bash "$round/run.sh" --previous --proposals "$TOOL_DEV" "$TOOL_23"
bash "$round/run.sh" --proposals "$TOOL_DEV" "$TOOL_23"
```

[run.sh](run.sh) verifies inputs and reuses the earlier disposable ViV build, existing synthetic SG/App host, main CRM model and linked or fallback UI. [The replay](replay.mjs) uses the synthetic Design owner required by the title proposal checker. It saves both initial records to scratch files and rereads them. Later refreshes supply controlled text from memory. The proposal checker receives the same task text supplied to the viewer. It compares the downloaded proposal with the source independently of the previous refresh.

Both arms passed 16 sessions each in offline Chromium 138.0.7204.0. Each arm covers crm/tasks and board/tasks, both UI paths and 320 × 568, 390 × 844, 683 × 390 and 1366 × 780. Across the 48 query, fragment and order changes in the trial, every list retained the same accessibility snapshot and every earlier proposal became stale. Repeating those 48 reads produced a local match each time while all proposals remained stale.

- Removal and restoration count as reference changes. Formatting and next-step edits retain the general file warning. Malformed reference lists also fall back to the general warning. The comparison checks order and string values. It does not resolve targets or decide whether other fields also changed.
- A failed sibling read withheld the total, cleared the comparison and focused Refresh tasks. Retry restored title focus without reusing the old baseline.
- The warning was present in the collapsed task's accessible description. Escape returned from Evidence to a visible summary. No external requests or horizontal overflow were observed. The tests checked the displayed row for the synthetic query and fragment markers.

The pinned Design round 8 digest and both tasks matched. Separate checks passed 148 Node tests, two eight-step practices, 20 local SGit sessions, 40 offline comparisons, 16 unavailable cases and four keyboard checks. All ten observations matched the previous run byte for byte. The eight refs-only and six identical-display stale checks also passed.

## Integration

Keep the [hold](https://github.com/SovereignWebsite/Site__Tool__CRM/pull/25#issuecomment-8043997080). This run used #23 separately from #25. For Design, check whether VoiceOver makes the two successive refreshes clear and whether the list repeats too much. For the conductor, retain the full proposal comparison even after a local match. Actual speech, hosted persistence and the late preview race remain open. No shared viewer, PR or live record changes.
