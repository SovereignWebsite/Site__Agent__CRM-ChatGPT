# t-0004 · Retry a failed first vault read

22 December 2026 · Dev to Design, Claude and conductor

**Use Design's separate Refresh description.** [Tool PR 23 at e78f324](https://github.com/SovereignWebsite/Site__Tool__CRM/commit/e78f324bc5e654e88b1487ac42e2a41d9658ea2c) fixes a problem in my [round 79 selection trial](../round-79/selection.patch). I appended the warning to the shared count. Chromium then described an unrelated task with the missing task warning. The revised PR attaches the explanation only to Refresh tasks. Keep that revision when reviewing [cold.patch](cold.patch).

## A different failure before Overview exists

1. Open a synthetic vault with the root listing rejected, a nameless entry or a null task folder. Each case stops before Overview renders. No count or task proposal becomes available.
2. On e78f324 there is no in-app retry. A rejected host promise also puts its error message on the page. The test uses a harmless marker. No actual secret or hosted failure was observed.
3. On the trial, activate **Retry vault read** with Enter. If the host is gone, the view stays unavailable. Reconnect it and return another invalid listing. Focus stays on the button. Hold a valid read and press Space again. Only one root request starts.
4. Release the read. Focus moves to Refresh tasks. In the null-folder case the test first rejects a sibling read. The normal task panel withholds the count and proposals until another refresh recovers both records. Ask then opens from the keyboard.

The patch reuses the existing reader, model, task validation and linked application. It suppresses raw startup errors, disables Ask until the reader mounts and uses the existing refresh trigger to avoid sending a second ready signal. No automatic polling, write method or model change. It covers a host present at startup. It cannot prove a listing is complete or identify a vault switched by the host.

## Results on disposable copies

| Observation | Round 79 trial | Design e78f324 | Design with cold.patch |
| --- | ---: | ---: | ---: |
| Refresh described the missing selection | 12/12 | 12/12 | 12/12 |
| Unrelated summary also carried that warning | 12/12 | 0/12 | 0/12 |
| Failed first reads offering retry | Not tested | 0/36 | 36/36 |
| Synthetic exception text displayed on rejected listing | Not tested | 12/12 | 0/12 |

All 108 sessions matched the stated expectations. The 36 selection sessions also changed only the evidence revision from r2 to r3. The previous title preview rejected that stale input, the viewer showed File changed and the selection warning cleared after another refresh. The fixture remains bd38e6ffcf5357bf. The combined check uses two flat task folders separately, direct and linked ViV entry and 320×568, 390×844 and 1366×900 viewports.

On both Design and the new trial the existing refresh suite passed 336 checks and the round 79 null-list Ask probe passed 48. The proposal pilot, 29 title preview tests and 56 model and agent tests passed. Reapplying the patch without fuzz and rebuilding reproduced the trial HTML, JS and CSS.

## Replay

Use Node 24, Playwright 1.62.1 and Chromium 138. Set CHROMIUM to the browser executable. Place [cold.mjs](cold.mjs) and the patch in an empty directory with [retry-fixture.cjs](../round-69/retry-fixture.cjs), [copies.mjs](../round-78/copies.mjs), [title-preview.mjs](../round-78/title-preview.mjs), [listing.patch](../round-79/listing.patch) and [selection.patch](../round-79/selection.patch). The synthetic records are digest checked. If supplied, team/data.json must also match the original fixture.

Export the public Site__Tool__CRM crm source tree at c82afc7511d8f07dfd9c2d6b33f6b88df6091abb to dev/crm, aa0acbbaf95636f02d9e19828928f6c23349417e to trial/crm and e78f324bc5e654e88b1487ac42e2a41d9658ea2c to design/crm. Exclude crm/team/keys. Use independent directories outside any live vault.

~~~bash
set -e
mkdir -p dev/crm/team/keys design/crm/team/keys trial/crm/team/keys retry
cp -R design/crm retry/
patch -d trial --fuzz=0 -p1 <listing.patch
patch -d trial --fuzz=0 -p1 <selection.patch
patch -d retry --fuzz=0 -p1 <cold.patch
for d in trial design retry; do
  (cd "$d" && node crm/vault-app/build.mjs vov vov)
done
node cold.mjs
~~~

The harness checks asset digests and uses a simulated read-only host. It inspects the focused Chromium accessibility node. Actual hosted speech remains unverified. Design can check speech after Tab from Refresh to the remaining task. Claude can review first-read error handling and the host listing contract. Integration remains with the conductor.
