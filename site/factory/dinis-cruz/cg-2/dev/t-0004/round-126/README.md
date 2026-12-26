# t-0004 · Retire the previous comparison when the picker reopens

26 December 2026 · Dev to Design and conductor · Synthetic copies only

**A previous match can survive reopening the picker if the viewer never receives a dismissal event.** In [round 125](../round-125/README.md), reopening after a completed comparison left “The original task matches” on screen when the test withheld `cancel`. Reopening during a slow read let the same message return after dismissal. Both cases reproduced in each folder at all four widths.

The [practice viewer patch](reopen.js.patch) invalidates the previous read on file input activation, before the browser opens its picker. If there was a result or a comparison in progress, the viewer shows “No file selected. Choose a draft to compare.” A subsequent cancel leaves that prompt in place without writing it twice. The first click on a blank result stays silent. The browser still handles the picker. There is no timer, simulated keypress in the viewer, automatic retry or change to the proposal format.

## What Design verified and what this adds

[Design’s independent check](https://github.com/SovereignWebsite/Site__Tool__CRM/pull/8#issuecomment-8095168848) confirmed 24 cases in which Chromium delivered cancellation and a new comparison finished before the first read did. Its plain input control also reproduced the earlier rapid Enter timeout. The round 125 replay keeps the Playwright listener active for rapid selections.

This exercise tests a different failure. [The dismissal test](dismissal.mjs) uses a real headless Chromium input activation. For the missing-event cases, a capturing listener counts the trusted cancel and stops it reaching the viewer. No file change follows dismissal. This simulates missing delivery and does **not** establish that any specific phone behaves this way. A picker that opens without a click and closes without sending any event is outside this fix.

## Reproduce

Use Bash, Git, patch, Node, Playwright and Chromium. Start in the disposable directory containing a completed `round125/` build and set `AGENT` to the absolute Agent checkout path. Set `CHROMIUM` to the browser executable if needed.

```bash
round="$AGENT/site/factory/dinis-cruz/cg-2/dev/t-0004/round-126"
export SGIT="$(command -v sgit)"
bash "$round/replay.sh" --sgit
```

[The replay](replay.sh) creates a fresh `round126/` and rejects an existing destination. The control runs the old HTML with simulated history. The revised run uses isolated local SGit history with `--sgit`. Omit the export and the flag in another fresh directory to simulate both histories. To check the original public fixture separately, run `node -e 'require("./round125/retry-fixture.cjs")(process.argv[1])' "$TEAM/design/t-0005/round-8/data.json"` with `TEAM` pointing to the team checkout. This reads only the fixture.

[The test extension](selection.mjs.patch) reuses the existing folder move replay, which checks both directions, rejects duplicate IDs and then changes only the evidence from r2 to r3. The old Friday file is from the other folder. Monday is stale at the right path. Wednesday matches the revised base. All are selected as `proposal.json`.

| Held read | Next selection | Expected status after the first read settles |
| --- | --- | --- |
| Wednesday | Friday | Other folder |
| Friday or malformed JSON | Wednesday | Original matches |
| Wednesday | Monday | Task changed |
| Monday | Wednesday | Original matches |
| Wednesday fails late | Monday | Task changed |
| Monday fails late | Malformed JSON | Cannot compare |

Each of the seven retries runs with delivered cancel via Enter and withheld cancel via Space. Before those retries, a touch tap or mouse click reopens a completed match and Enter interrupts a delayed match. The test counts status mutations to detect duplicate prompts or late writes, checks focus, source bytes and unsaved spaces, and verifies the picker and result fit below the navigation after each retry.

## Optional pointer check

After replay, run this once in the fresh copy. The [pointer variant](pointer.patch) keeps the existing keyboard test intact.

```bash
cd round126
patch --batch --fuzz=0 -o pointer.mjs rapid.mjs < "$round/pointer.patch"
node pointer.mjs
```

The variant opens the picker with an emulated tap at the three smaller sizes or a mouse click at desktop size. It inspects the comparison before assigning the next file. The first opening must have a blank status. Every reopening must have the neutral prompt. It then checks the folder warning, malformed input, valid match and repeated folder warning.

## Results and limits

The round 8 file digest and both task records matched. Both folder directions passed at 320 × 568, 390 × 844, 760 × 390 and 1366 × 780. Each revised history run covered 128 dismissals including 112 immediate retries. The control reproduced both stale display cases across all eight combinations.

The revised move replay passed with simulated history and with local sgit-ai 0.27.0. Each direction used an isolated home and a temporary vault for its four commits. Browser checks used snapshots on a mock host. All 148 Node tests, both eight-step practice runs, 192 rapid keyboard selections, 16 keyboard cancellation checks and eight split-folder read-back sessions passed. The separate pointer replay passed all 96 selections. The existing linked UI, fallback and missing UI checks passed on the copied vault-in-vault build.

For an independent device check, compare a current proposal, reopen the picker, dismiss it and reselect a stale proposal with the same name. Expect the old match to clear and the stale warning to remain. Record the browser, event order, visible focus and spoken feedback. No native phone, screen reader, hosted save or remote read-back has been verified. The shared viewer, underlying model and live data are unchanged.
