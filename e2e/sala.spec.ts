import { expect, test } from '@playwright/test';
import { guess, openTable } from './support/mesa';

test('sair sem querer: pede confirmação, e quem volta recupera os pontos e a carta', async ({ browser }) => {
  const table = await openTable(browser, [[390, 844], [390, 844], [390, 844]]);
  await table.start();
  const cards = await table.cards();
  const who = await table.onTurn();
  const page = table.pages[who];
  await guess(page, cards[who]);
  await expect(page.getByText(/Ganhou 3 pontos/)).toBeVisible();

  await page.getByRole('button', { name: 'Sala', exact: true }).click();
  await page.getByRole('button', { name: 'Sair da sala' }).click();
  await expect(page.locator('.board')).toBeVisible();
  await page.getByRole('button', { name: 'Toque de novo para sair' }).click();
  await expect(page.getByText(/pontos ficam guardados/)).toBeVisible();

  await page.getByRole('button', { name: 'Entrar' }).click();
  await expect(page.locator('div.hand')).toContainText(cards[who]);
  await expect(page.locator('div.hand .score')).toHaveText('3');
});

test('quem comanda troca o tema e tira alguém da sala', async ({ browser }) => {
  const table = await openTable(browser, [[390, 844], [390, 844]]);
  const [host, guest] = table.pages;
  await host.getByText('Turma Clássica').click();
  await expect(guest.getByText('Turma Clássica')).toBeVisible();
  await table.start();
  await expect(host.locator('.board .face svg')).not.toHaveCount(0);
  await expect(host.locator('.board .face img')).toHaveCount(0);

  await host.getByRole('button', { name: 'Sala', exact: true }).click();
  await host.getByRole('button', { name: 'Tirar Bia da sala' }).click();
  // Se era a vez da Bia, o celular dela só consulta a cada 15 segundos.
  await expect(guest.getByText('Você saiu desta sala. Dá para entrar de novo.')).toBeVisible({ timeout: 20_000 });
  await expect(host.getByText('Na sala: 1 de 4')).toBeVisible();
});

test('códigos errados e salas fechadas explicam o que houve', async ({ page }) => {
  await page.goto('/');
  await page.getByRole('button', { name: 'Criar sala' }).click();
  await expect(page.getByText('Escreva seu nome primeiro.')).toBeVisible();
  await page.getByLabel('Seu nome').fill('Ana');
  await page.getByLabel('Código da sala').fill('q1');
  await page.getByRole('button', { name: 'Entrar' }).click();
  await expect(page.getByText('O código da sala tem 4 letras.')).toBeVisible();
  await page.getByLabel('Código da sala').fill('qqqq');
  await page.getByRole('button', { name: 'Entrar' }).click();
  await expect(page.getByText(/não existe ou já fechou/)).toBeVisible();

  await page.evaluate(() => localStorage.setItem('cara-a-cara:sala:QQQQ', '"velho"'));
  await page.goto('/s/qqqq');
  await expect(page.getByRole('heading', { name: 'A sala QQQQ está fechada' })).toBeVisible();
});

test('sem internet avisa e se recupera sozinho', async ({ browser }) => {
  const { host } = await openTable(browser, [[390, 844], [390, 844]]);
  await host.context().setOffline(true);
  await expect(host.getByText('Sem conexão. Tentando de novo...')).toBeVisible();
  await host.context().setOffline(false);
  await expect(host.getByText('Sem conexão. Tentando de novo...')).toBeHidden();
});
