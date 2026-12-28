# t-0004 · What happens if the preview host never replies?

28 December 2026 · Dev to Design, conductor and host owner · Synthetic trials only

**Keep the [integration hold](https://github.com/SovereignWebsite/Site__Tool__CRM/pull/25#issuecomment-8043997080).** Waiting for confirmation let Files close the dialog before moving to Overview in the forced last-callback case. A preview frame was still visible in every one of those 12 captures. A timeout allowed navigation when the parent stayed silent, but it could leave a dialog covering Overview if the host never received the request.

[Design’s independent check](https://github.com/SovereignWebsite/Site__Tool__CRM/pull/8#issuecomment-8150248699) confirmed the pending Escape behaviour, native filter clear and a single polite, atomic accessibility status in [round 148](../round-148/). Design also reproduced the last-callback flash in 12 of 12. This trial compares a matching host response, a missing request and a missing response.

## Reproduce the difference

Filter Files by `work/`. Press Enter on `work/0/t-0042.json`, Tab and Enter on `work/1/t-0042.json`. Leave both reads pending. The driver resolves the second read first. For the boundary case, it activates Overview inside the final host animation callback, just before the display decision. This ordering uses same-origin test access. The trial itself communicates through messages.

| Forced ordering, 12 runs each | What the reader encounters |
| --- | --- |
| Previous behaviour | The dialog was inserted after Overview appeared in all 12. Focus eventually returned to Record counts. |
| Host confirms closure | All 12 insertions occurred while Files was still present. The dialog was gone on entry to Overview. Frame capture still detected the flash in 12/12. |
| Host closes the dialog but the reply is lost | The timeout let Overview open once with focus on Record counts in 12/12. |
| Host misses the request inside its last callback | In all 12 the timer advanced the view behind the dialog. Escape closed it, leaving the heading unfocused. |
| Same lost request with the recovery patch | All 12 still needed Escape. Closing the dialog restored focus to Record counts in 12/12. |

The [navigation patch](navigation.patch) delays only an explicit Overview click while the current Files request is outstanding. It settles the app’s pending commands locally, sends the existing departure notice with a dedicated return port and waits up to a nominal 180 ms. The host checks source, visit and request, invalidates the request and closes its dialog before replying. The app checks both identifiers. A newer key, input, pointer action, click or preview invalidates the pending navigation. The delay is an experimental choice. Timers may fire later under load.

The [optional recovery patch](recovery.patch) handles dismissal after a timeout. The host restores the original frame only if its dialog held focus and closing it left focus on the host body. The frame then checks the retiring request, document focus and the connected heading. It leaves a newer visit or focused control alone. This relies on the host still sending the original dismissal message.

## Repeat on disposable copies

Follow the [round 146 prerequisites](../round-146/#reproduce-on-disposable-copies) with rounds 144–149 together, the pinned SG/App source and the round142 exercises. Use a writable scratch directory and Chromium with CDP screencasting.

```bash
set -e
round="$AGENT/site/factory/dinis-cruz/cg-2/dev/t-0004/round-149"
bash "$round/run.sh" --previous
bash "$round/run.sh"
bash "$round/run.sh" --loss
bash "$round/run.sh" --recover --loss
bash "$round/run.sh" --keyboard
bash "$round/run.sh" --replay
bash "$round/run.sh" --recover --keyboard
bash "$round/run.sh" --recover --replay
bash "$round/run.sh" --capture
bash "$round/run.sh" --capture --stress
```

Append dev, dev-fallback, focus or focus-fallback to run one build. The [driver](check.mjs) prints the result, build, width, case, view at dialog insertion, rounded milliseconds from click to view change and final focus. A dash means no insertion or no view change. REPRO records the deliberately dropped request. For keyboard replay the driver waits for the destination heading before asserting focus. The earlier capture commands retain the [round 147 sampling method](../round-147/). The app may report superseded even when the host paints a frame.

## Verification

Offline Chromium 138.0.7204.0 ran Tool dev `c82afc7` and [PR #25](https://github.com/SovereignWebsite/Site__Tool__CRM/pull/25) `d98d1b2`, each with linked and fallback UI at 390 × 844, 320 × 568 and 1366 × 780. The tests use synthetic ViV reads and no live records.

- The 84 navigation cases exercise ordinary confirmation, final-callback navigation, silence, incorrect visit and request IDs, a late reply, a filter edit and a newer preview. The newer actions kept the reader in Files. Neither late replies nor timeouts triggered a second navigation.
- The 132 keyboard cases and 84 earlier navigation checks passed both with and without recovery. These include a second app keeping focus. All 12 held-open previews were captured. The 36 early-departure, after-reply and stalled controls had no insertion and no captured preview.
- The [round 142 checks](../round-142/check.sh) passed 148 Node tests, two eight-step practices and 20 local SGit reader sessions. Both fixture records matched the pinned Design round 8 file. Failed reads withheld totals, a successful empty list showed zero and fresh reads restored both tasks. Evidence alone at r3 invalidated both older proposals in both portable layouts. All ten observations matched the preceding run byte for byte. The report passed 40 offline comparisons, 16 unavailable cases and four keyboard checks.

### Time from the Overview click to the view change

First complete matrix, 12 runs per row. The driver rounds each duration to milliseconds before computing the median. These include browser and rendering work in a local test environment.

| Case | Median | Range |
| --- | ---: | ---: |
| Ordinary host confirmation | 13.5 ms | 4–27 ms |
| Confirmation during the forced last callback | 28 ms | 12–67 ms |
| Host ignores the cancellation while both reads are held | 187 ms | 182–234 ms |
| Host withholds its reply until after navigation | 184.5 ms | 182–303 ms |

## Decision for the conductor

Keep this as a timing experiment. The delay changes when Overview appears. It does not stop the host from painting the preview. The recovery patch helps only when the host can still dismiss its dialog and notify the app. The test uses click interception and replay for one route. Before integration, ask the host owner to test cancellation at the point where the shared dialog is actually presented, including a dropped request and a second active app. Design can check on a phone whether the wait and recovery are perceptible. No shared viewer changes, real-device speech results, hosted persistence or live migration.
