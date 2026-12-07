// Dev tool: pull evenly spaced frames out of a recorded session so they can be reviewed and rated.
// Served clips come from the dev server's /__clip endpoint (vite.config.js); frames are POSTed back to /__save.
const q = new URLSearchParams(location.search);
const clip = q.get('clip'), frames = Math.min(40, +(q.get('frames') || 12));
const video = document.querySelector('video'), status = document.getElementById('status'), grid = document.getElementById('grid');

const seek = (t) => new Promise((r) => { video.onseeked = () => r(); video.currentTime = t; });

async function run() {
  if (!clip) { status.textContent = 'Add ?clip=<file.webm> to the URL.'; return; }
  video.src = `/__clip?name=${encodeURIComponent(clip)}`;
  await new Promise((r, j) => { video.onloadedmetadata = r; video.onerror = () => j(new Error('cannot load clip')); });
  // WebM from MediaRecorder often reports Infinity duration until we seek to the end once
  if (!isFinite(video.duration)) { await seek(1e9); await seek(0); }
  const dur = video.duration, c = document.createElement('canvas');
  c.width = video.videoWidth; c.height = video.videoHeight;
  const g = c.getContext('2d');
  window.__reviewSaved = [];
  for (let i = 0; i < frames; i++) {
    const t = (dur * (i + 0.5)) / frames;
    await seek(t);
    g.drawImage(video, 0, 0);
    const blob = await new Promise((r) => c.toBlob(r, 'image/jpeg', 0.82));
    const name = `review-${clip.replace(/\.webm$/, '')}-${String(i).padStart(2, '0')}.jpg`;
    await fetch(`/__save?name=${encodeURIComponent(name)}&dir=review`, { method: 'POST', body: blob });
    window.__reviewSaved.push(name);
    const img = new Image(); img.src = URL.createObjectURL(blob); img.alt = `frame at ${t.toFixed(1)} s`; grid.appendChild(img);
    status.textContent = `Saved ${i + 1}/${frames} frames (t=${t.toFixed(1)}s of ${dur.toFixed(1)}s)`;
  }
  status.textContent += '. Done.';
  window.__reviewDone = true;
}
run().catch((e) => { status.textContent = `Error: ${e.message}`; window.__reviewDone = true; });
