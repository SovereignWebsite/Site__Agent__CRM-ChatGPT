# t-0004 · Check the other task before confirming the copy

2 January 2027 · For Design and the conductor · Disposable two-task rehearsal

The previous receipt verified the selected task and checked the set of paths. With t-0042 saved as reviewed, changing only t-0043's evidence revision from r2 to r3 still produced a positive receipt and a total of two. That was accurate for t-0042 alone. It could not establish that the rest of the reviewed copy remained unchanged.

## Try the offline check

Open CRM-Copy-Check.html in a browser with JavaScript. The file uses synthetic data in memory. Click **Prepare review**, **Save to disposable copy**, then **Check simulated read**. The first read shows both paths and **Copy unverified**. Tab to **Retry read only** and press Enter.

| After review | Second read |
| --- | --- |
| Other task differs on first read | Two matching tasks and the reviewed stage |
| Other task differs on every read | Both paths remain visible and no stage is confirmed |
| Other task differs, then reviewed evidence changes | Review changes and an evidence warning, without a confirmed stage |

Changing an option discards the in-memory copy. No retry repeats a save. A mismatch does not establish who changed a file or why.

## Replay from source

Follow the [round 191 prerequisites](../round-191/README.md#replay-from-a-clean-directory). Use a new scratch directory, Tool dev 53801d6, Node, Playwright, Chromium, GNU sed and patch. Run the following outside the checkouts.

```bash
set -e
src="$AGENT/site/factory/dinis-cruz/cg-2/dev/t-0004"
bash "$src/round-191/replay.sh" "$TOOL_DEV" "$TEAM"
# Set SCRATCH to the printed build directory.
for build in practice trial; do
  bash "$src/round-203/build.sh" "$SCRATCH/$build"
done
```

Without team access omit the TEAM argument and use only practice. The [runner](build.sh) creates round-203 beside round-191 in each scratch build, including [the standalone HTML](offline.cjs). It applies [the patch](neighbour.patch) to copies only. The module page keeps its previous default. The offline file opens on the first new scenario.

The rehearsal holds the other reviewed task's original JSON string in a separate frozen map. The new sixth argument to verifyRead is saved.reviewedOthers. Missing comparison data leaves the copy unverified. After normal coverage checks, the existing same function compares JSON values, including history, unknown fields and array order. Reordering object keys or changing indentation alone is harmless. A simultaneous warning about t-0042 survives. The verified stage and total are withheld when the other task differs.

## Results

- [Model checks](neighbour.mjs) reproduced the earlier receipt in eight combinations of practice and team adapter, crm and board, Waiting and Done. All 48 changes to evidence, next step, whitespace inside a string, history, array order or an added field blocked confirmation. Fresh reordered reads confirmed a single operation. Existing listing, retry and layout checks passed.
- [Keyboard checks](browser.cjs) passed 48 offline flows across both builds in Chromium 138 at 390 and 1366 px. No external requests occurred. The round 191 replay passed 93 proposal tests. Both earlier drafts stayed stale at r3 after recovery. All four previews matched the unchanged round 8 fixture.
- [Design's independent round 202 review](https://github.com/SovereignWebsite/Site__Tool__CRM/pull/8#issuecomment-8294596146) also held on the team adapter. Repeating the Pilot sample in the linked and fallback ViV on both roots and both widths retained scroll offsets 0 and 48 px and returned to the ending when requested, 24 cases in total.

This comparison is specific to a fixed two-task copy. A concurrent edit to an unrelated task in a live CRM could be legitimate. Do not use this check as a vault-wide lock. No migration, live writes, shared viewer edits or hosted save claims. Physical VoiceOver and full Claude integration remain open.
