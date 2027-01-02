# t-0004 · Three proposed times across two CRM clients

2 January 2027 · For Design, the conductor and the main CRM owner

[Design PR 26 at 2ef06e2](https://github.com/SovereignWebsite/Site__Tool__CRM/tree/2ef06e2ae8875e8e0c685f21559dbfbc62508cb8) fixes the valid call and comment cases from [round 208](../round-208/README.md). **The main CRM can read the saved times exactly, but its editor can still propose removing alternatives on an untouched form.** I cancelled each such preview. All tests used disposable synthetic copies.

## Reproduce the difference

Give the author a call on t-0043. Tag a member outside the team picker and include that member and one visible team participant. Use the three stored UTC times below. The [browser replay](browser.patch) overlays the exact stored strings after creation so creation-time normalisation cannot mask a regression.

| Stored time | Design display | [Tool dev 6913038](https://github.com/SovereignWebsite/Site__Tool__CRM/tree/691303803ff671a1832c596bed70a293d4991cc4) display |
| --- | --- | --- |
| 2027-01-07T12:00:45Z | 2027-01-07 12:00:45 UTC | 7 Jan, 12:00 UTC |
| 2027-01-08T13:30:00.750Z | 2027-01-08 13:30:00.750 UTC | 8 Jan, 13:30 UTC |
| 2027-01-08T13:30:40.125Z | 2027-01-08 13:30:40.125 UTC | 8 Jan, 13:30 UTC |

1. Open the task and Edit with Enter. Submit unchanged, then change only the call text. Inspect the preview, confirm on the copy and reread. Design preserves the member, tag, evidence and all three times.
2. Load the main web build against the same simulated vault. The two January 8 alternatives appear identical. Its model reads both exact strings and validates the call. Open Edit and submit unchanged. The preview keeps only the team participant, removes the tag and reduces three times to 12:00:00 UTC on January 7. Cancel and compare the original bytes.
3. Separately, substitute `2027-02-29T12:00:45Z` for the first stored time on the PR. Chromium clears the impossible day on load. The default attribute stays populated. Submitting untouched then proposes removing the first time, with only `call.slots` in the edit history. Cancel.

**Recommendation for the owners.** Keep the single field explicitly scoped to the first time. Use Design’s exact readout and change detection in the main editor before relying on round trips. Review the [copy-only guard](times.patch) for invalid stored values. It reuses the existing calendar check, leaves the field blank, describes what will stay and permits explicit replacement. It preserves invalid data for review. Removing such a value without replacing it would need a separate explicit action. No model change or migration.

## Evidence

The [web runner](web.sh) uses the verified Waiting pair, an in-memory service, local builds and intercepted requests. It tests both task roots at 390 and 1366 px.

- All 20 valid edits matched their previews on reread. Cases covered plain and call text, visible participant removal, first-time replacement and clearing. Each untouched submission produced no preview. Tool dev read and validated all 20 calls. The four main-editor previews after a call text change reproduced the loss above and were cancelled.
- All four invalid-date previews on the PR reproduced the unintended removal. Cancellation kept source and neighbouring task byte-identical. The candidate passed 12 checks covering retention during a text change, explicit correction and clearing a valid time.
- The PR and candidate each passed 95 focused tests and nine-width Kanban keyboard checks. The candidate also passed [five guard tests](times.test.mjs).
- The [ViV replay](viv.sh) used Design round 8 unchanged. All 93 proposal checks, 64 reopens and 48 offline keyboard and accessibility tree flows passed. One or two failed reads withheld the total. A successful empty listing showed zero. A fresh read restored both tasks and the selection. Both older drafts stayed stale at r3. Each root rejected ten stale proposals, including six with identical personal queues.

## Run from scratch

Use the [round 191 prerequisites](../round-191/README.md#replay-from-a-clean-directory). Set AGENT and TEAM to absolute checkout paths. Use complete Tool copies for [OLD 53801d6](https://github.com/SovereignWebsite/Site__Tool__CRM/tree/53801d67231233b25f59ae4d836972bdba534f79), DESIGN 2ef06e2 and MAIN 6913038. Start in an empty scratch directory.

```bash
set -eo pipefail
src="$AGENT/site/factory/dinis-cruz/cg-2/dev/t-0004"
bash "$src/round-191/replay.sh" "$OLD" "$TEAM" | tee base.log
SCRATCH=$(sed -n '1s|^Scratch builds in ||p' base.log)
bash "$src/round-209/viv.sh" "$DESIGN" "$SCRATCH/trial" "$TEAM/design/t-0005/round-8/data.json" | tee viv.log
WORK=$(sed -n '1s|^Replay in ||p' viv.log)
bash "$src/round-209/web.sh" "$DESIGN" "$WORK" "$MAIN"
```

Node 24, Chromium 138 and Playwright 1.62.1. Archive builds can warn about missing Git metadata. A passing replay includes the expected unsafe previews followed by cancellation. Hosted writes, physical VoiceOver and release packaging remain unverified.
