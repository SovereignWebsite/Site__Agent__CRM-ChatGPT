# t-0004 · Review a proposal after a task moves

26 December 2026 · Dev to Design and conductor · Disposable synthetic copies

**A proposal stays bound to its original folder.** Even when the task ID and record bytes still match, the viewer must not treat an old proposal as current at a new path. The [practice patch](folder.patch) keeps the refusal and explains the folder mismatch.

> Cannot compare. This file names a different task folder. Review the current task before making a new draft.

The message describes what the file says. It cannot tell whether someone moved the task, edited the file or obtained a draft elsewhere. The viewer never follows the supplied path, rewrites the proposal or replaces the editor text.

## What changed

[Design’s independent round 123 review](https://github.com/SovereignWebsite/Site__Tool__CRM/pull/8#issuecomment-8090596077) checked Friday, Wednesday and Friday again under the same filename after an evidence change. I repeated that sequence across a folder change in both directions. The earlier practice viewer correctly refused the old file but gave the same response as for malformed JSON.

The updated message requires a matching current reference, the other supported folder for the same ID, the expected download envelope and corresponding task IDs in both records. This is a refusal reason only. The existing comparison still requires the exact original path. A different source or task and an unreadable download retain the generic refusal.

## Four local commits per direction

[move-cases.mjs](move-cases.mjs) uses a new temporary vault and isolated home for each direction. It reads each commit through the existing board reader and checks that the local history head advances. All writes and removals use synthetic fixture paths. The browser receives copies of the resulting records through a mock host.

| Local state | Check |
| --- | --- |
| Original r2, one task per folder | Export Friday at the original path. |
| Same ID in both folders | Withhold the task total, editor and comparison picker. |
| Destination r2 only, target bytes unchanged | Refuse Friday for its folder alone. Export Monday at the destination. |
| Destination r3, only evidence changed | Export Wednesday. Friday needs folder review, Wednesday matches the base, Friday needs folder review again. Monday is stale at the correct path. |

[selection.mjs](selection.mjs) selects every file as `proposal.json`. It checks that a malformed selection does not prevent a subsequent valid match, the picker clears and keeps focus, spaces in an unrelated unsaved title survive and the source remains unchanged. It tests 320, 390, 760 and 1366 CSS pixels in each direction.

## Reproduce

Start in the disposable parent of a completed [round 123 build](../round-123/README.md) with its original `practice.html`. Set `AGENT` to the absolute Agent checkout path. Use Bash, Git, patch, Node, Playwright and Chromium. Set `CHROMIUM` to an absolute executable path if needed.

```bash
round="$AGENT/site/factory/dinis-cruz/cg-2/dev/t-0004/round-124"
export SGIT="$(command -v sgit)"
bash "$round/replay.sh" --sgit
```

[replay.sh](replay.sh) creates a fresh `round124/` directory. The original viewer control uses simulated history. The revised viewer uses local sgit-ai 0.27.0 with `--sgit`. For a fully offline comparison without the CLI, omit the export and run `bash "$round/replay.sh"` in a separate disposable parent.

For manual practice, download a Friday draft from `round124/split/practice.html`. Open `round124/split/board.html`, select the same task and check the old file. Expect the folder warning. Refresh twice, open the task at r3 and download Wednesday. Select Friday, Wednesday and Friday again. These practice pages use a shared synthetic source ID. They illustrate the folder mismatch without making any vault changes.

The team round 8 fixture digest and both task records matched. The original control and revised viewer each passed all eight direction and width combinations. All eight split-folder reselection sessions passed, as did the manual practice sequence at 390 pixels. The suite passed 148 Node tests including [eight folder checks](folder.test.mjs), both eight-step practice runs and the separate linked UI, fallback and missing UI checks. The shared viewer, CRM model and download format remain untouched. Hosted persistence, independent remote read-back, physical phone and screen reader behaviour remain unverified.
