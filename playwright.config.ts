import { defineConfig } from '@playwright/test';

/** ALVO=https://... roda os testes contra um site já publicado. */
const target = process.env.ALVO;
const local = 'http://127.0.0.1:3210';
const proxy = target && process.env.HTTPS_PROXY;

export default defineConfig({
  testDir: 'e2e',
  fullyParallel: true,
  workers: 4,
  timeout: 45_000,
  expect: { timeout: 8_000 },
  forbidOnly: !!process.env.CI,
  reporter: 'list',
  use: {
    baseURL: target ?? local,
    ...(proxy ? { proxy: { server: proxy } } : {}),
    actionTimeout: 8_000,
    viewport: { width: 390, height: 844 },
    hasTouch: true,
    isMobile: true,
    locale: 'pt-BR',
    trace: process.env.CI ? 'retain-on-failure' : 'off',
  },
  webServer: target ? undefined : { command: 'npm run start -- -p 3210', url: local, reuseExistingServer: !process.env.CI },
});
