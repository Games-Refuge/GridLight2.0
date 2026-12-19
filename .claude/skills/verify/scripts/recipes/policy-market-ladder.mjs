export default async function ({ page, advance, hud, readSave, shot, save, log, flags = {} }) {
  if (!flags.fastClock) throw new Error('policy-market-ladder requires --fast-clock');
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

  await page.locator('#tut-skip-btn').click();
  await advance(0.2);
  await page.locator('.tab-btn[data-tab="policy"]').click();
  if (!(await page.locator('#gov-locked-box').isVisible()) || (await page.locator('#gov-active-wrap').isVisible())) {
    throw new Error('Policy tab should be locked on fresh save');
  }
  await page.locator('.tab-btn[data-tab="market"]').click();
  if (!(await page.locator('#market-locked-box').isVisible()) || (await page.locator('#market-active-wrap').isVisible())) {
    throw new Error('Market tab should be locked on fresh save');
  }
  await shot('policy-market-locked');

  await applyCheat('preset_village');
  await page.locator('.tab-btn[data-tab="policy"]').click();
  if (!(await page.locator('#gov-active-wrap').isVisible())) throw new Error('Policy tab did not unlock after preset_village');

  await page.locator('[data-regime="market"]').click();
  await advance(0.2);
  if (!(await page.locator('[data-regime="market"]').evaluate((el) => el.classList.contains('active')))) {
    throw new Error('[data-regime="market"] did not become active');
  }

  const slotsBefore = await txt('#gov-slots-pill');
  const firstPolicyBtn = page.locator('[id^="policy-card-"] .policy-btn:not(:disabled)').first();
  const actCardId = await firstPolicyBtn.locator('..').evaluate((el) => el.closest('[id^="policy-card-"]')?.id || '');
  const actId = actCardId.replace('policy-card-', '');
  if (!actId) throw new Error('no enabled policy act found');
  await firstPolicyBtn.click();
  await advance(0.2);
  const slotsAfterEnact = await txt('#gov-slots-pill');
  if (!/^1\s*\//.test(slotsAfterEnact)) throw new Error(`policy slot did not increment: "${slotsBefore}" -> "${slotsAfterEnact}"`);

  await page.locator('#btn-decree-bonds').click();
  await advance(0.2);
  await saveNow();
  const polSave = await readSave();
  if (polSave?.govRegime !== 'market') throw new Error(`expected govRegime "market", got ${polSave?.govRegime}`);
  if (!polSave?.policies?.[actId]) throw new Error(`expected policies.${actId} true in save`);
  if (!(polSave?.govBondCd > 0)) throw new Error(`expected govBondCd > 0, got ${polSave?.govBondCd}`);
  await shot('policy-enacted');

  await advance(7, 2);
  await page.locator(`#policy-card-${actId} .policy-btn`).click();
  await advance(0.3, 0.1);
  const slotsAfterRepeal = await txt('#gov-slots-pill');
  if (!/^0\s*\//.test(slotsAfterRepeal)) throw new Error(`policy slot not freed after repeal: "${slotsAfterRepeal}"`);
  log('policy verified', { actId, slotsBefore, slotsAfterEnact, slotsAfterRepeal, govBondCd: polSave.govBondCd });

  await page.locator('.tab-btn[data-tab="market"]').click();
  if (!(await page.locator('#market-active-wrap').isVisible())) throw new Error('Market tab did not unlock after preset_village');
  await page.locator('#stock-card-VGLT [data-role="buy-btn"]').click();
  await advance(0.2);
  const holdText = await txt('#stock-card-VGLT [data-role="sell-btn"]');
  if (!/Hold/i.test(holdText)) throw new Error(`expected Hold lock on VGLT sell button, got "${holdText}"`);
  await shot('market-holding');
  await advance(13, 3);
  await page.locator('#btn-market-sell-all').click();
  await advance(0.3, 0.1);
  await saveNow();
  const mktSave = await readSave();
  if ((mktSave?.stockShares?.[0] || 0) !== 0) throw new Error(`expected 0 VGLT shares after Sell All, got ${JSON.stringify(mktSave?.stockShares)}`);
  log('market verified', { holdText, stockShares: mktSave.stockShares });

  await applyCheat('preset_ecumeno');
  await page.locator('.tab-btn[data-tab="ladder"]').click();
  await page.locator('#biome-card-archipelago').click();
  await advance(0.1);
  if (!(await page.locator('#biome-card-archipelago').evaluate((el) => el.classList.contains('selected')))) {
    throw new Error('#biome-card-archipelago did not become selected');
  }
  await page.locator('#prestige-btn').click();
  const armedText = await txt('#prestige-btn');
  if (!/^Confirm/.test(armedText)) throw new Error(`#prestige-btn did not arm: "${armedText}"`);
  await page.locator('#prestige-btn').click();
  await advance(1);
  await saveNow();
  const arkSave = await readSave();
  if (!(arkSave?.worldsSeeded >= 1) || !(arkSave?.earnedSeeds >= 1)) {
    throw new Error(`Ark launch did not record worldsSeeded/earnedSeeds: ${JSON.stringify({ w: arkSave?.worldsSeeded, s: arkSave?.earnedSeeds })}`);
  }
  await shot('after-ark');

  await page.locator('.tab-btn[data-tab="ladder"]').click();
  let perkId = 'perk_kit';
  const prefPerk = page.locator(`#perk-card-${perkId} .perk-btn`);
  if (!(await prefPerk.isEnabled())) {
    const anyPerk = page.locator('[id^="perk-card-"] .perk-btn:not(:disabled)').first();
    const cardId = await anyPerk.locator('..').evaluate((el) => el.closest('[id^="perk-card-"]')?.id || '');
    perkId = cardId.replace('perk-card-', '');
    if (!perkId) throw new Error('no enabled colony perk button found after Ark');
  }
  await page.locator(`#perk-card-${perkId} .perk-btn`).click();
  await advance(0.2);
  const perkText = await txt(`#perk-card-${perkId} .perk-btn`);
  if (!/Owned/.test(perkText)) throw new Error(`perk ${perkId} button did not turn Owned: "${perkText}"`);
  await saveNow();

  await page.reload();
  await page.locator('#hud-money').waitFor({ state: 'visible' });
  await advance(1);
  await dismissOffline();
  await page.locator('.tab-btn[data-tab="ladder"]').click();
  const perkAfterReload = await txt(`#perk-card-${perkId} .perk-btn`);
  const reloadSave = await readSave();
  const hasPerk = Array.isArray(reloadSave?.perks) ? reloadSave.perks.includes(perkId) : Boolean(reloadSave?.perks?.[perkId]);
  if (!/Owned/.test(perkAfterReload) || !hasPerk) {
    throw new Error(`perk ${perkId} did not persist across reload (btn="${perkAfterReload}", perks=${JSON.stringify(reloadSave?.perks)})`);
  }
  await shot('perk-persisted');
  save('summary.json', { actId, perkId, worldsSeeded: reloadSave.worldsSeeded, earnedSeeds: reloadSave.earnedSeeds });
  log('policy-market-ladder verified', { perkId, worldsSeeded: reloadSave.worldsSeeded });
}
