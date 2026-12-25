import fs from 'node:fs';
import path from 'node:path';
import express, { type Express, type NextFunction, type Request, type Response } from 'express';

/** Folders and files the development server must never send to a browser. */
const PRIVATE = new Set(['data', 'data-demo', 'server', 'server.ts', 'scripts', 'tests', 'docs', 'package.json', 'bun.lock']);

function isInside(folder: string, target: string): boolean {
  const relative = path.relative(folder, target).toLowerCase();
  return relative === '' || (!relative.startsWith('..') && !path.isAbsolute(relative));
}

export function isPrivatePath(rootDir: string, dataDir: string, urlPath: string): boolean {
  let decoded: string;
  try {
    decoded = decodeURIComponent(urlPath);
  } catch {
    return true;
  }
  const outside = decoded.toLowerCase().startsWith('/@fs/');
  const target = path.resolve(outside ? decoded.slice(process.platform === 'win32' ? 5 : 4) : path.join(rootDir, decoded));
  const lower = target.toLowerCase();
  if (isInside(dataDir.toLowerCase(), lower)) return true;
  const [first] = path.relative(rootDir.toLowerCase(), lower).split(path.sep);
  return PRIVATE.has(first) || (first.startsWith('.') && first !== '..');
}

/** Serves the website: Vite while developing, the built files in production. */
export async function attachFrontend(
  app: Express,
  options: { rootDir: string; dataDir: string; isProduction: boolean }
): Promise<void> {
  const { rootDir, dataDir, isProduction } = options;
  const distDir = path.resolve(rootDir, 'dist');

  if (isProduction && fs.existsSync(path.join(distDir, 'index.html'))) {
    app.use(express.static(distDir));
    app.get('*', (_req: Request, res: Response) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
    return;
  }

  if (isProduction) console.warn('[website] No built files found. Run "npm run build" for the fast version.');
  // Vite can read the whole project folder, so private files are blocked before it sees the request.
  app.use((req: Request, res: Response, next: NextFunction) => {
    if (isPrivatePath(rootDir, dataDir, req.path)) res.status(404).send('Not found');
    else next();
  });
  const { createServer: createViteServer } = await import('vite');
  const vite = await createViteServer({
    root: rootDir,
    server: {
      middlewareMode: true,
      fs: {
        deny: [
          '.env', '.env.*', '*.{crt,pem}', '**/.git/**',
          ...[...PRIVATE, dataDir].map((item) => path.resolve(rootDir, item).replaceAll('\\', '/')).flatMap((item) => [item, `${item}/**`]),
        ],
      },
    },
    appType: 'spa',
  });
  app.use(vite.middlewares);
}
