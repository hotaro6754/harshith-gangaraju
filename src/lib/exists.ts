// Does a file exist in /public? Works in dev (resolved from this source file) and in build (cwd = project root).
import fs from 'node:fs';
import { fileURLToPath } from 'node:url';
import sharp from 'sharp';
const roots = [fileURLToPath(new URL('../../public', import.meta.url)), `${process.cwd()}/public`];
export const exists = (src: string) => roots.some((r) => fs.existsSync(r + src));

// Pixel size of a /public image, so the page keeps its place while the picture is still on its way.
export const size = async (src: string) => {
  const file = roots.map((r) => r + src).find((f) => fs.existsSync(f));
  if (!file) return {};
  const { width, height } = await sharp(file).metadata();
  return { width, height };
};
