// Bundles the MCP server and the site's data into one file, so production needs no node_modules.
import { fileURLToPath } from 'node:url';
import { defineConfig } from 'vite';

const root = fileURLToPath(new URL('..', import.meta.url));
export default defineConfig({
  root,
  publicDir: false,
  ssr: { noExternal: true },
  build: {
    ssr: 'mcp/server.ts',
    outDir: 'dist-mcp',
    emptyOutDir: true,
    target: 'node22',
    rollupOptions: { output: { entryFileNames: 'mcp.mjs', codeSplitting: false } },
  },
});
