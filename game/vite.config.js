import { defineConfig } from 'vite';
import { resolve } from 'node:path';
import { mkdirSync, writeFileSync, readFileSync, existsSync } from 'node:fs';

// Dev-only endpoint for the in-game recorder: POST /__save?name=clip.webm -> <repo>/recordings/clip.webm
function saveRecordings() {
  const dir = resolve(__dirname, '..', 'recordings');
  return {
    name: 'clover-save-recordings',
    configureServer(server) {
      server.middlewares.use('/__save', (req, res) => {
        const name = new URL(req.url, 'http://x').searchParams.get('name') || '';
        if (req.method !== 'POST' || !/^[\w.-]{1,80}\.(webm|png|jpg|json)$/.test(name)) { res.statusCode = 400; res.end('bad request'); return; }
        const sub = new URL(req.url, 'http://x').searchParams.get('dir') === 'review' ? 'review' : ''; // frame grabs from review.html
        const outDir = resolve(dir, sub);
        const chunks = [];
        req.on('data', (c) => chunks.push(c));
        req.on('end', () => {
          mkdirSync(outDir, { recursive: true });
          writeFileSync(resolve(outDir, name), Buffer.concat(chunks));
          res.end('saved');
        });
      });
      // serve a recorded clip to review.html (read-only, recordings/ only, strict filename)
      server.middlewares.use('/__clip', (req, res) => {
        const name = new URL(req.url, 'http://x').searchParams.get('name') || '';
        if (!/^[\w.-]{1,80}\.webm$/.test(name) || !existsSync(resolve(dir, name))) { res.statusCode = 404; res.end('not found'); return; }
        res.setHeader('Content-Type', 'video/webm');
        res.end(readFileSync(resolve(dir, name)));
      });
    },
  };
}

export default defineConfig({
  plugins: [saveRecordings()],
  base: './', // relative URLs: the build also runs from the phone-remote server at /game/
  server: { port: 5173, strictPort: true },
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
