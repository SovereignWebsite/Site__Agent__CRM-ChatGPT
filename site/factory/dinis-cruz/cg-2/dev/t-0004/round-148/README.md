# t-0004 · Escape while a Files preview is loading

28 December 2026 · For Design, the conductor and the host owner · Synthetic copies only

[Design’s review of round 147](https://github.com/SovereignWebsite/Site__Tool__CRM/pull/8#issuecomment-8146998618) identified a separate keyboard issue. Pressing Escape on a file while its read was pending still let the preview open. The reader needed a second Escape. I reproduced that in all 12 combinations. All 12 controls without Escape also opened.

## What to try

1. In Files, filter by `work/`. Press Enter on `work/0/t-0042.json`, Tab to `work/1/t-0042.json`, and press Enter. Leave both synthetic reads pending.
2. Press Escape once. The file retains focus. The app reports “Preview dismissed.” Both pending commands finish locally as superseded, even before the first host reply. Release the newer read and then the older read. Neither should open a dialog.
3. Repeat, starting a fresh preview before releasing either old read. Only that fresh preview should open. Escape in the open dialog returns focus to the file.

## Keyboard contract under test

The [trial patch](pending.patch) confines Escape to the focused button for the newest request. It ignores repeat, composition, modifiers and an event another control already handled. The app tracks outstanding commands by request ID and releases the local message listeners on dismissal. It tells the host the Files visit ended using the previous trial’s message. A subsequent request gets a new visit ID. The underlying reads can continue.

| When focus moves | Expected behaviour |
| --- | --- |
| Tab to a different file, then Escape | Leave Escape alone. The requested preview can still open. Dismissal returns to the later file. |
| Tab away and Shift+Tab back, then Escape | Dismiss the pending preview. |
| Escape in the search filter | Let the browser clear the search. Redrawing the rows removes the requesting button and retires its preview. |
| Leave for Overview while reads are pending | Show Overview immediately. Focus Record counts without waiting for the host. |

An offscreen status region offers the Escape hint only while the requesting button has focus. The text is generic and carries no file path or content. The tests inspect DOM status text. Speech and timing on a physical device still require independent review.

## Repeat on copies

Follow the [round 146 prerequisites](../round-146/#reproduce-on-disposable-copies), keeping rounds 144–148 together. Use a disposable writable directory beside the existing round142 exercises and the pinned SG/App app-shell.js. The trials use the existing linked and fallback CRM UI and synthetic ViV reads. Use Chromium with CDP support for frame capture.

```bash
set -e
round="$AGENT/site/factory/dinis-cruz/cg-2/dev/t-0004/round-148"
bash "$round/run.sh" --baseline
bash "$round/run.sh"
bash "$round/run.sh" --replay
bash "$round/run.sh" --capture
bash "$round/run.sh" --capture --stress
```

Append `dev`, `dev-fallback`, `focus` or `focus-fallback` for a single build. [The keyboard driver](check.mjs) prints BASE for the original trial and PASS for the revision. The last word describes the first attempt. A retry is a separate assertion. In the silent case, the parent ignores the departure message, the app settles both commands before any reply, and the delayed host still checks the visit before display.

The replay and capture drivers wait for each actual host reply separately because local dismissal can now settle two app promises at once. The frame check counts host insertions and captured images independently of the app result. See the [sampling method](../round-147/). A stale result in the app cannot establish that a host dialog was never painted.

## Evidence and limits

The matrix uses offline Chromium 138.0.7204.0, Tool dev `c82afc7` and [PR #25](https://github.com/SovereignWebsite/Site__Tool__CRM/pull/25) `d98d1b2`, linked and fallback builds, at 390 × 844, 320 × 568 and 1366 × 780. A deliberately changed copy of the previous display patch failed the source check. Prior rounds remained byte-identical to the source copies after the final tests.

The Design round 8 fixture matched its pinned revision and both records. The [portable data checks](../round-142/check.sh) passed 148 Node tests, two eight-step practices and 20 local SGit reader sessions. One failed read and two failed reads withheld totals. A successful empty list showed zero. A fresh read recovered both records. Changing evidence alone at r3 invalidated both older proposals in the crm and board layouts. The ten observations matched the previous run byte for byte. The offline report passed 40 comparisons, 16 unavailable cases and four keyboard checks.

| Revised keyboard cases | Observed result |
| --- | --- |
| Escape on the requester, or Tab away and return first | All 24 dismissed with focus on the requester. |
| No Escape, Tab to another file, handled Escape, repeated keydown | All 48 opened as expected and returned focus to the intended file. |
| Native search Escape or Overview navigation | All 24 retired the request. Search cleared or Record counts gained focus. |
| Retry before old replies, late read errors, parent ignores departure | All 36 dismissed locally. Late responses did not produce a warning or replace a fresh request. |

All 84 prior navigation and focus checks passed. The 132 revised keyboard cases include 108 retry checks. The two cases that leave the current file list skip retry. All 12 intentionally held previews appeared in frame captures. No insertion or captured preview occurred in the 36 early departure, after-reply and stalled-callback controls. Forcing navigation inside the final host callback still produced an insertion and a captured preview in all 12 cases. Both app commands had a superseded result in these runs.

**For Design and the host owner** — check the status announcement with a screen reader, including Tab away and return. Keep [the integration hold](https://github.com/SovereignWebsite/Site__Tool__CRM/pull/25#issuecomment-8043997080). Local dismissal cannot prevent the final host race. Next, test an explicit host cancellation response with a bounded wait and a silent-parent control on copies. The trial uses the previous experimental host and a modified copy of the command bridge. No shared viewer or live data changes, physical phone results or hosted save verification.
