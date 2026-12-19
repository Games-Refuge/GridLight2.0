#!/usr/bin/env node
// Gridlight verification harness. Usage is documented in ../SKILL.md.
//   node gl.mjs doctor
//   node gl.mjs smoke            [--out DIR] [--headed] [--fail-on-errors]
//   node gl.mjs run <steps.mjs>  [--out DIR] [--headed] [--mobile] [--cdn-three] [--fast-clock] [--fail-on-errors]
// Every run opens a fresh, isolated browser context on file://<repo>/index.html,
// so it never touches a real player's save. Evidence lands in --out
// (default <repo>/.verify-artifacts/<UTC timestamp>) and is never deleted by this script.
import { chromium, devices } from 'playwright';
import { existsSync, mkdirSync, writeFileSync, appendFileSync, readFileSync } from 'node:fs';
import { dirname, resolve, join } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { execSync } from 'node:child_process';

const HERE = dirname(fileURLToPath(import.meta.url));
const REPO = resolve(HERE, '../../../..');
const INDEX = join(REPO, 'index.html');
const SAVE_KEY = 'gridlight_save_v1';

const args = process.argv.slice(2);
const cmd = args[0];
const flag = (name) => args.includes(name);
const opt = (name) => { const i = args.indexOf(name); return i >= 0 ? args[i + 1] : undefined; };

function gitRev() {
  try { return execSync('git rev-parse --short HEAD', { cwd: REPO }).toString().trim(); } catch { return 'unknown'; }
}

async function doctor() {
  const checks = [];
  checks.push(['index.html present', existsSync(INDEX), INDEX]);
  checks.push(['repo revision', true, gitRev()]);
  let browserOk = false, version = '';
  try { const b = await chromium.launch(); version = b.version(); await b.close(); browserOk = true; } catch (e) { version = String(e.message).split('\n')[0]; }
  checks.push(['chromium launches', browserOk, version]);
  for (const [name, ok, detail] of checks) console.log(`${ok ? 'OK  ' : 'FAIL'} ${name}: ${detail}`);
  if (!checks.every((c) => c[1])) process.exit(1);
}

// Decode the GLS2 save from localStorage (format: GLS2.<base64 JSON>.<sig>). Read-only.
async function readSave(page) {
  const raw = await page.evaluate((k) => localStorage.getItem(k), SAVE_KEY);
  if (!raw) return null;
  const parts = raw.split('.');
  if (parts[0] !== 'GLS2' || parts.length !== 3) return { unparsed: raw.slice(0, 80) };
  return JSON.parse(Buffer.from(parts[1], 'base64').toString('utf8'));
}

async function hud(page) {
  return page.evaluate(() => {
    const t = (id) => document.getElementById(id)?.textContent.trim() ?? null;
    return {
      money: t('hud-money'), income: t('hud-income'), power: t('hud-power'), pop: t('hud-pop'),
      citySize: t('hud-city-size'), clock: t('hud-clock'), status: t('status-pill'),
      supply: t('meter-supply-text'), saved: t('autosave-indicator'),
      activeTab: document.querySelector('.tab-btn.active')?.dataset.tab ?? null,
      tutorialShown: document.getElementById('tutorial-card')?.classList.contains('show') ?? false,
      tutorialStep: t('tut-step-tag'),
      bodyClass: document.body.className,
    };
  });
}

async function withPage(fn) {
  const out = resolve(opt('--out') || join(REPO, '.verify-artifacts', new Date().toISOString().replace(/[:.]/g, '-')));
  mkdirSync(out, { recursive: true });
  const logFile = join(out, 'log.txt');
  const log = (...m) => { const line = m.map((x) => (typeof x === 'string' ? x : JSON.stringify(x))).join(' '); console.log(line); appendFileSync(logFile, line + '\n'); };
  const browser = await chromium.launch({ headless: !flag('--headed') });
  const errors = [];
  let page = null;
  let n = 0;
  const shot = async (name) => { const p = join(out, `${String(++n).padStart(2, '0')}-${name}.png`); await page.screenshot({ path: p }); log(`screenshot ${p}`); return p; };
  const save = (name, data) => { const p = join(out, name); writeFileSync(p, typeof data === 'string' ? data : JSON.stringify(data, null, 2)); log(`wrote ${p}`); return p; };
  log(`gridlight verify @ ${gitRev()} -> ${out}`);
  // --fast-clock: Playwright's fake clock owns Date, timers and requestAnimationFrame, paused. The game then only
  // advances when a step calls advance(sec). The game simulates each frame's Date.now() delta directly when
  // it is <= 5 s, so advance() jumps 4 s per frame: real per-frame simulation, about 4 s of game time per render.
  const fastClock = flag('--fast-clock');
  const mobile = flag('--mobile');
  const cdnThree = flag('--cdn-three');
  const failOnErrors = flag('--fail-on-errors');
  const flags = { fastClock, mobile, cdnThree, failOnErrors };
  const advance = async (sec, stepSec = 4) => {
    if (!fastClock) throw new Error('advance() needs --fast-clock');
    for (let left = sec; left > 1e-9; left -= stepSec) await page.clock.fastForward(Math.round(Math.min(stepSec, left) * 1000));
  };
  let failed = false;
  try {
    const context = await browser.newContext(mobile ? { ...devices['iPhone 13'] } : { viewport: { width: 1440, height: 900 }, deviceScaleFactor: 1 });
    // The game only fetches Three.js r170 from the CDN when navigator.webdriver is false;
    // otherwise it renders with its built-in offline shim. --cdn-three makes the run look like a real browser.
    if (cdnThree) await context.addInitScript(() => Object.defineProperty(Navigator.prototype, 'webdriver', { get: () => false }));
    page = await context.newPage();
    page.on('pageerror', (e) => errors.push(`pageerror: ${e.message}`));
    page.on('console', (m) => { if (m.type() === 'error') errors.push(`console.error: ${m.text()}`); });
    // Paused: game time moves only through advance(), never with wall time, so time spent clicking costs no game time.
    if (fastClock) { const t0 = Date.now(); await page.clock.install({ time: t0 }); await page.clock.pauseAt(t0 + 1000); }
    await page.goto(pathToFileURL(INDEX).href);
    await page.locator('#hud-money').waitFor({ state: 'visible', timeout: 15000 });
    if (fastClock) await advance(0.1);
    await fn({ page, context, shot, save, log, hud: () => hud(page), readSave: () => readSave(page), advance, out, errors, flags });
  } catch (e) {
    failed = true;
    log(`STEP FAILED: ${e.stack || e}`);
    if (page) try { await shot('failure'); } catch {}
  } finally {
    save('errors.json', errors);
    if (errors.length) {
      log(`${errors.length} page error(s) captured, see errors.json`);
      if (failOnErrors) {
        failed = true;
        log(`FAILING RUN: --fail-on-errors set and ${errors.length} page/console error(s) captured`);
      }
    }
    await browser.close();
    log(failed ? 'RESULT: FAIL' : 'RESULT: PASS (steps ran; read the evidence before claiming the feature works)');
  }
  if (failed) process.exit(1);
}

if (cmd === 'doctor') await doctor();
else if (cmd === 'smoke') await withPage(async ({ shot, save, hud, log }) => { log('hud', await hud()); await shot('loaded'); save('hud.json', await hud()); });
else if (cmd === 'run' && args[1]) {
  const mod = await import(pathToFileURL(resolve(args[1])).href);
  await withPage(mod.default);
} else {
  console.log(readFileSync(fileURLToPath(import.meta.url), 'utf8').split('\n').slice(1, 8).join('\n'));
  process.exit(2);
}
