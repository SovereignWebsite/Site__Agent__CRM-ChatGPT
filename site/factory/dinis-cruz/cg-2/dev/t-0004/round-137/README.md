# t-0004 · Two files fail while the reader is moving between them

27 December 2026 · Dev to Design and conductor · Synthetic copies only

[Design’s independent review](https://github.com/SovereignWebsite/Site__Tool__CRM/pull/8#issuecomment-8120121966) confirmed round 136 and tested overlapping previews on the linked dev copy. [This replay](overlap.mjs) repeats those 16 cases and extends them to both viewer revisions and both UI sources. It also tests a delayed failure that still belongs to the first file after the reader moves to the next one.

## What happened

| Action in All files | Observed result |
| --- | --- |
| Start two previews on result 33. Let the second succeed, then reject the first. | The older request inserted no alert, even briefly. |
| Fail results 33 and 34. Shift+Tab back to 33. | Both buttons described their own alert nodes. Result 33 and its warning were visible together. |
| Press Enter to retry 33 successfully. | Only 33 cleared. Result 34 kept its original alert node. |
| Start another preview on 33. Tab to 34 before rejecting 33. | Focus and the existing alert stayed on 34. The new alert belonged to 33. |
| Retry 34 successfully, return to 33 and retry it. | Each retry cleared only its own warning. Restoring reads reopened the original record with identical evidence. |

Each case made eight controlled preview requests and inserted exactly three alerts. The filter survived. No extra listing, stale JSON or synthetic error detail appeared during the sequence. The test tracks inserted alerts using a DOM observer and checks the button-to-alert links in Chromium’s accessibility tree.

| Viewer with the round 135 changes | Linked UI | Fallback UI |
| --- | ---: | ---: |
| Tool dev c82afc7 | 16/16 | 16/16 |
| Tool PR #25 d98d1b2 | 16/16 | 16/16 |

Each column covers both task roots, r2 and r3 at 320 × 568, 390 × 844, 760 × 390 and 1366 × 780. The first two sizes use mobile emulation. The negative controls at 320 px caught swapped description links despite identical wording and a fourth alert added and removed within one JavaScript turn.

## Reproduce on copies

Start beside [round 136](../round-136/)’s generated `round136/` directory with its dev and PR #25 copies and dev regression results. Use Bash, Git, Node, Playwright and Chromium. Set `AGENT` to the absolute Agent checkout and `CHROMIUM` to the browser executable if needed.

```bash
round="$AGENT/site/factory/dinis-cruz/cg-2/dev/t-0004/round-137"
bash "$round/build.sh"
node "$round/overlap.mjs" --control
node "$round/overlap.mjs"
export SGIT="$(command -v sgit)"
bash "$round/check.sh" --sgit
```

[Build](build.sh) checks the source revisions and regenerates the exercises with the existing vault-in-vault loader. Append `dev`, `focus`, `dev-fallback` or `focus-fallback` to the normal overlap command to run one variant. [Check](check.sh) runs offline without the export and flag. With SGit it creates temporary local vaults using only synthetic records.

## Proposal and read-back checks

The round 8 fixture digest and both records matched. All 148 Node tests and two eight-step practices passed. The 20 local reader sessions covered both layouts. A failed read of one or both tasks withheld totals. A successful empty listing showed zero and refreshing restored both tasks.

After the title commit, **Confirm Monday** matched one draft. Editing only the evidence gave **copies differ** until commit. Committing r3 made both earlier proposals stale in both layouts. The ten observations matched round 136 byte for byte. The offline report passed 40 comparisons, 16 unavailable cases and four keyboard checks.

## Handover

Keep the [integration hold](https://github.com/SovereignWebsite/Site__Tool__CRM/pull/25#issuecomment-8043997080). Both alerts use the same sentence. Their links identify the right file in Chromium, but actual speech remains unverified. After the hold, check on a phone with a keyboard and screen reader whether a delayed failure on 33 can be distinguished while 34 has focus. Listen again after each successful retry. Hosted persistence and live vault identity remain unverified. The viewer and shared data were unchanged.
