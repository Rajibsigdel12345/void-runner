const fs=require("fs"),path=require("path");
const dir="kit/Models/GLB format";
const rows=[];
for(const f of fs.readdirSync(dir)){
 if(!f.toLowerCase().endsWith(".glb"))continue;
 const b=fs.readFileSync(path.join(dir,f));
 const jsonLen=b.readUInt32LE(12);
 const json=JSON.parse(b.slice(20,20+jsonLen).toString("utf8"));
 let tris=0;
 for(const m of json.meshes||[]){
  for(const p of m.primitives){
   const idx=p.indices!==undefined?json.accessors[p.indices]:null;
   const vc=idx?idx.count:(p.attributes&&p.attributes.POSITION?json.accessors[p.attributes.POSITION].count:0);
   tris+=vc/3;
  }
 }
 const embedded=(json.images||[]).filter(i=>i.bufferView!==undefined).length;
 const texImgs=(json.images||[]).length;
 const nodes=(json.nodes||[]).map(n=>n.name).join(",");
 const mats=(json.materials||[]).map(m=>m.name).join(",");
 rows.push({f,bytes:b.length,tris:Math.round(tris),nodes,mats,texImgs,embedded});
}
rows.sort((a,b)=>b.bytes-a.bytes);
for(const r of rows)console.log(String(r.bytes).padStart(8)+"  "+String(r.tris).padStart(7)+"t  tex"+r.texImgs+"/"+r.embedded+"  "+r.f+"  ["+r.nodes+"]  mats:"+r.mats);
