// Headless Chrome smoke test for DOOMSDAY via the DevTools protocol.
// The Vite dev server must already be running (npm run dev).
// Usage: node scripts/smoke.mjs <outDir> <width> <height> <prefix> [touch]
// Env: DOOM_URL, DOOM_MAX (seconds for the autoplay loop), DOOM_HERO, CHROME_PATH
import { spawn } from 'node:child_process';
import { mkdirSync, writeFileSync, mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

const [outDir = 'docs/screenshots', width = '1440', height = '900', prefix = 'desk', touchFlag = ''] = process.argv.slice(2);
const touch = touchFlag === 'touch';
const URL = process.env.DOOM_URL || 'http://127.0.0.1:5190/';
const MAX_MS = Number(process.env.DOOM_MAX || '150') * 1000;
const PORT = 9300 + Math.floor(Math.random() * 400);
const CHROME = process.env.CHROME_PATH || 'C:/Program Files/Google/Chrome/Application/chrome.exe';
const HERO = process.env.DOOM_HERO || 'thunder';
mkdirSync(outDir, { recursive: true });
const profile = mkdtempSync(join(tmpdir(), 'doom-chrome-'));

const chrome = spawn(
  CHROME,
  [
    '--headless=new',
    `--remote-debugging-port=${PORT}`,
    `--user-data-dir=${profile}`,
    '--no-first-run',
    '--no-default-browser-check',
    '--disable-extensions',
    '--enable-unsafe-swiftshader',
    '--use-gl=angle',
    '--use-angle=swiftshader',
    '--hide-scrollbars',
    '--autoplay-policy=no-user-gesture-required',
    `--window-size=${width},${height}`,
    'about:blank',
  ],
  { stdio: 'ignore' },
);

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

async function getWsUrl() {
  for (let i = 0; i < 80; i++) {
    try {
      const res = await fetch(`http://127.0.0.1:${PORT}/json/list`);
      const list = await res.json();
      const page = list.find((t) => t.type === 'page');
      if (page) return page.webSocketDebuggerUrl;
    } catch {
      // not up yet
    }
    await sleep(250);
  }
  throw new Error('Chrome DevTools endpoint did not start');
}

const ws = new WebSocket(await getWsUrl());
await new Promise((resolve, reject) => {
  ws.onopen = resolve;
  ws.onerror = reject;
});

let seq = 0;
const pending = new Map();
const errors = [];
ws.onmessage = (event) => {
  const msg = JSON.parse(event.data);
  if (msg.id && pending.has(msg.id)) {
    const { resolve, reject } = pending.get(msg.id);
    pending.delete(msg.id);
    if (msg.error) reject(new Error(msg.error.message));
    else resolve(msg.result);
    return;
  }
  if (msg.method === 'Runtime.exceptionThrown') {
    const d = msg.params.exceptionDetails;
    errors.push(`EXCEPTION: ${d.exception?.description || d.text}`);
  } else if (msg.method === 'Runtime.consoleAPICalled' && ['error', 'warning'].includes(msg.params.type)) {
    errors.push(`CONSOLE.${msg.params.type}: ${msg.params.args.map((a) => a.value ?? a.description ?? '').join(' ')}`);
  } else if (msg.method === 'Log.entryAdded' && msg.params.entry.level === 'error') {
    errors.push(`LOG: ${msg.params.entry.text} ${msg.params.entry.url || ''}`);
  }
};

function send(method, params = {}) {
  const id = ++seq;
  ws.send(JSON.stringify({ id, method, params }));
  return new Promise((resolve, reject) => pending.set(id, { resolve, reject }));
}

async function evaluate(expression) {
  const res = await send('Runtime.evaluate', { expression, awaitPromise: true, returnByValue: true });
  if (res.exceptionDetails) throw new Error(res.exceptionDetails.exception?.description || res.exceptionDetails.text);
  return res.result.value;
}

async function shot(name) {
  const res = await send('Page.captureScreenshot', { format: 'png' });
  writeFileSync(join(outDir, `${prefix}-${name}.png`), Buffer.from(res.data, 'base64'));
  console.log(`shot ${prefix}-${name}.png`);
}

async function click(selector) {
  const ok = await evaluate(`(() => { const el = document.querySelector(${JSON.stringify(selector)}); if (!el) return false; el.click(); return true; })()`);
  if (!ok) console.log(`MISSING selector ${selector}`);
  return ok;
}

async function hook() {
  return evaluate(`window.__doomsday ? { screen: window.__doomsday.getScreen(), selected: window.__doomsday.getSelected(), paused: window.__doomsday.getPaused(), result: window.__doomsday.getResultOpen() } : null`);
}

async function waitFor(check, timeoutMs, label) {
  const start = Date.now();
  while (Date.now() - start < timeoutMs) {
    const value = await check();
    if (value) return value;
    await sleep(120);
  }
  console.log(`TIMEOUT waiting for ${label}`);
  return null;
}

try {
  await send('Page.enable');
  await send('Runtime.enable');
  await send('Log.enable');
  await send('Emulation.setDeviceMetricsOverride', {
    width: Number(width),
    height: Number(height),
    deviceScaleFactor: 1,
    mobile: touch,
  });
  if (touch) {
    await send('Emulation.setTouchEmulationEnabled', { enabled: true, maxTouchPoints: 5 });
  }

  await send('Page.navigate', { url: URL });
  const ready = await waitFor(async () => (await hook()) !== null, 25000, 'dev hook');
  console.log('hook ready', Boolean(ready));
  await sleep(1800);
  console.log('hook', JSON.stringify(await hook()));
  await shot('01-menu');

  await click('.menu-cta .btn-ghost-light');
  await sleep(700);
  console.log('howto open', await evaluate(`Boolean(document.querySelector('.howto-card'))`));
  await shot('02-howto');
  await click('.modal-close');
  await sleep(500);

  await click('.menu-cta .btn-primary');
  await waitFor(async () => (await evaluate(`Boolean(document.querySelector('.roster-screen'))`)), 4000, 'roster screen');
  await sleep(700);
  console.log('roster hook', JSON.stringify(await hook()));
  await click(`.hero-card[data-hero="${HERO}"]`);
  await sleep(800);
  await shot('03-roster');

  await click('[data-action="launch"]');
  await waitFor(async () => (await evaluate(`Boolean(document.querySelector('.run-screen'))`)), 5000, 'run screen');
  await sleep(850);
  await shot('04-countdown');
  await sleep(1250);
  await shot('05-fight');
  await sleep(800);
  console.log('run hook', JSON.stringify(await hook()));
  console.log('run', JSON.stringify(await evaluate(`window.__doomsday.getRun()`)));

  await evaluate(`window.__doomsday.setAuto(true)`);
  await sleep(5200);
  await shot('06-gameplay');

  await click('.hud-pause');
  await sleep(800);
  console.log('paused hook', JSON.stringify(await hook()));
  await shot('07-pause');
  await click('.pause-actions .btn-primary');
  await sleep(800);
  console.log('resumed hook', JSON.stringify(await hook()));

  const seen = new Set();
  const t0 = Date.now();
  let lastLog = 0;
  while (Date.now() - t0 < MAX_MS) {
    const state = await evaluate(`(() => { const d = window.__doomsday; if (!d) return null; return { result: d.getResultOpen(), run: d.getRun(), screen: d.getScreen() }; })()`);
    if (!state || state.screen !== 'run') break;
    if (state.result) break;
    const run = state.run;
    if (run) {
      if (Date.now() - lastLog > 5000) {
        lastLog = Date.now();
        console.log(`t=${run.time.toFixed(0)}s wave=${run.waveIndex + 1} hp=${run.hp}/${run.maxHp} score=${run.score} combo=${run.combo} enemies=${run.enemiesLeft} boss=${run.boss ? run.boss.hp : '-'} phase=${run.phase}`);
      }
      if (run.waveIndex >= 1 && run.waveActive && !seen.has('wave2')) {
        seen.add('wave2');
        await shot('08-wave2');
      }
      if (run.boss && !seen.has('boss')) {
        seen.add('boss');
        await sleep(600);
        await shot('09-boss');
      }
      if (run.boss && run.boss.hp / run.boss.maxHp < 0.55 && !seen.has('boss-low')) {
        seen.add('boss-low');
        await shot('10-boss-low');
      }
    }
    await sleep(220);
  }

  const ended = await waitFor(async () => {
    const h = await hook();
    return h && h.result ? h : null;
  }, 15000, 'result modal');
  console.log('ended', Boolean(ended));
  await sleep(900);
  console.log('final hook', JSON.stringify(await hook()));
  console.log('result', JSON.stringify(await evaluate(`(() => { const el = document.querySelector('.result-card'); return el ? el.innerText.replace(/\\n+/g, ' | ') : null; })()`)));
  await shot('11-result');

  const changed = await evaluate(`(() => { const btn = Array.from(document.querySelectorAll('.result-actions button')).find((b) => /change hero/i.test(b.textContent || '')); if (!btn) return false; btn.click(); return true; })()`);
  console.log('change hero clicked', changed);
  await sleep(1400);
  console.log('after result hook', JSON.stringify(await hook()));
  await shot('12-roster-after');
  await click('.brand');
  await sleep(1200);
  console.log('menu hook', JSON.stringify(await hook()));
  console.log('save', JSON.stringify(await evaluate(`window.__doomsday ? window.__doomsday.getSave() : null`)));

  console.log('ERRORS', errors.length);
  for (const e of errors.slice(0, 30)) console.log(e);
} catch (err) {
  console.log('SMOKE_FAILED', err.message);
  console.log('COLLECTED_ERRORS', errors.length);
  for (const e of errors.slice(0, 30)) console.log(e);
  process.exitCode = 1;
} finally {
  ws.close();
  chrome.kill();
  await sleep(300);
  try {
    rmSync(profile, { recursive: true, force: true });
  } catch {
    // ignore
  }
  process.exit(process.exitCode || 0);
}
