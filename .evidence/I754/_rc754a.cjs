const fs=require("fs");
function show(file,re,before,after,label){
 const s=fs.readFileSync(file,"utf8").split("\n");
 s.forEach((l,i)=>{if(re.test(l))console.log(label+" "+(i+1)+": "+l.trim().slice(0,160));});
}
// wreck GLB json
const w=fs.readFileSync("../../assets/wreck.glb");
const wl=w.readUInt32LE(12);
const wj=JSON.parse(w.slice(20,20+wl).toString("utf8"));
console.log("=== wreck.glb nodes:",JSON.stringify((wj.nodes||[]).map(n=>n.name)));
console.log("=== wreck.glb meshes:",JSON.stringify((wj.meshes||[]).map(m=>m.name)));
console.log("=== wreck.glb mats:",JSON.stringify((wj.materials||[]).map(m=>({n:m.name,c:m.pbrMetallicRoughness.baseColorFactor,e:m.emissive})),null,0).slice(0,800));
console.log("=== wreck.glb images:",(wj.images||[]).length);
// assetLoader
show("../../src/render/assetLoader.js",/station|wreck|ASSETS|name|useGLB/,"",0,"AL");
