// Feature: win-playthrough (see ../../features/win-playthrough.md, ../../speedrun/README.md).
// Plays a fresh save to the Kardashev Type-III Ascension victory modal using only player clicks,
// and times every major phase as a speedrun split in game seconds.
//
//   node gl.mjs run recipes/win-playthrough.mjs --fast-clock
//
// Env:
//   WIN_PROFILE        standard (default) | fast   bot settings, see PROFILES
//   WIN_RECORD=1       append this run's splits to ../../speedrun/runs.jsonl (the committed dataset)
//   WIN_FRAMES_EVERY   capture a JPEG every N game-s into <out>/frames + frames.jsonl (for scripts/video)
//   WIN_SHOTS=0        skip the per-split screenshots
//   WIN_MAX_GAME_SEC   give up after this much game time (default 21600)
//   WIN_STALL_SEC      fail when no split lands for this long (default 3600)
//
// Strategy (a simple player who acts once per profile.cycle game seconds):
//   planet: crank while broke, buy every affordable upgrade, buy the most expensive affordable plant;
//   at Ecumenopolis (once): Ladder tab -> Launch Ark (two clicks) to seed world 2, which unlocks space;
//   space: build drone wings, engage the rival swarm whenever the button offers "Engage",
//          buy every affordable Kardashev wonder. Matrioshka Stellar Brain (the 4th) opens the victory modal.
// It ignores crises, contracts, policy, market, R&D, tuning and stations, which shows none of them are required.
import { appendFileSync, mkdirSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { execSync } from 'node:child_process';

const HERE = dirname(fileURLToPath(import.meta.url));
const RUNS_FILE = join(HERE, '../../speedrun/runs.jsonl');

// cycle: game-s between decisions. step: game-s per simulated frame (the game simulates <= 5 s directly).
// force: click without Playwright's actionability wait (still a trusted mouse event; selectors already
// require visible + enabled). pause: game-s advanced after each purchase. buyMax: use the game's Max buy mode.
const PROFILES = {
  standard: { cycle: 20, step: 4, force: false, pause: 0.05, buyMax: false },
  fast: { cycle: 120, step: 5, force: true, pause: 0, buyMax: true },
};

// The route, in the order a run is expected to hit it. Wonders can land between sector wins.
const SIZES = ['Village', 'Town', 'City', 'Metro Area', 'Metropolis', 'Megacity', 'Megacity Cluster', 'Megalopolis', 'Continental City', 'Ecumenopolis'];
const WONDERS = [['kw_starlifter', 'Starlifter Forge'], ['kw_wormhole', 'Relay Gate'], ['kw_penrose', 'Penrose Tap']];
export const SPLITS = [...SIZES, 'Colony Ark', 'Sector 1', 'Sector 2', 'Sector 3', 'Sector 4', ...WONDERS.map((w) => w[1]), 'Ascension'];

const num = (s) => { const m = /\$?([\d.,]+)\s*([A-Za-z]*)/.exec(s || ''); if (!m) return 0; const k = { '': 1, K: 1e3, M: 1e6, B: 1e9, T: 1e12, Qa: 1e15 }[m[2]] ?? 1e18; return Number(m[1].replace(/,/g, '')) * k; };

// One cheap DOM read per simulated frame.
const probe = (wonderIds) => {
  const t = (id) => (document.getElementById(id)?.textContent || '').trim().replace(/\s+/g, ' ');
  const size = t('hud-city-size');
  const empire = size.startsWith('Empire');
  return {
    size, pop: t('hud-pop'), money: t('hud-money'),
    sectors: empire ? parseInt(t('space-tel-sectors'), 10) || 0 : 0,
    wonders: wonderIds.map((id) => /Online|Ascended|Complete/.test(document.querySelector(`#wonder-card-${id} [data-role="tag"]`)?.textContent || '')),
    matrioshka: /Online|Ascended|Complete/.test(document.querySelector('#wonder-card-kw_matrioshka [data-role="tag"]')?.textContent || ''),
    victory: !!document.querySelector('#victory-modal.open'),
  };
};

export default async function ({ page, advance: rawAdvance, hud, log, shot, save, readSave, out, errors = [] }) {
  await rawAdvance(0); // fail fast if --fast-clock was omitted
  const profileName = process.env.WIN_PROFILE || 'standard';
  const P = PROFILES[profileName];
  if (!P) throw new Error(`unknown WIN_PROFILE ${profileName}; use ${Object.keys(PROFILES).join(' | ')}`);
  let rev = 'unknown', dirty = false;
  try {
    rev = execSync('git rev-parse --short HEAD', { cwd: HERE }).toString().trim();
    dirty = execSync('git status --porcelain -- :/index.html', { cwd: HERE }).toString().trim().length > 0;
  } catch {}
  if (dirty) rev += '-dirty';
  if (process.env.WIN_RECORD === '1' && dirty) throw new Error('refusing WIN_RECORD=1: index.html has uncommitted changes');
  const MAX = Number(process.env.WIN_MAX_GAME_SEC || 21600);
  const STALL = Number(process.env.WIN_STALL_SEC || 3600);
  const SHOTS = process.env.WIN_SHOTS !== '0';
  const FRAMES_EVERY = Number(process.env.WIN_FRAMES_EVERY || 0);
  const wall0 = performance.now();

  const tryClick = async (loc, timeout = 800) => {
    try { await loc.click(P.force ? { timeout, force: true } : { timeout }); return true; } catch { return false; }
  };
  const txt = async (sel) => { try { return (await page.locator(sel).first().textContent({ timeout: 500 })).trim().replace(/\s+/g, ' '); } catch { return null; } };

  // ---- split tracker: game time is the sum of advanced seconds, checked after every simulated frame ----
  let gameT = 0, lastSplitT = 0, nextFrameT = 0, frameN = 0;
  const framesOn = FRAMES_EVERY > 0;
  const hit = new Map(); // split name -> game-s
  let lastLabel = 'Fresh save: a dark hamlet of 8 people';
  if (framesOn) mkdirSync(join(out, 'frames'), { recursive: true });

  const record = async (name, s) => {
    if (hit.has(name)) return;
    hit.set(name, gameT); lastSplitT = gameT;
    lastLabel = name === 'Colony Ark' ? 'Colony Ark launched: world 2, space unlocked'
      : name.startsWith('Sector') ? `${name} won` : name === 'Ascension' ? 'VICTORY: Kardashev Type-III Ascension'
      : SIZES.includes(name) ? `Reached ${name}` : `Kardashev wonder built: ${name}`;
    log(`SPLIT ${name} at ${gameT.toFixed(0)} game-s (${s.size}, ${s.pop}, ${s.money})`);
    if (SHOTS && name !== 'Ascension') await shot(`split-${name.replace(/\W+/g, '-')}`);
  };
  const observe = async () => {
    const s = await page.evaluate(probe, WONDERS.map((w) => w[0]));
    const sizeIdx = SIZES.indexOf(s.size);
    for (let i = 0; i <= sizeIdx; i++) await record(SIZES[i], s);
    if (s.size.startsWith('Empire')) { for (const n of SIZES) await record(n, s); await record('Colony Ark', s); }
    for (let k = 1; k <= Math.min(4, s.sectors); k++) await record(`Sector ${k}`, s);
    for (let i = 0; i < WONDERS.length; i++) if (s.wonders[i]) await record(WONDERS[i][1], s);
    if (s.victory || s.matrioshka) await record('Ascension', s);
    if (framesOn && gameT >= nextFrameT) { nextFrameT = gameT + FRAMES_EVERY; await frame(s); }
    return s;
  };
  const frame = async (s) => {
    const file = join(out, 'frames', `f${String(frameN++).padStart(5, '0')}.jpg`);
    await page.screenshot({ path: file, type: 'jpeg', quality: 82 });
    appendFileSync(join(out, 'frames.jsonl'), JSON.stringify({ file, gameT, milestone: lastLabel, size: s.size, pop: s.pop, money: s.money, sectors: String(s.sectors) }) + '\n');
  };
  const advance = async (sec) => {
    for (let left = sec; left > 1e-9; left -= P.step) {
      const d = Math.min(P.step, left);
      await rawAdvance(d, d);
      gameT += d;
      await observe();
    }
  };

  await page.locator('#tut-skip-btn').click();
  if (P.buyMax) await page.locator('[data-buy="max"]').click();
  let arked = false;

  while (!hit.has('Ascension')) {
    if (gameT > MAX) throw new Error(`no victory within ${MAX} game-s (splits: ${[...hit.keys()].join(', ')})`);
    if (gameT - lastSplitT > STALL) throw new Error(`stalled: no split for ${STALL} game-s after ${[...hit.keys()].at(-1) || 'start'}`);
    const h = await hud();
    const spaceOn = await page.locator('#btn-view-space').isVisible();

    // planet
    if (h.bodyClass.includes('space-mode')) await tryClick(page.locator('#btn-view-planet'));
    await tryClick(page.locator('.tab-btn[data-tab="grid"]'));
    if (!arked && h.citySize === 'Ecumenopolis') {
      await tryClick(page.locator('.tab-btn[data-tab="ladder"]'));
      if (!(await tryClick(page.locator('#prestige-btn')))) throw new Error('prestige button not clickable at Ecumenopolis');
      const armed = await txt('#prestige-btn');
      if (!/^Confirm/.test(armed || '')) throw new Error(`prestige did not arm: "${armed}"`);
      await tryClick(page.locator('#prestige-btn'));
      arked = true;
      await advance(1);
      log(`ARK ${armed} -> ${(await hud()).citySize}`);
      continue;
    }
    // Crank like a person: 10 clicks per game-second. The game's crank limiter refills from performance.now(),
    // which the paused fake clock only moves through advance(), so clicks without game time between them are wasted.
    if (num(h.money) < 200) for (let i = 0; i < 15; i++) { await tryClick(page.locator('#crank-btn')); await advance(0.1); }
    for (let i = 0; i < 5; i++) {
      const u = page.locator('#upgrades-list .upgrade-card:not(:disabled)').first();
      if (!(await u.count()) || !(await tryClick(u))) break;
      if (P.pause) await advance(P.pause);
    }
    for (let i = 0; i < 10; i++) {
      const cards = page.locator('#plants-list .plant-card:not(.locked):not(.unaffordable):not([aria-disabled="true"]):visible');
      const n = await cards.count();
      if (!n || !(await tryClick(cards.nth(n - 1)))) break;
      if (P.pause) await advance(P.pause);
    }

    // space
    if (spaceOn) {
      await tryClick(page.locator('#btn-view-space'));
      await tryClick(page.locator('.tab-btn[data-tab="space-swarm"]'));
      for (let i = 0; i < 5; i++) {
        if (!(await tryClick(page.locator('#btn-build-drones:not(:disabled)'), 300))) break;
        if (P.pause) await advance(P.pause);
      }
      if (/Engage/i.test((await txt('#btn-swarm-engage')) || '')) await tryClick(page.locator('#btn-swarm-engage:not(:disabled)'), 300);
      await tryClick(page.locator('.tab-btn[data-tab="space-sector"]'));
      // By stable id, in route order: positional locators over a live list skip a card once an earlier one is bought.
      for (const id of [...WONDERS.map((w) => w[0]), 'kw_matrioshka']) await tryClick(page.locator(`#wonder-card-${id} [data-role="btn"]:not(:disabled)`), 300);
      await observe(); // a wonder bought this cycle opens the victory modal without any game time passing
      if (hit.has('Ascension')) break;
    }
    await advance(P.cycle);
  }

  const modalOpen = (await page.locator('#victory-modal.open').count()) > 0;
  let victory;
  if (modalOpen) {
    victory = {
      mode: 'modal',
      title: await txt('#victory-title'),
      worlds: await txt('#vic-worlds-val'),
      sectors: await txt('#vic-sectors-val'),
      badges: await txt('#vic-badges-val'),
      playTime: await txt('#vic-time-val'),
    };
  } else {
    victory = {
      mode: 'type2-complete',
      title: await txt('#space-wonders-sub'),
      matrioshkaTag: await txt('#wonder-card-kw_matrioshka [data-role="tag"]'),
      worlds: await txt('#hud-city-size'),
      sectors: await txt('#space-tel-sectors'),
      playTime: `${Math.round(hit.get('Ascension') || gameT)}s`,
    };
  }
  if (SHOTS) await shot('split-Ascension');
  if (framesOn) { const s = await page.evaluate(probe, WONDERS.map((w) => w[0])); for (let i = 0; i < 3; i++) await frame(s); }
  log('VICTORY', victory);
  if (modalOpen) {
    if (!/Kardashev Type-III Ascension|Universal Gridlight/.test(victory.title || '')) throw new Error(`unexpected victory title ${victory.title}`);
    if (!(parseInt(victory.sectors, 10) >= 4)) throw new Error(`victory needs >= 4 sectors, modal says ${victory.sectors}`);
  } else {
    if (!/Complete|Ascended/.test(victory.title || '')) throw new Error(`unexpected #space-wonders-sub: ${victory.title}`);
    if (!/Complete|Ascended/.test(victory.matrioshkaTag || '')) throw new Error(`unexpected Matrioshka tag: ${victory.matrioshkaTag}`);
    if (!(parseInt(victory.sectors, 10) >= 4)) throw new Error(`completion needs >= 4 sectors, #space-tel-sectors says ${victory.sectors}`);
  }
  const missing = SPLITS.filter((n) => !hit.has(n));
  if (missing.length) throw new Error(`victory without splits: ${missing.join(', ')}`);
  for (let i = 1; i < SIZES.length; i++) if (hit.get(SIZES[i]) < hit.get(SIZES[i - 1])) throw new Error(`${SIZES[i]} before ${SIZES[i - 1]}`);
  if (hit.get('Colony Ark') < hit.get('Ecumenopolis')) throw new Error('Ark before Ecumenopolis');

  const wallSec = (performance.now() - wall0) / 1000;
  const splits = [...hit.entries()].sort((a, b) => a[1] - b[1]);
  const run = {
    date: new Date().toISOString(), rev, profile: profileName, bot: 'win-playthrough@2', config: P,
    gameSec: Math.round(hit.get('Ascension')), wallSec: Math.round(wallSec * 10) / 10,
    splits: Object.fromEntries(splits.map(([n, t]) => [n, Math.round(t)])),
    victory,
  };
  save('splits.json', run);
  log('SPLITS', splits.map(([n, t]) => `${n} ${Math.round(t)}`).join(' | '));

  if (modalOpen) {
    await page.locator('#victory-close-btn').click();
    await rawAdvance(6);
    const stored = await readSave();
    if (!stored?.space?.ascended || !(stored?.space?.ascensionShown || stored?.space?.universeVictoryShown)) throw new Error(`save lacks ascended/shown flags: ${JSON.stringify(stored?.space && { ascended: stored.space.ascended, ascensionShown: stored.space.ascensionShown, universeVictoryShown: stored.space.universeVictoryShown })}`);
  } else {
    await rawAdvance(6);
    const stored = await readSave();
    if (stored?.space?.ascended !== true || stored?.space?.wonders?.kw_matrioshka !== true) {
      throw new Error(`save lacks Type-II completion flags: ${JSON.stringify(stored?.space && { ascended: stored.space.ascended, matrioshka: stored.space.wonders?.kw_matrioshka })}`);
    }
  }
  await page.reload();
  await page.locator('#hud-money').waitFor({ state: 'visible' });
  await rawAdvance(2);
  // The fake clock ran past the last autosave, so the game may show its offline-earnings modal; dismiss it like a player.
  if (await page.locator('#offline-modal.open').count()) { if (SHOTS) await shot('offline-modal-after-reload'); await page.locator('#offline-close-btn').click(); }
  if (await page.locator('#victory-modal.open').count()) throw new Error('victory modal opened after reload');
  const reloadedSave = await readSave();
  if (reloadedSave?.space?.ascended !== true) throw new Error('space.ascended lost after reload');
  if (SHOTS) await shot('after-reload-endless');

  // Record only fully verified runs.
  if (process.env.WIN_RECORD === '1') {
    if (errors.length) throw new Error(`refusing WIN_RECORD=1: ${errors.length} page/console error(s) captured`);
    mkdirSync(dirname(RUNS_FILE), { recursive: true });
    appendFileSync(RUNS_FILE, JSON.stringify(run) + '\n');
    log(`recorded run in ${RUNS_FILE}`);
  }
  writeFileSync(join(out, 'speedrun-line.json'), JSON.stringify(run) + '\n');
}
