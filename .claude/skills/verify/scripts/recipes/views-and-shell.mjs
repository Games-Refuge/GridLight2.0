import { join } from 'node:path';

export default async function ({ page, context, hud, readSave, shot, save, log, out, errors, flags = {} }) {
  const txt = async (sel, p = page) => (await p.locator(sel).first().textContent()).trim().replace(/\s+/g, ' ');
  const renderMode = async () => page.evaluate(() => document.body.dataset.renderMode);
  const theme = async () => page.evaluate(() => document.body.dataset.theme);
  const saveNow = async () => {
    const active = (await hud()).activeTab;
    if (active !== 'system') await page.locator('#btn-header-system').click();
    await page.locator('#btn-save-now').click();
    await page.waitForTimeout(200);
  };

  await page.locator('#tut-skip-btn').click();
  await page.waitForTimeout(150);

  for (const tab of ['policy', 'market', 'ladder', 'system', 'grid']) {
    await page.locator(`.tab-btn[data-tab="${tab}"]`).click();
    const h = await hud();
    if (h.activeTab !== tab || !(await page.locator(`#tab-${tab}`).isVisible())) {
      throw new Error(`tab switch failed for ${tab}: activeTab=${h.activeTab}`);
    }
  }
  await page.locator('#btn-header-system').click();
  if ((await hud()).activeTab !== 'system') throw new Error('#btn-header-system did not open system');
  await page.locator('#btn-header-system').click();
  if ((await hud()).activeTab !== 'grid') throw new Error('#btn-header-system did not return to grid');
  log('console-tabs verified');

  for (const mode of ['2d', 'optA', 'optB']) {
    await page.locator(`#hud-render-bar [data-render-mode="${mode}"]`).click();
    await page.waitForTimeout(200);
    if ((await renderMode()) !== mode) throw new Error(`render mode did not switch to ${mode}`);
  }
  const wantCam = flags.cdnThree ? 'Three.js r170' : 'WebGL2 3D';
  let camText = '';
  const pollStart = Date.now();
  while (Date.now() - pollStart < 15000) {
    camText = await txt('#gl-cam-mode');
    if (camText.includes(wantCam)) break;
    await page.waitForTimeout(250);
  }
  if (!camText.includes(wantCam)) throw new Error(`#gl-cam-mode never showed "${wantCam}", last: "${camText}"`);
  await shot('render-optB');

  await saveNow();
  await page.reload();
  await page.locator('#hud-money').waitFor({ state: 'visible' });
  await page.waitForTimeout(300);
  if ((await renderMode()) !== 'optB') throw new Error(`render mode optB did not persist after reload: ${await renderMode()}`);
  log('views-and-renderers verified', { camText, cdnThree: Boolean(flags.cdnThree) });

  await page.locator('#hud-render-bar [data-render-mode="2d"]').click();
  await page.waitForTimeout(150);

  if ((await hud()).activeTab !== 'grid') await page.locator('.tab-btn[data-tab="grid"]').click();
  await page.locator('#crank-btn').focus();
  await page.keyboard.press('w');
  await page.waitForTimeout(150);
  if (!(await hud()).bodyClass.includes('watch-mode') || (await page.locator('#console').isVisible())) {
    throw new Error('W shortcut did not enter watch-mode and hide #console');
  }
  await shot('watch-mode');
  await page.keyboard.press('w');
  await page.waitForTimeout(150);
  if ((await hud()).bodyClass.includes('watch-mode') || !(await page.locator('#console').isVisible())) {
    throw new Error('second W shortcut did not exit watch-mode');
  }

  await page.keyboard.press('v');
  await page.waitForTimeout(150);
  if ((await renderMode()) !== 'optA') throw new Error(`V shortcut expected optA, got ${await renderMode()}`);
  await page.keyboard.press('v');
  await page.keyboard.press('v');
  await page.waitForTimeout(150);

  await page.locator('.tab-btn[data-tab="system"]').click();
  await page.locator('#save-code-box').focus();
  await page.keyboard.type('w');
  if ((await hud()).bodyClass.includes('watch-mode')) throw new Error('typing "w" inside #save-code-box toggled watch-mode');
  await page.locator('#save-code-box').fill('');
  log('shortcuts and watch-mode verified');

  await page.locator('[data-ui-theme="obsidian"]').click();
  await page.waitForTimeout(200);
  if ((await theme()) !== 'obsidian') throw new Error(`theme did not become obsidian: ${await theme()}`);
  await page.locator('#opt-reduced-motion').check();
  await page.locator('[data-tel-mode="grid"]').click();
  if (!(await page.locator('[data-tel-mode="grid"]').evaluate((el) => el.classList.contains('active')))) {
    throw new Error('[data-tel-mode="grid"] did not become active');
  }
  const statCount = await page.locator('#stats-grid .stat-box').count();
  if (statCount < 9) throw new Error(`expected >= 9 stat boxes, got ${statCount}`);
  await saveNow();
  await page.reload();
  await page.locator('#hud-money').waitFor({ state: 'visible' });
  await page.waitForTimeout(300);
  if ((await theme()) !== 'obsidian') throw new Error(`obsidian theme lost on reload: ${await theme()}`);
  await page.locator('.tab-btn[data-tab="system"]').click();
  if (!(await page.locator('#opt-reduced-motion').isChecked()) || !(await readSave())?.reducedMotionUser) {
    throw new Error('reduced motion setting did not persist on reload');
  }
  await shot('settings-obsidian');
  log('system-settings verified', { statCount });

  const chalBtn = page.locator('#challenge-card-chal_eclipse [data-role="btn"]');
  await chalBtn.click();
  const armText = await txt('#challenge-card-chal_eclipse [data-role="btn"]');
  if (!/Reset World\?/.test(armText)) throw new Error(`challenge arm text unexpected: "${armText}"`);
  await chalBtn.click();
  await page.waitForTimeout(300);
  if (!(await page.locator('#hud-challenge-pill').isVisible())) throw new Error('#hud-challenge-pill not visible after starting challenge');
  if ((await readSave())?.activeChallenge !== 'chal_eclipse') throw new Error('activeChallenge not recorded in save');

  await page.locator('#hud-challenge-pill').click();
  await page.waitForTimeout(150);
  await chalBtn.click();
  const abortArm = await txt('#challenge-card-chal_eclipse [data-role="btn"]');
  if (!/Confirm Abort\?/.test(abortArm)) throw new Error(`challenge abort arm text unexpected: "${abortArm}"`);
  await chalBtn.click();
  await page.waitForTimeout(300);
  if (await page.locator('#hud-challenge-pill').isVisible()) throw new Error('#hud-challenge-pill still visible after abort');
  if ((await readSave())?.activeChallenge) throw new Error('activeChallenge still set after abort');
  log('system-challenges verified');

  log('precondition cheat: preset_village');
  await page.locator('#btn-cheat-toggle').click();
  await page.locator('[data-cheat="preset_village"]').click();
  await page.locator('#cheat-close-btn').click();
  await page.waitForTimeout(500);
  await saveNow();

  const url = page.url();
  await page.close();
  await context.clock.install({ time: Date.now() + 2 * 3600 * 1000 });
  const p2 = await context.newPage();
  p2.on('pageerror', (e) => errors.push(`p2 pageerror: ${e.message}`));
  p2.on('console', (m) => { if (m.type() === 'error') errors.push(`p2 console.error: ${m.text()}`); });
  try {
    await p2.goto(url);
    await p2.locator('#offline-modal.open').waitFor({ state: 'visible', timeout: 15000 });
    const offTime = await txt('#offline-time-text', p2);
    const offRate = await txt('#offline-rate-val', p2);
    const offMoney = await txt('#offline-money-val', p2);
    log('offline modal', { offTime, offRate, offMoney });
    if (!/2h/.test(offTime)) throw new Error(`#offline-time-text missing 2h: "${offTime}"`);
    if (!/25%/.test(offRate)) throw new Error(`#offline-rate-val missing 25%: "${offRate}"`);
    if (!offMoney || /\+?\$0(?:\.00)?$/.test(offMoney)) throw new Error(`#offline-money-val not positive: "${offMoney}"`);
    await p2.screenshot({ path: join(out, 'offline-modal.png') });
    await p2.locator('#offline-close-btn').click();
    await p2.waitForTimeout(200);
    if ((await p2.locator('#offline-modal.open').count()) > 0) throw new Error('#offline-modal did not close');
    save('summary.json', { camText, cdnThree: Boolean(flags.cdnThree), statCount, offTime, offRate, offMoney });
  } finally {
    await p2.close();
  }
  log('views-and-shell verified');
}
