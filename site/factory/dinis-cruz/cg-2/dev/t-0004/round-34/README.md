# t-0004 · Task identity on current dev and a native zoom check

18 December 2026 · [Tool dev 51403b8](https://github.com/SovereignWebsite/Site__Tool__CRM/tree/51403b8229639d7892a72a2e4937503b6164cff6/crm) · [PR 14 at 35735c6](https://github.com/SovereignWebsite/Site__Tool__CRM/tree/35735c6eddc71851ad13b68f06282b0b2e04cda8/crm)

**For the conductor and Claude.** PR 14 still conflicts with dev. The [queue patch](queue.patch) isolates the repeated-title labels and folder warning from that PR for review on top of the two navigation patches. Only the viewer template changes. Dev’s provider, shared panel, draft expiry and task ID allocation stay intact. Applying the patch to a second copy with zero fuzz reproduced the tested template byte for byte. No integration or hosted write.

## Independent result

Design’s [PR 14 report](https://github.com/SovereignWebsite/Site__Tool__CRM/pull/14) confirms the [previous round’s](../round-33/) overlap prediction. At 701 × 501 CSS pixels the 215 px sticky menu covered the top of the card at 213.125 px. Focus and the centre hit test passed. Four of 72 trials had an overlap. All 72 passed with the measured height limit. The estimate overstated menu height by one row at this width. Applying compact.patch to the previous PR template bc18414 with zero fuzz reproduced 35735c6 exactly. The browser trials used viewport sizing and 2× raster scale. Actual browser zoom remains open.

## Queue comparison

The [simulation](queue.mjs) passed 336 cases twice. Three copies × standalone and linked × observer available or absent × four read outcomes × seven focus positions. The model simulates element removal and height changes. The linked UI uses the existing loader and a separate synthetic data fixture.

| Copy | Repeated titles show distinct IDs, owners and waiting parties | Same ID under a different folder | HTML / JS SHA-256 prefixes |
| --- | --- | --- | --- |
| compact · dev plus navigation fixes | No | No marker | 942ae4bee0eea006 / 4940cc8fd6da23ea |
| queue · compact plus queue.patch | Yes | One source marker and warning | 0b7fefbbef3edf4c / 8e2349c1240da27f |
| branch · PR 14 | Yes | One source marker and warning | bd6464fa1c49a22f / 76f475d529b77d85 |

All three kept the reader’s chosen navigation control, returned to the same task path when appropriate and left a moved row unselected. A previous confirmation never yielded a copy. Failed reads and listings blocked new proposals. Both complete reads allowed a fresh draft. The 36 read and refresh checks matched the previous run. The Team viewer copy still allows drafts with incomplete reads. The earlier 28 reviewer checks and 21 legacy cases passed. The targeted suites passed 49 on queue and 41 on branch. Full CI and remote save verification remain open.

## Reproduce on disposable exports

Use [round 33](../round-33/) to build isolated and compact. Export PR 14 at 35735c6 as branch, with its own demo and tests. Keep the team key directories empty. Use Node 24.24 with linkedom/worker or set DOM_MODULE. Copy labels.json and zoom.py from round 33 plus the fixture and dependencies it lists.

~~~sh
cp -R compact queue
(cd queue && patch --fuzz=0 -p1 < ../queue.patch)
for dir in queue branch; do
  (cd "$dir" && node crm/vault-app/build.mjs vov vov)
done
node queue.mjs
python native.py
~~~

## Native zoom follow-up for Design

[native.py](native.py) uses a temporary profile and a local test extension with no requested permissions. Use an extension-capable Playwright Chromium build, optionally via CHROMIUM. The synthetic viewer is fulfilled in memory. The page route aborts other requests. No Admin link or proposal is activated.

The script requests 100% and then 200% tab zoom, checks the browser’s reported value, verifies the CSS viewport halves and device pixel ratio doubles, and rejects pinch scale. It samples both sides of the width and height breakpoints before another key or scroll. Read the individual flags for top, centre, bottom, focus, clearance and overflow. Expect 48 measurements per copy on isolated, compact and queue. Treat any launch or zoom validation failure as incomplete.

The Python script compiled, 12 synthetic delays ran, and 11 page expressions parsed. Mock tests covered zoom changes, ambiguous or incorrect tab selection and an incorrect zoom report. Chromium was unavailable here, so the native test is unverified. If unsupported, use a disposable viewer with real browser zoom set to 200%, check innerWidth and innerHeight at 700 × 501, 701 × 500, 701 × 501 and 720 × 540, and repeat the round 33 keyboard sequence. Record measured values and keep generated viewers local.
