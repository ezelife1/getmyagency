// Full-length screenshots of the rendered email previews, using local image files.
import { spawn } from "node:child_process";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import { PREVIEW_ASSET_BASE, FINAL_ASSET_BASE } from "../worker/render.js";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const preview = path.join(root, "preview");
const assets = path.join(root, "email-assets");
const port = 19433;
const chrome = spawn("google-chrome", ["--headless=new","--no-sandbox","--disable-gpu","--hide-scrollbars","--allow-file-access-from-files","--remote-debugging-port=" + port,"--user-data-dir=/tmp/gma-email-chrome","about:blank"], {stdio:"ignore"});
const sleep = ms => new Promise(r => setTimeout(r, ms));
let targets;
for (let i=0;i<60;i++){try{targets=await(await fetch("http://127.0.0.1:" + port + "/json")).json();break;}catch{await sleep(250);}}
const page=targets.find(t=>t.type==="page");
const ws=new WebSocket(page.webSocketDebuggerUrl);
await new Promise(r=>ws.onopen=r);
let id=0; const pending=new Map();
ws.onmessage=m=>{const d=JSON.parse(m.data);if(d.id&&pending.has(d.id)){pending.get(d.id)(d);pending.delete(d.id);}};
const send=(method,params={})=>new Promise(r=>{const i=++id;pending.set(i,r);ws.send(JSON.stringify({id:i,method,params}));});

const keys=fs.readdirSync(preview).filter(f=>/^0.*\.html$/.test(f)).map(f=>f.slice(0,-5)).sort();
const jobs=keys.map(k=>({key:k,width:640,suffix:"desktop"}));
jobs.push({key:"03-day4",width:390,suffix:"mobile"});
jobs.push({key:"05-day9",width:390,suffix:"mobile"});
const report=[];
try {
for(const j of jobs){
 const src=fs.readFileSync(path.join(preview,j.key+".html"),"utf8");
 const local=src.split(PREVIEW_ASSET_BASE).join(pathToFileURL(assets).href+"/").split(FINAL_ASSET_BASE).join(pathToFileURL(assets).href+"/");
 const tmp="/tmp/gma-email-preview.html"; fs.writeFileSync(tmp,local);
 await send("Emulation.setDeviceMetricsOverride",{width:j.width,height:900,deviceScaleFactor:1,mobile:j.width<600});
 await send("Page.navigate",{url:pathToFileURL(tmp).href+"?t="+Date.now()});
 await sleep(900);
 const info=await send("Runtime.evaluate",{expression:"(async()=>{await Promise.all([...document.images].map(i=>i.complete?0:new Promise(r=>{i.onload=i.onerror=r;setTimeout(r,3000)})));return JSON.stringify({height:Math.ceil(document.documentElement.scrollHeight),overflow:document.documentElement.scrollWidth>innerWidth,broken:[...document.images].filter(i=>!i.naturalWidth).length,images:document.images.length})})()",awaitPromise:true,returnByValue:true});
 const v=JSON.parse(info.result.result.value);
 await send("Emulation.setDeviceMetricsOverride",{width:j.width,height:v.height,deviceScaleFactor:1,mobile:j.width<600});
 await sleep(200);
 const shot=await send("Page.captureScreenshot",{format:"png",captureBeyondViewport:true,clip:{x:0,y:0,width:j.width,height:v.height,scale:1}});
 const file=path.join(preview,j.key+"-"+j.suffix+".png");
 fs.writeFileSync(file,Buffer.from(shot.result.data,"base64"));
 console.log(path.basename(file),JSON.stringify(v));
}
} finally {ws.close();chrome.kill();}
for(const k of keys){
 const h=fs.readFileSync(path.join(preview,k+".html"),"utf8");
 const imgs=[...h.matchAll(/<img[^>]+src="([^"]+)"/g)].map(m=>path.basename(new URL(m[1]).pathname));
 const imageBytes=imgs.reduce((n,f)=>n+fs.statSync(path.join(assets,f)).size,0);
 report.push({email:k,htmlBytes:Buffer.byteLength(h),textBytes:fs.statSync(path.join(preview,k+".txt")).size,imageBytes,totalBytes:Buffer.byteLength(h)+imageBytes});
}
console.table(report);
fs.writeFileSync(path.join(preview,"sizes.json"),JSON.stringify(report,null,2));
