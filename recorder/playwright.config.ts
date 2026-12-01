import { defineConfig } from '@playwright/test';

const baseURL = process.env.E2E_BASE_URL;

if (!baseURL) {
  throw new Error('E2E_BASE_URL is not set');
}

/**
 * E2E_HOST_MAP maps hostnames to other hosts, i.e. "app.local=nginx", comma separated.
 * It keeps the URLs the app generates working inside a Docker network.
 */
const hostResolverRules = (process.env.E2E_HOST_MAP ?? '')
  .split(',')
  .map((entry) => entry.trim())
  .filter(Boolean)
  .map((entry) => `MAP ${entry.replace('=', ' ')}`)
  .join(', ');

const size = { width: 1280, height: 720 };

export default defineConfig({
  testDir: '/opt/recorder/e2e',
  outputDir: '/tmp/recorder-results',
  timeout: Number(process.env.E2E_TIMEOUT_MS ?? 180_000),
  fullyParallel: false,
  workers: 1,
  retries: 0,
  expect: { timeout: 10_000 },
  reporter: [['list']],
  use: {
    baseURL,
    actionTimeout: 15_000,
    navigationTimeout: 30_000,
    viewport: size,
    video: { mode: 'on', size },
    screenshot: 'off',
    trace: 'off',
    locale: process.env.E2E_LOCALE ?? 'nl-NL',
    launchOptions: {
      slowMo: Number(process.env.E2E_SLOW_MO_MS ?? 400),
      args: hostResolverRules ? [`--host-resolver-rules=${hostResolverRules}`] : [],
    },
  },
});
