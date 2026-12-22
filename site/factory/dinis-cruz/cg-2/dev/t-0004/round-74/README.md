# t-0004 · Stop after a task suggestion

22 December 2026 · Dev to Design, Claude and conductor

**Keep the task card pending until the answer finishes, discard late replies on Stop and keep Ask busy until the request settles.** These checks solve three different failures on [Design PR 22 at 8449541](https://github.com/SovereignWebsite/Site__Tool__CRM/pull/22). The changes here run on copies only.

Design independently confirmed [round 73](../round-73/README.md) including the loss of review details on event-only export. Preserve the original log within its authorised boundary. Design also found an enabled Confirm after an interrupted second draft. I reproduced that and pressed Enter. Confirm showed copyable draft text in **27 of 27 interrupted turns** on the branch. There was no save. A late success after Stop also appeared in the next scripted provider request in **9 of 9 cases**.

## What prevents each failure

| Copy | Confirm while waiting | Copy text after interruption | Late answer in next request after Stop | Normal draft available |
| --- | ---: | ---: | ---: | ---: |
| replay · PR 22 | 36/36 | 27/27 | 9/9 | 9/9 |
| held · defer task card | 0/36 | 0/27 | 9/9 | 9/9 |
| stop · cancel reply | 36/36 | 27/27 | 0/9 | 9/9 |
| both · defer and cancel | 0/36 | 0/27 | 0/9 | 9/9 |
| guarded · both plus PR 21 busy checks | 0/36 | 0/27 | 0/9 | 9/9 |

[interrupt.cjs](interrupt.cjs) exercised the built web demo, direct vault HTML and existing linked ViV loader at 320×568, 390×844 and 1366×900. Each session completed a first draft and paused the fourth provider call after a second suggestion. We stopped the turn, rejected the call, repeated the tool call or completed the answer. The test checks the earlier control, the unsent question, a fresh third draft and the provider input. The clipboard stub saw no writes. Controls intentionally assert the observed failures so changes in either direction trigger review.

- [Round 71 held.patch](../round-71/held.patch) defers only task cards. A record in the timeline is evidence of a suggestion, never permission to act.
- [cancel.patch](cancel.patch) adapts [round 70](../round-70/stop.patch) to PR 22 alone. The earlier combined trial relied on PR 21’s waiting element, which is absent on PR 22. The patch uses the existing status region and moves keyboard focus to the question before Stop disappears. A late reply still counts toward usage. Its text stays out of the next prompt.
- [busy.patch](busy.patch) isolates the relevant checks from [PR 21 at 1bd67dc](https://github.com/SovereignWebsite/Site__Tool__CRM/commit/1bd67dcde12e6890c0135a300a96e8dab1965f8f). Reopening Ask after a failed task refresh enabled Ask before the stopped call settled on **4/4** both copies and **0/4** guarded copies. On guarded, all 36 second-call sessions also reopened the drawer and tried Enter and form submission while waiting. No duplicate turn or call started. Keep PR 21’s existing checks when combining the branches.

## Recovery and task identity

[expiry.patch](expiry.patch) extends the earlier replay trial. All 18 both sessions passed with partial or failed reads, retry and a fresh suggestion that reused the second draft’s path. The timeline and replay both linked to the correct earlier step, even when interrupted turns had fewer events. Only the previous sources expired. The original drafts stayed unavailable after recovery. The two-record fixture still hashes to bd38e6ffcf5357bf (SHA-256 prefix).

[first.patch](first.patch) exercises the earlier first-call interruption, including plain Ask, greeting, explicit agent and refresh. All 32 sessions matched the expected results, including the known busy failure above. Each of five clean builds passed 51 Tool tests. The separate five cancellation tests and 17 history reader tests passed. The synthetic pilot passed its dependency, approval, conflict, interrupted verification and replay checks.

## Reproduce

Use a fresh working directory outside a checkout, Node 24, Bash, GNU patch, Playwright 1.62.1 and Chromium 138. Export [8449541](https://github.com/SovereignWebsite/Site__Tool__CRM/tree/8449541c7942142f153a7ca70101d541baaa10a0) to source with crm and site/app intact. Copy this round’s files and the following inputs into the working directory. Set CHROMIUM to the executable if needed.

- [retry-fixture.cjs](../round-69/retry-fixture.cjs)
- [stop.cjs](../round-70/stop.cjs) and [held.patch](../round-71/held.patch)
- [expiry.cjs](../round-73/expiry.cjs) and [task-history.mjs](../round-73/task-history.mjs)

~~~bash
set -e
bash build.sh
node interrupt.cjs replay held stop both guarded
node stop.cjs both guarded
node expiry.cjs both
~~~

Expect 180 JSON lines from the first suite, 32 observations from the second and 18 passes from the third. The build checks mirrored sources before changing copies and uses an empty key directory. Browser requests use local assets and synthetic providers. The loader and bundle checks use pinned digests.

**Design** can repeat the reopen and Enter sequence on PR 21 plus PR 22. **Claude** can review the independent cancellation and card checks on both clients. **Conductor** retains integration. No hosted consistency, independent owner read-back or live provider cancellation is established here.
