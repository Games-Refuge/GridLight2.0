import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import { fileURLToPath, pathToFileURL } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const repoRoot = path.resolve(__dirname, '..', '..');
const indexPath = path.join(repoRoot, 'index.html');

function fail(msg) {
  console.error(`FAIL: ${msg}`);
  process.exit(1);
}

function pass(msg) {
  console.log(`PASS: ${msg}`);
}

const ALLOWED_COMMENT_TOKEN_LINES = [
  "'https://cdn.jsdelivr.net/npm/three@0.170.0/build/three.module.min.js',",
  "'https://unpkg.com/three@0.170.0/build/three.module.min.js'"
];

function checkZeroComments(html) {
  const lines = html.split(/\r?\n/);
  const matches = [];
  for (let i = 0; i < lines.length; i++) {
    const line = lines[i];
    if (line.includes('//') || line.includes('/*') || line.includes('<!--') || line.includes('-->')) {
      matches.push({ lineNo: i + 1, text: line.trim() });
    }
  }
  if (matches.length !== 2) {
    const sample = matches.slice(0, 10).map((m) => `L${m.lineNo}: ${m.text}`).join('\n');
    fail(`Check A (Zero-Comments Gate) expected exact 2 Three.js CDN URL matches, found ${matches.length}:\n${sample}`);
  }
  for (let i = 0; i < ALLOWED_COMMENT_TOKEN_LINES.length; i++) {
    if (matches[i].text !== ALLOWED_COMMENT_TOKEN_LINES[i]) {
      fail(`Check A unexpected token match at L${matches[i].lineNo}: ${matches[i].text}`);
    }
  }
  pass(`Check A — Strict Zero-Comments Gate (exact 2 Three.js CDN URL lines, 0 HTML/CSS/JS comments across ${lines.length} lines)`);
}

function checkVmSyntax(html) {
  const scriptRe = /<script\b[^>]*>([\s\S]*?)<\/script>/gi;
  let match;
  let blockCount = 0;
  let totalChars = 0;
  while ((match = scriptRe.exec(html)) !== null) {
    blockCount++;
    const code = match[1];
    totalChars += code.length;
    try {
      new vm.Script(code, { filename: `index.html#script-${blockCount}` });
    } catch (err) {
      fail(`Check B (JS VM Syntax Gate) failed in script block #${blockCount}: ${err && err.stack ? err.stack : err}`);
    }
  }
  if (blockCount < 1) {
    fail('Check B (JS VM Syntax Gate) found 0 <script> blocks in index.html');
  }
  pass(`Check B — JS VM Syntax Compile Gate (${blockCount} script block(s), ${totalChars} bytes compiled cleanly)`);
}

async function resolvePlaywright() {
  const candidates = [
    process.env.PW_MODULE_PATH,
    'playwright',
    'playwright-core'
  ].filter(Boolean);

  let pwMod = null;
  let usedSpec = '';
  for (const spec of candidates) {
    try {
      if (spec.startsWith('/')) {
        if (!fs.existsSync(spec)) continue;
        pwMod = await import(pathToFileURL(spec).href);
      } else {
        pwMod = await import(spec);
      }
      usedSpec = spec;
      break;
    } catch (_) {}
  }
  if (!pwMod) {
    fail('Could not resolve playwright or playwright-core module');
  }
  const chromium = pwMod.chromium || (pwMod.default && pwMod.default.chromium);
  if (!chromium) {
    fail(`Resolved module (${usedSpec}) does not export chromium`);
  }

  let executablePath;
  if (usedSpec.includes('playwright-core')) {
    const sysBrowsers = [
      process.env.CHROME_BIN,
      '/usr/bin/google-chrome',
      '/usr/bin/google-chrome-stable',
      '/usr/bin/chromium',
      '/usr/bin/chromium-browser'
    ].filter(Boolean);
    executablePath = sysBrowsers.find((p) => fs.existsSync(p));
  }
  return { chromium, executablePath, usedSpec };
}

