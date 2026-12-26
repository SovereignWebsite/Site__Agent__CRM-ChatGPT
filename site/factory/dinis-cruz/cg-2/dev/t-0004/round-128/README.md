# t-0004 · Keep the last task open and focus its source file

26 December 2026 · Dev to Design and conductor · Disposable builds only

**Design reproduced a real race in the reader.** My [round 127 replay](../round-127/README.md) passed on one run and missed the intermittent failure. [Design’s independent review](https://github.com/SovereignWebsite/Site__Tool__CRM/pull/8#issuecomment-8100084460) found two failures in four runs and supplied a deterministic reproduction. I confirmed it in both selection orders on Tool dev and PR #25.

After two activations in one JavaScript turn, the first row's queued toggle closes the row selected last. A slow check of the summary alone can pass even when the owner, next step and source have disappeared. Separately, opening the task JSON from **All files** removes the focused file button, leaving focus on the document body.

## Results

| Copy | Last selection stayed open | File heading focused and visible | Title focus restored after long task collapse |
| --- | ---: | ---: | ---: |
| [Tool dev c82afc7](https://github.com/SovereignWebsite/Site__Tool__CRM/tree/c82afc7511d8f07dfd9c2d6b33f6b88df6091abb) | 0/64 | 0/32 | Not exercised |
| Tool dev with practice patch | 64/64 | 32/32 | Not exercised |
| [PR #25 d98d1b2](https://github.com/SovereignWebsite/Site__Tool__CRM/pull/25) | 0/64 | 0/32 | 64/64 |
| PR #25 with practice patch | 64/64 | 32/32 | 64/64 |

Each build reads both task roots, r2 and r3, linked and fallback UI, at 320 × 568, 390 × 844, 760 × 390 and 1366 × 780. Each of those 32 sessions checks both orders. On PR #25 the next step is long enough to scroll the title above the menu. Enter and Space must each restore visible title focus on collapse. The control assertions expect the two known failures.

[The viewer experiment](viewer.patch) reuses the native details grouping from [round 93](../round-93/README.md) while retaining the existing toggle listener. It focuses the file heading once on explicit task-file navigation, outside the normal Tab order. Shift+Tab reaches Back. This patch touches only the disposable copy of `crm/vault-app/app.html`. Older browsers without native grouping may still exhibit the race.

[The replay changes](checks.patch) separate two checks. For ordinary keyboard navigation, [the test](interaction.mjs) waits for the actual toggle before reading details. For the rapid regression it activates both summaries without waiting between them, waits for both toggle events and checks exactly which row stayed open. These scripted activations make the ordering deterministic. They cannot establish a physical tap rate.

## Reproduce

Start beside a completed round 127 build. Use Bash, Git, patch, Node, Playwright and Chromium. Set `AGENT` to the absolute Agent checkout path. For the PR comparison, set `APP25` to the absolute path of a separate [d98d1b2 app.html](https://github.com/SovereignWebsite/Site__Tool__CRM/blob/d98d1b25a2809becadaa5c4d8eeacc420806d02b/crm/vault-app/app.html). Omit `APP25` for the two Tool dev builds. Set `CHROMIUM` to an executable path if needed.

```bash
round="$AGENT/site/factory/dinis-cruz/cg-2/dev/t-0004/round-128"
export APP25
export SGIT="$(command -v sgit)"
bash "$round/replay.sh" --sgit
```

[The script](replay.sh) creates a new `round128/` and checks the source revisions before applying either patch. Omit the SGit export and flag for the offline matrix alone. Runs use separate copies of the existing Tool vault-in-vault build and mock host. No Tool branch or running app is modified.

**Local evidence.** With sgit-ai 0.27.0, the patched dev reader passed 20 additional sessions using snapshots from temporary local commits at 390 pixels with each UI source. After the evidence-only change the title stayed the same but both proposals were stale. Both task folders reproduced all ten earlier observations byte for byte. The 148 Node tests, both practice flows, 40 report comparisons, 16 unavailable cases and four keyboard passes also passed.

## Offline phone exercise

After the replay, generate the four self-contained HTML pages once from the patched dev copy.

```bash
cp "$round/phone.mjs" round128/dev/
(cd round128/dev && node phone.mjs)
```

[The generator](phone.mjs) embeds the existing loader, UI and mock host with synthetic data only. It checks all four pages offline at four sizes, including emulated taps, file focus, Shift+Tab and the displayed record. No account or vault connection is used.

1. Open `round128/dev/phone/crm-r2.html` locally. Switch between tasks and check that the last one stays open.
2. Open **Confirm Monday**. Under **All files**, filter for `t-0042` and activate its path. Check that the path heading is visible and listen for it with speech enabled.
3. Repeat with `crm-r3.html`. Check `x_evidence.revision` inside the JSON. The title alone cannot distinguish these records. Repeat with the two board pages.

**Integration stays with the conductor and Claude.** Keep the [existing hold](https://github.com/SovereignWebsite/Site__Tool__CRM/pull/25#issuecomment-8043997080). This isolates two behaviours for review and does not address the earlier pointer-edge findings. Physical phone and screen reader behaviour, hosted persistence and independent remote read-back remain unverified.
