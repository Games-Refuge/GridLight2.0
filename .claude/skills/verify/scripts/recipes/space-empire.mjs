const parseLv = (s) => {
  const m = /Lv\s*(\d+)/i.exec(s || '');
  return m ? Number(m[1]) : 0;
};

export default async function ({ page, advance, hud, readSave, shot, save, log, flags = {} }) {
  if (!flags.fastClock) throw new Error('space-empire requires --fast-clock');
  const txt = async (sel) => (await page.locator(sel).first().textContent()).trim().replace(/\s+/g, ' ');
  const saveNow = async () => {
    const active = (await hud()).activeTab;
    if (active !== 'system') await page.locator('#btn-header-system').click();
    await page.locator('#btn-save-now').click();
    await advance(0.2);
    if (active !== 'system') await page.locator('#btn-header-system').click();
  };
  const applyCheat = async (code) => {
    log(`precondition cheat: ${code}`);
    if (!(await page.locator('#cheat-panel.open').count())) await page.locator('#btn-cheat-toggle').click();
    await page.locator(`[data-cheat="${code}"]`).click();
    await page.locator('#cheat-close-btn').click();
    await advance(0.3);
  };
  const dismissOffline = async () => {
    if (await page.locator('#offline-modal.open').count()) {
      await page.locator('#offline-close-btn').click();
      await advance(0.1);
    }
  };

  await applyCheat('preset_space');
  await applyCheat('space_world');

  if (!(await hud()).bodyClass.includes('space-mode')) await page.locator('#btn-view-space').click();
  await page.locator('.tab-btn[data-tab="space-sector"]').click();
  await advance(0.2);

  await page.locator('[data-relay-pct="90"]').click();
  await advance(0.2);
  if (!(await page.locator('[data-relay-pct="90"]').evaluate((el) => el.classList.contains('active')))) {
    throw new Error('[data-relay-pct="90"] did not become active');
  }

  const lvBefore = parseLv(await txt('#station-card-st_relay [data-role="lv"]'));
  await page.locator('#station-card-st_relay [data-role="btn"]').click();
  await advance(0.2);
  const lvAfter = parseLv(await txt('#station-card-st_relay [data-role="lv"]'));
  if (!(lvAfter > lvBefore)) throw new Error(`st_relay level did not increment (${lvBefore} -> ${lvAfter})`);

  await page.locator('#btn-sector-doctrine-jump').click();
  await advance(0.2);
  if ((await hud()).activeTab !== 'policy' || !(await page.locator('#space-doctrine-section').isVisible())) {
    throw new Error('#btn-sector-doctrine-jump did not open Policy #space-doctrine-section');
  }
  await page.locator('[data-doctrine="doc_armada"]').click();
  await advance(0.2);
  if (!(await page.locator('[data-doctrine="doc_armada"]').evaluate((el) => el.classList.contains('active')))) {
    throw new Error('[data-doctrine="doc_armada"] did not become active');
  }
  await shot('space-doctrine');

  await saveNow();
  const sectorSave = await readSave();
  if (sectorSave?.space?.relaySwarmPct !== 90 || sectorSave?.space?.stations?.st_relay !== lvAfter || sectorSave?.space?.doctrine !== 'doc_armada') {
    throw new Error(`space sector save mismatch: ${JSON.stringify(sectorSave?.space && { relay: sectorSave.space.relaySwarmPct, st_relay: sectorSave.space.stations?.st_relay, doctrine: sectorSave.space.doctrine })}`);
  }
  log('space-sector verified', { lvBefore, lvAfter, doctrine: sectorSave.space.doctrine });

  if (!(await hud()).bodyClass.includes('space-mode')) await page.locator('#btn-view-space').click();
  await page.locator('.tab-btn[data-tab="space-planets"]').click();
  await advance(0.2);
  await page.locator('#colony-card-0 [data-col-trim="over"]').click();
  await advance(0.1);
  await page.locator('#colony-card-0 [data-col-rel="90"]').click();
  await advance(0.2);
  if (!(await page.locator('#colony-card-0 [data-col-trim="over"]').evaluate((el) => el.classList.contains('active')))) {
    throw new Error('colony 0 trim over not active');
  }
  if (!(await page.locator('#colony-card-0 [data-col-rel="90"]').evaluate((el) => el.classList.contains('active')))) {
    throw new Error('colony 0 relay 90 not active');
  }

  await page.locator('#colony-card-0 [data-role="zoom-btn"]').click();
  await advance(0.3);
  if (!(await hud()).bodyClass.includes('sister-inspect-mode') || !(await page.locator('#sister-gauges-wrap').isVisible())) {
    throw new Error('zooming into sister world did not enter sister-inspect-mode');
  }
  await shot('sister-inspect');

  await page.locator('#btn-sister-phase-tune').click();
  await advance(0.2);
  const tuneText = await txt('#btn-sister-phase-tune');
  if (!/Tuned/i.test(tuneText)) throw new Error(`#btn-sister-phase-tune did not show Tuned: "${tuneText}"`);

  await page.locator('#btn-sister-return-frontier').click();
  await advance(0.3);
  if ((await hud()).bodyClass.includes('sister-inspect-mode')) {
    throw new Error('sister-inspect-mode did not clear after returning to frontier');
  }
  log('space-colonies verified', { tuneText });

  await page.locator('#btn-view-space').click();
  await advance(0.2);
  await page.locator('.tab-btn[data-tab="space-swarm"]').click();
  await advance(0.2);
  const dronesBefore = await txt('#space-tel-drones');
  for (let i = 0; i < 3; i++) {
    const btn = page.locator('#btn-build-drones');
    if (await btn.isDisabled()) break;
    await btn.click();
    await advance(0.15);
  }
  const dronesAfter = await txt('#space-tel-drones');
  if (dronesAfter === dronesBefore) throw new Error(`drones did not change after build: "${dronesBefore}"`);

  const sectorsBefore = (await readSave())?.space?.sectorsWon || 0;
  await page.locator('#btn-swarm-engage').click();
  await advance(0.5);
  const engageNow = await txt('#btn-swarm-engage');
  const sectorsNow = (await readSave())?.space?.sectorsWon || 0;
  if (!/Retreat/i.test(engageNow) && !(sectorsNow > sectorsBefore)) {
    throw new Error(`swarm engage had no observable effect: btn="${engageNow}", sectors ${sectorsBefore} -> ${sectorsNow}`);
  }
  await shot('swarm-engaged');
  await advance(10);
  const engageAfter10s = await txt('#btn-swarm-engage');
  const swarmStatus = await txt('#swarm-status-lbl');
  log('swarm combat after 10s', { dronesBefore, dronesAfter, engageNow, engageAfter10s, swarmStatus });

  await saveNow();
  await page.reload();
  await page.locator('#hud-money').waitFor({ state: 'visible' });
  await advance(1);
  await dismissOffline();
  const reloadSave = await readSave();
  if (
    reloadSave?.space?.relaySwarmPct !== 90 ||
    reloadSave?.space?.stations?.st_relay !== lvAfter ||
    reloadSave?.space?.doctrine !== 'doc_armada'
  ) {
    throw new Error(`space progress lost after reload: ${JSON.stringify(reloadSave?.space && { relay: reloadSave.space.relaySwarmPct, st_relay: reloadSave.space.stations?.st_relay, doctrine: reloadSave.space.doctrine })}`);
  }
  if (!(await hud()).bodyClass.includes('space-mode')) {
    throw new Error('space-mode did not survive reload');
  }
  await shot('space-reloaded');
  save('summary.json', { lvBefore, lvAfter, dronesBefore, dronesAfter, engageAfter10s, doctrine: reloadSave.space.doctrine });
}