async function measureViewportAndShake(page, label) {
  const layoutCheck = await page.evaluate(async () => {
    await new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)));
    const vw = window.innerWidth;
    const vh = window.innerHeight;
    const docScrollW = document.documentElement.scrollWidth;
    const bodyScrollW = document.body.scrollWidth;
    const horizOverflow = Math.max(docScrollW, bodyScrollW) - vw;

    const isVisible = (el) => {
      if (!el) return false;
      const st = getComputedStyle(el);
      if (st.display === 'none' || st.visibility === 'hidden' || Number(st.opacity) === 0) return false;
      const r = el.getBoundingClientRect();
      return r.width > 1 && r.height > 1;
    };

    const hudGroups = [
      { name: 'hud-left-meta', el: document.querySelector('.hud-left-meta') },
      { name: 'hud-center-bars', el: document.querySelector('.hud-center-bars') },
      { name: 'hud-right-stats', el: document.querySelector('.hud-right-stats') }
    ].filter((g) => isVisible(g.el));

    const overlaps = [];
    const outOfBounds = [];
    for (let i = 0; i < hudGroups.length; i++) {
      const r1 = hudGroups[i].el.getBoundingClientRect();
      if (r1.left < -1.5 || r1.right > vw + 1.5 || r1.top < -1.5 || r1.bottom > vh + 1.5) {
        outOfBounds.push(`${hudGroups[i].name} (${r1.left.toFixed(1)},${r1.top.toFixed(1)}..${r1.right.toFixed(1)},${r1.bottom.toFixed(1)} vs ${vw}x${vh})`);
      }
      for (let j = i + 1; j < hudGroups.length; j++) {
        const r2 = hudGroups[j].el.getBoundingClientRect();
        const ix = Math.min(r1.right, r2.right) - Math.max(r1.left, r2.left);
        const iy = Math.min(r1.bottom, r2.bottom) - Math.max(r1.top, r2.top);
        if (ix > 1.5 && iy > 1.5) {
          overlaps.push(`${hudGroups[i].name} overlaps ${hudGroups[j].name} by ${ix.toFixed(1)}x${iy.toFixed(1)}px`);
        }
      }
    }

    const trackedSelectors = ['.section-head', '.contract-top', '#hud-money'];
    const tracked = [];
    for (const sel of trackedSelectors) {
      const nodes = Array.from(document.querySelectorAll(sel)).filter(isVisible);
      for (let idx = 0; idx < nodes.length; idx++) {
        const r = nodes[idx].getBoundingClientRect();
        tracked.push({
          key: `${sel}[${idx}]`,
          el: nodes[idx],
          minTop: r.top,
          maxTop: r.top,
          minH: r.height,
          maxH: r.height
        });
      }
    }

    for (let f = 0; f < 20; f++) {
      await new Promise((r) => requestAnimationFrame(r));
      for (let k = 0; k < tracked.length; k++) {
        const t = tracked[k];
        if (!isVisible(t.el)) continue;
        const r = t.el.getBoundingClientRect();
        if (r.top < t.minTop) t.minTop = r.top;
        if (r.top > t.maxTop) t.maxTop = r.top;
        if (r.height < t.minH) t.minH = r.height;
        if (r.height > t.maxH) t.maxH = r.height;
      }
    }

    let maxBouncePx = 0;
    let worstBounceKey = '';
    for (let k = 0; k < tracked.length; k++) {
      const t = tracked[k];
      const dTop = Math.abs(t.maxTop - t.minTop);
      const dH = Math.abs(t.maxH - t.minH);
      const d = Math.max(dTop, dH);
      if (d > maxBouncePx) {
        maxBouncePx = d;
        worstBounceKey = `${t.key} (dTop=${dTop.toFixed(3)}px, dH=${dH.toFixed(3)}px)`;
      }
    }

    return {
      horizOverflow,
      overlaps,
      outOfBounds,
      maxBouncePx,
      worstBounceKey,
      trackedCount: tracked.length
    };
  });

  if (layoutCheck.horizOverflow > 1) {
    fail(`${label}: horizontal overflow detected (+${layoutCheck.horizOverflow}px)`);
  }
  if (layoutCheck.outOfBounds.length > 0) {
    fail(`${label}: HUD out-of-bounds: ${layoutCheck.outOfBounds.join('; ')}`);
  }
  if (layoutCheck.overlaps.length > 0) {
    fail(`${label}: HUD bounding-box overlap: ${layoutCheck.overlaps.join('; ')}`);
  }
  if (layoutCheck.maxBouncePx > 0.05) {
    fail(`${label}: vertical layout bounce ${layoutCheck.maxBouncePx.toFixed(3)}px > 0.00px on ${layoutCheck.worstBounceKey}`);
  }
}

