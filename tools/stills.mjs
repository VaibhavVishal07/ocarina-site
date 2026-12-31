// Two views of the laptop on a clear ground, for the parts of the page that
// sit still. Run with the site served on :5396; writes PNGs to $OUT.
import {spawn} from 'child_process'; import fs from 'fs';
const OUT = process.env.OUT, z = ms => new Promise(r => setTimeout(r, ms));
const p = spawn('/Applications/Google Chrome.app/Contents/MacOS/Google Chrome', ['--headless=new', '--user-data-dir=' + OUT + '/cprof-stills', '--remote-debugging-port=9378', 'about:blank'], {stdio: 'ignore'});
let t; for (let i = 0; i < 40 && !t; i++) { await z(200); try { t = (await (await fetch('http://127.0.0.1:9378/json')).json()).find(x => x.type == 'page'); } catch {} }
const ws = new WebSocket(t.webSocketDebuggerUrl); await new Promise(r => ws.onopen = r); let n = 0; const q = {};
ws.onmessage = e => { const m = JSON.parse(e.data); if (m.id) q[m.id](m.result); };
const c = (method, params = {}) => new Promise(r => { q[++n] = r; ws.send(JSON.stringify({id: n, method, params})); });
const ev = x => c('Runtime.evaluate', {expression: x});
await c('Network.enable'); await c('Network.setBlockedURLs', {urls: ['*gc.zgo.at*']}); await c('Network.setCacheDisabled', {cacheDisabled: true}); await c('Page.enable');
await c('Emulation.setDeviceMetricsOverride', {width: 1100, height: 900, deviceScaleFactor: 2, mobile: false});
await c('Emulation.setDefaultBackgroundColorOverride', {color: {r: 0, g: 0, b: 0, a: 0}});
await c('Page.navigate', {url: 'http://127.0.0.1:5396/index.html'}); await z(6500); // the opening has to finish first
await ev(`document.head.insertAdjacentHTML('beforeend', '<style>html,body,.film .hold{background:none!important}.nav,.ambient,.huge,.flare,.sky,.night,.beats,.lead{display:none!important}html{scroll-behavior:auto!important}</style>')`);
for (const [name, at, view] of [['shut', 4.2, {turn: .5, tilt: .34, far: 9, up: 0, x: 0, y: 0, lid: 0}], ['off', 6.1, {turn: .42, tilt: .22, far: 9.4, up: .8, x: 0, y: 0, lid: 1.88}]]) {
  await ev(`document.querySelector('.film').dataset.still = '${JSON.stringify(view)}'; scrollTo(0, ${at} * innerHeight)`); await z(1600);
  const r = await c('Page.captureScreenshot'); fs.writeFileSync(`${OUT}/${name}.png`, Buffer.from(r.data, 'base64'));
}
p.kill(); process.exit();
