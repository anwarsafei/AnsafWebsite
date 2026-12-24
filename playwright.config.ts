import { defineConfig, type PlaywrightTestConfig } from '@playwright/test';

const engines = ['chromium', 'firefox', 'webkit'] as const;
const sizes = [
  { width: 360, height: 740 },
  { width: 768, height: 1024 },
  { width: 1440, height: 900 },
];

const projects: PlaywrightTestConfig['projects'] = engines.flatMap((browserName) =>
  sizes.map((viewport) => ({
    name: `${browserName}-${viewport.width}`,
    use: { browserName, viewport },
  })),
);

export default defineConfig({
  testDir: 'tests/e2e',
  fullyParallel: true,
  reporter: [['line']],
  use: { baseURL: 'http://localhost:4321' },
  projects,
  webServer: {
    command: 'npm run build && npm run preview',
    url: 'http://localhost:4321/',
    reuseExistingServer: true,
    timeout: 120_000,
  },
});
