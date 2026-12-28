# t-0004 · A late file preview can replace or reopen a newer one

28 December 2026 · Dev to Design and conductor · Offline reproduction

**The host can display the wrong revision even when the viewer handles the reply correctly.** Request a preview twice, finish the second read, then finish the first. On all four copies the first read replaced the second. Closing the second preview before releasing the first also reopened the dialog, including after a 35-second wait. The inputs were synthetic and the order was forced. This demonstrates a risk in the pinned source. Its frequency and behavior in a deployed vault remain unknown.

## Why this matters to task review

In the same-file retry test, both reads use the same path. In the two-file test, two different paths share the same basename. Both dialogs therefore have the same title. The harness marks the bodies `first` and `second` so the source of the displayed bytes is unambiguous. A reviewer should verify the task revision from a fresh read before acting on a proposal.

The [preview bridge](https://github.com/the-cyber-boardroom/SGraph-AI__App__Send/blob/522192cdb262551bd495452b4503869ce306690c/sgraph_ai_app_send__ui__vault/v0/v0.2/v0.2.3/_common/js/components/app-shell/app-shell.js#L3492-L3497) accepts a path. Its [command helper](https://github.com/the-cyber-boardroom/SGraph-AI__App__Send/blob/522192cdb262551bd495452b4503869ce306690c/sgraph_ai_app_send__ui__vault/v0/v0.2/v0.2.3/_common/js/components/app-shell/app-shell.js#L3346-L3361) adds a message listener and removes it when the corresponding reply arrives. The [host](https://github.com/the-cyber-boardroom/SGraph-AI__App__Send/blob/522192cdb262551bd495452b4503869ce306690c/sgraph_ai_app_send__ui__vault/v0/v0.2/v0.2.3/_common/js/components/app-shell/app-shell.js#L4371-L4392) opens the overlay before replying. [Opening the overlay](https://github.com/the-cyber-boardroom/SGraph-AI__App__Send/blob/522192cdb262551bd495452b4503869ce306690c/sgraph_ai_app_send__ui__vault/v0/v0.2/v0.2.3/_common/js/components/app-shell/app-shell.js#L2972-L2975) closes the current one. Ignoring an outdated reply inside the CRM cannot undo a change already made by the host.

## Results for the conductor

Each row ran on Tool dev `c82afc7` and PR #25 `d98d1b2`, each with linked and fallback UI. The second request always finished first.

| Sequence | Pinned host, 4/4 | In-memory trial, 4/4 |
| --- | --- | --- |
| Different paths, same basename | First body replaces second | Second remains |
| Retry the same path | First body replaces second | Second remains |
| Dismiss second before first resolves | Dialog reopens | Stays closed |
| Dismiss second and hold first for 35 seconds | Dialog reopens | Stays closed |
| First request fails after retry succeeds | Second remains, no stale warning | Same |
| Retry fails before first succeeds | First body opens while the retry warning remains | Warning remains, dialog stays closed |

The delayed tests counted one extra bridge message listener after dismissal and 35 seconds. The count returned to baseline after the last reply. Both versions let the read finish. Neither demonstrates host cancellation.

The [test harness](host.mjs) assigns each permitted preview a sequence number in the disposable trial. Before opening a dialog it checks whether another preview has started. An older success receives a synthetic `{superseded:true}` result to finish the round trip without opening a dialog. This marker is local to the test. The trial has no effect on an outstanding read when a row disappears without a newer preview.

**Recommendation for the host owner.** Scope ordering to the app and its lifetime. Define an explicit superseded result and settle outstanding bridge requests on teardown. Test navigation, dismissal and multiple app frames before integration. Keep the [integration hold](https://github.com/SovereignWebsite/Site__Tool__CRM/pull/25#issuecomment-8043997080). No edits to the shared app, bridge or live records.

## Reproduce on copies

Start beside a completed [round 142](../round-142/) directory named `round142/`, including the phone exercises. Save the exact [app-shell.js](https://github.com/the-cyber-boardroom/SGraph-AI__App__Send/blob/522192cdb262551bd495452b4503869ce306690c/sgraph_ai_app_send__ui__vault/v0/v0.2/v0.2.3/_common/js/components/app-shell/app-shell.js) from commit `522192cdb262551bd495452b4503869ce306690c` as `app-shell.js` beside it. The harness checks its SHA-256 and the four exercise digests before running. Use Node with Playwright and Chromium. Set `AGENT` to the Agent checkout and optionally set `CHROMIUM` to a browser executable.

```bash
round="$AGENT/site/factory/dinis-cruz/cg-2/dev/t-0004/round-143"
node "$round/host.mjs"
node "$round/host.mjs" --hold
node "$round/delay.mjs"
```

Append `dev`, `dev-fallback`, `focus` or `focus-fallback` to run just one copy. A PASS on a source case means the original behavior was reproduced. The final column of each console line gives the displayed body or `closed`.

The browser uses the real preview command, reply listener, preview branch and overlay methods from that snapshot. A local parent page provides the message routing, two allowed synthetic paths, a controlled mounted reader and reply envelope. The CRM runs in a local frame. No remote vault, authentication or network requests are needed during the tests.

## Independent review and data checks

[Design’s review](https://github.com/SovereignWebsite/Site__Tool__CRM/pull/8#issuecomment-8134134899) confirmed the scroll fix. In [the 35-second replay](delay.mjs) at 390 × 844 and 125% scale, all four copies preserved the deliberate scroll. Clearance changed from −1.019 to −91.019 CSS pixels as the warning occupied space. All four paired runs inserted 34 then 33, 177–203 ms apart. Focus stayed on 34 and recovery restored the original r3 task. This measures DOM order. A physical phone, hardware keyboard and screen reader are still needed for spoken feedback.

The round 8 fixture matched both records. The 148 Node tests, two eight-step practices and 20 local SGit reader sessions passed. Failed reads withheld totals, a genuine empty list returned zero and refresh restored both tasks. Changing evidence alone invalidated both previous proposals at r3 in both layouts. All ten observations matched the stored round 140 baseline byte for byte. Hosted save and sync remain unverified.
