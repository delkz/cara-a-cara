import { expect, test } from '@playwright/test';
import { openTable } from './support/mesa';

test('pergunta pelo site: a mesa marca, quem perguntou vê, e a resposta vai para as notas', async ({ browser }) => {
  const table = await openTable(browser, [[390, 844], [740, 320], [360, 640]]);
  const { pages, names } = table;
  await table.start();
  const turn = await table.onTurn();
  const [asker, first, second] = [0, 1, 2].map((i) => (turn + i) % 3);
  const page = pages[asker];

  await page.getByRole('button', { name: 'Perguntar' }).click();
  await page.getByLabel('Pergunta', { exact: true }).selectOption({ label: 'homem' });
  await page.locator('dialog').getByRole('button', { name: 'Perguntar' }).click();
  await expect(page.getByText('pensando...')).toHaveCount(2);

  await expect(pages[first].getByRole('heading', { name: `${names[asker]} pergunta` })).toBeVisible();
  await expect(pages[first].getByText('Sou homem?')).toBeVisible();
  await pages[first].getByRole('button', { name: 'Sim', exact: true }).click();
  await expect(page.locator('.answers li', { hasText: names[first] })).toContainText('marcou SIM');
  await expect(pages[first].locator('dialog')).toHaveCount(0);

  await pages[second].getByRole('button', { name: 'Sim', exact: true }).click();
  await expect(page.getByText('Anotado: homem SIM.')).toBeVisible();
  await page.getByRole('button', { name: 'Entendi' }).click();

  // Fechou a pergunta: a vez passou. Para quem, depende da ordem em que cada um entrou.
  expect(await table.onTurn()).not.toBe(asker);

  const notes = page.getByRole('button', { name: 'Notas' });
  await notes.click();
  const fact = page.locator('.facts button');
  await expect(fact).toHaveText('homem SIM');
  await fact.click();
  await expect(fact).toHaveText('homem NÃO!');
  await page.reload();
  await notes.click();
  await expect(fact).toHaveText('homem NÃO!');
  await fact.click();
  await expect(fact).toHaveText('homem SIM');
  expect(table.errors).toEqual([]);
});

test('sem resposta em 30 segundos, a vez continua com quem perguntou', async ({ browser }) => {
  test.setTimeout(75_000);
  const table = await openTable(browser, [[390, 844], [390, 844]]);
  await table.start();
  const turn = await table.onTurn();
  const page = table.pages[turn];
  await page.getByRole('button', { name: 'Perguntar' }).click();
  await page.getByRole('button', { name: 'Estou' }).click();
  await page.getByLabel('Pergunta', { exact: true }).selectOption({ label: 'vivo' });
  await page.locator('dialog').getByRole('button', { name: 'Perguntar' }).click();

  // Quem fechou a janela ainda pode responder pelo botão.
  const other = table.pages[1 - turn];
  await other.getByRole('button', { name: 'Fechar' }).click();
  await expect(other.getByRole('button', { name: /^Responder/ })).toBeVisible();

  await expect(page.getByRole('heading', { name: 'Ninguém respondeu' })).toBeVisible({ timeout: 40_000 });
  await page.getByRole('button', { name: 'Entendi' }).click();
  await expect(page.getByRole('button', { name: 'Perguntar' })).toBeVisible();
});
