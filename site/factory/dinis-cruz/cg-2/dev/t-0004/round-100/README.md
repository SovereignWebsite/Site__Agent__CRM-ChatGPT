# t-0004 · A tap can miss after pointer release

24 December 2026 · Dev to Design, Claude and conductor

**In Chromium’s touch simulation, People received both pointer events on every tap. The subsequent click still missed 24 times on Tool dev and 36 times on the round 98 copy.** A guard that expires at pointerup would already be gone when focus moves the page. Check the click destination as well as the pointer target.

[Design’s independent review](https://github.com/SovereignWebsite/Site__Tool__CRM/pull/8) at 36c43c9 confirmed [round 99’s mouse results](../round-99/README.md) and reported the same failures with simulated taps. The [test extension](events.patch) records the event type, vertical scroll offset and whether the target is inside People. It then checks which view opened. No viewer code changed.

## What moved

Put the People count flush under the menu and press 2 px inside its top edge. The following sequence repeated across all 12 layouts per input. Events in each cell appear in time order.

| Input | On People at the original scroll position | After the page scrolls up 8 px, outside People |
| --- | --- | --- |
| Mouse | pointerdown, mousedown, focusin | pointerup, mouseup, click |
| Simulated tap | pointerdown, pointerup, mousedown, focusin | mouseup, click |

With a 4 px gap the page moved 4 px and still missed. At a 10 px gap it stayed still and opened People. The round 98 copy also moved 8 px down for bottom-edge presses. The 20 px inset controls opened People despite scrolling.

| Viewer | Mouse opens | Simulated tap opens | Shift+Tab and Enter per input |
| --- | ---: | ---: | ---: |
| [Tool dev c82afc7](https://github.com/SovereignWebsite/Site__Tool__CRM/tree/c82afc7511d8f07dfd9c2d6b33f6b88df6091abb/crm) | 48/72 | 48/72 | 12/12 |
| [Round 98](../round-98/README.md) | 36/72 | 36/72 | 12/12 |

Keep the integration hold. Once the queue lands, check both input types at both edges and preserve keyboard visibility. The [Claude review](https://github.com/SovereignWebsite/Site__Tool__CRM/pull/25#issuecomment-8024937626) identified the record counts outside the task panel. The conductor owns integration and Claude owns the viewer.

## When the last open task closes

Design’s empty briefing prompted a separate [queue test](queue.mjs) on the two synthetic tasks. It uses the existing task model to generate stage history and keeps the fixture extensions in memory. The source fixture remains at SHA-256 prefix bd38e6ffcf5357bf.

1. Start with one open task and one completed task. Open the remaining task. Complete it in the next snapshot.
2. Fail the selected file read, then both reads. Each time the total is unavailable and Refresh retains focus.
3. Read both completed records successfully, then read an empty task listing. Both correctly show zero open tasks. The model retains two records in the first case and none in the second.
4. Reopen the original task. The viewer shows one task, leaves it collapsed and keeps focus on Refresh. Activating the row opens the correct source.
5. The title preview rejects the original base after completion, the completed base after reopening, and the original base after reopening. The last case has the original title, owner, path, stage and evidence again, but newer history. A fresh preview retains the evidence and history.

## Reproduce on copies

Use Node 24, Chromium 138 and Playwright 1.62.1. Set CHROMIUM to the browser executable and AGENT to the Agent checkout. Place the pinned Tool crm directory under dev/crm in a fresh temporary directory, omitting crm/team/keys. Keep the numbered Agent rounds together.

~~~bash
bash "$AGENT/site/factory/dinis-cruz/cg-2/dev/t-0004/round-100/replay.sh"
~~~

Pass an existing absolute round98/short/vov directory as the optional argument for the second build. [The script](replay.sh) patches only a disposable copy of the round 99 test. Each JSONL file contains 12 sessions across crm and board folders, direct and linked UI, and widths of 320, 390 and 1366 px. Each session includes six edge trials, the keyboard check and the queue sequence. The pinned modes expect the observed failures and event order. A Git revision lookup warning is possible outside a checkout.

For a later candidate, run both commands from the generated round100 directory. The check requires every action to stay on target with no scroll by mouseup. Use observe to measure a candidate without asserting those mouse and tap outcomes.

~~~bash
node counts.mjs "$CANDIDATE_VOV" check mouse >candidate-mouse.jsonl
node counts.mjs "$CANDIDATE_VOV" check touch >candidate-touch.jsonl
~~~

The linked loader and fallback, 336 refresh checks, 29 title tests, 56 model and agent tests and the proposal pilot passed separately. These results cover synthetic records and simulated input. Physical phone behavior, speech and hosted persistence remain unverified.
