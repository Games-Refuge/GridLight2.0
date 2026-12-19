const parseNum = (s) => {
  const m = /(-?[\d.,]+)\s*([A-Za-z]*)/.exec(s || '');
  if (!m) return 0;
  const k = { '': 1, K: 1e3, M: 1e6, B: 1e9, T: 1e12, Qa: 1e15 }[m[2]] ?? 1;
  return Number(m[1].replace(/,/g, '')) * k;
};
const parsePrice = (s) => {
  const m = /\$([\d.,]+)\s*([A-Za-z]*)/.exec(s || '');
  if (!m) return 0;
  const k = { '': 1, K: 1e3, M: 1e6, B: 1e9, T: 1e12, Qa: 1e15 }[m[2]] ?? 1;
  return Number(m[1].replace(/,/g, '')) * k;
};
const parsePull = (s) => {
  const m = /(\d+(?:\.\d+)?)%/.exec(s || '');
  return m ? Number(m[1]) : 0;
};

const TARIFF_COOLDOWN_SEC = 2;

export default async function ({ page, advance, hud, readSave, shot, save, log, flags = {} }) {
  if (!flags.fastClock) throw new Error('planet-economy requires --fast-clock');
  const advanceWithUiRefresh = (sec) => advance(sec, 1);
  const txt = async (sel) => (await page.locator(sel).first().textContent()).trim().replace(/\s+/g, ' ');
  const saveNow = async () => {
    const active = (await hud()).activeTab;
    if (active !== 'system') await page.locator('#btn-header-system').click();
    await page.locator('#btn-save-now').click();
    await advance(0.2, 0.1);
    if (active && active !== 'system') await page.locator(`.tab-btn[data-tab="${active}"]`).click();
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

  const fresh = await hud();
  if (!fresh.tutorialShown || !/Step 1/.test(fresh.tutorialStep || '')) {
    throw new Error(`expected tutorial step 1 on fresh save, got ${JSON.stringify(fresh)}`);
  }
  for (const id of ['#battery-meter-group', '#main-telemetry-strip', '#elec-telemetry-strip']) {
    if (await page.locator(id).isVisible()) throw new Error(`${id} should be hidden on tutorial step 1`);
  }
  await shot('tutorial-step1');

  for (let i = 0; i < 60; i++) {
    await page.locator('#crank-btn').click();
    await advance(0.15);
    const h = await hud();
    if (parseNum(h.money) >= 15 && /Step 2/.test(h.tutorialStep || '')) break;
  }
  const step2 = await hud();
  if (!/Step 2/.test(step2.tutorialStep || '')) throw new Error(`tutorial did not reach Step 2: ${step2.tutorialStep} (money ${step2.money})`);
  if (await page.locator('#main-telemetry-strip').isVisible()) throw new Error('gauges revealed too early on step 2');

  await page.locator('#plant-btn-dynamo').click();
  await advance(0.2);
  const step3 = await hud();
  if (!/Step 3/.test(step3.tutorialStep || '')) throw new Error(`tutorial did not reach Step 3 after dynamo: ${step3.tutorialStep}`);
  for (const id of ['#battery-meter-group', '#main-telemetry-strip', '#elec-telemetry-strip']) {
    if (!(await page.locator(id).isVisible())) throw new Error(`${id} should be visible on tutorial step 3`);
  }
  await page.locator('#tut-skip-btn').click();
  await advance(0.2);
  if ((await hud()).tutorialShown) throw new Error('tutorial card still shown after Skip');
  await saveNow();
  const afterSkipSave = await readSave();
  if (!afterSkipSave?.tutorialDone) throw new Error('readSave().tutorialDone not true after skip + save');
  log('tutorial verified', { step2: step2.tutorialStep, step3: step3.tutorialStep });

  const basePrice = parsePrice(await txt('#tel-price'));
  const basePull = parsePull(await txt('#tel-demand-mod'));
  await page.locator('#btn-tariff-up').click();
  await advanceWithUiRefresh(TARIFF_COOLDOWN_SEC);
  const upPrice = parsePrice(await txt('#tel-price'));
  const upPull = parsePull(await txt('#tel-demand-mod'));
  if (!(upPrice > basePrice) || !(upPull < basePull)) {
    throw new Error(`tariff up failed: price ${basePrice} -> ${upPrice}, pull ${basePull}% -> ${upPull}%`);
  }
  await page.locator('#btn-tariff-down').click();
  await advanceWithUiRefresh(TARIFF_COOLDOWN_SEC);
  await page.locator('#btn-tariff-down').click();
  await advanceWithUiRefresh(TARIFF_COOLDOWN_SEC);
  const downPrice = parsePrice(await txt('#tel-price'));
  const downPull = parsePull(await txt('#tel-demand-mod'));
  if (!(downPrice < basePrice) || !(downPull > basePull)) {
    throw new Error(`tariff down failed: price ${basePrice} -> ${downPrice}, pull ${basePull}% -> ${downPull}%`);
  }
  await saveNow();
  const tariffSave = await readSave();
  if (tariffSave?.tariffStep !== -1) throw new Error(`expected tariffStep -1, got ${tariffSave?.tariffStep}`);
  log('tariff verified', { basePrice, upPrice, downPrice, basePull, upPull, downPull, tariffStep: tariffSave.tariffStep });

  await applyCheat('preset_village');
  if ((await hud()).activeTab !== 'grid') await page.locator('.tab-btn[data-tab="grid"]').click();
  const tuningBody = page.locator('#tuning-panel-body');
  if (!(await tuningBody.isVisible())) await page.locator('#btn-toggle-tuning').click();
  await page.locator('#btn-toggle-tuning').click();
  if (await tuningBody.isVisible()) throw new Error('#tuning-panel-body did not collapse');
  await page.locator('#btn-toggle-tuning').click();
  if (!(await tuningBody.isVisible())) throw new Error('#tuning-panel-body did not reopen');

  await page.locator('[data-volt="over"]').click();
  await advance(0.2);
  await page.locator('[data-bat="arb"]').click();
  await advance(0.2);
  await page.locator('#lab-slider').fill('50');
  await advance(0.2);
  const labSub = await txt('#tune-lab-sub');
  if (!/50%/.test(labSub)) throw new Error(`#tune-lab-sub did not reflect 50%: "${labSub}"`);

  const rdBody = page.locator('#rd-tree-body');
  if (!(await rdBody.isVisible())) await page.locator('#btn-toggle-rd').click();
  let rdId = 'rd_phys_1';
  const prefNode = page.locator(`#rd-node-${rdId}`);
  if (!(await prefNode.isEnabled())) {
    const firstEnabled = page.locator('#rd-tree-body button[id^="rd-node-"]:not(:disabled)').first();
    const idAttr = await firstEnabled.getAttribute('id');
    if (!idAttr) throw new Error('no enabled R&D node found after preset_village');
    rdId = idAttr.replace('rd-node-', '');
  }
  await page.locator(`#rd-node-${rdId}`).click();
  await advance(0.2);
  const rdCost = await txt(`#rd-node-${rdId} [data-role="cost"]`);
  if (!/Owned/.test(rdCost)) throw new Error(`R&D node ${rdId} did not become Owned: "${rdCost}"`);
  await shot('tuning-and-rd');

  await saveNow();
  const tuningSave = await readSave();
  if (tuningSave?.voltageMode !== 'over' || tuningSave?.batteryMode !== 'arb' || tuningSave?.labSplit !== 50 || !tuningSave?.techTree?.[rdId]) {
    throw new Error(`tuning/R&D missing in save: ${JSON.stringify({ v: tuningSave?.voltageMode, b: tuningSave?.batteryMode, l: tuningSave?.labSplit, t: tuningSave?.techTree })}`);
  }
  await page.reload();
  await page.locator('#hud-money').waitFor({ state: 'visible' });
  await advance(1);
  await dismissOffline();
  const afterReloadSave = await readSave();
  if (afterReloadSave?.voltageMode !== 'over' || !afterReloadSave?.techTree?.[rdId]) {
    throw new Error('tuning/R&D lost after reload');
  }
  if (!(await page.locator('[data-volt="over"]').evaluate((el) => el.classList.contains('active')))) {
    throw new Error('[data-volt="over"] not active in UI after reload');
  }
  log('tuning and R&D persisted', { rdId, voltageMode: afterReloadSave.voltageMode, batteryMode: afterReloadSave.batteryMode });

  await applyCheat('preset_megacity');
  if ((await hud()).activeTab !== 'grid') await page.locator('.tab-btn[data-tab="grid"]').click();
  await saveNow();
  const contractsBefore = (await readSave())?.contractsDone || 0;
  const contractBtn = page.locator('#contract-action-btn');
  if (await contractBtn.isDisabled()) throw new Error('contract action button disabled after preset_megacity');
  await contractBtn.click();
  await advance(1);
  const contractTag = await txt('#contract-status-tag');
  if (!/Active/.test(contractTag)) throw new Error(`contract did not start: "${contractTag}"`);
  await shot('contract-active');
  for (let t = 0; t < 60; t += 5) {
    await advance(5);
    if (!/Active/.test(await txt('#contract-status-tag'))) break;
  }
  await saveNow();
  const contractsAfter = (await readSave())?.contractsDone || 0;
  if (!(contractsAfter > contractsBefore)) {
    throw new Error(`contractsDone did not increment (${contractsBefore} -> ${contractsAfter}, tag="${await txt('#contract-status-tag')}")`);
  }
  log('contract completed', { contractsBefore, contractsAfter });

  await applyCheat('fill_bat');
  await applyCheat('spawn_crisis');
  if (!(await page.locator('#hud-crisis-pill').isVisible())) throw new Error('#hud-crisis-pill not visible after spawn_crisis');
  const crisesBefore = (await readSave())?.crisesResolved || 0;
  await shot('crisis-pending');
  await page.locator('#crisis-btn-a').click();
  await advance(0.5);
  const crisisTag = await txt('#crisis-status-tag');
  if (!/Active/.test(crisisTag)) throw new Error(`crisis option A did not activate: "${crisisTag}"`);
  await advance(35);
  await saveNow();
  const crisesAfter = (await readSave())?.crisesResolved || 0;
  if (!(crisesAfter > crisesBefore)) throw new Error(`crisesResolved did not increment (${crisesBefore} -> ${crisesAfter})`);
  await shot('planet-economy-done');
  save('summary.json', { rdId, tariffStep: tariffSave.tariffStep, contractsBefore, contractsAfter, crisesBefore, crisesAfter });
  log('planet-economy verified', { crisesBefore, crisesAfter });
}
