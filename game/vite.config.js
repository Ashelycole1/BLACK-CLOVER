import { defineConfig } from 'vite';
import { resolve } from 'node:path';
import { mkdirSync, writeFileSync } from 'node:fs';

// Dev-only endpoint for the in-game recorder: POST /__save?name=clip.webm -> <repo>/recordings/clip.webm
function saveRecordings() {
  const dir = resolve(__dirname, '..', 'recordings');
  return {
    name: 'clover-save-recordings',
    configureServer(server) {
      server.middlewares.use('/__save', (req, res) => {
        const name = new URL(req.url, 'http://x').searchParams.get('name') || '';
        if (req.method !== 'POST' || !/^[\w.-]{1,80}\.(webm|png|json)$/.test(name)) { res.statusCode = 400; res.end('bad request'); return; }
        const chunks = [];
        req.on('data', (c) => chunks.push(c));
        req.on('end', () => {
          mkdirSync(dir, { recursive: true });
          writeFileSync(resolve(dir, name), Buffer.concat(chunks));
          res.end('saved');
        });
      });
    },
  };
}

export default defineConfig({
  plugins: [saveRecordings()],
  base: './', // relative URLs: the build also runs from the phone-remote server at /game/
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
