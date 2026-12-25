import assert from 'node:assert/strict';
import fs from 'node:fs';
import type { AddressInfo } from 'node:net';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import express from 'express';
import { after, before, describe, it } from 'node:test';
import { loadConfig } from '../server/config.ts';
import { attachFrontend, isPrivatePath } from '../server/frontend.ts';

const rootDir = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const dataDir = path.join(rootDir, 'data-demo');

describe('website files', () => {
  let base = '';
  let server: ReturnType<express.Express['listen']>;
  const marker = path.join(dataDir, 'secret-test.json');

  before(async () => {
    fs.mkdirSync(dataDir, { recursive: true });
    fs.writeFileSync(marker, '{"secret":"TOP-SECRET-MARKER"}');
    const app = express();
    await attachFrontend(app, { rootDir, dataDir, isProduction: false });
    server = app.listen(0, '127.0.0.1');
    await new Promise((resolve) => server.once('listening', resolve));
    base = `http://127.0.0.1:${(server.address() as AddressInfo).port}`;
  });
  after(() => {
    fs.rmSync(marker, { force: true });
    if (fs.readdirSync(dataDir).length === 0) fs.rmdirSync(dataDir);
    // Vite keeps watchers open, so the test process is closed directly.
    setTimeout(() => process.exit(), 200).unref();
    server.close();
  });

  it('never sends saved data or server code to a browser', async () => {
    const targets = [
      '/data-demo/secret-test.json', '/data-demo/secret-test.json?raw', '/data-demo/secret-test.json?import&raw',
      '/DATA-DEMO/secret-test.json', '/data%2Ddemo/secret-test.json', '/src/../data-demo/secret-test.json',
      '/src/%2e%2e/data-demo/secret-test.json', '//data-demo/secret-test.json', '/data-demo%2Fsecret-test.json',
      `/@fs${marker}`, `/@fs/${marker}`, `/@fs${marker}?raw`, `/@fs${rootDir}/src/../data-demo/secret-test.json`,
      '/server.ts', '/server/auth.ts', '/server/auth.ts?raw', '/package.json', '/.env.example', '/.env',
    ];
    for (const target of targets) {
      const response = await fetch(base + target);
      const text = await response.text();
      assert.ok(!text.includes('TOP-SECRET-MARKER'), target);
      assert.ok(!text.includes('hashPassword') && !text.includes('"dependencies"') && !text.includes('GEMINI'), target);
    }
  });

  it('still serves the website itself', async () => {
    for (const url of ['/', '/dashboard', '/src/main.tsx', '/src/data/programs.ts', '/favicon.ico']) {
      assert.equal((await fetch(base + url)).status, 200, url);
    }
    assert.equal(isPrivatePath(rootDir, dataDir, '/src/data/categories.ts'), false);
    assert.equal(isPrivatePath(rootDir, dataDir, `/@fs${rootDir}/src/data/categories.ts`), false);
    assert.equal(isPrivatePath(rootDir, dataDir, '/%E0%A4%A'), true);
  });

  it('treats npm start as the real website', () => {
    assert.equal(loadConfig({ npm_lifecycle_event: 'start' }, '/tmp').isProduction, true);
    assert.equal(loadConfig({ npm_lifecycle_event: 'dev' }, '/tmp').isProduction, false);
    assert.equal(loadConfig({ NODE_ENV: 'development', npm_lifecycle_event: 'start' }, '/tmp').isProduction, false);
  });
});
