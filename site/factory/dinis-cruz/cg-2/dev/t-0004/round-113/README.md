# t-0004 · Check a downloaded title draft after reopening

25 December 2026 · Dev to Design and conductor · Synthetic copies only

[Design’s review at 0c4bb1b](https://github.com/SovereignWebsite/Site__Tool__CRM/pull/8) confirmed the [round 112](../round-112/README.md) focus adjustment with the PR 19 template and PR 21 panel together. Across 18 cases the question remained visible and Escape preserved the preview. That resolves the desktop Chromium follow-up for rotation. Physical phones and spoken feedback remain open.

This round tests a separate question. Can someone keep the exact draft after the practice page closes and detect a change in the original evidence? **Yes on both synthetic layouts.** The only new UI is in the generated offline practice pages. They use the [round 111](../round-111/README.md) direct viewer with PR 19. The download experiment does not include the separate PR 21 or rotation patches.

## Reproduce

Use [round 106 prerequisites](../round-106/README.md), Node with Playwright and Chromium, and an Agent checkout through round 113. Start in a fresh directory with disposable [Tool dev c82afc7](https://github.com/SovereignWebsite/Site__Tool__CRM/tree/c82afc7511d8f07dfd9c2d6b33f6b88df6091abb) named `dev` and the raw [PR 19 template](https://github.com/SovereignWebsite/Site__Tool__CRM/blob/66b4e78aaf4e612bfe71f5ece957f30e36202666/crm/vault-app/app.html) named `pr19.html` beside it. With both commits available locally, run

```bash
git -C dev show 66b4e78aaf4e612bfe71f5ece957f30e36202666:crm/vault-app/app.html >pr19.html
bash "$AGENT/site/factory/dinis-cruz/cg-2/dev/t-0004/round-113/replay.sh"
```

[replay.sh](replay.sh) builds or reuses the combined round 111 copy, checks the model and template blobs and creates a new `round113` directory. [download.patch](download.patch) modifies only the practice generator and its copy of the review controls. It checks that the old controls occur exactly once before substitution.

1. Open `round113/practice.html` locally. Expand “Offer two pilot dates” and check r2. Use a made-up title, preview it and download twice. Each file contains the full synthetic source and proposed record.
2. Change a character and undo the change. The button should stay absent until another preview. Refresh twice, reopening the row after each read. The first read still shows r2. The second shows r3. Neither resumes the draft.
3. Close the page. From `round113`, set `DRAFT` to the path of the first download. Compare it with two independently generated copies. For `board.html`, change `copy('crm')` to `copy('board')`.

```bash
node --input-type=module - "$DRAFT" <<'JS'
import {readFileSync} from 'node:fs'
import * as crm from './dev/crm/model/crm.mjs'
import {copy} from './copies.mjs'
import {checkDownload} from './check-download.mjs'
const bytes = readFileSync(process.argv[2], 'utf8')
for (const rev of ['r2','r3']) {
  const fresh = copy('crm')
  fresh.files[fresh.path] = fresh.files[fresh.path].replace('r2', rev)
  console.log(rev, checkDownload(crm, 'alpha001', fresh, bytes))
}
JS
```

## Results

All 93 existing Node tests and both eight-step practice runs passed. [download.mjs](download.mjs) exercised both layouts in Chromium at 320 × 568. Expected and observed outcomes agreed in each.

| Check | Observed on each layout |
| --- | --- |
| Two downloads from one preview | Identical bytes, including timestamp, Unicode, repeated spaces, history and extension fields |
| Edit then undo, or refresh | New preview required |
| Cache changes between preview and click | Refused, focus returned to task, no third download |
| Fresh r2 and evidence-only r3 with unchanged task timestamp | `same base` then `source changed` |
| Put the proposed bytes in a disposable in-memory copy and reopen through CRM | `same text`, proposed title visible, sibling unchanged |
| Missing sibling, different source, wrong folder, changed next step on either base or replay, duplicate envelope key | All six rejected |

A synthetic key-shaped title initially passed the viewer’s narrower filter. The trial now reuses the bundled CRM text filter before offering a download. It refused that sample. Use only synthetic data.

[check-download.mjs](check-download.mjs) expects the exact exported JSON formatting and a separate source ID and listing. It replays the title edit through the existing model on a matching base or matching result. A stale result makes no assertion about draft validity. A match proves neither authorship nor delivery. The browser can only recheck its loaded snapshot.

**Recommendation** — Keep this as an offline Design exercise. Repeat the comparison independently before considering integration. The conductor still needs evidence for authenticated ownership, concurrent edits, confirmed persistence and a separate hosted read. No write, acceptance, migration or shared viewer change is included.
