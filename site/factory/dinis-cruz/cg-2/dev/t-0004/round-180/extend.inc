cp readback.mjs prior-owner.mjs
patch --batch --fuzz=0 -p1 <"$here180/owner.patch"
cp "$here180/owner.mjs" .
sed -i '1i import {checkOwner} from "./owner.mjs"
  /checkStep(accepted)/a\  checkOwner(accepted,{crm,files,other})
' check.mjs
