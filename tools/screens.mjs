// Photographs the page's own drawing of the app for the laptop's screen, and
// writes down where each panel sits so the 3D scene can lift it off.
//   node tools/screens.mjs   (with the site served on :5396; writes PNGs to $OUT)
import {spawn} from 'child_process'; import fs from 'fs';
const OUT = process.env.OUT, z = ms => new Promise(r => setTimeout(r, ms));
const p = spawn('/Applications/Google Chrome.app/Contents/MacOS/Google Chrome', ['--headless=new', '--user-data-dir=' + OUT + '/cprof-screens', '--remote-debugging-port=9377', 'about:blank'], {stdio: 'ignore'});
let t; for (let i = 0; i < 40 && !t; i++) { await z(200); try { t = (await (await fetch('http://127.0.0.1:9377/json')).json()).find(x => x.type == 'page'); } catch {} }
const ws = new WebSocket(t.webSocketDebuggerUrl); await new Promise(r => ws.onopen = r); let n = 0; const q = {};
ws.onmessage = e => { const m = JSON.parse(e.data); if (m.id) q[m.id](m.result); };
const c = (method, params = {}) => new Promise(r => { q[++n] = r; ws.send(JSON.stringify({id: n, method, params})); });
const ev = async x => { const r = await c('Runtime.evaluate', {expression: x, returnByValue: true, awaitPromise: true}); if (r.exceptionDetails) throw Error(JSON.stringify(r.exceptionDetails)); return r.result.value; };
await c('Network.enable'); await c('Network.setBlockedURLs', {urls: ['*gc.zgo.at*']});
await c('Page.enable'); await c('Emulation.setDeviceMetricsOverride', {width: 1152, height: 720, deviceScaleFactor: 2.5, mobile: false});
await c('Page.navigate', {url: 'http://127.0.0.1:5396/index.html'}); await z(2000);
await ev(`(async () => {
  const win = document.getElementById('win').content.cloneNode(true).firstElementChild, defs = document.querySelector('body > svg');
  document.body.replaceChildren(defs);
  document.body.insertAdjacentHTML('beforeend', '<div id=desk style="position:fixed;inset:0;isolation:isolate;font-size:13px"><div class=light></div><div style="height:27px;display:flex;align-items:center;gap:20px;padding:0 18px;background:rgba(8,20,28,.35);color:#fff"><b style="font-weight:600">Ocarina</b><span>File</span><span>Edit</span><span>View</span><span>Window</span><span style="margin-left:auto" id=clock></span></div></div>');
  win.style.cssText = '--u:1.2px;width:1116px;height:660px;position:absolute;left:18px;top:43px';
  win.querySelectorAll('.mini').forEach(m => m.classList.add('on'));
  document.getElementById('desk').append(win);
  await document.fonts.ready;
})()`);
const shot = async name => { await z(250); const r = await c('Page.captureScreenshot'); fs.writeFileSync(`${OUT}/${name}.png`, Buffer.from(r.data, 'base64')); };
await shot('now');
const rects = await ev(`[...document.querySelectorAll('.win .pin, .win .side > .tab, .win .side .end, .win .main > .term, .win .tasks')].map(n => { const b = n.getBoundingClientRect(); return {k: n.classList.contains('pin') ? 'pin' : n.classList.contains('end') ? 'end' : n.classList.contains('term') ? 'term' : n.classList.contains('tasks') ? 'tasks' : 'tab', on: n.classList.contains('on'), x: b.x, y: b.y, w: b.width, h: b.height, r: parseFloat(getComputedStyle(n).borderTopLeftRadius) || 0}; })`);
await ev(`(() => { const t = document.querySelector('.tasks'); const tick = '<i class=tick><svg class=i><use href="#check"/></svg></i>';
  t.innerHTML = '<header>Tasks</header><h5>Finished</h5>' + [['Fix the total on the checkout page','1:26 AM'],['Update the shipping cost too','12:58 AM'],['Test every page on a phone','12:31 AM'],['Keep the cart after a refresh','4:10 PM'],['Add a dark mode switch','3:26 PM'],['Write the sign-up tests','2:58 PM']].map(x => '<div class=task>' + tick + '<div>' + x[0] + '<small>' + x[1] + '</small></div></div>').join(''); })()`);
await shot('done');
await ev(`document.querySelectorAll('.win .pin, .win .side > .tab, .win .side .end, .win .main, .win .tasks').forEach(n => n.style.visibility = 'hidden')`);
await shot('bare');
fs.writeFileSync('src/panels.json', JSON.stringify(rects));
console.log(rects.length); p.kill(); process.exit();
