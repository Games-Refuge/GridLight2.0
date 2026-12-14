// Feature: crank-and-buy (see ../../features/crank-and-buy.md).
// Fresh save -> hold Crank Dynamo until $15 -> buy Bicycle Dynamo -> save -> reload -> still owned.
export default async function ({ page, shot, save, log, hud, readSave }) {
  const before = await hud();
  log('before', before);
  if (before.money !== '$0.00') throw new Error(`expected a fresh save at $0.00, got ${before.money}`);
  await shot('fresh');

  // Hold-to-crank: pointer down on the button and keep it down (auto-repeat), like a player holding it.
  const box = await page.locator('#crank-btn').boundingBox();
  await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2);
  await page.mouse.down();
  const t0 = Date.now();
  let money = 0;
  while (Date.now() - t0 < 60000) {
    await page.waitForTimeout(500);
    money = Number((await hud()).money.replace(/[$,]/g, ''));
    if (money >= 15) break;
  }
  await shot('holding-crank');
  await page.mouse.up();
  const afterCrank = await hud();
  log(`cranked to ${afterCrank.money} in ${((Date.now() - t0) / 1000).toFixed(1)} s`, afterCrank);
  if (money < 15) throw new Error(`crank never reached $15 (got ${afterCrank.money})`);

  const dynamo = page.locator('#plant-btn-dynamo');
  const ownedBefore = (await dynamo.locator('[data-role="owned"]').textContent()).trim();
  await dynamo.click();
  await page.waitForTimeout(300);
  const ownedAfter = (await dynamo.locator('[data-role="owned"]').textContent()).trim();
  const afterBuy = await hud();
  log(`dynamo owned: "${ownedBefore}" -> "${ownedAfter}"`, afterBuy);
  if (ownedAfter === ownedBefore) throw new Error('dynamo count did not change after click');
  await shot('bought-dynamo');

  // Persistence: the game autosaves every 5 s; use the user-facing Save Now in System to force it.
  await page.locator('.tab-btn[data-tab="system"]').click();
  await page.locator('#btn-save-now').click();
  await page.waitForTimeout(300);
  const saved = await readSave();
  log('stored save plants', saved?.plants, 'money', saved?.money);
  if (!saved || !(saved.plants?.[0] >= 1)) throw new Error('localStorage save does not record the dynamo');

  await page.reload();
  await page.locator('#crank-btn').waitFor({ state: 'visible' });
  await page.waitForTimeout(500);
  const ownedReload = (await page.locator('#plant-btn-dynamo [data-role="owned"]').textContent()).trim();
  const afterReload = await hud();
  log(`after reload dynamo owned: "${ownedReload}"`, afterReload);
  if (ownedReload !== ownedAfter && !/Active: [1-9]/.test(ownedReload)) throw new Error(`dynamo lost on reload: ${ownedReload}`);
  await shot('after-reload');
  save('summary.json', { before, afterCrank, ownedBefore, ownedAfter, afterBuy, savedPlants: saved.plants, ownedReload, afterReload });
}
