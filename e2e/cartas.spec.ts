import { expect, test } from '@playwright/test';
import { openFixture, playing } from './support/fixture';
import { press } from './support/mesa';

for (const [name, size] of [['em pé', [390, 844]], ['deitado', [740, 320]]] as const) {
  test.describe(name, () => {
    test.use({ viewport: { width: size[0], height: size[1] } });

    test('toque descarta, segurar mostra a ficha e rolar não faz nada', async ({ page }) => {
      await openFixture(page, playing());
      const tile = page.locator('.tile').nth(1);
      await press(page, tile, 60);
      await expect(tile).toHaveAttribute('aria-pressed', 'true');
      await press(page, tile, 650);
      await expect(page.locator('dialog .person')).toBeVisible();
      await expect(page.locator('dialog')).toContainText('Conhecid');
      await page.getByRole('button', { name: 'Fechar' }).click();
      await expect(tile).toHaveAttribute('aria-pressed', 'true');

      const box = (await tile.boundingBox())!;
      await page.mouse.move(box.x + 20, box.y + 20);
      await page.mouse.down();
      await page.mouse.move(box.x + 20, box.y + 60, { steps: 4 });
      await page.waitForTimeout(600);
      await page.mouse.up();
      await expect(page.locator('dialog')).toHaveCount(0);
    });

    test('carta tapada não entrega a pessoa', async ({ page }) => {
      await openFixture(page, playing());
      const card = page.locator('button.hand').first();
      await expect(page.locator('.hand .face img')).toHaveCount(0);
      await expect(card).toHaveAttribute('aria-label', 'Ver a pessoa de Maria Aparecida');
      // Segurar uma carta tapada é como tocar: destapa, sem abrir a ficha.
      await press(page, card, 650);
      await expect(page.locator('dialog')).toHaveCount(0);
      await expect(page.locator('button.hand .face img')).toHaveCount(3);
      await press(page, card, 650);
      await expect(page.locator('dialog .person')).toBeVisible();
    });
  });
}

test('notas e descartes sobrevivem a recarregar, e somem na rodada seguinte', async ({ page }) => {
  await openFixture(page, playing());
  await page.locator('.tile').nth(1).click();
  await page.getByRole('button', { name: 'Notas' }).click();
  await page.getByLabel('Suas notas').fill('é homem');
  await page.reload();
  await expect(page.locator('.tile').nth(1)).toHaveAttribute('aria-pressed', 'true');
  await page.getByRole('button', { name: 'Notas' }).click();
  await expect(page.getByLabel('Suas notas')).toHaveValue('é homem');

  const next = playing();
  next.round!.id = 'outra';
  await openFixture(page, next);
  await expect(page.locator('.tile').nth(1)).toHaveAttribute('aria-pressed', 'false');
});

test('o palpite oferece só quem ainda é possível e separa os descartados', async ({ page }) => {
  await openFixture(page, playing({ myTurn: true }));
  await page.locator('.tile').nth(1).click();
  await page.getByRole('button', { name: 'Adivinhar' }).click();
  await expect(page.locator('.pick')).toHaveCount(21);
  await expect(page.getByText('Descartadas por você')).toBeVisible();
  await expect(page.getByRole('button', { name: 'Escolha uma pessoa' })).toBeDisabled();
});
