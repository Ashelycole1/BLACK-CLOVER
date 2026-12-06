import { defineConfig } from 'vite';
import { resolve } from 'node:path';

export default defineConfig({
  server: { port: 5173 },
  build: {
    target: 'es2022',
    sourcemap: false,
    chunkSizeWarningLimit: 600, // three.js alone is ~500 kB
    rollupOptions: {
      input: { main: resolve(__dirname, 'index.html'), codex: resolve(__dirname, 'codex.html') },
      output: { manualChunks: { three: ['three'] } },
    },
  },
});
