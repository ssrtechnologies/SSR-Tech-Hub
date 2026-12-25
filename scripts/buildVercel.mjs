/**
 * Prepares the website for Vercel. Vercel runs it by itself through "npm run build:vercel".
 * It writes .vercel/output in Vercel's own format: the screens as files, and our server as one function for /api.
 */
import fs from 'node:fs';
import { createRequire } from 'node:module';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { build } from 'esbuild';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const output = path.join(root, '.vercel/output');
const func = path.join(output, 'functions/api.func');
const writeJson = (file, value) => fs.writeFileSync(file, JSON.stringify(value, null, 2));

if (!fs.existsSync(path.join(root, 'dist/index.html'))) throw new Error('Run "vite build" first.');
fs.rmSync(output, { recursive: true, force: true });
fs.mkdirSync(func, { recursive: true });
fs.cpSync(path.join(root, 'dist'), path.join(output, 'static'), { recursive: true });

// One file with our server and its packages, so nothing can be missing at run time.
await build({
  entryPoints: [path.join(root, 'server/vercel.ts')],
  outfile: path.join(func, 'server/index.mjs'),
  bundle: true,
  platform: 'node',
  target: 'node22',
  format: 'esm',
  legalComments: 'none',
  logLevel: 'warning',
  // Older packages still expect these three names, which a modern module does not have.
  banner: {
    js: [
      "import { createRequire as __createRequire } from 'node:module';",
      "import { fileURLToPath as __toPath } from 'node:url';",
      'const require = __createRequire(import.meta.url);',
      'const __filename = __toPath(import.meta.url);',
      "const __dirname = __toPath(new URL('.', import.meta.url));",
    ].join('\n'),
  },
});

// Pictures and fonts that the certificate needs. They are read from disk, so they are copied beside the server.
fs.cpSync(path.join(root, 'server/assets'), path.join(func, 'assets'), { recursive: true });
const fontPackage = '@expo-google-fonts/manrope';
const fonts = path.dirname(createRequire(import.meta.url).resolve(`${fontPackage}/package.json`));
fs.cpSync(fonts, path.join(func, 'node_modules', fontPackage), { recursive: true, dereference: true });

writeJson(path.join(func, '.vc-config.json'), {
  runtime: 'nodejs22.x',
  handler: 'server/index.mjs',
  launcherType: 'Nodejs',
  shouldAddHelpers: false,
  supportsResponseStreaming: true,
  maxDuration: 60,
  // Mumbai, close to the students and to a Firestore database in India.
  regions: ['bom1'],
});

writeJson(path.join(output, 'config.json'), {
  version: 3,
  routes: [
    {
      src: '^/.*$',
      headers: { 'X-Content-Type-Options': 'nosniff', 'Referrer-Policy': 'strict-origin-when-cross-origin' },
      continue: true,
    },
    { src: '^/api(?:/.*)?$', dest: '/api' },
    // Vite puts a code in these names that changes with the content, so browsers may keep them.
    { src: '^/assets/[^/]+$', headers: { 'Cache-Control': 'public, max-age=31536000, immutable' }, continue: true },
    { handle: 'filesystem' },
    { src: '^/assets/.*$', status: 404, headers: { 'Cache-Control': 'no-store' } },
    // Every other address is a page inside the website.
    { src: '^/.*$', dest: '/index.html' },
  ],
});

const size = fs.statSync(path.join(func, 'server/index.mjs')).size;
console.log(`Vercel output is ready. Server: ${(size / 1024 / 1024).toFixed(1)} MB.`);
