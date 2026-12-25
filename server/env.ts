import fs from 'node:fs';
import path from 'node:path';
import dotenv from 'dotenv';

/**
 * Reads the .env file beside server.ts. Values already set by the hosting are kept.
 * Notepad and PowerShell on Windows can save this file with another name or encoding, so both are handled here.
 */
export function loadEnvFile(rootDir: string): void {
  const file = path.join(rootDir, '.env');
  if (!fs.existsSync(file)) {
    const wrongName = ['.env.txt', 'env.txt', '.env.env', 'env'].find((name) => fs.existsSync(path.join(rootDir, name)));
    if (wrongName) {
      console.warn(`[settings] Your settings file is named "${wrongName}", so it is not read. Rename it to exactly ".env".`);
    }
    return;
  }
  const bytes = fs.readFileSync(file);
  const isUtf16 = bytes[0] === 0xff && bytes[1] === 0xfe;
  const values = dotenv.parse(new TextDecoder(isUtf16 ? 'utf-16le' : 'utf-8').decode(bytes));
  for (const [name, value] of Object.entries(values)) process.env[name] ??= value;
}
