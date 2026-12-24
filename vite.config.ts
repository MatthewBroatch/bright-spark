import { defineConfig } from 'vitest/config';
import react from '@vitejs/plugin-react';
import { viteSingleFile } from 'vite-plugin-singlefile';

// Everything ships as ONE html file: it has to run inside a sandboxed page
// where only inline code (plus Google Fonts) is allowed to load.
export default defineConfig({
  plugins: [react(), viteSingleFile()],
  // scripts/publish.sh builds in .release: without this the dev server sees those files and reloads.
  server: { watch: { ignored: ['**/.release/**'] } },
  build: { target: 'es2022', chunkSizeWarningLimit: 4000 },
  test: { environment: 'node', include: ['src/**/*.test.ts'] },
});
