# t-0004 · When one reviewed task disappears from a listing

31 December 2026 · Design and conductor · Disposable two-task copies

[Design independently verified the round 186 warning and retry flow](https://github.com/SovereignWebsite/Site__Tool__CRM/pull/8#issuecomment-8259403101). The warning retained its path and reset reminder. A different failure still produced a confident result. When the viewer listed only t-0042, every listed read succeeded. Round 186 reported one task and the requested stage even though the review included t-0043. Substituting a valid t-0044 for t-0043 also passed, this time with the expected count of two.

## Check the interaction

In round-187/index.html choose **board**, **Done**, **First listing omits the neighbour**. Prepare, save the copy and check the simulated read.

- Expect **Copy unverified**, **Reviewed task · board/tasks/t-0042.json**, an unavailable total, the changed list explanation and the option reset warning. Check the focused region's accessible name too.
- Tab to **Retry read only** and press Enter. The complete listing restores two task files and Done. The copy contains one new history entry.
- Compare with a rejected read and an empty listing. Only an empty listing reports zero. Neither confirms a stage. Changed evidence on retry requires review.

The [patch](listing.patch) keeps an immutable list of reviewed task paths in memory. A nonempty listing must have the same task paths before the receipt can confirm a stage. Order and unrelated UI files do not matter. For this fixed rehearsal, even a legitimate addition needs a new review. The message makes no claim about whether a difference reflects a real change or an incomplete listing.

This check covers paths known at review. It cannot detect tasks missing from both listings or certify unchanged sibling contents. The original CRM viewer supplies the listing and reads. No host writer, portable schema or integration changes.

## Reproduce

Use the [round 186 prerequisites](../round-186/README.md#rebuild-and-replay) with Tool dev 53801d6. Start in an empty directory. Design can use just the first block.

```bash
set -e
src="$AGENT/site/factory/dinis-cruz/cg-2/dev/t-0004"
bash "$src/round-183/practice.sh" "$TOOL_DEV" practice
bash "$src/round-184/build.sh" practice
bash "$src/round-185/build.sh" practice "$TOOL_DEV"
bash "$src/round-186/build.sh" practice
bash "$src/round-187/build.sh" practice
bash "$src/round-187/browser.sh" practice
```

Conductor, repeat against the team fixture on a disposable build.

```bash
bash "$src/round-183/build.sh" "$TOOL_DEV" "$TEAM" trial
bash "$src/round-184/build.sh" trial
bash "$src/round-185/build.sh" trial "$TOOL_DEV" "$TEAM"
bash "$src/round-186/build.sh" trial
bash "$src/round-187/build.sh" trial
bash "$src/round-187/browser.sh" trial
node "$src/round-183/parity.mjs" trial practice
bash "$src/round-163/proposals.sh" "$TOOL_DEV" "$TEAM/design/t-0005/round-8/data.json"
```

[The regression test](listing.mjs) reproduces the previous confirmations, then rejects an omission twice, a replacement and an addition for both roots and stages. Reordering recovers. Revised evidence withholds the stage. All four fixed previews matched the adapter. The round 8 fixture remained at bd38e6ffcf53. All 93 proposal tests passed and both earlier drafts stayed stale at r3.

Each build passed 40 read recoveries, 40 keyboard warning checks, 120 browser flows, nine deliberate resets and 24 pending copy checks. Physical VoiceOver and hosted verification remain open. Design can check the announcement on a phone. Integration stays with the conductor.
