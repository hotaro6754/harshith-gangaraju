// Does a file exist in /public? Works in dev (resolved from this source file) and in build (cwd = project root).
import fs from 'node:fs';
import { fileURLToPath } from 'node:url';
const roots = [fileURLToPath(new URL('../../public', import.meta.url)), `${process.cwd()}/public`];
export const exists = (src: string) => roots.some((r) => fs.existsSync(r + src));
