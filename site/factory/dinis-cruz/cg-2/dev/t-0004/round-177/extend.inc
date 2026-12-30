# The original suite has just run unchanged. Isolate the second run because
# the two test stores use exclusive file creation.
mkdir revised
cp ./*.mjs ./*.cjs revised/
cd revised
patch -p1 --batch --fuzz=0 <"$here177/count.patch"
cp "$here177/check.mjs" counts.mjs
patch -p1 --batch --fuzz=0 <"$here177/expect.patch"
node check.mjs "$fixture"
