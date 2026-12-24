import { defineConfig } from 'vitest/config';
import react from '@vitejs/plugin-react';
import { viteSingleFile } from 'vite-plugin-singlefile';

// Everything ships as ONE html file: it has to run inside a sandboxed page
// where only inline code (plus Google Fonts) is allowed to load.
export default defineConfig({
  plugins: [react(), viteSingleFile()],
  build: { target: 'es2022', chunkSizeWarningLimit: 4000 },
  test: { environment: 'node', include: ['src/**/*.test.ts'] },
});
