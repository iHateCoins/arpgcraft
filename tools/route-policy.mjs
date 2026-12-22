import {choices,activeZone,threats} from "../src/campaign.ts";
import {chooseRoute,profile} from "../src/run.ts";
export function plan(w,policy="safe"){
  const [safe,risk] = choices(w.zone,w.draft);
  if(!safe)return activeZone(w);
  const v=profile(w.hero);
  const preferred=activeZone({...w,route:risk});
  const covered=threats(preferred).every(k=>k==="physical"?v.reduction<.7:v.resist[k]>=30);
  const route=policy==="elite" && risk==="Elite" || policy==="fit" && covered ? risk:safe;
  if(!chooseRoute(w,route))throw Error("invalid fork");
  return activeZone(w);
}
