import { expect, type Page } from '@playwright/test';
import { lobby, openFixture, playing } from './fixture';

/** Celulares pequenos, comuns e grandes, em pé e deitados, tablets e computador. */
export const SIZES = {
  'pequeno': [320, 568], 'android': [360, 640], 'iphone': [390, 844], 'grande': [430, 932],
  'deitado-pequeno': [568, 320], 'deitado-baixo': [740, 300], 'deitado': [844, 390], 'deitado-grande': [932, 430],
  'tablet': [768, 1024], 'tablet-deitado': [1024, 768], 'notebook': [1366, 768], 'janela-baixa': [700, 600],
} as const;

const open = (page: Page, name: string | RegExp) => page.getByRole('button', { name }).first().click();

/** Cada tela do jogo, chegando nela como um jogador chegaria. */
export const SCREENS: Record<string, (page: Page) => Promise<unknown>> = {
  inicio: async (page) => { await page.goto('/'); await page.evaluate(() => document.fonts.ready); },
  entrar: (page) => page.goto('/s/NOVA'),
  espera: (page) => openFixture(page, lobby()),
  convite: async (page) => { await openFixture(page, lobby()); await open(page, 'Mostrar código'); },
  jogo: async (page) => {
    await openFixture(page, playing());
    await open(page, /^Ver a pessoa de/);
    await page.locator('.tile').nth(1).click();
  },
  'minha-vez': async (page) => {
    await openFixture(page, playing({ myTurn: true }));
    await expect(page.locator('.your-turn')).toBeHidden();
  },
  notas: async (page) => {
    await openFixture(page, playing());
    const tab = page.getByRole('button', { name: 'Notas' });
    if (await tab.isVisible()) await tab.click();
    await page.getByLabel('Suas notas').fill('é homem\nestá vivo');
  },
  palpite: async (page) => {
    await openFixture(page, playing({ myTurn: true }));
    await expect(page.locator('.your-turn')).toBeHidden();
    await open(page, 'Adivinhar');
    await page.locator('.pick').nth(3).click();
  },
  perguntar: async (page) => {
    await openFixture(page, playing({ myTurn: true }));
    await expect(page.locator('.your-turn')).toBeHidden();
    await open(page, 'Perguntar');
    await page.getByLabel('Pergunta', { exact: true }).selectOption('empresario');
  },
  responder: (page) => openFixture(page, playing({ question: 'p2' })),
  respostas: async (page) => {
    await openFixture(page, playing({ question: 'eu' }));
    await expect(page.locator('.your-turn')).toBeHidden();
  },
  anotadas: async (page) => {
    await openFixture(page, playing({ asked: true }));
    const tab = page.getByRole('button', { name: 'Notas' });
    if (await tab.isVisible()) await tab.click();
    await page.getByRole('button', { name: /^homem: sim/ }).click();
  },
  menu: async (page) => { await openFixture(page, playing()); await open(page, /^Sala$/); },
  fim: async (page) => { await openFixture(page, playing({ over: true })); },
  ficha: async (page) => {
    await openFixture(page, playing());
    await page.locator('.tile').nth(6).click({ button: 'right' });
    await expect(page.locator('dialog .person')).toBeVisible();
  },
};
