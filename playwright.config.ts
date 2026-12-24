import { defineConfig, devices } from '@playwright/test';

const port = 4399;
/** The trial site with 12 apps. */
const manyPort = 4398;
const browsers = { chromium: devices['Desktop Chrome'], webkit: devices['Desktop Safari'] };
const serve = (on: number, folder: string) => ({
  command: `node tests/e2e/serve.mjs ${on} ${folder}`,
  url: `http://127.0.0.1:${on}/`,
  reuseExistingServer: false,
});

export default defineConfig({
  testDir: './tests/e2e',
  fullyParallel: true,
  reporter: 'list',
  use: { baseURL: `http://127.0.0.1:${port}`, locale: 'en-US' },
  projects: [
    ...Object.entries(browsers).map(([name, device]) => ({ name, testIgnore: 'many.spec.ts', use: { ...device } })),
    ...Object.entries(browsers).map(([name, device]) => ({
      name: `many-${name}`,
      testMatch: 'many.spec.ts',
      use: { ...device, baseURL: `http://127.0.0.1:${manyPort}` },
    })),
  ],
  webServer: [serve(port, 'dist'), serve(manyPort, '.many/dist')],
});
