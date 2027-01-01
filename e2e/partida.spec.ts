import { expect, test } from '@playwright/test';
import { guess, openTable } from './support/mesa';

test('partida completa com 4 celulares, em pé e deitados', async ({ browser }) => {
  const table = await openTable(browser, [[390, 844], [740, 320], [360, 640], [844, 390]]);
  const { pages, host, names } = table;
  await table.start();
  const cards = await table.cards();
  expect(new Set(cards).size).toBe(4);
  await expect(host.getByText('Rodada 1')).toBeVisible();
  // A própria carta fica escondida.
  for (const page of pages) await expect(page.locator('div.hand .face-me')).toHaveText('?');

  const loser = await table.onTurn();
  const wrong = await guess(pages[loser], cards[loser], false);
  await expect(pages[loser].getByText(`Errou, você não é ${wrong}`)).toBeVisible();
  await expect(pages[(loser + 1) % 4].getByText(`${names[loser]} chutou ${wrong} e errou`)).toBeVisible();

  const order: number[] = [];
  for (let i = 0; i < 4; i++) {
    const turn = await table.onTurn();
    const page = pages[turn];
    order.push(turn);
    if (i < 3) {
      await guess(page, cards[turn]);
    } else {
      await page.getByRole('button', { name: 'Adivinhar' }).click();
      await page.getByRole('button', { name: 'Desistir e ver quem eu sou' }).click();
      await page.getByRole('button', { name: 'Desistir mesmo? Fica sem pontos' }).click();
    }
    await expect(page.getByRole('button', { name: 'Adivinhar' })).toBeHidden();
  }
  const ranking = order.map((who, i) => new RegExp(`${names[who]}.*${i < 3 ? `Acertou: .*\\+${4 - i}` : 'Desistiu: '}`, 's'));
  for (const page of pages) await expect(page.locator('.ranking li')).toHaveText(ranking);

  await host.locator('dialog').getByRole('button', { name: 'Nova rodada' }).click();
  await expect(pages[1].getByText('Rodada 2')).toBeVisible();
  await expect(pages[1].locator('.score')).toHaveCount(4);
  expect(table.errors).toEqual([]);
});

test('o aviso SUA VEZ aparece só para quem está na vez', async ({ browser }) => {
  const table = await openTable(browser, [[390, 844], [390, 844]]);
  await Promise.all([
    table.start(),
    expect(async () => {
      const flashing = await Promise.all(table.pages.map((p) => p.locator('.your-turn').count()));
      expect(flashing.sort()).toEqual([0, 1]);
    }).toPass({ intervals: [50] }),
  ]);
  const turn = await table.onTurn();
  await expect(table.pages[turn].locator('.your-turn')).toBeHidden();
  await table.pages[turn].getByRole('button', { name: 'Perguntar' }).click();
  await table.pages[turn].getByRole('button', { name: 'Passar a vez' }).click();
  await expect(table.pages[1 - turn].locator('.your-turn')).toBeVisible();
});
