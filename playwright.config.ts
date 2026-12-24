import { defineConfig, type PlaywrightTestConfig } from '@playwright/test';

const engines = ['chromium', 'firefox', 'webkit'] as const;
const sizes = [
  { width: 360, height: 740 },
  { width: 768, height: 1024 },
  { width: 1440, height: 900 },
];

/** Lets the 3D tests use the graphics card where there is one. */
const GRAPHICS = process.platform === 'win32' ? ['--use-angle=d3d11', '--enable-gpu', '--ignore-gpu-blocklist'] : ['--ignore-gpu-blocklist'];

const LAUNCH = {
  chromium: { args: GRAPHICS },
  // FIREFOX_PATH points to another copy of the test browser, for when Windows cannot start the installed one.
  firefox: process.env.FIREFOX_PATH ? { executablePath: process.env.FIREFOX_PATH } : {},
  webkit: {},
};

const projects: PlaywrightTestConfig['projects'] = engines.flatMap((browserName) =>
  sizes.map((viewport) => ({
    name: `${browserName}-${viewport.width}`,
    use: { browserName, viewport, launchOptions: LAUNCH[browserName] },
  })),
);

export default defineConfig({
  testDir: 'tests/e2e',
  fullyParallel: true,
  reporter: [['line']],
  use: { baseURL: 'http://localhost:4331', actionTimeout: 10_000 },
  projects,
  webServer: {
    command: 'npm run build && npm run preview -- --port 4331',
    url: 'http://localhost:4331/',
    reuseExistingServer: Boolean(process.env.E2E_REUSE),
    timeout: 120_000,
  },
});
