import { bagButton, expect, test } from './helpers';
// The public copy has no server behind it. It must work under its sub-path and never pretend otherwise.
test('browsing works under the repository path', async ({ page }) => {
  await page.goto('./'); await page.getByRole('navigation', { name: 'Main' }).getByRole('link', { name: 'Jewelry' }).click(); await expect(page).toHaveURL(/\/Ultra-Luxury-Jewelry-Maison\/jewelry\//); await expect(page.locator('.piece')).toHaveCount(28);
  await page.getByRole('link', { name: 'Accent ring', exact: true }).click(); await expect(page.getByRole('heading', { level: 1 })).toHaveText('Accent ring'); await expect.poll(() => page.locator('.shots img').first().evaluate((i: HTMLImageElement) => i.naturalWidth)).toBeGreaterThan(0); await page.goto('./collections/meridien/'); await expect(page.locator('h1')).toHaveText('Méridien');
});
test('it offers no checkout, account, messages or stock claims', async ({ page }) => {
  await page.goto('./piece/accent-pendant/'); await expect(page.getByText(/in stock|one left|two left/i)).toHaveCount(0); await expect(page.locator('.buy')).toContainText('can’t take orders'); await expect(page.getByRole('link', { name: 'Sign in' })).toHaveCount(0); await page.locator('.buy').getByRole('button', { name: 'Add to bag' }).click(); const bag = page.getByRole('dialog', { name: 'Your bag' });
  await expect(bag).toContainText('can’t take orders'); await expect(bag.getByRole('link', { name: 'Check out' })).toHaveCount(0);
  for (const [path, words] of [['checkout', 'can’t take orders'], ['account', 'no accounts'], ['admin', 'nothing to manage'], ['order', 'no orders to follow'], ['enquiry', 'no enquiries to follow'], ['contact', 'messages can’t be sent'], ['bespoke', 'enquiries can’t be sent'], ['help', 'can’t take orders, payments or enquiries']]) { await page.goto(`./${path}/`); await expect(page.locator('main')).toContainText(words!); }
  await page.goto('./'); await bagButton(page).click(); await expect(bag).toContainText('Accent pendant');
});
test('the ring atelier works without a server', async ({ page }) => { await page.goto('./atelier/?cut=oval&gem=ruby'); await expect(page.getByRole('radio', { name: 'Ruby' })).toBeChecked(); await expect(page.getByText('Drag to turn')).toBeVisible({ timeout: 25_000 }); });
test.describe('missing pages', () => { test.use({ ignore: /404/ }); test('a wrong address gets the designed 404', async ({ page }) => { const r = await page.goto('./nothing-here/'); expect(r!.status()).toBe(404); await expect(page.getByRole('heading', { level: 1 })).toHaveText('Not in this drawer'); }); });
