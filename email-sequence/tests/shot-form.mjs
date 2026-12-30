// Screenshot the signup form on the local branch copy using headless Chrome DevTools.
import { spawn } from "node:child_process";
const chrome = spawn("google-chrome", ["--headless=new", "--no-sandbox", "--disable-gpu", "--remote-debugging-port=9333", "--user-data-dir=/tmp/gma-chrome-prof", "about:blank"], { stdio: "ignore" });
const sleep = ms => new Promise(r => setTimeout(r, ms));
let targets;
for (let i = 0; i < 40; i++) { try { targets = await (await fetch("http://127.0.0.1:9333/json")).json(); break; } catch { await sleep(250); } }
const page = targets.find(t => t.type === "page" && !t.url.startsWith("chrome-extension"));
const ws = new WebSocket(page.webSocketDebuggerUrl);
await new Promise(r => ws.onopen = r);
let id = 0; const pending = new Map();
ws.onmessage = m => { const d = JSON.parse(m.data); if (d.id && pending.has(d.id)) { pending.get(d.id)(d); pending.delete(d.id); } };
const send = (method, params = {}) => new Promise(r => { const i = ++id; pending.set(i, r); ws.send(JSON.stringify({ id: i, method, params })); });
const fs = await import("node:fs");
for (const [name, w, h, mobile] of [["desktop", 1280, 1100, false], ["mobile", 390, 1200, true]]) {
  await send("Emulation.setDeviceMetricsOverride", { width: w, height: h, deviceScaleFactor: 1, mobile });
  await send("Page.navigate", { url: "http://127.0.0.1:18765/shop/#inside" });
  await sleep(2500);
  await send("Runtime.evaluate", { expression: "document.getElementById('gma-signup').scrollIntoView({block:'center'})" });
  await sleep(800);
  const shot = await send("Page.captureScreenshot", { format: "png" });
  fs.writeFileSync(`preview/shop-signup-${name}.png`, Buffer.from(shot.result.data, "base64"));
  const info = await send("Runtime.evaluate", { expression: "JSON.stringify({form: !!document.getElementById('gma-signup'), rect: document.getElementById('gma-signup').getBoundingClientRect(), sheets: document.querySelectorAll('.sheet').length, overflow: document.documentElement.scrollWidth > innerWidth})", returnByValue: true });
  console.log(name, info.result.result.value);
}
ws.close(); chrome.kill();
