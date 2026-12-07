import { expect, test, type Page } from '@playwright/test';
import { founderSections } from '../../lib/routes';
import { DEMO_PASSWORD } from '../../prisma/demoPassword';

/** Collects console errors and uncaught page errors for the whole test. */
function watchErrors(page: Page): string[] {
  const errors: string[] = [];
  page.on('console', (m) => {
    if (m.type() === 'error') errors.push(m.text());
  });
  page.on('pageerror', (e) => errors.push(e.message));
  return errors;
}

/** The home row is settled: the tile is focused and no zoom is running. */
async function homeSettled(page: Page, tileId: string) {
  await expect(page).toHaveURL(/\/home$/);
  await expect(page.locator(`[data-tile="${tileId}"]`)).toHaveAttribute('aria-current', 'true');
  await expect(page.locator('html')).toHaveAttribute('data-zoom', 'idle');
}

test('log in, open every section from the home row and come back', async ({ page }) => {
  const errors = watchErrors(page);

  await page.goto('/login?intro=0');
  await page.getByLabel('Email').fill('mila@demo.test');
  await page.getByLabel('Password').fill(DEMO_PASSWORD);
  await page.getByRole('button', { name: 'Sign in' }).click();
  await expect(page).toHaveURL(/\/home$/);
  await expect(page.getByTestId('hud')).toBeVisible();

  for (const [i, section] of founderSections.entries()) {
    await page.locator(`[data-tile="${section.id}"]`).click();
    await expect(page).toHaveURL(new RegExp(`${section.href}$`));
    await expect(page.getByRole('heading', { level: 1, name: section.title })).toBeVisible();
    await expect(page.locator('html')).toHaveAttribute('data-zoom', 'idle');

    // Alternate the two ways back: Esc (reverse zoom) and the browser Back button.
    if (i % 2 === 0) await page.keyboard.press('Escape');
    else await page.goBack();
    await homeSettled(page, section.id);
  }

  // Keyboard: jump to the first tile, arrow to the second, open it with Enter, then the Home button.
  await page.keyboard.press('Home');
  await page.keyboard.press('ArrowRight');
  await expect(page.locator('[data-tile="offers"]')).toHaveAttribute('aria-current', 'true');
  await page.keyboard.press('Enter');
  await expect(page).toHaveURL(/\/app\/offers$/);
  await expect(page.locator('html')).toHaveAttribute('data-zoom', 'idle');
  await page.getByRole('button', { name: 'Home', exact: true }).click();
  await homeSettled(page, 'offers');

  // Lite mode switches the whole shell to solid surfaces, and back.
  await page.getByRole('button', { name: 'Lite mode', exact: true }).click();
  await expect(page.locator('html')).toHaveAttribute('data-lite', 'true');
  await page.getByRole('button', { name: 'Lite mode is on' }).click();
  await expect(page.locator('html')).toHaveAttribute('data-lite', 'false');

  // F shows the frame-rate counter.
  await page.keyboard.press('f');
  const fps = page.getByTestId('fps');
  await expect(fps).toBeVisible();
  await expect.poll(async () => Number(await fps.getAttribute('data-fps'))).toBeGreaterThan(0);

  expect(errors).toEqual([]);
});

test('reduced motion turns Lite mode on and the zoom still works', async ({ page }) => {
  const errors = watchErrors(page);
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('/login?intro=0');
  await page.getByLabel('Email').fill('mila@demo.test');
  await page.getByLabel('Password').fill(DEMO_PASSWORD);
  await page.getByRole('button', { name: 'Sign in' }).click();
  await expect(page).toHaveURL(/\/home$/);
  await expect(page.locator('html')).toHaveAttribute('data-lite', 'true');
  await page.locator('[data-tile="channels"]').click();
  await expect(page).toHaveURL(/\/app\/channels$/);
  await expect(page.locator('html')).toHaveAttribute('data-zoom', 'idle');
  await page.keyboard.press('Escape');
  await homeSettled(page, 'channels');
  expect(errors).toEqual([]);
});

test('every interface sound renders audibly and never clips', async ({ page }) => {
  await page.goto('/style-guide?intro=0');
  await page.waitForFunction(() => Boolean(window.testMarket?.renderSound));
  const levels = await page.evaluate(async () => {
    const names = ['tick', 'select', 'whoosh', 'blip', 'chime', 'arp'] as const;
    const out: Record<string, { peak: number; seconds: number }> = {};
    for (const n of names) out[n] = await window.testMarket!.renderSound(n);
    return out;
  });
  for (const [name, r] of Object.entries(levels)) {
    expect(r.peak, `${name} is audible`).toBeGreaterThan(0.005);
    expect(r.peak, `${name} stays soft`).toBeLessThan(0.5);
    expect(r.seconds, `${name} is short`).toBeLessThan(3);
  }
  expect(levels.tick.seconds).toBeLessThan(0.1);
});
