import { expect, test, type Page } from '@playwright/test';
import { SCREENS, SIZES } from './support/telas';

/** Mede a tela no próprio navegador e descreve cada defeito. Lista vazia = tudo cabe. */
const defects = (page: Page, width: number) =>
  // `innerWidth` não serve: no celular ele cresce junto com o conteúdo que estoura.
  page.evaluate((width) => {
    const found: string[] = [];
    const label = (el: Element) => `${el.tagName.toLowerCase()}.${el.className} "${(el.textContent ?? '').slice(0, 24)}"`;
    const root = document.querySelector('dialog[open]') ?? document.querySelector('main')!;
    const limit = root.tagName === 'DIALOG' ? root.getBoundingClientRect() : { left: 0, right: width };
    if (document.documentElement.scrollWidth > width) found.push('a página rola para o lado');
    if (root.tagName === 'DIALOG' && root.getBoundingClientRect().right > width) found.push('janela maior que a tela');

    for (const el of root.querySelectorAll('button, p, h1, h2, input, textarea, label, li, img, .panel, .face, svg')) {
      const box = el.getBoundingClientRect();
      if (!box.width || !box.height || getComputedStyle(el).visibility === 'hidden') continue;
      if (box.right > limit.right + 1 || box.left < limit.left - 1) found.push(`fora da tela: ${label(el)}`);
      const panel = el.closest('.panel');
      if (panel && box.right > panel.getBoundingClientRect().right + 1) found.push(`fora do painel: ${label(el)}`);
      if (el.tagName === 'BUTTON' && box.height < 32) found.push(`botão baixo demais (${Math.round(box.height)}px): ${label(el)}`);
    }
    // Nome cortado deixa o jogador sem saber quem é.
    for (const el of root.querySelectorAll('.tile-name, .tile-back-name, .hand-name')) {
      if (!el.textContent!.trim()) continue;
      if (el.clientHeight && (el.scrollHeight > el.clientHeight + 2 || el.scrollWidth > el.clientWidth + 1)) found.push(`nome cortado: ${label(el)}`);
    }
    const notes = [...document.querySelectorAll('.notes > *')].map((el) => el.getBoundingClientRect()).filter((box) => box.height);
    if (notes.some((box, i) => notes[i + 1]?.top < box.bottom - 1)) found.push('notas por cima umas das outras');
    const columns = getComputedStyle(document.querySelector('.board') ?? document.body).gridTemplateColumns.split(' ').length;
    // Precisa bater com COLUMNS em lib/game/board.ts, que separa vizinhos da mesma área.
    if (document.querySelector('.board')?.clientHeight && ![4, 6, 8].includes(columns)) found.push(`tabuleiro com ${columns} colunas`);
    if (document.querySelector('.board')?.clientHeight && innerWidth > innerHeight && columns < 6) found.push('tabuleiro deitado com poucas colunas');
    return [...new Set(found)];
  }, width);

for (const [size, [width, height]] of Object.entries(SIZES)) {
  test.describe(`${size} ${width}x${height}`, () => {
    test.use({ viewport: { width, height }, contextOptions: { reducedMotion: 'reduce' } });
    for (const [screen, open] of Object.entries(SCREENS)) {
      test(screen, async ({ page }) => {
        await open(page);
        expect(await defects(page, width)).toEqual([]);
      });
    }
  });
}
