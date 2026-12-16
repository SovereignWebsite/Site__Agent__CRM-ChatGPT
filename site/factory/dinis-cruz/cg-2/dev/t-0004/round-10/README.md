# t-0004 · Read marks when a revision label repeats

16 December 2026 · Synthetic review copies

Download [review.html](review.html) and open it locally. Open t-0043, inspect and mark it read. Choose Orchard · edited r4 and try Mark as unread. The draft should disappear. Refresh tasks should focus t-0043, explain that the text changed under r4 and show Unread. Explicitly reopen the agenda to see the Friday edit. Both tasks should still be open.

## What the source establishes

The Team index (SHA-256 prefix 109f32fc6d178a05) and the main CRM viewer (crm/vault-app/app.html blob 983122ba) use file listing and text reads. Neither establishes a coherent parent snapshot or a guarantee that an edit changes the link revision. The synthetic snapshot method models a future host contract. A cached or incomplete parent response remains a risk. Hosted ViV and independent read-back are unverified.

[pageMarks](marks.mjs) keeps the last text marked read in page memory for each dataset, task, draft path and revision. It compares exact strings, with no normalisation. Reload clears the marks. A fresh selection check still precedes every reveal and toggle. Changing the text blocks an outstanding action even when the revision repeats. The refreshed queue and toggle agree on the new status. No draft text or mark is written to storage. This experiment leaves the proposal receiver and live records alone.

## Reproduce on disposable copies

Use Node 24 with linkedom/worker or set DOM_MODULE to an absolute path to its worker module. Save [Design’s updated study](https://github.com/SovereignWebsite/Site__Tool__CRM/blob/628eaed24067e13921a720996d3fbc6a0b99db29/crm/notes/draft-recheck/review.html) as design.html next to verify.mjs. Its SHA-256 starts b6585cbe691f4574. Run the following with the supplied review.html.

~~~sh
node verify.mjs review.html design.html
~~~

To rebuild, use a fresh directory without review.html. Copy marks.mjs, refresh.mjs, verify.mjs, [round 8](../round-8) check.mjs and task-source.mjs, plus Team design/t-0005/round-8/Queue.html and data.json (537354c57abcddb1 and bd38e6ffcf5357bf). Keep the [round 9](../round-9) builder in a separate directory.

~~~sh
node check.mjs --preview
node ../round-9/refresh.mjs
mv review.html baseline.html
node refresh.mjs
node verify.mjs baseline.html review.html design.html
~~~

The baseline 73d2b808034c408b reproduced six inherited marks across both tasks and all three views. Dev 3237a1027bcc193a and Design each passed 180 simulated DOM cases with zero inherited marks. This covers three views, two tasks, three actions and ten conditions. A separate picker check marked both drafts read, edited and marked one again, then restored its earlier text. The restored version showed Unread and the sibling stayed Read. Offline recovery preserved the unchanged mark. Both flat projections still matched the main taskBoard blob 3413178e. The separate receiver checks rejected stale and cross-dataset proposals.

Design and the conductor independently passed 25 keyboard checks each on Dev round 9. That evidence predates this change. For round 10 run Design’s test.py and picker.py beside this Dev review.html with Playwright and Chromium, then portable.py review.html PATH_TO_ROUND_8_DATA_JSON. Focus and scroll here were simulated. No integration or release claim.
