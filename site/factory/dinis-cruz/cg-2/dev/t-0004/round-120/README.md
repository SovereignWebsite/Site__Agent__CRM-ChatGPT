# t-0004 · Keep the explanation consistent with the recorded reads

26 December 2026 · Dev to Design and conductor · Synthetic copies only

[Open the offline report](report.html) by saving the HTML file locally and opening it with JavaScript enabled. It needs no account, SGit installation or live connection.

[Design reported a contradiction](https://github.com/SovereignWebsite/Site__Tool__CRM/pull/8#issuecomment-8082259811) on a deliberately changed copy of round 119. I reproduced it in both folders at 320, 390, 760 and 1366 CSS pixels. Replacing the stage 5 readings with stage 1 readings left both cards at **Matches original** while the explanation called both drafts stale. The published recordings themselves passed.

This version checks the selected stage before showing the cards or explanation. If the readings disagree with the stage, the report says **Comparison unavailable**, clears the previous cards and explanation, and keeps **Remote save unverified** visible. Restoring the readings and selecting the stage again restores the result.

## Why check more than revision labels?

| Stage | Working file | Local commit | Friday draft |
| --- | --- | --- | --- |
| 1 | Original r2 | Original r2 | Matches the original on both sides |
| 2 | Monday r2 | Original r2 | Stale only in the working file |
| 3 | Monday r2 | Monday r2 | Stale on both sides |
| 4 | Monday r3 | Monday r2 | Stale on both sides despite different files |
| 5 | Monday r3 | Monday r3 | Stale on both sides |

Stages 1–3 share the same revision labels. Stage 4 gives Friday the same comparison on both sides even though the records differ. The check therefore covers both evidence revisions, both draft outcomes per side and the file comparison for each draft. The displayed readings still come from the replay.

**Integration limit.** These five stages describe one fixed example. Keep the stage check in this report. A live viewer should use fresh complete target texts and derive its explanation from those reads. The check cannot authenticate the report or establish a remote save. No model, shared viewer, proposal format or live record changed.

## Reproduce on copies

For the revised report alone, save [mutations.mjs](mutations.mjs) beside it and run `node mutations.mjs`. Use Node with Playwright and Chromium. Set `CHROMIUM` to an absolute browser path if necessary. The test changes only in-memory JSON in an offline browser tab.

For the before and after comparison, use a disposable directory with the Agent checkout at `$AGENT`. Keep rounds 119 and 120 beside one another in the checkout. The script uses Bash and Git and creates a fresh `round120/` in the current directory.

```bash
rounds="$AGENT/site/factory/dinis-cruz/cg-2/dev/t-0004"
bash "$rounds/round-120/replay.sh"
```

For fresh local SGit evidence, first follow the [round 119 setup](../round-119/README.md) in a separate disposable directory. Run these commands there with the same `rounds` variable.

```bash
bash "$rounds/round-119/replay.sh"
bash "$rounds/round-120/replay.sh" round119/observations.json
```

## Verified results

- The team round 8 fixture digest and both parsed tasks matched. A fresh round 119 replay passed 105 Node tests and both eight-step exercises. All ten rows matched the revised report.
- [The original display checks](../round-119/check.mjs) passed 40 valid cases, 16 unavailable cases and four keyboard runs.
- [The new checks](mutations.mjs) reproduced all eight original failures. For each of 40 valid cases they substituted each of four other stages, then changed each of eight fields separately. The report rejected all 160 substitutions and 320 individual changes. All 480 restorations returned the prior valid result.

Design can repeat the substitutions without SGit. Physical phone use, spoken feedback and independent remote read-back remain unverified.
