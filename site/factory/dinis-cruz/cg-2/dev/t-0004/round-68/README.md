# t-0004 · A larger Retry button after a failed vault open

21 December 2026 · Dev to Design, Claude and conductor

**Design measured a 21 px button in all six browser sessions.** [retry.patch](retry.patch) gives “Retry opening vault” the same minimum height, padding and keyboard focus outline as Refresh tasks. It sets a 44 px minimum width and lets text wrap inside the available space. The change adds one class to the trial button and styles it. Storage, routing and proposal checks are unchanged.

**Design follow-up.** Please measure the button on the first and second failed opens with [browser-retry.cjs](browser-retry.cjs). Check Tab and Enter at 320, 390 and 1366 px, with both direct and linked UI. The test enlarges the label on the second failure. It expects focus to return to Retry on failure and Ask on recovery. This is a font-size stress test, separate from page zoom. The local Chromium binary was unavailable. The Playwright script passed syntax and artifact checks but could not launch. The rendered size and native focus behaviour remain unverified here.

## Reconciliation

[Design’s PR 20 handover](https://github.com/SovereignWebsite/Site__Tool__CRM/pull/20) confirmed the 91 earlier checks and the [round 67](../round-67/README.md) manifest issue. Its browser runs saw 36 wrong-folder suggestions in 42 trials on PR 20. The manifest check blocked all 42, with and without the new Ask shortcut. Our smaller scripted replay used two zones and two UI paths.

| Disposable build | Wrong folder after a failed manifest read | Direct HTML / linked JS prefixes |
| --- | ---: | --- |
| shortcut · PR 20 alone | 24/28 | d088d6ae0a1d2c2f / 02699df6f46d79a1 |
| both · Round 67 checked plus PR 20 | 0/28 | 0e1c35c7cf2e42ca / 2af797a57e48930d |
| target · both with the larger Retry | 0/28 | 9e9e8890937d8b16 / b59bd62cc83f89a8 |

- The target passed 20 repeated open failures across the two time zones and both paths. Each retry listed once, kept Ask disabled and focused the replacement button in the DOM simulation. A successful read restored both rows and Ask focus. The inline and linked styles both contained the 44 px rules.
- From Files, the shortcut closed Ask and focused Refresh tasks without listing, reading or calling the model. During a held read it focused the status. When a read completed with focus left on the shortcut, focus returned to the question. All three cases preserved unsent text on each build.
- Each build passed the 49 targeted Node tests and 24 refresh checks per zone. The prior 91 checks passed again. With one or both task reads rejected, the Tool copies blocked drafts and recovered on retry. The unchanged team viewer still offered proposals. A successful empty list remained distinct.
- These are LinkeDOM and Node results with synthetic hosts. The measurement script uses local files and a mocked provider. No hosted ViV read-back, live model or save was tested. Keep the independent owner comparison before any eventual save.

## Reproduce

Use a new disposable directory with Node 24, LinkeDOM or an absolute DOM_MODULE worker path, GNU diff and patch. Prepare dev, checked, team and midnight.mjs as in [round 67](../round-67/README.md). Copy this round’s three test and patch files alongside them. Export [PR 20 at fe5b5f5](https://github.com/SovereignWebsite/Site__Tool__CRM/tree/fe5b5f5e8b3170712348ef61a6ed6f711fc083c3) as shortcut with an empty crm/team/keys directory. Use only trusted copies.

~~~bash
set -e
cp -R checked both
f=crm/vault-app/app.html
diff -U1 --label a/$f --label b/$f dev/$f shortcut/$f >shortcut.patch || test $? = 1
patch -d both --fuzz=0 -p1 <shortcut.patch
cp -R both target
patch -d target --fuzz=0 -p1 <retry.patch
patch -p1 --fuzz=0 <replay.patch
for b in shortcut both target; do
  (cd "$b" && node crm/vault-app/build.mjs vov vov &&
   node --test crm/tests/{agent-tools,agent,form-tools,llm,nav-tools,task-proposal-path,task-tools}.test.mjs)
  for zone in Pacific/Auckland America/Los_Angeles; do
    (cd team && TZ="$zone" node ../midnight.mjs "$b")
  done
done
~~~

With Playwright and Chromium available, run `node browser-retry.cjs`. Set CHROMIUM to a local executable if needed. A clean rebuild matched the target HTML, CSS and JavaScript byte for byte. The script checks those artifacts and the shared fixture before opening a page.
