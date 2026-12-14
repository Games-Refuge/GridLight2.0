// Feature: save-and-transfer (see ../../features/save-and-transfer.md).
// Fresh save -> crank $15, buy a dynamo, pick the Cobalt theme -> Save Now -> Export
// -> bad import rejected -> wipe arm times out -> Wipe (two clicks) -> Import the code -> reload.
// Markers that prove the round trip: dynamo count (plants[0]) and uiTheme 'cobalt' (a wipe resets it to 'classic').
const toastText = (page) => page.locator('#event-toast').textContent().then((t) => t.trim());
const owned = (page) => page.locator('#plant-btn-dynamo [data-role="owned"]').textContent().then((t) => t.trim());

export default async function ({ page, shot, save, log, hud, readSave }) {
  const fresh = await hud();
  if (fresh.money !== '$0.00') throw new Error(`expected a fresh save at $0.00, got ${fresh.money}`);

  // 1. Make progress the player's way: hold the crank to $15, buy one dynamo.
  const box = await page.locator('#crank-btn').boundingBox();
  await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2);
  await page.mouse.down();
  for (let t = 0; t < 60 && Number((await hud()).money.replace(/[$,]/g, '')) < 15; t++) await page.waitForTimeout(500);
  await page.mouse.up();
  await page.locator('#plant-btn-dynamo').click();
  await page.waitForTimeout(300);
  const ownedBefore = await owned(page);
  if (!/Active: [1-9]/.test(ownedBefore)) throw new Error(`dynamo not bought: ${ownedBefore}`);

  // 2. Settings change that lives in the save: theme -> Cobalt.
  await page.locator('.tab-btn[data-tab="system"]').click();
  await page.locator('[data-ui-theme="cobalt"]').click();
  if ((await page.evaluate(() => document.body.dataset.theme)) !== 'cobalt') throw new Error('body[data-theme] did not become cobalt');

  // 3. Save Now: indicator flashes "Saved ✓", toast confirms, storage holds the dynamo and theme.
  await page.locator('#btn-save-now').click();
  const indicator = (await page.locator('#autosave-indicator').textContent()).trim();
  const saveToast = await toastText(page);
  log('save now', { indicator, saveToast });
  if (indicator !== 'Saved ✓') throw new Error(`#autosave-indicator after Save Now: "${indicator}"`);
  if (saveToast !== 'Game saved to browser storage.') throw new Error(`Save Now toast: "${saveToast}"`);
  const savedBefore = await readSave();
  if (!(savedBefore.plants[0] >= 1) || savedBefore.uiTheme !== 'cobalt') throw new Error(`stored save wrong: plants[0]=${savedBefore.plants[0]} uiTheme=${savedBefore.uiTheme}`);
  const before = await hud();
  log('before export', before);
  await shot('progress-saved');

  // 4. Export: a GLS2.<base64>.<sig> code lands in the textarea; its payload carries the same state.
  await page.locator('#btn-export-save').click();
  await page.waitForTimeout(200);
  const code = await page.locator('#save-code-box').inputValue();
  const exportToast = await toastText(page);
  const parts = code.split('.');
  if (parts[0] !== 'GLS2' || parts.length !== 3) throw new Error(`export code shape wrong: ${code.slice(0, 40)}`);
  const exported = JSON.parse(Buffer.from(parts[1], 'base64').toString('utf8'));
  if (exported.plants[0] !== savedBefore.plants[0] || exported.uiTheme !== 'cobalt') throw new Error('exported payload does not match the save');
  if (!['Save code exported & copied to clipboard.', 'Save code generated — copy it from the box.'].includes(exportToast)) throw new Error(`export toast: "${exportToast}"`);
  log('export', { length: code.length, exportToast });
  save('export.txt', code);
  await shot('exported');

  // 5. A bad code is rejected and changes nothing.
  await page.locator('#save-code-box').fill('GLS2.bad.sig');
  await page.locator('#btn-import-save').click();
  const badToast = await toastText(page);
  if (badToast !== 'Invalid save code.') throw new Error(`bad import toast: "${badToast}"`);
  if ((await owned(page)) !== ownedBefore) throw new Error('bad import changed the dynamo count');
  // A tampered payload with a reused signature is rejected too.
  const tampered = { ...exported, money: 1e9 };
  await page.locator('#save-code-box').fill(`GLS2.${Buffer.from(JSON.stringify(tampered)).toString('base64')}.${parts[2]}`);
  await page.locator('#btn-import-save').click();
  if ((await toastText(page)) !== 'Invalid save code.') throw new Error('tampered save code was not rejected');
  log('bad and tampered imports rejected');

  // 6. Wipe arming: one click arms "Confirm Wipe?", which reverts after 4 s without wiping.
  const wipe = page.locator('#btn-wipe-save');
  await wipe.click();
  if ((await wipe.textContent()).trim() !== 'Confirm Wipe?') throw new Error('first wipe click did not arm');
  await page.waitForTimeout(4400);
  if ((await wipe.textContent()).trim() !== 'Wipe Save') throw new Error('wipe arm did not time out');
  if ((await owned(page)) !== ownedBefore) throw new Error('a single wipe click wiped the save');

  // 7. Wipe for real: two clicks within 4 s.
  await wipe.click();
  await wipe.click();
  await page.waitForTimeout(300);
  const wiped = await hud();
  const wipeToast = await toastText(page);
  const savedWiped = await readSave();
  log('after wipe', wiped, { wipeToast, plants: savedWiped.plants.slice(0, 3), uiTheme: savedWiped.uiTheme });
  if (wiped.money !== '$0.00' || !wiped.tutorialShown) throw new Error('wipe did not return to a fresh hamlet');
  if (wipeToast !== 'Save wiped. Welcome back to the dark hamlet.') throw new Error(`wipe toast: "${wipeToast}"`);
  if (savedWiped.plants.some((n) => n !== 0) || savedWiped.uiTheme !== 'classic') throw new Error('stored save not wiped');
  if ((await owned(page)) !== 'Active: 0') throw new Error('dynamo card still shows units after wipe');
  await shot('wiped');

  // 8. Import the exported code: state comes back, including the theme.
  await page.locator('#save-code-box').fill(code);
  await page.locator('#btn-import-save').click();
  await page.waitForTimeout(300);
  const importToast = await toastText(page);
  const imported = await hud();
  const savedImported = await readSave();
  const themeImported = await page.evaluate(() => document.body.dataset.theme);
  log('after import', imported, { importToast, themeImported, plants: savedImported.plants.slice(0, 3) });
  if (importToast !== 'Save imported successfully!') throw new Error(`import toast: "${importToast}"`);
  if ((await owned(page)) !== ownedBefore) throw new Error(`import did not restore the dynamo: ${await owned(page)}`);
  if (savedImported.plants[0] !== savedBefore.plants[0] || savedImported.uiTheme !== 'cobalt') throw new Error('stored save after import does not match the export');
  if (themeImported !== 'cobalt') throw new Error(`theme after import: ${themeImported}`);
  if (imported.tutorialShown !== before.tutorialShown) throw new Error('tutorial visibility differs from before the wipe');
  await shot('imported');

  // 9. Reload: the imported state is what the browser kept. No offline modal for a sub-10 s gap.
  await page.reload();
  await page.locator('#crank-btn').waitFor({ state: 'visible' });
  await page.waitForTimeout(500);
  const reloaded = await hud();
  const ownedReload = await owned(page);
  const themeReload = await page.evaluate(() => document.body.dataset.theme);
  const offlineOpen = await page.locator('#offline-modal').evaluate((el) => el.classList.contains('open'));
  log('after reload', reloaded, { ownedReload, themeReload, offlineOpen });
  if (ownedReload !== ownedBefore || themeReload !== 'cobalt') throw new Error('imported state lost on reload');
  if (offlineOpen) throw new Error('offline modal opened after a short reload');
  await shot('after-reload');
  save('summary.json', { before, exportLength: code.length, exportToast, wiped, imported, reloaded, ownedBefore, ownedReload, themeReload });
}
