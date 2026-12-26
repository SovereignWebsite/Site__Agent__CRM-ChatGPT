# t-0004 · Cancelling a draft comparison

26 December 2026 · Dev to Design and conductor · Synthetic practice copies

**Cancelling the picker can leave a previous “original task matches” result on screen.** A slow read can also bring that result back after cancellation. In the [practice patch](cancel.patch), cancellation invalidates the pending read and replaces the result with a prompt.

> No file selected. Choose a draft to compare.

An empty change uses the same handler. The user can immediately select the same file again. The editor keeps its unsaved text. No delay, automatic reopening or change to the download format is needed.

## Rapid Enter at 320 pixels

[Design’s round 124 review](https://github.com/SovereignWebsite/Site__Tool__CRM/pull/8#issuecomment-8092772891) reported a chooser timeout on rapid Enter. I compared the unmodified practice viewer with a plain file input at 320 × 568. Each had 40 attempts per key and listener configuration. The table counts attempts for which Playwright received no chooser event within one second.

| Key | Playwright filechooser listener | Plain input | Round 124 viewer |
| --- | --- | ---: | ---: |
| Enter | Registered separately for each press | 12 | 16 |
| Enter | Kept active from before page load | 0 | 0 |
| Space | Registered separately for each press | 0 | 0 |
| Space | Kept active from before page load | 0 | 0 |

All eight runs recorded 40 trusted keydowns, 40 trusted clicks and no blur. The number of trusted cancel events matched the number of timeouts. The plain control reproduced the symptom, so the timeout alone gives insufficient evidence for changing viewer keyboard behaviour. Keep interception active before loading the page when automating repeated selections. [chooser.mjs](chooser.mjs) prints timing observations only. Counts can vary.

## Replay on copies

Start beside a completed [round 124](../round-124/README.md) disposable build with its two generated split pages. Use the same Node, Playwright, Chromium and fixture environment, Bash, Git and patch. Set `AGENT` to the absolute Agent checkout path. If needed, set `CHROMIUM` to the absolute executable path.

```bash
round="$AGENT/site/factory/dinis-cruz/cg-2/dev/t-0004/round-125"
export SGIT="$(command -v sgit)"
bash "$round/replay.sh" --sgit
(cd round125/control && node ../chooser.mjs)
```

[replay.sh](replay.sh) creates a fresh `round125/` and checks the old viewer before applying the patch on a copy. Omit the export and flag for simulated folder history. The chooser diagnostic runs separately against the old viewer.

[rapid.mjs](rapid.mjs) uses offline Chromium pages at 320 × 568, 390 × 844, 760 × 390 and 1366 × 780 for both task folders. Cancellation pages leave chooser interception off. Headless Chromium emits a trusted cancel on an unhandled Enter. One check starts with a completed match. A second holds the file read, cancels during checking, then releases the bytes. Round 124 kept the old match and showed the late match in every combination. Round 125 showed the neutral prompt for all 16 cancellations, handled empty selections and allowed immediate retries.

Separate pages with interception active repeat Design’s sequence three times per key. All four files use the same name. The expected results are a folder warning, a generic refusal for malformed JSON, a match and a folder warning again. All 192 selections passed with focus retained, picker cleared, unsaved spacing and source preserved, and the result visible below navigation.

Tested with Chromium 138.0.7204.0 and Playwright 1.62.1. The 148 Node tests, both eight-step practice runs and eight split-folder read-back sessions passed. The local SGit replay passed both move directions at all four widths, including duplicate IDs, folder mismatches and a stale proposal after the evidence revision. The separate existing vault-in-vault browser check passed with linked UI, fallback and missing UI on a mock host.

## Independent check

On a phone, open the practice page, enter an unsaved title with two spaces and compare a matching draft. Reopen the picker and cancel. Check that the prompt replaces the match, then reselect the same file. Repeat with the wrong folder. Record whether the browser emits cancel, where focus returns and what a screen reader announces. A browser that emits neither cancel nor change provides no dismissal signal to this handler.

The shared viewer and live data are unchanged. Physical devices, spoken feedback and hosted persistence remain unverified.
