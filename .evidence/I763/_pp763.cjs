const fs=require("fs");
const {createRequire}=require("module");
const requireCjs=createRequire("E:/Game/tests/probe.js");
const MeshoptDecoder=requireCjs("E:/Game/node_modules/meshoptimizer/meshopt_decoder.cjs");
(async()=>{
await MeshoptDecoder.ready;
const buf=fs.readFileSync("E:/Game/assets/turbine.glb");
const jsonLen=buf.readUInt32LE(12);
const json=JSON.parse(buf.slice(20,20+jsonLen).toString("utf8"));
let binOff=-1,off=12;
while(off<buf.length){const len=buf.readUInt32LE(off);const type=buf.readUInt32LE(off+4);if(type===0x004e4942){binOff=off+8;}off+=8+len;}
let logicalSize=0;
for(const bv of json.bufferViews||[]){const end=(bv.byteOffset||0)+bv.byteLength;if(end>logicalSize)logicalSize=end;}
const logical=Buffer.alloc(logicalSize);
for(const bv of json.bufferViews||[]){const ext=bv.extensions&&bv.extensions.EXT_meshopt_compression;const base=bv.byteOffset||0;
if(ext){const out=Buffer.alloc(ext.count*ext.byteStride);MeshoptDecoder.decodeGltfBuffer(out,ext.count,ext.byteStride,buf.subarray(binOff+ext.byteOffset,binOff+ext.byteOffset+ext.byteLength),ext.mode,ext.filter||0);logical.set(out,base);}
else{logical.set(buf.subarray(binOff+base,binOff+base+bv.byteLength),base);}}
const NS={SCALAR:1,VEC2:2,VEC3:3,VEC4:4,MAT4:16};const CT={5120:1,5121:1,5122:2,5123:2,5125:4,5126:4};
let geoBytes=0;const accBytes=a=>a.count*NS[a.type]*CT[a.componentType];
console.log("fileSize",buf.length);
console.log("nodes",JSON.stringify((json.nodes||[]).map(n=>n.name)));
console.log("materials",JSON.stringify((json.materials||[]).map(m=>m.name)));
const gmin=[1e9,1e9,1e9],gmax=[-1e9,-1e9,-1e9];
for(const m of json.meshes||[]){
 const ext=[1e9,1e9,1e9,-1e9,-1e9,-1e9];let tris=0;const mats=[];const primTris=[];
 for(const p of m.primitives||[]){
  const idx=p.indices!==undefined?json.accessors[p.indices]:null;
  const pos=json.accessors[p.attributes.POSITION];
  const pt=Math.floor((idx?idx.count:pos.count)/3);tris+=pt;primTris.push(pt);
  mats.push(json.materials[p.material].name);
  geoBytes+=accBytes(pos);
  for(const [name,ai] of Object.entries(p.attributes)){geoBytes+=accBytes(json.accessors[ai]);}
  if(idx)geoBytes+=accBytes(idx);
  const bv=json.bufferViews[pos.bufferView];
  for(let i=0;i<pos.count;i++){const o=(bv.byteOffset||0)+(pos.byteOffset||0)+i*12;
   const x=logical.readFloatLE(o),y=logical.readFloatLE(o+4),z=logical.readFloatLE(o+8);
   if(x<ext[0])ext[0]=x;if(x>ext[3])ext[3]=x;if(y<ext[1])ext[1]=y;if(y>ext[4])ext[4]=y;if(z<ext[2])ext[2]=z;if(z>ext[5])ext[5]=z;
   if(x<gmin[0])gmin[0]=x;if(x>gmax[0])gmax[0]=x;if(y<gmin[1])gmin[1]=y;if(y>gmax[1])gmax[1]=y;if(z<gmin[2])gmin[2]=z;if(z>gmax[2])gmax[2]=z;
  }
 }
 console.log("mesh",m.name,"tris",tris,"primTris",primTris.join("/"),"mats",mats.join("|"),"ext X",+(ext[3]-ext[0]).toFixed(4),"Y",+(ext[4]-ext[1]).toFixed(4),"Z",+(ext[5]-ext[2]).toFixed(4),"min",ext[0].toFixed(4),ext[1].toFixed(4),ext[2].toFixed(4),"max",ext[3].toFixed(4),ext[4].toFixed(4),ext[5].toFixed(4));
}
console.log("geoBytes",geoBytes,"geoKB",+(geoBytes/1024).toFixed(2),"geoKBCeil",Math.ceil(geoBytes/1024));
console.log("gmin",gmin.map(v=>+v.toFixed(4)),"gmax",gmax.map(v=>+v.toFixed(4)));
console.log("fileKiB",+(buf.length/1024).toFixed(2),"fileKiBCeil",Math.ceil(buf.length/1024));
})();
