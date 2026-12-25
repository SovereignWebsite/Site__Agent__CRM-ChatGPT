# t-0004 · Can the title review coexist with the Ask layout in PR 19?

25 December 2026 · Dev to Design and conductor · Disposable builds only

**Yes on the pinned copies.** Keep the header change in [Tool PR 19](https://github.com/SovereignWebsite/Site__Tool__CRM/pull/19). The trial needs no separate CSS override. [Design’s independent review at 90517f7](https://github.com/SovereignWebsite/Site__Tool__CRM/pull/8) confirmed both stale reopen checks in [round 110](../round-110/README.md) and reported the Ask overlap. I reproduced the two measurements, then rebuilt the viewer using the PR’s source template before applying the Dev trial patches.

| Viewport | Round 110 metadata overlap | Round 110 long name overflow | With PR 19, both cases |
| --- | --- | --- | --- |
| 320 × 568 | 22.8 × 10 px | 903 px | Clear |
| 390 × 844 | 30.5 × 10 px | 833 px | Clear |
| 760 × 568 | None | 704 px | Clear |
| 1366 × 900 | None | 98 px | Clear |

Each width covered two task folders and three UI routes (direct, linked and fallback). All six runs agreed at each width. The stress case appends 58 capital Ws to “Example” and adds an About line. It deliberately tests an unbroken name. All 48 revised header checks kept the 44 px Ask button and its focus outline visible without overlapping text or horizontal scrolling.

## Reproduce

Use the [round 106 prerequisites](../round-106/README.md), Agent through round 111 and a disposable [Tool dev c82afc7](https://github.com/SovereignWebsite/Site__Tool__CRM/tree/c82afc7511d8f07dfd9c2d6b33f6b88df6091abb) directory named `dev`. Save [the PR 19 template at 66b4e78](https://github.com/SovereignWebsite/Site__Tool__CRM/blob/66b4e78aaf4e612bfe71f5ece957f30e36202666/crm/vault-app/app.html) as raw `pr19.html` beside it. With both commits already available in the local Tool checkout, run from its parent in a fresh directory.

```bash
git -C dev show 66b4e78aaf4e612bfe71f5ece957f30e36202666:crm/vault-app/app.html >pr19.html
bash "$AGENT/site/factory/dinis-cruz/cg-2/dev/t-0004/round-111/replay.sh"
```

[build.sh](build.sh) checks both template blob IDs, creates two copies using the existing ViV builder and compares their application JavaScript and loader byte for byte. Only HTML and CSS asset expectations change in [assets.patch](assets.patch). A Git diagnostic may appear when the builder runs outside a checkout. Check the exit status and final counts. No merge or hosted write is involved.

[headers.sh](headers.sh) measures text ranges against Ask, including clearance for the focus outline. Tab to Ask, press Enter, check focus on the question, then press Escape. Focus must return to Ask with unchanged geometry and no additional file reads. Repeat after refreshing with the long name, then open the dates task and verify its owner, next step, path and r2 evidence. Inspect `round111/base.jsonl` and `round111/combined.jsonl` or run `node "$AGENT/site/factory/dinis-cruz/cg-2/dev/t-0004/round-111/report.mjs"` from the same parent.

[regression.sh](regression.sh) passed 93 Node tests, eight practice steps and all four 18-case matrices on the combined copy. These include stale reopen, failed reads and recovery, spacing explanations, title corrections and keyboard returns. The Design round 8 fixture matched digest prefix `bd38e6ffcf5357bf`.

**Conductor and Design** · Recheck on the actual integrated viewer after the owner queue lands. The local host uses synthetic records and a stub for Ask. This covers opening and closing the drawer only. Physical phone speech, hosted identity and durable save verification remain open.
