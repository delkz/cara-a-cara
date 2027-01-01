import { expect, test } from '@playwright/test';
import { openTable } from './support/mesa';

test('o código da sala só aparece para quem toca no olho', async ({ browser }) => {
  const { host, pages: [, guest], code, start } = await openTable(browser, [[390, 844], [390, 844]]);
  const leaks = async (page: typeof host) => (await page.content()).includes(code) || page.url().includes(code);

  // Quem entrou pelo link não vê o código em lugar nenhum, nem no endereço.
  await expect(guest).toHaveURL(/\/sala$/);
  await expect(guest.locator('.qr svg title')).toHaveCount(0);
  await expect(guest.locator('.invite-code')).toContainText('••••');
  expect(await guest.locator('body').innerText()).not.toContain(code);

  await host.getByRole('button', { name: 'Esconder código' }).click();
  await expect(host.locator('.invite-code')).toContainText('••••');
  expect(await leaks(host)).toBe(false);

  await start();
  await host.getByRole('button', { name: 'Sala', exact: true }).click();
  expect(await host.locator('body').innerText()).not.toContain(code);
  await host.getByRole('button', { name: 'Mostrar QR Code' }).click();
  await expect(host.locator('.invite-code')).toContainText(code);
  await expect(host.locator('.qr svg')).toBeVisible();

  // Recarregar sem o código no endereço volta para a mesma sala.
  await guest.reload();
  await expect(guest.locator('.board')).toBeVisible();
  await expect(guest).toHaveURL(/\/sala$/);
});

test('o código digitado no início fica escondido até tocar no olho', async ({ page }) => {
  await page.goto('/');
  const input = page.getByLabel('Código da sala');
  await input.fill('abcd');
  await expect(input).toHaveCSS('-webkit-text-security', 'disc');
  await page.getByRole('button', { name: 'Mostrar código' }).click();
  await expect(input).toHaveCSS('-webkit-text-security', 'none');
  await expect(input).toHaveValue('ABCD');
});

test('sem sala aberta, /sala volta ao início', async ({ page }) => {
  await page.goto('/sala');
  await expect(page.getByRole('button', { name: 'Criar sala' })).toBeVisible();
});
