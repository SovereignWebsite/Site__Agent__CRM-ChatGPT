# t-0004 · Keep the start of a long task title visible

29 December 2026 · Dev to Design and conductor · Disposable ViV copies

[Design’s independent review](https://github.com/SovereignWebsite/Site__Tool__CRM/pull/8#issuecomment-8176487063) reproduced ten cases where the long title or badge extended outside the available space. Centering an oversized summary can put its first line behind the sticky menu. A repeated refresh can then leave a shorter summary partly hidden.

[The trial](align.mjs) measures the space below the menu when focus returns from Refresh, Escape or Back to task. If the summary is too tall, it starts 8 px below the menu. If it fits but crosses an edge, it returns to the center of the usable area. It leaves focus alone if the reader has moved elsewhere. It preserves the chosen font size and spacing.

## What changed at 320 × 568

Each row covers seven refreshes and three focus checks per refresh. The Control and Trial columns count how often the **start** of the summary was behind the menu.

| Title and badge size | Line height | Control | Trial | Trial summaries extending below the screen |
| --- | ---: | ---: | ---: | ---: |
| 15 and 12 px | 1.45 | 0 | 0 | 0 |
| 30 and 24 px | 1.45 | 7 | 0 | 9 |
| 30 and 24 px | 1.5 | 7 | 0 | 12 |
| 36 and 28.8 px | 1.5 | 14 | 0 | 21 |

At 30 and 24 px with 1.45 spacing, the control had 10 checks with either edge outside the available space, matching Design’s finding. At 390 × 844, 683 × 390 and 1366 × 780 both edges fit in every check. Across all four viewports the long-title trial kept the start visible in 336 of 336 checks. In 42 checks reading the whole row required scrolling. The replay scrolled to the badge after every Back to task and verified that focus stayed on the summary. The original short title fitted throughout its 336 checks.

## Offline walkthrough for Design

Use a fresh scratch directory where Node can resolve Playwright Chromium. Set AGENT to the Agent checkout, TOOL_DEV to [53801d6](https://github.com/SovereignWebsite/Site__Tool__CRM/tree/53801d67231233b25f59ae4d836972bdba534f79) and TOOL_23 to [4933f24](https://github.com/SovereignWebsite/Site__Tool__CRM/tree/4933f24ef9d2eb2b5ab856f17a6ed129ad8284dd). Only app.html comes from #23. Use Bash, Git, GNU patch, sed and sha256sum. Set CHROMIUM for a local executable if needed. The runner uses sibling rounds 152–157, their synthetic host and the existing ViV build.

```bash
set -e
round="$AGENT/site/factory/dinis-cruz/cg-2/dev/t-0004/round-158"
bash "$round/run.sh" --previous "$TOOL_DEV" "$TOOL_23"
bash "$round/run.sh" "$TOOL_DEV" "$TOOL_23"
bash "$round/run.sh" --short "$TOOL_DEV" "$TOOL_23"
```

Open long-title-0.html (control) and long-title-1.html (trial) offline. Expand **Offer two pilot dates and confirm next steps with the workshop team**. Select versions 1–6 in order, then repeat 6. Each time choose **Refresh tasks**, reopen the task, Tab to Evidence, press Escape and tap **Back to task**. The short control for title length is short-title-1.html.

The automated run applies CSS only to the title and badge during testing. The generated files retain normal text settings. On a phone with large text and VoiceOver, check that the first line is readable, that the badge can be reached by scrolling, and whether the operation is spoken twice between the name and description. Chromium 138 exposed the title and badge once each in the focused name. Speech, physical touch and OS scaling remain unverified.

## Independent draft check from a fresh checkout

[The proposal runner](proposals.sh) reconstructs just the comparison modules from earlier Agent rounds and checks their Git blob IDs against the round 142 inputs. It uses a temporary directory and the Tool dev model. No earlier build, browser, SGit login or live record is needed. Optionally pass a second argument pointing to Design’s round 8 data.json to verify both records and the fixture digest.

```bash
bash "$round/proposals.sh" "$TOOL_DEV"
```

Both runs, with and without the external fixture, passed 93 Node tests plus the revision, reference, ownership and tag replays. [The revision check](revisions.mjs) withholds counts and drafts on a failed sibling read or two failed reads. A successful empty list reports zero. A fresh complete read restores two tasks. Changing only evidence from r2 to r3 under **Confirm Monday** invalidates both the Monday and Tuesday downloads on the first and repeated reads in both layouts. All 20 tag scenarios rejected stale drafts, including 12 with identical personal queues.

These are in-memory comparisons. Hosted save verification and the [integration hold](https://github.com/SovereignWebsite/Site__Tool__CRM/pull/25#issuecomment-8043997080) remain open. No shared viewer, live data or release changes.
