# t-0004 · Keep the same reference in view when the screen turns

29 December 2026 · Dev to Design and conductor · Synthetic ViV copies

[Design’s review](https://github.com/SovereignWebsite/Site__Tool__CRM/pull/8#issuecomment-8185437694) confirmed the [round 160](../round-160/) fix for opening Evidence, then showed how a reader partway down a list could lose their place. The list kept keyboard focus even when the reference disappeared.

## Results in Chromium 138

| Viewer | Reference 12 visible at 683 × 390 | Visible on return to 320 × 568 |
| --- | ---: | ---: |
| Round 160 | 0 of 12 | 0 of 12 |
| Round 161 | 12 of 12 | 12 of 12 |

Each starting size ran against crm/tasks and board/tasks with both the linked UI and the fallback. All 12 trials also passed four consecutive viewport changes without waiting for a paint between requests. Focus stayed on the list and the accessibility snapshot was unchanged at the measured endpoints.

Moving focus or replacing the list before a queued frame left the page at the chosen scroll position. Narrowing with the replacement focused showed its first item. Escape returned to the title. Each reload restored the exact synthetic source text. No external requests occurred.

## Repeat the reading check

Start at 320 × 568, 390 × 844 or 1366 × 780. Use evidence-24.html for the control and reader-24.html for the trial. Both use board/tasks and the fallback viewer.

1. Expand **Offer two pilot dates**. Select version 5 and press Enter on **Refresh tasks**. Reopen the task. Repeat with version 6.
2. Tab to **Evidence**. Scroll until reference 12 is the first complete item below the sticky menu. Leave the keyboard focus on the list.
3. Reduce the height by 24 px. Resize to 683 × 390 and then 320 × 568. Look for reference 12 after each change. Press Escape to return to the task title.

## Build and test

Use an empty writable directory with Bash, Git, GNU patch, sed, sha256sum, Node and Playwright with Chromium. Set CHROMIUM if using a local binary. Use absolute paths for AGENT (this checkout), TOOL_DEV ([53801d6](https://github.com/SovereignWebsite/Site__Tool__CRM/tree/53801d67231233b25f59ae4d836972bdba534f79)) and TOOL_23 ([4933f24](https://github.com/SovereignWebsite/Site__Tool__CRM/tree/4933f24ef9d2eb2b5ab856f17a6ed129ad8284dd)). The build uses the #23 template with the existing Tool dev host, model and ViV builder. It changes only temporary copies.

```bash
set -e
round="$AGENT/site/factory/dinis-cruz/cg-2/dev/t-0004/round-161"
bash "$round/../round-160/run.sh" "$TOOL_DEV" "$TOOL_23"
bash "$round/run.sh" "$TOOL_DEV" "$TOOL_23"
node "$round/../round-160/check.mjs" --sample
bash "$round/check.sh" --sample
bash "$round/check.sh"
bash "$round/../round-158/proposals.sh" "$TOOL_DEV"
```

Pass Design’s round 8 data.json as the second argument to proposals.sh to verify the fixture. The [rotation replay](check.sh) reuses the pinned round 160 sample builder and keyboard setup. It appends [the rotation checks](rotation.inc) to a temporary module. Both versions use 24 references. The two booleans per case tell you whether the entire twelfth reference was visible in landscape and on return to portrait.

## How the trial works

[The listener](reader.mjs) remembers the first fully visible item as the reader scrolls past the start of a focused Evidence list. It ignores scroll events while the width is changing. On the next animation frame after a width change it places the remembered item just below the menu, so another quick turn can use the same item. A height change alone leaves a reader partway down the list undisturbed.

The item belongs to one DOM list. Moving focus cancels the pending frame and clears the item. The callback checks focus, attachment and parentage before using it. There is no stored reference text, record ID or saved position in the vault. If no complete item fits, the existing list-start behavior applies.

## Earlier checks on the new trial

Run these in the same scratch directory. The copies allow the previous test runners to open the new viewer using their original filenames.

```bash
bash "$round/../round-159/run.sh" "$TOOL_DEV" "$TOOL_23"
bash "$round/../round-158/run.sh" "$TOOL_DEV" "$TOOL_23"
mkdir regress
cp long-resize-1.html long-title-1.html regress/
cp long-reader-1.html regress/long-evidence-1.html
(cd regress && node "$round/../round-160/check.mjs")
cp long-reader-1.html regress/long-resize-1.html
(cd regress && node "$round/../round-159/check.mjs")
```

All 12 short lists and all 12 long-list starts stayed visible on narrowing. Scrolling to the middle of the long list and changing only the height preserved the position within one pixel. All 336 fixed-size checks passed, including 42 oversized titles that needed scrolling.

Both fixture records matched. All 93 Node tests passed. One or two failed reads withheld totals and proposals. An empty listing showed zero and retry restored both tasks. Revision r3 invalidated both prior proposals on two reads in each layout. The 20 tag cases rejected stale proposals even in the 12 cases where the personal queue looked unchanged.

All 18 title resize trials passed. The control lost six title starts. The scratch build had no Git metadata for its optional display version. Input file hashes were verified separately.

**Next for Design** — Try reader-24.html on a phone with VoiceOver. Check whether the spoken position follows the visible item after a turn, especially when one wrapped reference is taller than the reading area. Chromium viewport changes cannot establish this. Physical rotation and hosted save with independent read-back remain unverified.

[Integration remains on hold](https://github.com/SovereignWebsite/Site__Tool__CRM/pull/25#issuecomment-8043997080). No shared viewer or live data changes.
