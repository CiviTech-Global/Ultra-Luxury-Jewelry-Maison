import { bagButton, expect, fillAddress, test } from './helpers';

const dialog = (page: import('@playwright/test').Page) => page.getByRole('dialog', { name: 'Your bag' });
test('a guest finds a band, has it engraved, sends it as a gift and pays by transfer', async ({ page }) => {
  await page.goto('/jewelry/wedding-bands/'); await page.getByRole('link', { name: 'Serment band', exact: true }).click(); await expect(page.getByRole('heading', { level: 1 })).toHaveText('Serment band');
  const buy = page.locator('.buy'); await buy.getByRole('radio', { name: 'Rose gold' }).check(); await expect(page).toHaveURL(/metal=rose/); await buy.getByRole('button', { name: 'Add to bag' }).click(); await expect(buy.getByText('Choose a size first')).toBeVisible();
  await buy.getByRole('radio', { name: 'Size 54' }).check(); await buy.getByLabel('Engraving inside (optional)').fill('For always'); await buy.getByRole('button', { name: 'Add to bag' }).click();
  await expect(dialog(page)).toContainText('Rose gold, size 54'); await expect(dialog(page)).toContainText('Engraved “For always”'); await dialog(page).getByRole('button', { name: 'One more' }).click(); await expect(dialog(page).locator('.tot')).toContainText('€2,900');
  await dialog(page).getByRole('link', { name: 'Check out' }).click(); await page.getByRole('button', { name: /^Place order/ }).click(); await expect(page.locator('.err').first()).toBeVisible();     // nothing filled in yet
  await page.getByLabel('Email').fill('guest@example.com'); await fillAddress(page); await page.getByRole('checkbox', { name: 'Wrap it as a gift' }).check(); await page.getByLabel('What should the card say? (optional)').fill('With love'); await page.getByRole('radio', { name: /Priority courier/ }).check();
  await expect(page.locator('aside')).toContainText('Import duty and tax for United Kingdom'); await page.getByRole('button', { name: 'Place order, €2,960' }).click();
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Thank you, your order is in'); const main = page.locator('main'); await expect(main).toContainText('IBAN XX00'); await expect(main).toContainText('With love'); await expect(main).toContainText('engraved “For always”'); await expect(main).toContainText('Not paid yet'); await expect(bagButton(page)).toHaveAccessibleName('Bag');
});
test('high jewelry leads to an appointment and never to the bag', async ({ page }) => {
  await page.goto('/piece/nuit-ring/'); await expect(page.locator('.buy')).toContainText('Price on request'); await expect(page.getByRole('button', { name: 'Add to bag' })).toHaveCount(0);
  await page.getByRole('link', { name: 'Ask to see it in person' }).click(); const ask = page.locator('#ask'); await expect(ask).toContainText('About the Nuit ring'); await ask.getByRole('button', { name: 'Ask for an appointment' }).click(); await expect(ask.locator('.err').first()).toBeVisible();
  await ask.getByLabel('Tell us about it').fill('I would like to see it on.'); await ask.getByLabel('Your name').fill('Ines'); await ask.getByLabel('Email').fill('ines@example.com'); await ask.getByLabel('A day that suits you').fill(new Date(Date.now() + 12 * 864e5).toISOString().slice(0, 10));
  await ask.getByLabel('Pictures (optional)').setInputFiles({ name: 'hand.png', mimeType: 'image/png', buffer: Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==', 'base64') });
  await ask.getByRole('button', { name: 'Ask for an appointment' }).click(); await expect(ask).toContainText('We have your enquiry'); await ask.getByRole('link', { name: 'Follow your enquiry' }).click();
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('A piece from the collection'); await expect(page.getByAltText('Your picture 1')).toBeVisible(); await page.getByLabel('Add something').fill('My size is 53.'); await page.getByRole('button', { name: 'Send' }).click(); await expect(page.locator('.talk li')).toHaveCount(2);
});
test('a ring is designed, compared and sent', async ({ page }) => {
  test.slow(); await page.goto('/atelier/'); for (const n of ['Surround', 'Cushion', 'Sapphire', 'Yellow gold', '3 ct']) await page.getByRole('radio', { name: n, exact: true }).check();
  await expect(page).toHaveURL(/setting=halo&cut=cushion&gem=sapphire&metal=yellow&carat=3/); await page.getByLabel('Engraving (optional)').fill('Oui'); const said = 'Surround ring, 3 ct cushion sapphire, yellow gold, size 52, engraved “Oui”'; await expect(page.locator('.picks .note')).toHaveText(`${said}.`); await expect(page.locator('.picks')).toContainText(/\d+ stones in all/);
  await page.getByRole('button', { name: 'Keep to compare' }).click(); await page.getByRole('radio', { name: 'Ruby' }).check(); await page.getByRole('button', { name: 'Keep to compare' }).click(); await expect(page.locator('.kept li')).toHaveCount(2); await page.reload(); await expect(page.locator('.kept li')).toHaveCount(2);
  await page.getByRole('button', { name: `Open: ${said}` }).click(); await page.getByRole('button', { name: 'Send us this ring' }).click(); await expect(page.locator('#ask .note').first()).toContainText(said); await expect(page.getByLabel('What is it about?')).toHaveValue('engagement');
});
test('search forgives a slip, and suggests as you type', async ({ page }) => {
  await page.goto('/jewelry/'); await page.getByRole('button', { name: 'Search' }).click(); const box = page.getByRole('combobox', { name: 'Search the jewelry' }); await box.fill('saphire ring'); await expect(page.getByRole('dialog', { name: 'Search' }).getByRole('option').first()).toContainText('ring');
  await box.press('ArrowDown'); await box.press('Enter'); await expect(page).toHaveURL(/\/piece\//); await page.getByRole('button', { name: 'Search' }).click(); await box.fill('zzzz'); await expect(page.getByText('Nothing matches “zzzz”')).toBeVisible();
});
test('filters narrow the list and survive a reload', async ({ page }) => {
  await page.goto('/jewelry/'); await expect(page.locator('.piece')).toHaveCount(28); await page.getByRole('button', { name: /^Filter/ }).click(); const f = page.getByRole('dialog', { name: 'Filter' }); await f.getByRole('button', { name: 'Emerald' }).click(); await f.getByRole('button', { name: 'Platinum' }).click(); await f.getByRole('button', { name: /^Show/ }).click();
  await expect(page.locator('.piece')).toHaveCount(2); await page.reload(); await expect(page.locator('.piece')).toHaveCount(2); await page.getByRole('button', { name: 'Remove filter: Emerald' }).click(); await expect(page).toHaveURL(/\?metal=platinum$/);
});
test('pieces can be saved and compared', async ({ page }) => {
  for (const id of ['point-studs', 'orbe-hoops']) { await page.goto(`/piece/${id}/`); await page.locator('.buy').getByRole('button', { name: 'Compare' }).click(); await page.locator('.buy').getByRole('button', { name: 'Save' }).click(); }
  await page.getByRole('link', { name: 'Compare', exact: true }).click(); await expect(page.locator('.versus tbody')).toContainText('Number of stones'); await expect(page.locator('.versus thead th')).toHaveCount(3); await page.goto('/wishlist/'); await expect(page.locator('.piece')).toHaveCount(2);
});
test('a piece can be enlarged and turned', async ({ page }) => {
  test.slow(); await page.goto('/piece/elan-solitaire/'); await page.getByRole('button', { name: 'Enlarge: Élan solitaire, close up' }).click(); const near = page.getByRole('dialog', { name: 'Élan solitaire, close up' }); await near.getByRole('button', { name: 'Zoom in' }).click(); await expect(near.getByRole('button', { name: 'Zoom out' })).toBeVisible(); await page.keyboard.press('Escape');
  await page.getByRole('button', { name: 'Turn it in 3D' }).click(); const c = page.getByRole('img', { name: /Élan solitaire in 3D/ }); await expect(c).toBeVisible(); await expect(page.getByText('Drag to turn')).toBeVisible({ timeout: 25_000 }); await c.focus(); await page.keyboard.press('ArrowLeft'); await page.keyboard.press('+');
});
