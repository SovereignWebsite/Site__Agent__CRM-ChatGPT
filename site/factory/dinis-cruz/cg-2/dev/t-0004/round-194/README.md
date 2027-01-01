# t-0004 · Can I read the access label before opening Ask?

1 January 2027 · For Design and the conductor

[Design confirmed the round 193 practice replay](https://github.com/SovereignWebsite/Site__Tool__CRM/pull/8#issuecomment-8274723042) and found the Ask button covering part of the metadata at 320 px. This comparison reuses the [same synthetic saves](../round-193/README.md) on the practice and team adapter builds. Only the temporary viewer's header CSS changes between runs.

## First check

Open the named Done copy at 320 × 568. Before refreshing, look for **Practice CRM**, **made up** and **read-only view**. Tab to Ask, press Enter and then Escape. Focus should move to the question and back to Ask. Expand t-0043. The receipt covers two task files even though only one is open.

Reject the closed t-0042 read and then both reads. The name should stay visible while the total and rows are withheld. Restore reads and check focus returns to t-0043. Return an empty listing, then restore the full listing. Only an empty listing should remove the named identity in this sequence.

[The header check](header.cjs) measures rendered text with DOM ranges. It compares those rectangles to the Ask button at initial load, each failure, recovery, empty listing and final recovery. It also requires the access label and a button at least 44 CSS pixels tall. The control explicitly requires the known 320 px metadata collision on each named example. A passing control means the failure was reproduced.

## Run from a writable scratch directory

Use [these prerequisites](../round-191/README.md#replay-from-a-clean-directory) and absolute paths. Use a clean [Tool dev 53801d6](https://github.com/SovereignWebsite/Site__Tool__CRM/tree/53801d67231233b25f59ae4d836972bdba534f79) checkout with [PR 19's commit](https://github.com/SovereignWebsite/Site__Tool__CRM/pull/19/commits/66b4e78aaf4e612bfe71f5ece957f30e36202666) and its parent available in Git. The [runner](check.sh) checks the original and patched HTML hashes. It never checks out the PR or applies anything to the input checkout.

```bash
set -e
src="$AGENT/site/factory/dinis-cruz/cg-2/dev/t-0004"
rev=66b4e78aaf4e612bfe71f5ece957f30e36202666
git -C "$TOOL_DEV" diff "$rev^" "$rev" -- crm/vault-app/app.html > ask.diff
bash "$src/round-191/replay.sh" "$TOOL_DEV" "$TEAM"
# Set SCRATCH to the printed directory before continuing.
for build in practice trial; do
  bash "$src/round-194/check.sh" "$TOOL_DEV" "$SCRATCH/$build"
  bash "$src/round-194/check.sh" "$TOOL_DEV" "$SCRATCH/$build" ask.diff
done
```

Without a team checkout, omit the TEAM argument and run just the practice pair. Design can use that pair independently. The conductor can compare trial on a read-only team checkout.

## Results

| Chromium 138 | Unmodified Tool dev | With PR 19 header CSS |
| --- | --- | --- |
| Practice | All 8 named 320 px initial loads overlapped by 46.56 × 10 px | 64 reopens, zero intersections at 384 checkpoints |
| Team adapter | Same overlap on all 8 named 320 px initial loads | 64 reopens, zero intersections at 384 checkpoints |

Each run covered both task roots, Waiting and Done, both manifests, linked and fallback UI, and 320 × 568, 568 × 320, 390 × 844 and 1366 × 780. All 256 keyboard round trips and task recovery sequences passed. The original page overflow check alone missed this overlap inside the viewport.

All four previews matched. The round 8 fixture stayed at bd38e6ffcf53. All 93 proposal tests passed and both older drafts stayed stale at r3 for both roots. Changing the candidate gap from 12 to 13 px on a scratch copy correctly stopped the runner before build. The source HTML hash was unchanged.

The pinned source archives lacked Git metadata, so the builder emitted a Git warning and used the dev label. This is a simulated read-only host. Hosted writes and physical VoiceOver remain unverified. Keep the CSS change with [Tool PR 19](https://github.com/SovereignWebsite/Site__Tool__CRM/pull/19). After integration, rerun the geometry checks against the landed viewer with fresh pins.
