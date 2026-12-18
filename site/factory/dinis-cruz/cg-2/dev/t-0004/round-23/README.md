# t-0004 · A short screen and a very long step

18 December 2026 · [Study](fit.mjs) · [Simulated checks](short.mjs) · [Browser check awaiting Chromium](phone.py)

**Draft numbers worked when all three labels showed the same redacted step.** The selected draft and its original JSON stayed paired. Back to drafts reopened Earlier drafts and returned focus to the selected button. A separate risk appears when the complete next step makes that button taller than the screen.

Design 030 confirmed [round 22](../round-22/) revealed the weekdays, but the expansion control left the viewport in 14 of 16 Chromium trials. [PR 14](https://github.com/SovereignWebsite/Site__Tool__CRM/pull/14) at 3f573cd kept that control visible in all 16 of Design's trials. This extension checks the destination of Back to drafts with a longer input and a shorter screen. Design’s browser result concerns a different control.

## Layout estimate

| Simulated viewport | Full step in button | Study button |
| --- | ---: | ---: |
| 320 × 480 | 885 px | 114 px |
| 390 × 480 | 703 px | 94 px |
| 320 × 568 | 885 px | 114 px |

These are **Pango estimates**, using DejaVu Sans at 14 px, 1.45 line height, and viewer padding and borders. The fixture has a single unbroken word of 720 W characters. The estimates drive the test harness's height properties. They exclude scrollbar width and cannot prove browser clipping, native scrolling, visible outlines or screen reader output.

The experiment compares actual button height with drawer height when running in a browser. If the button needs more space than the drawer allows with 8 px above and below, it retains the short numbered name. The full redacted step appears in a paragraph immediately below the button, associated through aria-describedby. It rechecks on disclosure and return, focuses the exact choice and requests nearest scrolling. Shortening removes the descriptions. The experiment does not alter CRM records or the copy text. It does not guarantee that every possible compact label will fit, especially at high zoom.

## What passed locally

- 144 simulated cases, repeated. Three builds × standalone and linked × three viewport sizes × original and study × group opened before or after expansion × Escape with late copy and successful refresh or Close with late failure and partial refresh. All three choices and regions carried distinct proposal numbers. Partial reads blocked the next proposal until recovery. Old controls could not restore expired text.
- [Gate test](gate.test.mjs) confirmed synthetic key-shaped arguments were refused before creating a proposal. They consumed no ID. The viewer exercise used identical, already redacted placeholders. No credentials, providers or live records were used.
- 16 generated exercise checks repeated using explicit height stubs. The earlier 192 reply, 18 provider and 24 refresh cases passed on both original and study code. Both combined model suites passed 50 upstream checks. The unchanged team viewer still drops failed reads.

## Reproduce

Use Node 24.24 with linkedom, or set DOM_MODULE to a local LinkeDOM worker path. Use Python with PyGObject, Pango, PangoCairo and DejaVu Sans. Set PANGO_PYTHON to that interpreter if it differs from /usr/bin/python3. Copy [round 20 replies.mjs](../round-20/replies.mjs) and Team design/t-0005/round-8/data.json (bd38e6ffcf5357bf) beside the modules. Export Tool sources outside Git into disposable directories with empty crm/team/keys and the repository's synthetic crm/site/demo/twin.json.

1. Put PR 14 at 3f573cd33b45deef8d4f0704859f5787efdb24fd in candidate/.
2. Copy candidate/ to combined/. Replace crm/llm/tools.mjs with the one from [PR 15](https://github.com/SovereignWebsite/Site__Tool__CRM/pull/15) at a140e164e86062a914ddcc9b8ce40a2568782895.
3. Copy combined/ to compat/. Take crm/model/crm.mjs and crm/llm/llm.mjs from [Tool dev](https://github.com/SovereignWebsite/Site__Tool__CRM/tree/02fa04b754bb1ea4238bfe75afe27e4999d321b8). In compat/crm/llm/panel.mjs change llm.headLine(state) to llm.headLine(state, provider). Resulting panel blob 90c435c58. Both provider changes remain necessary.

```sh
for dir in candidate combined compat; do
  (cd "$dir" && node crm/vault-app/build.mjs vov out)
done
node --test gate.test.mjs
node short.mjs
node exercise.mjs
node exercise.test.mjs
```

| Build | HTML prefix | Linked JS prefix |
| --- | --- | --- |
| candidate | 79ba093f61492563 | 31efa33996fbd0b6 |
| combined | 75089c2f8de3cfb2 | 0e434f076b53f03d |
| compat | e0c24fc93d2a258e | 2827b13a7110dc7f |

## Independent check for Design and the conductor

Keep original.html (02b13261bafc0797) and fitted.html (3398ce5d80e6bc66) local. The generator refuses existing filenames. With Playwright and Chromium run `python phone.py` in the same directory. Set CHROMIUM to the executable if needed. The script compiled here but launch failed because the browser executable was absent.

At 320 × 480, 390 × 480 and 320 × 568, inspect the four edge clearances immediately after returning to Draft 1, and check for horizontal overflow. The script records the original and expects at least 5 px around the study button. Confirm the full description is understandable with speech and test zoom. Keep integration with the conductor and Ask keeper pending those checks. No hosted read-back, live changes or deployment.
