import { expect, type Browser, type Page } from '@playwright/test';

export type Size = [width: number, height: number];
const NAMES = ['Ana', 'Bia', 'Caio', 'Davi'];

/** Celulares de verdade numa sala de verdade: cada página é um aparelho com seu próprio armazenamento. */
export async function openTable(browser: Browser, sizes: Size[]) {
  const pages = await Promise.all(
    sizes.map(async ([width, height]) => (await browser.newContext({ viewport: { width, height } })).newPage()),
  );
  const errors: string[] = [];
  for (const page of pages) page.on('pageerror', (e) => errors.push(e.message));
  const [host, ...guests] = pages;
  await host.goto('/');
  await host.getByLabel('Seu nome').fill(NAMES[0]);
  await host.getByRole('button', { name: 'Criar sala' }).click();
  // O código começa escondido; é preciso tocar no olho.
  await host.locator('.invite').getByRole('button', { name: 'Mostrar código' }).click();
  const shown = host.locator('.invite-code > span');
  await expect(shown).toHaveText(/^[A-Z]{4}$/);
  const code = await shown.innerText();
  await Promise.all(
    guests.map(async (page, i) => {
      await page.goto(`/s/${code}`);
      await page.getByLabel('Seu nome').fill(NAMES[i + 1]);
      await page.getByRole('button', { name: 'Entrar' }).click();
      await expect(page.getByText('Na sala:')).toBeVisible();
    }),
  );
  await expect(host.getByText(`Na sala: ${sizes.length} de 4`)).toBeVisible();
  const table = {
    pages, host, code, errors, names: NAMES.slice(0, sizes.length),
    async start() {
      await host.getByRole('button', { name: 'Sortear e começar' }).click();
      await Promise.all(pages.map((p) => expect(p.locator('.board')).toBeVisible()));
    },
    /** Página de quem está na vez. */
    async onTurn(): Promise<number> {
      let index = -1;
      await expect(async () => {
        const visible = await Promise.all(pages.map((p) => p.getByRole('button', { name: 'Adivinhar' }).isVisible()));
        index = visible.indexOf(true);
        expect(index).toBeGreaterThanOrEqual(0);
      }).toPass({ timeout: 10_000, intervals: [100] });
      return index;
    },
    /** Destapa as cartas de todos e descobre quem é cada jogador. */
    async cards(): Promise<string[]> {
      const seen = await Promise.all(
        pages.map(async (page) => {
          const first = page.getByRole('button', { name: /^Ver a pessoa de/ }).first();
          await first.click();
          const labels = await page.locator('button.hand').evaluateAll((all) => all.map((b) => b.getAttribute('aria-label')!));
          return labels.map((l) => /^(.+?) é (.+)\. Tapar$/.exec(l)!.slice(1, 3) as [string, string]);
        }),
      );
      const byName = new Map(seen.flat());
      return table.names.map((n) => byName.get(n)!);
    },
  };
  return table;
}

/** Abre o palpite, escolhe `name` (ou qualquer pessoa diferente dela) e confirma. */
export async function guess(page: Page, name: string, right = true) {
  await page.getByRole('button', { name: 'Adivinhar' }).click();
  const options = page.locator('.pick');
  const names = await options.locator('.tile-name').allInnerTexts();
  const index = names.findIndex((n) => (n === name) === right);
  await options.nth(index).click();
  await page.getByRole('button', { name: `Eu sou ${names[index]}` }).click();
  return names[index];
}

/** Segura o dedo no centro do elemento. */
export async function press(page: Page, selector: ReturnType<Page['locator']>, ms: number) {
  await selector.scrollIntoViewIfNeeded();
  const box = (await selector.boundingBox())!;
  await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2);
  await page.mouse.down();
  await page.waitForTimeout(ms);
  await page.mouse.up();
}
