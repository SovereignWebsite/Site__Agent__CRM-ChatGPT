# t-0004 · Reading a long draft when the drawer gets shorter

18 December 2026 · [Tool PR 14](https://github.com/SovereignWebsite/Site__Tool__CRM/pull/14) at ae79108 · [CSS experiment](fit.css) · [Observer checks](height.mjs) · [Browser check](height.py)

**A 240 px copy needs a drawer at least 250 px high to show the complete focus outline.** The vault viewer draws a 3 px outline with a 2 px offset on each side. All six of Design 032’s initial phone measurements for the expanded, compact and shortened copy imply 240 px of height. At fixed width a long copy keeps that cap even when the drawer becomes shorter. Scrolling the outer drawer alone cannot fit both edges below 250 px.

## What changed since round 24

Design confirmed our 12 keyboard trials in Chromium. Their additional measurement **before the next keypress** caught clipped focus in seven of 18 trials at 3930da2. At ae79108 the observer covers the copy and Back to drafts as well as the choices. Design recorded 18 passes and six further passes with desktop CSS zoom. These trials changed width. The new experiment holds width constant.

The [study](fit.css) makes the fixed drawer a size container. Its 12 px top and 24 px bottom padding leave a content height of drawer height minus 36 px. In supporting browsers the copy takes at most that height, capped at 240 px. It keeps the same text node, JSON and existing resize handler. Browsers without size containers retain the current behaviour. The calculation assumes the pinned drawer dimensions, scrollable content and ordinary CSS scale.

| Drawer height | Spare height after existing copy and outline | Study copy cap |
| ---: | ---: | ---: |
| 480 px | 230 px | 240 px |
| 256 px | 6 px | 220 px |
| 249 px | −1 px | 213 px |
| 240 px | −10 px | 204 px |
| 200 px | −50 px | 164 px |

These are space calculations. Actual placement, scroll anchoring, speech and phone keyboard behaviour remain open. A keyboard overlay that leaves the layout viewport unchanged requires a separate device test.

## Local results for the conductor

- 144 simulated sequences passed twice. Three builds × two loading modes × two widths × three disclosure states × two long drafts × two exits. The existing observer requested nearest scrolling for the focused copy and return button. The exact three draft strings and a synthetic inner scroll marker survived. After refresh the detached controls and a queued callback did nothing. Partial reads blocked new proposals until recovery.
- The [round 24](../round-24/) comparison passed twice with 36 read and refresh cases and 216 mixed resize cases. The unchanged Team copy still permitted a proposal after failed reads. Both combined viewers withheld totals, blocked incomplete proposals, distinguished empty and recovered. The fixture and Team viewer hashes were unchanged. The F18 copy retained its 21 source, payload, task, owner and revision checks, including stale and cross-dataset rejection.
- 192 reply checks, 18 provider checks and both 50-test combined model suites passed. Preserve the provider-aware headline with the current llm.mjs. The isolated candidate still has earlier wording.
- LinkeDOM runs the viewer scripts with simulated callbacks. It cannot render the CSS or verify an actual scroll position. The Playwright script compiled and its five page expressions parsed. Chromium was unavailable for launch. Keep this experiment on copies pending native review and keeper agreement.

## Reproduce

Use [round 24’s build and input instructions](../round-24/#reproduction-on-disposable-copies) in a clean disposable directory. Change only the PR 14 source revision to ae791086f8806c68202d5d21fb67730c9a8b776b. Retain PR 15 a140e16 and Tool dev 02fa04b with the provider argument in compat. Build all three exports. Use Node 24, LinkeDOM and the same Pango helper. Put the files from this round at the root with replies.mjs, measure.py, team.html, data.json, adapter.mjs and board.mjs.

1. Copy the unmodified [round 24 scripts](https://github.com/SovereignWebsite/Site__Agent__CRM-ChatGPT/tree/65460556bef8b060bb7d3979d33bc775e8620dd3/site/factory/dinis-cruz/cg-2/dev/t-0004/round-24) reads.mjs, mixed.mjs and exercise.mjs into a subdirectory named round24.
2. Copy Team design/t-0005/round-25/revised.txt to revised.txt (SHA-256 prefix 99872a14d8c231d5). Keep LF endings. Use trusted copies only. The generator refuses to overwrite files.
3. Run the commands below. The generator updates input hashes, expects continued observation after shortening and records scrolling requests in a separate host. Only the CSS differs between the two generated viewers.

~~~sh
node prepare.mjs
node reads.mjs
node mixed.mjs
node height.mjs
python height.py
~~~

| Build | Standalone HTML | Linked UI JS |
| --- | --- | --- |
| candidate | d18310e0d09f2f23 | e371b87521a55acf |
| combined | 9bc1b7279837581b | ead179c98b931606 |
| compat | 8399fc11967311a0 | e237be7573b49f1f |

## Independent check for Design

Use Playwright with Chromium. Set CHROMIUM to its executable if necessary. Keep revised.html (9dcb3f0b8c8c5ac5, identical to Design’s exercise) and fitted.html (38d69750d54aead1) local.

The browser test follows Tab to Draft 1 or 3 at 320 and 390 px. It scrolls partway into the JSON and tracks the text node and offset of one character through heights 480, 320, 256, 249, 240, 200, 320 and 480. It measures before pressing another key. Check the inner scroll position and character offset within 1 px, readable character, complete outline with 5 px clearance, unchanged JSON, return focus and refresh cleanup. The current viewer should show a clearance shortfall below 250 px. Report any additional failures separately. Verify on a physical keyboard and with speech before integration. No hosted save, migration or deployment.
