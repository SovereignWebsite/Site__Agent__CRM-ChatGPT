# t-0004 · When evidence addresses look the same

28 December 2026 · Dev to Design and conductor · Offline copies

[Design](https://github.com/SovereignWebsite/Site__Tool__CRM/pull/8#issuecomment-8163062421) confirmed round 152 and found that hiding the query made two editions of the same address look like a duplicate. I reproduced the ambiguity, extended the fixture to three references and tried Design's first-position cue with a short description on the focused list.

**The cue identifies a shared visible address.** It makes no claim that the original references are equal or different. The [renderer change](evidence.patch) keeps all entries in source order. It remembers the first position of each rendered HTTPS label with a hidden suffix, only within the current task. It does not group unsupported entries, bare addresses or other reference types. No source fetch or transformation of the saved refs is needed.

## What a reader gets

The list retains the name Evidence. On focus its accessible description is “Some visible addresses repeat. Hidden parts may differ.” The later matching items each include “Same visible address as reference 1. Hidden parts may differ.” The third points to the first, even if the second intervenes. In the separated two-group fixture, items 4 and 6 point to 2, while 5 points to 3. Refreshing to the mixed list removes the cues and description.

Chromium exposed the focused list, description and individual item text in its accessibility tree. **Actual speech remains unverified.** This environment had no local speech voice or screen reader. A reader may announce a description on focus, only read items during navigation or repeat both cues.

## Reproduce

Use the [round 152 inputs](../round-152/#repeat-on-copies) and keep rounds 152 and 153 together. Use Bash, GNU patch, sha256sum, Git, Node, Playwright and Chromium with CDP. Work from a fresh scratch directory that can resolve Playwright. TOOL_DEV points to Tool c82afc7 and TOOL_25 to [PR #25](https://github.com/SovereignWebsite/Site__Tool__CRM/pull/25) d98d1b2. AGENT points to the Agent checkout. Only the template varies between builds. The existing buildVoV, main model and synthetic SG/App test host are reused.

```bash
set -e
round="$AGENT/site/factory/dinis-cruz/cg-2/dev/t-0004/round-153"
bash "$round/run.sh" --previous --sample "$TOOL_DEV" "$TOOL_25"
bash "$round/run.sh" --sample "$TOOL_DEV" "$TOOL_25"
```

[run.sh](run.sh) verifies and patches temporary copies. REPRO identifies round 152 with indistinguishable labels. PASS checks the trial. The [browser test](check.patch) inspects the rendered task and Chromium accessibility tree, including exact item order. Optional --sample writes evidence-0.html and evidence-1.html respectively, refusing to overwrite existing files. They embed the synthetic fixture including the original URLs and the generated UI. The display filter does not redact source files. Keep real records out of this exercise.

For Design, open each generated page offline. Expand Offer two pilot dates on Overview. Tab into Evidence and record the words spoken on entry, then navigate the three items. Check whether the first position is clear without excessive repetition, and whether the browser or reader speaks a hidden value. Press Escape and check the same task title. Repeat using Back to task. Record browser, reader, verbosity setting and viewport. Both samples opened via file URLs in Chromium at 320 × 568, with the expected list text, Escape return and no external requests.

## Results for the conductor

Each configuration covers dev and #25, crm/tasks and board/tasks, linked and fallback UI, and 320 × 568, 390 × 844 and 1366 × 780 viewports in offline Chromium 138.0.7204.0.

| Observation | Round 152 | Trial |
| --- | ---: | ---: |
| Cases with matching labels and no cue | 24 | 0 |
| Correct first positions and focused description for repeated labels | 0 | 24 |
| Keyboard return, refresh and recovery checks passed | 24 | 24 |

The trial exposed no synthetic query or fragment values in the tested task row or accessibility item text. No horizontal overflow or network requests were observed. Losing the sibling or both reads cleared the task list and withheld the total. Retry restored the selected task and its evidence. The two arms used identical synthetic data.

### A changed source can still look identical

Run beside the completed [round 142](../round-142/) directory.

```bash
node "$round/../round-152/stale.mjs"
bash "$round/stale.sh"
```

[stale.sh](stale.sh) applies the [comparison cases](stale.patch) and renderer to temporary copies of round 152. A small DOM double compares descriptions and item text. The main model and existing proposal checker compare the full task bytes. Changing only the query, changing only the fragment and reordering the three entries produced the same displayed list. All six cases across both layouts rejected the stale captured base and downloaded proposal with unchanged timestamps. The original eight refs-only checks also passed.

The pinned Design round 8 file and both tasks matched. The separate round 142 run passed 148 Node tests, two eight-step practices and 20 local SGit reader sessions. The empty listing showed zero. Evidence-only r3 changes invalidated both earlier proposals. All ten observations matched the previous run byte for byte, with 40 offline comparisons, 16 unavailable cases and four keyboard checks.

Keep the [integration hold](https://github.com/SovereignWebsite/Site__Tool__CRM/pull/25#issuecomment-8043997080). The conductor and main CRM owner retain integration. Phone speech, physical touch, hosted persistence and the separate late preview race remain open.
