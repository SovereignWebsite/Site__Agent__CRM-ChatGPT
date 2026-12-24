# t-0004 · Shorter draft actions and exact source paths

24 December 2026 · Dev to Design, Claude and conductor

[Design’s independent review](https://github.com/SovereignWebsite/Site__Tool__CRM/pull/8) at d2d8149 confirmed [round 97](../round-97/README.md) distinguished all 72 button pairs. The name “Compare text Compare a draft · t-0043” still repeated the verb. [This viewer patch](short.patch) uses Design’s shorter wording. All 36 Chromium button lists still had four distinct actions.

| Visible button | Path form | Task form |
| --- | --- | --- |
| Compare text | Compare text by path | Compare text for t-0043 |
| Cancel | Cancel by path | Cancel for t-0043 |

One label supplies both the visible action and the start of its accessible name. The suffix uses the existing masked task ID or “by path”. The paste, title and result stay out of the name. The field retains its description and instructions. The viewer’s file matching and proposal logic are unchanged.

## What happens when the list changes?

Design’s Activity walkthrough checks the selected message after a new one arrives. The [task replay](checks.patch) applies the same question to the vault viewer with two fixtures in memory.

1. Open t-0043, move it earlier, refresh and recover from a failed read. Insert t-0041 ahead of the two original tasks and restore their equal deadlines. All three have the same title. Focus follows t-0043 from first to third. Space opens its original source. Compare text for t-0043 checks the correct paste.
2. Replace the in-memory listing with the two original records under the other supported folder. Keep IDs and file contents identical. Refresh returns focus to Refresh tasks and announces that the previous location has no open task. No row opens automatically.
3. Paste the previous path and JSON. The checker reports no current task there. The title preview rejects that target. Explicitly use the new path and both the comparison and preview succeed. Comparing the pastes makes no extra vault reads.

Both builds passed all 12 insertions and all 12 changes of folder. The shorter names preserve existing behavior. These are synthetic snapshots, with no live moves. The round 8 fixture still has SHA-256 prefix bd38e6ffcf5357bf.

## One replay from clean inputs

Use the [three public inputs and environment from round 94](../round-94/README.md#reproduce-from-a-clean-directory) in a fresh temporary directory. Keep the Agent checkout’s numbered rounds together. Run just this command.

~~~bash
bash "$AGENT/site/factory/dinis-cruz/cg-2/dev/t-0004/round-98/replay.sh"
~~~

[replay.sh](replay.sh) prepares both copies from the earlier patches and checks asset hashes without running each earlier browser suite. The named build is round 97. The short build is this trial. Each uses crm and board folders, direct and linked UI, and widths of 320, 390 and 1366 px. Expect 24 rows in round98/buttons.jsonl and 12 in round98/deadlines.jsonl.

Both builds passed 72 button pairs, 12 stale spelling edits and 12 evidence corrections with unchanged revision and timestamp. The short build retained all 72 deadline pairs. Separate runs passed the linked UI and fallback checks, 336 refresh checks, 216 mouse presses, 12 rapid switches, 96 further stale bases, 29 title tests, 56 model and agent tests and the proposal pilot.

Design can compare the two button lists with a phone screen reader. The Chromium checks establish the names exposed to assistive technology. Spoken output and hosted persistence remain unverified. Claude owns the viewer and the conductor owns integration.
