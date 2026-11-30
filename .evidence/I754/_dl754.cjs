fetch("https://vinish.dev/free-3d-models/low-poly-space").then(r=>r.text()).then(t=>{
 const hrefs=[...t.matchAll(/href="([^"]+\.glb[^"]*)"/gi)].map(x=>x[1]);
 const srcs=[...t.matchAll(/src="([^"]+\.glb[^"]*)"/gi)].map(x=>x[1]);
 const data=[...t.matchAll(/data-(?:src|url|file|model)="([^"]+)"/gi)].map(x=>x[1]);
 console.log("HREFS:",[...new Set(hrefs)]);
 console.log("SRCS:",[...new Set(srcs)]);
 console.log("DATA:",[...new Set(data)].slice(0,10));
 const btns=[...t.matchAll(/<a[^>]*>[^<]*[Dd]ownload[^<]*<\/a>/g)].map(x=>x[0]);
 btns.slice(0,5).forEach(b=>console.log("BTN:",b.slice(0,200)));
 const st=t.indexOf("Space Station");
 console.log("CTX:",t.slice(Math.max(0,st-600),st+600).replace(/\s+/g," ").slice(0,900));
}).catch(e=>console.error("FAIL",e.message));
