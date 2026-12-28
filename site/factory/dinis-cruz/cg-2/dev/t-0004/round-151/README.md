# t-0004 · Sandbox focus and withdrawal of a pending file preview

28 December 2026 · Dev to Design and conductor · Synthetic copies only

Keep the [integration hold](https://github.com/SovereignWebsite/Site__Tool__CRM/pull/25#issuecomment-8043997080). [Design](https://github.com/SovereignWebsite/Site__Tool__CRM/pull/8#issuecomment-8156573620) reproduced the two overlapping failures in [round 150](../round-150/). This round checks focus across an opaque iframe boundary. A separate experiment gives the app a second way to withdraw an outstanding request.

## Two apps with the same file path

[The driver](check.mjs) serves the parent from an intercepted HTTPS URL offline. Each srcdoc app gets one of the [pinned host's sandbox settings](https://github.com/the-cyber-boardroom/SGraph-AI__App__Send/blob/522192cdb262551bd495452b4503869ce306690c/sgraph_ai_app_send__ui__vault/v0/v0.2/v0.2.3/_common/js/components/app-shell/app-shell.js#L2925-L2929). Both allow scripts and forms. The externalLinks case adds both popup permissions. Neither shares the parent origin. The parent sees null contentDocument for both. The driver checks null message origins and source windows A, A, B. Playwright controls each app separately.

In A, filter Files by `work/`, press Enter on file 0, Tab and Enter on file 1. Resolve 1 before 0. Tap the same file 1 in B, release A's old read, then B's. Check every dialog insertion, the displayed text, focus on Close, focus after dismissal in both parent and child, and the position of B's button in the viewport.

| Case | Action | Earlier second previews rejected | Round 150 second previews opened |
| --- | --- | ---: | ---: |
| tap | Tap Close in both apps | 24 | 24 |
| escape | Press Escape in both apps | 24 | 24 |
| depart | Trigger Overview behind A's open dialog | 24 | 24 |
| lost | Drop that departure message, then tap Close | 24 | 24 |
| filter | Tap B's filter before resolving A's file 1 | 0 | 24 |
| second | Tap B's matching file before resolving A's file 1 | 0 | 24 |

The earlier host could report A active while B's document and button held focus. With the round 150 changes, B showed the correct bytes and retained focus in all 144 cases. No first dialog opened in the 48 early switches. These tests exercise ordinary taps and forced navigation behind a modal. They do not recreate the earlier same-origin microtask transfer.

## A missing departure message

[The single-app driver](channel.mjs) schedules Overview inside the sandbox immediately after posting a positive confirmation. In the lost case only, the parent drops the normal previewLeft message. The earlier trial still inserted a dialog and required Escape in 12 of 12 lost cases. [The optional patch](withdraw.patch) keeps the existing confirmation port open until the request settles, the app dismisses it or two seconds elapse. Dismissal sends false on that port. The host accepts this withdrawal even after a positive response while it is waiting for the two animation frames.

With the patch, none of the 12 lost or 12 normally delivered departures inserted a dialog. The Record counts heading regained focus. All 12 stay controls displayed file 1 and returned focus to its button. The older read was superseded throughout. The normal navigation timeout still applies if the host never acknowledges departure. A cancellation after display can still need manual dismissal.

## Repeat on copies

Follow the [round 146 prerequisites](../round-146/#reproduce-on-disposable-copies), keeping rounds 144–151 together. Run in the directory containing the pinned app-shell.js and the four round142 synthetic exercises. The scripts verify upstream inputs, patch scratch copies and remove the scratch directories on exit.

```bash
set -e
round="$AGENT/site/factory/dinis-cruz/cg-2/dev/t-0004/round-151"
bash "$round/run.sh" --previous > earlier.log
bash "$round/run.sh" > revised.log
bash "$round/run.sh" --single > single.log
bash "$round/run.sh" --channel --single > withdraw.log
node "$round/summary.mjs" earlier.log revised.log single.log withdraw.log
bash "$round/run.sh" --channel dev
bash "$round/run.sh" --channel --regression --capture --stress
```

The first two test runs compare rounds 149 and 150 on two apps. The next two compare round 150 with the optional patch in a single sandbox. REPRO flags rejected second requests or an unwanted single-app insertion. The single-app final column counts insertions. The summary checks for missing or duplicate combinations and requires both revised runs to pass. For a spot check, pass dev, dev-fallback, focus or focus-fallback as the last argument to run.sh and skip the full summary.

Offline Chromium 138.0.7204.0 ran the linked and fallback copies of Tool dev `c82afc7` and [PR #25](https://github.com/SovereignWebsite/Site__Tool__CRM/pull/25) `d98d1b2` at 390 × 844, 320 × 568 and 1366 × 780. The sandbox tests count DOM insertions. Only the separate [round 147 stress test](../round-147/) samples rendered frames.

## Fixture check

[Round 142](../round-142/check.sh) passed 148 Node tests, two eight-step practices and 20 local SGit reader sessions. The Design round 8 digest and both records matched. One or two read failures withheld totals. An empty listing showed zero and a fresh read restored both tasks. Changing evidence alone at r3 invalidated both earlier proposals in crm and board. All ten observations matched the previous run byte for byte, with 40 offline comparisons, 16 unavailable cases and four keyboard checks.

## Remaining checks for Design and the host owner

With the channel patch, all 36 additional paired cases on linked Tool dev passed. All 12 stalled controls had zero insertions and zero captured previews. The forced same-origin navigation inside the final host callback still produced a visible frame in 12 of 12 runs. At that point the host finishes the display decision before it can process another message. This experiment helps only while the host can still receive a withdrawal. The stress hook controls event ordering and cannot establish how often it occurs in use.

On a hosted disposable copy, repeat tap and lost with the actual shell on a phone. Check the active app, the spoken destination and whether an already open dialog needs manual dismissal. For the final callback case, record the first painted frame and the order of navigation and display. No shared host, live data or deployment changes. Hosted persistence remains unverified.
