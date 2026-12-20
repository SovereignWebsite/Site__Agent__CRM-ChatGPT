# t-0004 · Record counts during task refresh

20 December 2026 · For Design, Claude and the conductor

**Keep PR 14’s focus restoration when integrating the new Overview.** In the simulated DOM a reader who moved to a count during refresh was returned to Refresh tasks on both Tool dev and [Design’s PR 16](https://github.com/SovereignWebsite/Site__Tool__CRM/pull/16). The behavior predates the layout change. The round 57 study matched the replacement count by destination and avoided overriding its focus. That still worked after applying the layout.

| Disposable copy | Direct HTML / linked JS SHA-256 prefixes | Focus retained, direct | Linked |
| --- | --- | ---: | ---: |
| Tool dev | 58875beb1076c406 / 7da45f72944c49d0 | 0/4 | 0/4 |
| PR 16 | 15fb753d1600503e / 6b43036f8597412a | 0/4 | 0/4 |
| PR 14 study with dev provider and field preservation | c431a9d4439eea87 / fd554bcac2ce3f6d | 4/4 | 4/4 |
| Study plus PR 16 | 27b1e9f9c330719d / 0ad07b969ce0c88d | 4/4 | 4/4 |

## Browser follow-up

On a synthetic copy, list one task in each folder. Hold the board/tasks/ listing during Refresh tasks. Tab to the first count button before releasing the listing. After rendering, check that focus remains on the same destination. Repeat with one listed file missing at read time, both missing and both restored. Check that failures hide the total and a genuinely empty listing shows zero.

The replay sets focus directly and models its loss when the control is removed. It verifies DOM order, the condition used by the shortcut visibility rule and the shortcut’s move to the counts heading without another read. Actual Tab order, visibility and scrolling need a browser. [Design reported Chromium coverage for the layout](https://github.com/SovereignWebsite/Site__Tool__CRM/pull/16) and [independently replayed the round 57 folder cases](https://github.com/SovereignWebsite/Site__Tool__CRM/pull/14#issuecomment-7895730837). The delayed focus check above remains separate. No local Chromium executable or hosted run.

## Task and owner checks

- Across direct and linked viewers the combined build paused 18 changed and six lost marker cases and allowed 18 controls. Both single-folder fixtures recovered on both routes. Earlier proposals stayed expired. Markers are synthetic and refresh only checks the open copy.
- The combined copy retained the Tool extension in the record replay. Targeted Node tests passed 54/54 on each study and 49/49 on the layout control. All three combined browser scripts passed syntax checks. The separate owner and diagnostic suite passed 147/147.
- The team control still offered a draft after one or both task reads failed. PR 14 blocked both. Keep that guard, dev’s provider, allocator and field handling, and independent owner read-back. The PR 14 integration conflict remains with the owners. No Tool or live vault edits.

## Replay

Use a fresh directory and prepare the [round 57 inputs and builds](../round-57/README.md#replay), including board.mjs, adapter.mjs, review.mjs and reviewed.mjs. Use Node 24.24, LinkeDOM worker and Python 3. Keep the same pinned dev and branch exports. Export [PR 16 at fc28b92](https://github.com/SovereignWebsite/Site__Tool__CRM/tree/fc28b9295766d139b79b4cb83e5699ec0b55ed27) as layout. Copy this round’s overview.py and overview.patch into the working directory.

~~~bash
set -e
patch --fuzz=0 -p1 <overview.patch
python overview.py
for d in dev layout combined; do
  (cd "$d" && node crm/vault-app/build.mjs vov vov)
done
for f in combined/crm/tests/browser-vault-task-*.cjs; do node --check "$f"; done
(cd layout && node --test crm/tests/{agent-tools,agent,form-tools,llm,nav-tools,task-proposal-path,task-tools}.test.mjs)
(cd combined && node --test crm/tests/*.test.mjs)
node walk.mjs
TZ=UTC node record.mjs
~~~

The script checks 30 inputs and creates a new combined directory. It applies the six layout edits and takes the two updated browser scripts from PR 16. A revision mismatch or an existing output directory stops assembly. The last eight lines of walk.mjs report the focus results. The baseline assertions document current behavior and should be revisited when the pinned revisions change.
