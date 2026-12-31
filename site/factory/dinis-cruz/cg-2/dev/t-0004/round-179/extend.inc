cp readback.mjs old-reader.mjs
patch --batch --fuzz=0 -p1 <"$here179/step.patch"
cp "$here179/step.mjs" .
sed -i '1i import {checkStep} from "./step.mjs"
  /checkHistory(accepted)/a\  checkStep(accepted)
' check.mjs
