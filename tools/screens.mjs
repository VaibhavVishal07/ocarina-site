// Photographs the page's own drawing of the app, in the states the
// laptop's screen shows.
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
await c('Page.enable'); await c('Emulation.setDeviceMetricsOverride', {width: 1152, height: 720, deviceScaleFactor: 3, mobile: false});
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
const shot = async (name, clip) => { await z(250); const r = await c('Page.captureScreenshot', clip ? {clip: {scale: 1, ...clip}} : {}); fs.writeFileSync(`${OUT}/${name}.png`, Buffer.from(r.data, 'base64')); };
await shot('now');
const box = async q => ev(`(() => { const b = document.querySelector('${q}').getBoundingClientRect(); return [b.left, b.top, b.right, b.bottom].map(n => +n.toFixed(1)); })()`);
console.log('switch', await box('.side .mini'), 'its row', await box('.side .end .tab'), 'chat', await box('.main'), 'tasks', await box('.tasks'));
// Speaking: only the strip along the bottom of the chat changes.
await ev(`document.querySelector('.win').dataset.voice = 'on'; document.querySelectorAll('.hear span').forEach((n, i) => { n.style.animation = 'none'; n.style.height = [45, 90, 60, 100, 50][i] + '%'; }); document.querySelector('.voice p').innerHTML = '<span id=words>Now do the same for the shipping cost</span>'`);
console.log('bar', await box('.voice'), 'words', await box('#words')); await shot('voice', {x: 316, y: 620, width: 504, height: 73, scale: 2});
await ev(`document.querySelector('.win').dataset.voice = 'off'`);
await ev(`document.querySelector('.term').style.visibility = 'visible'; document.head.insertAdjacentHTML('beforeend', '<style id=mute>.term, .term * { color: transparent !important } .caret { background: none !important }</style>')`);
await shot('blank'); await ev(`document.getElementById('mute').remove()`);
await ev(`(() => { const t = document.querySelector('.tasks'); const tick = '<i class=tick><svg class=i><use href="#check"/></svg></i>';
  t.innerHTML = '<header>Tasks</header><h5>Finished</h5>' + [['Fix the total on the checkout page','1:26 AM'],['Update the shipping cost','12:58 AM'],['Test on a phone','12:31 AM'],['Keep the cart after a refresh','4:10 PM'],['Add a dark mode switch','3:26 PM'],['Write the sign-up tests','2:58 PM']].map(x => '<div class=task>' + tick + '<div>' + x[0] + '<small>' + x[1] + '</small></div></div>').join(''); })()`);
await shot('done');
await ev(`document.querySelectorAll('.win .pin, .win .side > .tab, .win .side .end, .win .main, .win .tasks').forEach(n => n.style.visibility = 'hidden')`);
await shot('bare');
p.kill(); process.exit();
