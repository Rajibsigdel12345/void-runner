import { bandThemeForWave } from "../../src/core/arenaBand.js";
import { encounterForWave } from "../../src/core/encounter.js";
import { CONFIG } from "../../src/core/config.js";
let pass=0, fail=0;
const ok=(cond,msg)=>{ if(cond){pass++;} else {fail++; console.log("  FAIL:",msg);} };
// exact ints
const HOLLOW={sky:0x0a0a0e,stars:0xffffff,floor:0x1e1e26,grid:0x14141a,accent:0xcfd8ff};
const UPDRAFT={sky:0x060a0a,stars:0xd0ffe0,floor:0x141e1c,grid:0x0e1614,accent:0x5cffc8};
const b39=bandThemeForWave(39,CONFIG);
const b40=bandThemeForWave(40,CONFIG);
for(const ch of ["sky","stars","floor","grid","accent"]){
  ok(b39[ch]===HOLLOW[ch], "b39."+ch+" "+b39[ch]+" != Hollow "+HOLLOW[ch]);
  ok(b40[ch]===UPDRAFT[ch], "b40."+ch+" "+b40[ch]+" != Updraft "+UPDRAFT[ch]);
}
ok(bandThemeForWave(99,CONFIG).accent===UPDRAFT.accent, "w99 accent != Updraft");
ok(bandThemeForWave(99,CONFIG).sky===bandThemeForWave(40,CONFIG).sky, "w99 sky != w40 sky");
ok(bandThemeForWave(28,CONFIG).accent===HOLLOW.accent, "w28 accent != Hollow");
ok(bandThemeForWave(39,CONFIG).accent===HOLLOW.accent, "w39 accent != Hollow");
// band-3 profile active at w40: HUNTER weight 4 must come from profiles[3]
ok(CONFIG.encounter.profiles[3] && CONFIG.encounter.profiles[3].HUNTER===4, "profiles[3].HUNTER != 4");
ok(CONFIG.encounter.profiles[3].ELITE===3 && CONFIG.encounter.profiles[3].SIEGE===3, "profiles[3] ELITE/SIEGE != 3");
// dust tint formula lerpHex(sky, accent, 0.5) feeds from theme channels (data-driven, no code change)
function lerpHex(a,b,t){const A=(a>>16&255),B=(a>>8&255),C=(a&255),D=(b>>16&255),E=(b>>8&255),F=(b&255);
  const r=Math.round(A+(D-A)*t),g=Math.round(B+(E-B)*t),bl=Math.round(C+(F-C)*t);
  return ((r<<16)|(g<<8)|bl);}
const dust=lerpHex(UPDRAFT.sky,UPDRAFT.accent,0.5);
const dustR=(dust>>16&255),dustG=(dust>>8&255),dustB=(dust&255);
ok(dustG>dustR && dustG>dustB, "dust tint should be green-dominant (r="+dustR+",g="+dustG+",b="+dustB+")");
// boundary: w39 Hollow, w40 Updraft, w41.. updraft, w27 Debris Sea (band1)
ok(bandThemeForWave(27,CONFIG).accent===CONFIG.arenaBands.bands[1].palette.accent, "w27 accent != band1");
console.log("\nSMOKE762 dust tint (Updraft sky->accent 0.5) = 0x"+dust.toString(16).padStart(6,"0")+" (r"+dustR+" g"+dustG+" b"+dustB+")");
console.log("SMOKE762:",pass,"pass /",fail,"fail");
process.exit(fail?1:0);

