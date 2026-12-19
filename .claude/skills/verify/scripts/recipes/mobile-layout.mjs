const parseMoney = (s) => {
  const m = /\$([\d.,]+)/.exec(s || '');
  return m ? Number(m[1].replace(/,/g, '')) : 0;
};

export default async function ({ page, hud, shot, save, log }) {
  const mobSplit = async () => page.evaluate(() => document.body.dataset.mobSplit);
  const gaugesPressed = async () => page.locator('#btn-mob-gauges').getAttribute('aria-pressed');
  const heights = async () => ({
    scene: Math.round((await page.locator('#scene-pane').boundingBox()).height),
    console: Math.round((await page.locator('#console').boundingBox()).height),
  });

  await page.locator('#tut-skip-btn').click();
  await page.waitForTimeout(200);

  if (!(await page.locator('#mobile-view-bar').isVisible())) throw new Error('#mobile-view-bar not visible on mobile viewport');
  if ((await mobSplit()) !== 'split') throw new Error(`expected initial data-mob-split="split", got "${await mobSplit()}"`);
  if ((await gaugesPressed()) !== 'false') throw new Error(`expected #btn-mob-gauges aria-pressed="false", got "${await gaugesPressed()}"`);
  const splitH = await heights();
  await shot('mobile-split');

  await page.locator('[data-mob-split="map"]').click();
  await page.waitForTimeout(200);
  const mapH = await heights();
  if ((await mobSplit()) !== 'map' || !(mapH.scene > splitH.scene) || (await gaugesPressed()) !== 'true') {
    throw new Error(`map split failed: split=${await mobSplit()}, h=${JSON.stringify(mapH)} vs ${JSON.stringify(splitH)}, pressed=${await gaugesPressed()}`);
  }

  await page.locator('[data-mob-split="console"]').click();
  await page.waitForTimeout(200);
  const consoleH = await heights();
  if ((await mobSplit()) !== 'console' || !(consoleH.console > splitH.console) || (await gaugesPressed()) !== 'false') {
    throw new Error(`console split failed: split=${await mobSplit()}, h=${JSON.stringify(consoleH)} vs ${JSON.stringify(splitH)}, pressed=${await gaugesPressed()}`);
  }

  await page.locator('[data-mob-split="split"]').click();
  await page.waitForTimeout(200);
  await page.locator('#btn-mob-gauges').click();
  if ((await gaugesPressed()) !== 'true') throw new Error('manual collapse did not set aria-pressed="true"');
  await page.locator('#btn-mob-gauges').click();
  if ((await gaugesPressed()) !== 'false') throw new Error('manual expand did not set aria-pressed="false"');

  await page.locator('.tab-btn[data-tab="system"]').click();
  await page.waitForTimeout(200);
  if ((await gaugesPressed()) !== 'true') throw new Error('System tab did not auto-collapse gauges');
  await page.locator('.tab-btn[data-tab="grid"]').click();
  await page.waitForTimeout(200);
  if ((await gaugesPressed()) !== 'false') throw new Error('Dispatch tab did not re-expand gauges');

  await page.locator('#dispatch-log').tap();
  await page.waitForTimeout(150);
  if (!(await page.locator('#dispatch-log').evaluate((el) => el.classList.contains('mob-expanded')))) {
    throw new Error('#dispatch-log did not gain .mob-expanded on tap');
  }

  await page.locator('#crank-btn').tap();
  await page.waitForTimeout(200);
  const afterTap = await hud();
  if (!(parseMoney(afterTap.money) > 0)) throw new Error(`crank tap did not raise money above $0.00: ${afterTap.money}`);
  await shot('mobile-cranked');

  const triggerTabGaugeSync = async () => {
    await page.locator('.tab-btn[data-tab="system"]').click();
    await page.locator('.tab-btn[data-tab="grid"]').click();
  };

  await page.setViewportSize({ width: 844, height: 390 });
  await page.waitForTimeout(200);
  if (await page.locator('.mob-split-group').isVisible()) throw new Error('.mob-split-group still visible in landscape 844x390');
  await triggerTabGaugeSync();
  await page.waitForTimeout(200);
  if ((await gaugesPressed()) !== 'true') throw new Error(`gauges not collapsed in landscape 844x390 (pressed=${await gaugesPressed()})`);
  await shot('mobile-landscape');

  save('summary.json', { splitH, mapH, consoleH, moneyAfterTap: afterTap.money });
  log('mobile-layout verified', { splitH, mapH, consoleH, moneyAfterTap: afterTap.money });
}