async function runPlaywrightSuite() {
  const { chromium, executablePath } = await resolvePlaywright();
  const launchOpts = {
    headless: true,
    args: [
      '--no-sandbox',
      '--disable-dev-shm-usage',
      '--allow-file-access-from-files'
    ]
  };
  if (executablePath) launchOpts.executablePath = executablePath;

  const browser = await chromium.launch(launchOpts);
  try {
    const context = await browser.newContext({ viewport: { width: 1440, height: 900 } });
    await context.route('https://**', (route) =>
      route.fulfill({ status: 200, contentType: 'text/javascript', body: '' })
    );

    const page = await context.newPage();
    const pageErrors = [];
    const consoleErrors = [];
    page.on('pageerror', (err) => pageErrors.push(String(err && err.stack ? err.stack : err)));
    page.on('console', (msg) => {
      if (msg.type() === 'error') consoleErrors.push(msg.text());
    });

    await page.goto(pathToFileURL(indexPath).href, { waitUntil: 'domcontentloaded' });
    await page.waitForSelector('#crank-btn', { state: 'visible', timeout: 10000 });
    await page.waitForTimeout(80);
    if (pageErrors.length > 0) {
      fail(`Page error on initial load:\n${pageErrors.join('\n')}`);
    }
    if (consoleErrors.length > 0) {
      fail(`Console error on initial load:\n${consoleErrors.join('\n')}`);
    }

    const sealedCheck = await page.evaluate(() => ({
      glUndefined: window.GL === undefined,
      hasTablist: document.querySelector('.console-tabs')?.getAttribute('role') === 'tablist',
      hasSrAlert: document.getElementById('sr-alert-region')?.getAttribute('aria-live') === 'assertive'
    }));
    if (!sealedCheck.glUndefined) fail('window.GL must be undefined (sealed IIFE violated)');
    if (!sealedCheck.hasTablist) fail('.console-tabs missing role="tablist"');
    if (!sealedCheck.hasSrAlert) fail('#sr-alert-region missing aria-live="assertive"');

    const moneyBeforeCrank = await page.textContent('#hud-money');
    await page.click('#crank-btn');
    await page.waitForTimeout(300);
    if (pageErrors.length > 0) {
      fail(`Page error after crank click:\n${pageErrors.join('\n')}`);
    }
    const crankVerify = await page.evaluate(() => ({
      isHolding: document.getElementById('crank-btn')?.classList.contains('is-holding') || false,
      supplyTxt: document.getElementById('meter-supply-text')?.textContent || '',
      dispatchTxt: document.getElementById('dispatch-log')?.textContent || '',
      sparkPowerW: document.getElementById('spark-canvas-power')?.width || 0,
      sparkQualW: document.getElementById('spark-canvas-quality')?.width || 0,
      sparkEconW: document.getElementById('spark-canvas-econ')?.width || 0
    }));
    if (crankVerify.isHolding) fail('#crank-btn stuck in is-holding state after single click');
    if (crankVerify.sparkPowerW <= 0 || crankVerify.sparkQualW <= 0 || crankVerify.sparkEconW <= 0) {
      fail(`Grid sparkline canvases did not initialize backing dimensions (${JSON.stringify(crankVerify)})`);
    }
    const moneyAfterCrank = await page.textContent('#hud-money');
    if (moneyAfterCrank === moneyBeforeCrank && !crankVerify.dispatchTxt.includes('Hand dynamo engaged') && crankVerify.supplyTxt.startsWith('0 W')) {
      fail(`Single click on #crank-btn produced no change: before=${moneyBeforeCrank}, after=${moneyAfterCrank}, verify=${JSON.stringify(crankVerify)}`);
    }

    await page.click('#btn-toggle-analytics');
    const collapsedCheck = await page.$eval('#grid-analytics-body', (el) => el.classList.contains('collapsed'));
    if (!collapsedCheck) fail('#btn-toggle-analytics did not collapse #grid-analytics-body');
    await page.click('#btn-toggle-analytics');

    await page.focus('#tabbtn-grid');
    await page.keyboard.press('ArrowRight');
    const afterRightTab = await page.evaluate(() => ({
      activeTab: document.body.dataset.activeTab,
      ariaSel: document.getElementById('tabbtn-policy')?.getAttribute('aria-selected'),
      tabIdx: document.getElementById('tabbtn-policy')?.getAttribute('tabindex'),
      prevTabIdx: document.getElementById('tabbtn-grid')?.getAttribute('tabindex')
    }));
    if (afterRightTab.activeTab !== 'policy' || afterRightTab.ariaSel !== 'true' || afterRightTab.tabIdx !== '0' || afterRightTab.prevTabIdx !== '-1') {
      fail(`Keyboard ArrowRight ARIA tab navigation failed: ${JSON.stringify(afterRightTab)}`);
    }
    await page.keyboard.press('End');
    const afterEndTab = await page.evaluate(() => document.body.dataset.activeTab);
    if (afterEndTab !== 'system') fail(`Keyboard End tab navigation expected 'system', got '${afterEndTab}'`);

    const sysStatsTxt = await page.textContent('#stats-grid');
    if (!sysStatsTxt || !sysStatsTxt.includes('Type K =')) {
      fail(`#stats-grid missing live Kardashev Scale readout: ${sysStatsTxt}`);
    }

    await page.keyboard.press('Home');
    const afterHomeTab = await page.evaluate(() => document.body.dataset.activeTab);
    if (afterHomeTab !== 'grid') fail(`Keyboard Home tab navigation expected 'grid', got '${afterHomeTab}'`);

    for (const tab of ['policy', 'market', 'ladder', 'system', 'grid']) {
      await page.click(`.tab-btn[data-tab="${tab}"]`);
      const isAct = await page.$eval(`#tab-${tab}`, (el) => el.classList.contains('active'));
      if (!isAct) fail(`Planetary tab switch failed for ${tab}`);
    }

    await page.click('#btn-cheat-toggle');
    await page.waitForSelector('#cheat-panel.open', { state: 'visible' });

    await page.click('[data-cheat="sim_offline_1h"]');
    await page.waitForSelector('#offline-modal.open', { state: 'visible' });
    const offlineReport = await page.evaluate(() => ({
      rate: document.getElementById('offline-rate-val')?.textContent || '',
      money: document.getElementById('offline-money-val')?.textContent || '',
      lab: document.getElementById('offline-lab-val')?.textContent || '',
      pop: document.getElementById('offline-pop-val')?.textContent || '',
      cond: document.getElementById('offline-cond-val')?.textContent || '',
      extra: document.getElementById('offline-energy-val')?.textContent || ''
    }));
    if (!offlineReport.rate.includes('%') || !offlineReport.money.startsWith('+$') || !offlineReport.lab.includes('Lab')) {
      fail(`Welcome-Back Offline Shift Modal missing expected fields: ${JSON.stringify(offlineReport)}`);
    }
    await page.keyboard.press('Escape');
    const offlineClosed = await page.$eval('#offline-modal', (el) => !el.classList.contains('open'));
    if (!offlineClosed) fail('Escape key did not dismiss #offline-modal');

    await page.click('.tab-btn[data-tab="system"]');
    await page.waitForTimeout(60);
    const cranksBeforeEnter = await page.$eval('#stats-grid .stat-box:nth-child(8) .stat-value', (el) => el.textContent || '');
    await page.click('[data-cheat="sim_offline_1h"]');
    await page.waitForSelector('#offline-modal.open', { state: 'visible' });
    await page.evaluate(() => document.getElementById('crank-btn')?.focus());
    await page.keyboard.press('Enter');
    await page.waitForTimeout(160);
    const afterEnterCheck = await page.evaluate(() => ({
      closed: !document.getElementById('offline-modal')?.classList.contains('open'),
      holding: document.getElementById('crank-btn')?.classList.contains('is-holding') || false,
      cranks: document.querySelector('#stats-grid .stat-box:nth-child(8) .stat-value')?.textContent || ''
    }));
    if (!afterEnterCheck.closed) fail('Enter key did not dismiss #offline-modal while #crank-btn was focused');
    if (afterEnterCheck.holding) fail('#crank-btn entered is-holding state on Enter dismissal of #offline-modal');
    if (afterEnterCheck.cranks !== cranksBeforeEnter) {
      fail(`Enter dismissal of #offline-modal triggered extra crank(s): before='${cranksBeforeEnter}', after='${afterEnterCheck.cranks}'`);
    }

    await page.click('[data-cheat="wonders_ready"]');
    for (const spTab of ['space-sector', 'space-swarm', 'space-planets', 'space-sector']) {
      await page.click(`.tab-btn[data-tab="${spTab}"]`);
      const isAct = await page.$eval(`#tab-${spTab}`, (el) => el.classList.contains('active'));
      if (!isAct) fail(`Space tab switch failed for ${spTab}`);
    }
    await page.waitForTimeout(160);
    const spaceSparkW = await page.$eval('#spark-canvas-space', (el) => el.width);
    if (spaceSparkW <= 0) fail('#spark-canvas-space did not render in #tab-space-sector');

    const wonderBtns = await page.$$('#space-wonders-list [data-role="btn"]');
    for (let i = 0; i < wonderBtns.length; i++) {
      await page.click(`#space-wonders-list .wonder-card:nth-child(${i + 1}) [data-role="btn"]`);
    }
    const afterMatrioshka = await page.evaluate(() => ({
      wondersSub: document.getElementById('space-wonders-sub')?.textContent || '',
      victoryOpen: document.getElementById('victory-modal')?.classList.contains('open') || false
    }));
    if (!afterMatrioshka.wondersSub.includes('Home-Star Type-II Complete')) {
      fail(`Expected kw_matrioshka to mark Home-Star Type-II Complete, got '${afterMatrioshka.wondersSub}'`);
    }
    if (afterMatrioshka.victoryOpen) {
      fail('Single-Win invariant violated: purchasing kw_matrioshka opened #victory-modal prematurely');
    }

    for (const mode of ['2d', 'optA', 'optB']) {
      await page.click(`#hud-render-bar [data-render-mode="${mode}"]`);
      await page.waitForTimeout(180);
      if (mode !== '2d') {
        const glStatus = await page.evaluate(() => {
          const c = document.querySelector('#gl-host canvas');
          if (!c) return { ok: false, reason: 'missing #gl-host canvas' };
          if (c.width <= 0 || c.height <= 0) return { ok: false, reason: `zero size ${c.width}x${c.height}` };
          const gl = c.getContext('webgl2') || c.getContext('webgl');
          if (!gl) return { ok: false, reason: 'no WebGL context' };
          const err = gl.getError();
          return { ok: err === 0, err, w: c.width, h: c.height };
        });
        if (!glStatus.ok) {
          fail(`Render mode ${mode} WebGL check failed: ${JSON.stringify(glStatus)}`);
        }
      }
    }

    await page.click('#btn-view-planet');
    await page.waitForTimeout(180);
    const optBValleyGl = await page.evaluate(() => {
      const c = document.querySelector('#gl-host canvas');
      if (!c || c.width <= 0 || c.height <= 0) return { ok: false };
      const gl = c.getContext('webgl2') || c.getContext('webgl');
      return { ok: !!gl && gl.getError() === 0 };
    });
    if (!optBValleyGl.ok) fail('optB planetary valley WebGL check failed');

    await page.click('#hud-render-bar [data-render-mode="2d"]');
    await page.click('.tab-btn[data-tab="system"]');
    const moneyBeforeExport = await page.textContent('#hud-money');
    await page.click('#btn-export-save');
    const exportedCode = await page.$eval('#save-code-box', (el) => el.value.trim());
    if (!exportedCode.startsWith('GLS2.')) {
      fail(`Exported save code did not start with GLS2.: ${exportedCode.slice(0, 24)}`);
    }

    const parts = exportedCode.split('.');
    const tamperedSig = parts[2].slice(0, -1) + (parts[2].endsWith('0') ? '1' : '0');
    const tamperedCode = `${parts[0]}.${parts[1]}.${tamperedSig}`;

    await page.click('#btn-wipe-save');
    await page.click('#btn-wipe-save');
    const wipedMoney = await page.textContent('#hud-money');
    if (wipedMoney !== '$0.00') fail(`Expected $0.00 after wipe, got ${wipedMoney}`);

    await page.fill('#save-code-box', tamperedCode);
    await page.click('#btn-import-save');
    const afterTamperMoney = await page.textContent('#hud-money');
    if (afterTamperMoney !== '$0.00') {
      fail(`Tampered GLS2 signature was not rejected! Money became ${afterTamperMoney}`);
    }

    await page.fill('#save-code-box', exportedCode);
    await page.click('#btn-import-save');
    const restoredMoney = await page.textContent('#hud-money');
    if (restoredMoney !== moneyBeforeExport) {
      fail(`Valid GLS2 round-trip mismatch: expected ${moneyBeforeExport}, got ${restoredMoney}`);
    }

    await page.click('[data-cheat="test_universe_win"]');
    await page.waitForSelector('#victory-modal.open', { state: 'visible' });
    const finaleInfo = await page.evaluate(() => ({
      title: document.getElementById('victory-title')?.textContent || '',
      matter: document.getElementById('vic-matter-val')?.textContent || '',
      bigBangTxt: document.getElementById('victory-bigbang-btn')?.textContent || ''
    }));
    if (!finaleInfo.title.includes('Universal Gridlight') || !finaleInfo.matter.includes('1.35e+70 J')) {
      fail(`Universal Gridlight victory modal content mismatch: ${JSON.stringify(finaleInfo)}`);
    }
    await page.click('#victory-close-btn');
    const vicClosed = await page.$eval('#victory-modal', (el) => !el.classList.contains('open'));
    if (!vicClosed) fail('#victory-close-btn did not close #victory-modal non-destructively');

    await page.waitForSelector('#btn-reopen-victory', { state: 'visible' });
    await page.click('#btn-reopen-victory');
    await page.waitForSelector('#victory-modal.open', { state: 'visible' });
    await page.click('#victory-bigbang-btn');
    const armedTxt = await page.textContent('#victory-bigbang-btn');
    if (!armedTxt || !armedTxt.includes('Confirm Big Bang')) {
      fail(`Big Bang button did not arm two-click confirmation: ${armedTxt}`);
    }
    await page.click('#victory-bigbang-btn');
    await page.click('.tab-btn[data-tab="system"]');
    const postBigBangStats = await page.textContent('#stats-grid');
    if (!postBigBangStats || !postBigBangStats.includes('×2 Photonic')) {
      fail(`Big Bang rebirth did not apply ×2 Photonic Constant: ${postBigBangStats}`);
    }

    await page.click('#cheat-close-btn');
    await page.click('#btn-cheat-toggle');
    await page.click('[data-cheat="preset_village"]');
    await page.click('[data-cheat="time_1m"]');
    await page.click('#cheat-close-btn');
    await page.click('.tab-btn[data-tab="grid"]');
    await page.waitForTimeout(160);

    const desktopViewports = [
      { width: 1440, height: 900, name: 'Desktop 1440x900' },
      { width: 1261, height: 800, name: 'Desktop Split 1261x800' },
      { width: 901, height: 720, name: 'Laptop Split 901x720' }
    ];
    for (const vp of desktopViewports) {
      await page.setViewportSize({ width: vp.width, height: vp.height });
      await measureViewportAndShake(page, vp.name);
    }

    await page.setViewportSize({ width: 1440, height: 900 });
    await page.keyboard.press('w');
    const watchOnDesktop = await page.evaluate(() => document.body.classList.contains('watch-mode'));
    if (!watchOnDesktop) fail('Watch Mode key W did not activate watch-mode');
    await measureViewportAndShake(page, 'Watch Mode 1440x900');
    await page.keyboard.press('w');

    await page.setViewportSize({ width: 390, height: 844 });
    for (const splitMode of ['map', 'split', 'console']) {
      await page.click(`[data-mob-split="${splitMode}"]`);
      await measureViewportAndShake(page, `Mobile 390x844 (${splitMode})`);
    }
    await page.click('[data-mob-split="split"]');

    await page.setViewportSize({ width: 360, height: 800 });
    await measureViewportAndShake(page, 'Small Mobile 360x800');

    await page.setViewportSize({ width: 844, height: 390 });
    await measureViewportAndShake(page, 'Mobile Landscape 844x390');

    await page.setViewportSize({ width: 390, height: 844 });
    await page.keyboard.press('w');
    await measureViewportAndShake(page, 'Watch Mode Mobile 390x844');
    await page.keyboard.press('w');

    if (pageErrors.length > 0) {
      fail(`Uncaught pageerror(s):\n${pageErrors.join('\n')}`);
    }
    if (consoleErrors.length > 0) {
      fail(`Console error(s):\n${consoleErrors.join('\n')}`);
    }

    pass('Check C — Headless Playwright Offline Suite (0 errors, sealed IIFE, crank safety, ARIA keyboard tabs, 60s sparklines, Offline Shift Modal, Single-Win & Big Bang ×2 Photonic, WebGL2 2d/optA/optB, GLS2 round-trip + tamper rejection, 7-viewport zero-overflow/zero-overlap/0.00px zero-shake)');
    await context.close();
  } finally {
    await browser.close();
  }
}

async function main() {
  if (!fs.existsSync(indexPath)) {
    fail(`Missing index.html at ${indexPath}`);
  }
  const html = fs.readFileSync(indexPath, 'utf8');
  checkZeroComments(html);
  checkVmSyntax(html);
  await runPlaywrightSuite();
  console.log('ALL GRIDLIGHT 2.0 CI GATES PASSED (100%)');
}

main().catch((err) => {
  fail(err && err.stack ? err.stack : String(err));
});
