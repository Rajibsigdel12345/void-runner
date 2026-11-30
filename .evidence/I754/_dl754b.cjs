fetch("https://vinish-models.pages.dev/low-poly-space/low-poly-space-station.glb").then(r=>{
 if(!r.ok)throw new Error("HTTP "+r.status);
 return r.arrayBuffer();
}).then(b=>{
 require("fs").writeFileSync("station_raw.glb",Buffer.from(b));
 const buf=Buffer.from(b);
 const jsonLen=buf.readUInt32LE(12);
 const json=JSON.parse(buf.slice(20,20+jsonLen).toString("utf8"));
 let tris=0;
 for(const m of json.meshes||[]){for(const p of m.primitives){
  const idx=p.indices!==undefined?json.accessors[p.indices]:null;
  const vc=idx?idx.count:(p.attributes&&p.attributes.POSITION?json.accessors[p.attributes.POSITION].count:0);
  tris+=vc/3;
 }}
 const nodes=(json.nodes||[]).map(n=>n.name);
 const mats=(json.materials||[]).map(m=>({n:m.name,e:m.emissive,p:m.pbrMetallicRoughness&&m.pbrMetallicRoughness.baseColorFactor,img:m.pbrMetallicRoughness&&m.pbrMetallicRoughness.baseColorTexture!==undefined}));
 const imgs=(json.images||[]).map(i=>i.uri?("uri:"+String(i.uri).slice(0,40)):"embedded");
 const bboxes=(json.meshes||[]).map(m=>m.name);
 console.log("bytes",buf.length,"tris",Math.round(tris));
 console.log("nodes",JSON.stringify(nodes));
 console.log("mats",JSON.stringify(mats));
 console.log("images",JSON.stringify(imgs));
 console.log("meshes",JSON.stringify(bboxes));
}).catch(e=>console.error("FAIL",e.message));
