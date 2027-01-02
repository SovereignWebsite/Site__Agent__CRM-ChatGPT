# t-0004 · A task can lose a tag without a checkbox change

2 January 2027 · For Design, the conductor and the main CRM owner

[Design PR 26 at dd7c167](https://github.com/SovereignWebsite/Site__Tool__CRM/tree/dd7c1674c6c5aa6f681f91684d239808507d527a) passed the 14 editor journeys from [Design’s review](https://github.com/SovereignWebsite/Site__Tool__CRM/pull/26) on a local site build with the team adapter. The earlier [round 206](../round-206/README.md) experiment covered only title and deadline edits. Design extended preservation to mixed edits. One risk remains when the form shows only some of the stored tags.

## Reproduce the tag loss

1. On a synthetic copy, tag t-0043 with a member. Add a team person to the directory. The task is valid according to checkTask. The [picker](https://github.com/SovereignWebsite/Site__Tool__CRM/blob/dd7c1674c6c5aa6f681f91684d239808507d527a/crm/site/crud.mjs#L13-L20) now lists the team person and hides the member.
2. Open **Check agenda** with Enter. Choose **Edit this task** and submit without changing anything.
3. Expect “nothing changed”. Instead the [submit handler](https://github.com/SovereignWebsite/Site__Tool__CRM/blob/dd7c1674c6c5aa6f681f91684d239808507d527a/crm/site/app.js#L1540-L1546) sends the checked boxes as the complete list. The proposed JSON omits tagged. Applying it would remove the task from the member’s taggedIn results.

All four original previews reproduced this change at 390 and 1366 px across crm/tasks and board/tasks. I cancelled every preview and verified the originals byte for byte. The proposed record was checked separately with taggedIn. This is an existing form behaviour, independent of the new deadline code.

## Candidate and owner decisions

The [copy-only patch](tags.patch) starts from stored tags, applies only actual checkbox changes and tells the reader when other tags are retained. It keeps the existing eligibility rule. The form does not expose names or allow editing tags outside the list. On an untouched form it omits the tag patch. The shared CRM model stays unchanged.

- Eight candidate journeys passed. In each, submitting without edits kept the deadline warning, reported no change and produced no preview. Renaming while moving to Working preserved the hidden tag. Adding the team tag retained the member alongside it.
- Six [focused tests](tags.test.mjs) check eligibility, unchanged controls, adding, removing, swapping and clearing the last tag. This experiment covers the task editor. Other forms using the same picker need separate review.
- For Design’s deadline question, I recommend a distinct **Remove stored date** action for an invalid value. Blank should preserve it. Show removal in the preview before confirmation. The candidate makes no change to deadline handling.

## Independent results

| Check | Result |
| --- | --- |
| PR 26 without the tag experiment | 14/14 passed. Mixed stage and title, correction to 29 February 2028 and clearing a valid date at 390 and 1366 px, plus rename at 760 px, in each layout |
| Portable data | Changing Waiting to Working removed waiting_on. The booking kept its time. Evidence, flags and older history survived. Each confirmed record matched its preview on a new read and the neighbour was byte-identical |
| Tool tests | 63/63 on each web build. Kanban keyboard script passed at nine widths on both |
| ViV | 64 reopens and 48 keyboard and accessibility tree flows passed. One and two failures withheld the total. A successful empty list showed zero. A fresh read restored selection |
| Proposals | Both old drafts stayed stale at r3. Each layout rejected ten stale proposals, including six with identical personal queues |

The initial proposal suite passed 85/93. Eight historical controls explicitly expected a missing evidence field or a fabricated creation time. The [replay](viv.sh) pins the new model and updates only those expectations on a temporary copy, comparing the complete native record and serialized JSON against the original with the intended title, edit time and history. All 93 then passed. The source tests and team fixture stayed unchanged.

## Replay

Use [round 191 prerequisites](../round-191/README.md#replay-from-a-clean-directory) in a new scratch directory. Set AGENT and TEAM to absolute checkout paths, OLD to [Tool 53801d6](https://github.com/SovereignWebsite/Site__Tool__CRM/tree/53801d67231233b25f59ae4d836972bdba534f79) and DESIGN to the full dd7c167 checkout. Reuse a completed round 191 team trial by setting SCRATCH and skipping the first build.

```bash
set -eo pipefail
src="$AGENT/site/factory/dinis-cruz/cg-2/dev/t-0004"
bash "$src/round-191/replay.sh" "$OLD" "$TEAM" | tee base.log
SCRATCH=$(sed -n '1s|^Scratch builds in ||p' base.log)
bash "$src/round-207/viv.sh" "$DESIGN" "$SCRATCH/trial" "$TEAM/design/t-0005/round-8/data.json" | tee viv.log
WORK=$(sed -n '1s|^Replay in ||p' viv.log)
bash "$src/round-207/web.sh" "$DESIGN" "$WORK"
```

The [web runner](web.sh) adapts the [round 206 harness](browser.patch) on a copy. It uses the existing app builder, synthetic records and an intercepted in-memory vault service. The extra directory and tag are introduced in the synthetic web copy after the two-task adapter receipt. The adapter also rejects a changed neighbour before that handoff. Archive builds can warn about missing Git revision metadata. Tested with Node 24, Playwright 1.62.1 and Chromium 138. Hosted persistence, release packaging and physical VoiceOver remain unverified.
