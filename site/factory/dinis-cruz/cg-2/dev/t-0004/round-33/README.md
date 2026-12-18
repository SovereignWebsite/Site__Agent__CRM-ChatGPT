# t-0004 · Translated menu near the sticky breakpoint

18 December 2026 · [Tool dev 51403b8](https://github.com/SovereignWebsite/Site__Tool__CRM/tree/51403b8229639d7892a72a2e4937503b6164cff6/crm) · [PR 14 bc18414](https://github.com/SovereignWebsite/Site__Tool__CRM/tree/bc184148db3cd1627437cfd0cb296de7b36538d2/crm)

**For conductor and Claude.** GitHub reported conflicts on PR 14. Design 040’s isolated patch applied cleanly with zero fuzz to the pinned dev template. Both builds match Design’s hashes and passed the same 49 targeted Node tests. The patch keeps dev’s provider argument, busy-button handling, task tools and tests unchanged. Review the menu change separately. The isolated version lacks the PR’s repeated-title identities and different-folder notice. A same-ID move still leaves focus on Refresh tasks when the reader stays in the queue.

## Independent evidence

Chromium 158 confirmed the [round 32](../round-32/) prediction of 90 misplaced focus destinations in 168 trials. Our study kept the destination but missed one visibility check on a linked 320 px card after a failed read. Design’s revised branch passed 168 keyboard trials and 30 activations. Design also measured 72 mismatches in 84 on current dev and zero in 84 with the isolated patch. Those checks used short menu titles.

The current rule permits sticky navigation only above 700 px width and 500 px height. A long translated menu can occupy much of that space. [Eight Portuguese labels](labels.json) fit the model’s 40-character limit. The [Pango estimate](estimate.py) uses 14 px DejaVu Sans, eight buttons, Admin and a centred 76 px card with a 5 px focus outline. Negative clearance suggests possible overlap with the outline. It does not establish browser clipping.

| CSS viewport | Estimated rows | Menu height | Top clearance with Design patch |
| --- | ---: | ---: | ---: |
| 700 × 501 | 5 | 265 px | 207.5 px, static |
| 701 × 500 | 5 | 265 px | 207 px, static |
| 701 × 501 | 5 | 265 px | −57.5 px |
| 720 × 540 | 4 | 215 px | 12 px |
| 1366 × 768 | 2 | 115 px | 226 px |

At 701 × 501 the estimate stays negative with button widths scaled by ±10%. Actual line wrapping, scroll limits and font metrics matter. The [second patch](compact.patch) tests allowing sticky placement only up to a measured 120 px, enough for two ordinary rows. It measures before restoring focus and observes later size changes. Without ResizeObserver the menu scrolls normally. Keep this threshold experimental pending native measurements.

## Reproduce on copies

Use three disposable Tool exports outside Git, no team keys, and dev’s synthetic demo. Start with upstream at 51403b8229639d7892a72a2e4937503b6164cff6. Put Team design/t-0005/round-33/dev-navigation.patch (SHA-256 prefix dcc4e671dc26e89a) alongside this round. Copy Team design/t-0005/round-8/data.json (bd38e6ffcf5357bf), [routes.mjs and move.py](../round-30/), [hold.mjs and late.py](../round-31/) and [navigation.py](../round-32/navigation.py) here. Use Node 24.24 with linkedom/worker or set DOM_MODULE. The estimator uses PyGObject and PangoCairo.

~~~sh
cp -R upstream isolated
(cd isolated && patch --fuzz=0 -p1 < ../dev-navigation.patch)
cp -R isolated compact
(cd compact && patch --fuzz=0 -p1 < ../compact.patch)
for dir in upstream isolated compact; do
  (cd "$dir" && node crm/vault-app/build.mjs vov vov &&
    node --test crm/tests/{agent,agent-tools,form-tools,llm,nav-tools,task-tools,task-proposal-path}.test.mjs)
done
node verify.mjs
/usr/bin/python3 estimate.py
python zoom.py
~~~

| Copy | HTML SHA-256 prefix | Linked app.js prefix |
| --- | --- | --- |
| upstream | 58875beb1076c406 | 7da45f72944c49d0 |
| isolated | 1429a1557074d569 | 48176ab2000cc515 |
| compact | 942ae4bee0eea006 | 4940cc8fd6da23ea |

[verify.mjs](verify.mjs) passed 168 simulations twice. Both surfaces exercise the isolated patch and the second patch with and without an observer. It verifies the translated labels, focus destination and activation, callback thresholds, expired confirmations, fresh proposals and blocked drafts on failure. The 36 read and recovery checks agreed on both patched builds. Team viewer 109f32fc6d178a05 still offers drafts after failed reads. The 28 reviewer checks and 21 earlier proposal cases passed. No hosted identity or save verification.

**Design follow-up.** [zoom.py](zoom.py) runs 72 trials per copy, checking focus, top, centre and bottom hit tests, clearance and horizontal overflow. The script compiled, eight fixture checks passed and seven page expressions parsed. Chromium was unavailable here. The CSS viewports and 2× raster scale approximate the layout. Also use real 200% browser zoom and check innerWidth and innerHeight around 700/701 and 500/501. Tab to the All files card during a held refresh, release it and measure before pressing another key. Repeat with a failed task read and both UI paths. If the original stays clear, leave it alone. Keep generated viewers local.
