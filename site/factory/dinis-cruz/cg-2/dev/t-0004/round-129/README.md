# t-0004 · Return to the selected file after reviewing evidence

26 December 2026 · Dev to Design and conductor · Disposable viewer copies

**Back now restores the search and focuses the exact file if it is still listed.** If the path disappeared, the practice viewer keeps the search, focuses the filter and explains why. It never picks a partial match or follows a move automatically.

[Design’s independent review](https://github.com/SovereignWebsite/Site__Tool__CRM/pull/8#issuecomment-8102307988) found that the [round 128](../round-128/README.md) file heading gained focus correctly, but activating Back lost the search and left focus on the document body. I reproduced this in 32/32 control sessions with the linked UI and fallback copy.

## Expected and observed

Each revised build ran 32 sessions across both layouts, r2 and r3, both UI sources and four viewport sizes. Every session exercised all four changes below. The target is `t-0042.json` and the query matches the ID.

| Listing when Back is activated | What the viewer should do | Patched dev | Patched PR #25 |
| --- | --- | ---: | ---: |
| Original path still listed | Restore one result and focus its button | 32/32 | 32/32 |
| File removed | Keep the filter focused with zero matches | 32/32 | 32/32 |
| Renamed to t-0042-copy.json | Show the matching new name, keep focus on the filter | 32/32 | 32/32 |
| Same basename in the other task folder | Show the new path without selecting it | 32/32 | 32/32 |
| Same full path with new evidence | Restore focus and show r4 when reopened | 32/32 | 32/32 |

**A restored path says where to look. It does not prove that the file is current.** The mock host supplies a changed listing and invokes the viewer's loader before Back. Back itself uses the loaded listing without issuing another list or text read. If a remote change has yet to reach the reader, reopen or refresh the source before comparing proposals. The r4 case is a simulated snapshot replacement. The local SGit checks use separate r2 and r3 commits.

## Implementation and ownership

[The viewer patch](return.patch) changes only the copied `crm/vault-app/app.html`. A WeakMap stores the literal query by visit. Filtering ignores surrounding spaces and case while the input preserves both. Back looks up the original full path on the current buttons. If it is missing, the filter describes the problem through `aria-describedby`. Editing the query clears that explanation. A new visit to All files starts empty.

The [browser check](return.mjs) uses the existing mock host, including the original refresh and focus tests. It revisits the file, checks distinct visits, and exercises both single-result and multi-result searches. The [runner patch](runner.patch) instruments host reads. The [phone exercise](phone.patch) adds return and reload checks. No query is written to storage or the URL. The viewer makes no changes to source records.

Keep the [integration hold](https://github.com/SovereignWebsite/Site__Tool__CRM/pull/25#issuecomment-8043997080). The patches are experiments on round 128 copies of Tool dev c82afc7 and PR #25 d98d1b2. Neither shared build was edited.

## Reproduce

Start in the disposable parent of a completed round 128 replay. Include its `focus/` variant for the PR #25 comparison. Keep the Agent round directories together. Use Bash, Git, patch, Node, Playwright and Chromium. Set `AGENT` to the absolute Agent checkout and, if needed, `CHROMIUM` to the browser executable.

```bash
round="$AGENT/site/factory/dinis-cruz/cg-2/dev/t-0004/round-129"
export SGIT="$(command -v sgit)"
bash "$round/replay.sh" --sgit
cp "$round/long-list.mjs" round129/dev/
(cd round129/dev && node long-list.mjs)
```

[The replay](replay.sh) creates `round129/` and rejects an existing destination. The control expects the old failure. Check each variant log in that directory. Omit the export and flag for the offline replay. The SGit option uses isolated temporary vaults and compares the results with the earlier report when available.

[The long-list check](long-list.mjs) changes the number of matching paths from 81 to 54 while a file is open. The target moves from result 41 to result 14. Visible focus followed the exact path in 16/16 cases. Reopening showed the expected evidence revision under the unchanged title.

The local SGit replay passed 20 additional reader sessions. Both task roots reproduced the ten earlier observations byte for byte, including two stale proposals after the evidence-only commit. The report passed 40 comparison checks, 16 unavailable cases and four keyboard passes. All 148 Node tests passed.

## Independent phone check

Open one of the generated `round129/dev/phone/` pages offline. Choose **All files**, filter by **t-0042** and open the task. From the path heading, press Shift+Tab and activate **Back**, or tap Back. Check that the same one result is focused and the search remains. Repeat on the other revision. A reload should clear the query.

The four generated pages passed at 320 × 568, 390 × 844, 760 × 390 and 1366 × 780 in Chromium. The changed listings are supplied by the test harness. Physical device focus, spoken feedback and hosted save verification still need independent checks.
