# t-0004 · See the whole question when Ask opens

1 January 2027 · For Design and the conductor

[Design confirmed round 194 and reported a clipped question](https://github.com/SovereignWebsite/Site__Tool__CRM/pull/8#issuecomment-8276938264). Reproduce it on a named Done copy at 568 × 320. The receipt verifies two files, Design and “Confirm both dates”. Only t-0043 is open.

Tab to Ask and press Enter. Wait 125 ms without scrolling. Measure the focused textarea including its 3 px outline and 2 px offset. Escape should close the drawer and return focus to Ask. Press Enter again and repeat. Focus alone does not establish that the field is readable.

[PR 21](https://github.com/SovereignWebsite/Site__Tool__CRM/pull/21) already centres the focused question during a request or when a latest result is available. Neither condition applies on this fresh copy. [PR 19](https://github.com/SovereignWebsite/Site__Tool__CRM/pull/19) addresses the header outside the drawer. Keep both behaviours. [This experiment](reveal.js) checks the remaining visible space after the existing focus logic. It adjusts only the drawer's scroll position when the focused field's outline exceeds its vertical bounds.

## Reproduce on copies

Start in a writable scratch directory outside the checkouts. Use the [round 191 prerequisites](../round-191/README.md#replay-from-a-clean-directory), absolute paths and a clean [Tool dev 53801d6](https://github.com/SovereignWebsite/Site__Tool__CRM/tree/53801d67231233b25f59ae4d836972bdba534f79) with both public PR heads and their base available locally. The commands select only the vault runtime files.

```bash
set -e
src="$AGENT/site/factory/dinis-cruz/cg-2/dev/t-0004"
base=c82afc7511d8f07dfd9c2d6b33f6b88df6091abb
header=66b4e78aaf4e612bfe71f5ece957f30e36202666
drawer=df0d4dfcf852aa1ad67a4ff15a8bd892248aa638
git -C "$TOOL_DEV" diff "$base" "$header" -- crm/vault-app/app.html > ask.diff
git -C "$TOOL_DEV" diff "$base" "$drawer" -- crm/llm/llm.mjs crm/llm/panel.mjs crm/vault-app/app.html > drawer.diff
bash "$src/round-191/replay.sh" "$TOOL_DEV" "$TEAM"
# Set SCRATCH to the directory printed by the previous command.
for build in practice trial; do
  bash "$src/round-195/replay.sh" "$TOOL_DEV" "$SCRATCH/$build" ask.diff drawer.diff
done
```

To run without team access, omit the TEAM argument and use practice only. The [runner](replay.sh) stages five independent viewer copies. A neighbouring style changed in PR 21, so the second PR 19 hunk can report fuzz 2. The runner checks exact HTML hashes for both combinations before building. It reads the upstream ViV simulated host and the [round 193 manifest helper](../round-193/manifest.cjs). Source archives without Git metadata use the builder's dev label after a Git warning.

[The browser check](question.cjs) emits one JSON line per page. It uses the linked UI and fallback UI on each of the crm and board roots, at 568 × 320, 320 × 568, 390 × 844 and 1366 × 780. Each control must reproduce the landscape failure. The experiment must fit the entire outline and preserve measured position and scroll when already visible.

## Results

Chromium 138 · practice and team adapter · 160 first opens and 160 reopens. All 320 Escape checks returned focus to Ask.

| Viewer on copies | Clipped at 568 × 320, first and repeat combined | Focus outline in CSS px | Clipped at other sizes |
| --- | --- | --- | --- |
| Tool dev | 16 of 16 | y284.22–377.47 | 0 of 48 |
| Header only, PR 19 | 16 of 16 | y284.22–377.47 | 0 of 48 |
| Drawer only, PR 21 | 16 of 16 | y284.22–377.47 | 0 of 48 |
| Both PRs | 16 of 16 | y284.22–377.47 | 0 of 48 |
| Both plus conditional reveal | 0 of 16 | y118.22–211.47 | 0 of 48 |

The experiment moved the drawer by 166 px on the first landscape open. Reopening held that position. All 48 already-visible measurements matched the combined viewer, including scroll position. The four task previews matched the adapter, the round 8 fixture stayed at bd38e6ffcf53, all 93 proposal tests passed and both older drafts stayed stale at r3 on both roots.

Design and conductor, please repeat the named Done checks with the keyboard open on a physical phone before treating this as resolved there. This experiment used a simulated read-only host with no request or send. It does not cover software keyboard resizing, VoiceOver, active model requests or hosted persistence. Neither shared PR was changed.
