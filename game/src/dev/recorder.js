// Session recorder for devlogs / YouTube / TikTok. F9 = start/stop video, F8 = screenshot.
// URL flags: ?record (auto-start; stops at the results screen) or ?record=60 (seconds).
// Captures the game canvas at 30 fps (+ game audio when the audio context is running).
// In dev, files are POSTed to the Vite dev server and saved in <repo>/recordings/; in a build they download.
// The DOM HUD isn't in canvas captures: for HUD footage use OBS or Windows Game Bar (Win+Alt+R).

const stamp = () => new Date().toISOString().replace(/[:T]/g, '-').slice(0, 19);

export class Recorder {
  constructor(canvas, sfx) {
    this.canvas = canvas; this.sfx = sfx;
    this.rec = null; this.chunks = []; this.badge = null;
    window.addEventListener('keydown', (e) => {
      if (e.code === 'F9') { e.preventDefault(); this.toggle(); }
      if (e.code === 'F8') { e.preventDefault(); this.screenshot(); }
    });
  }

  get recording() { return !!this.rec; }

  toggle(label) { if (this.rec) this.stop(); else this.start(label); }

  start(label = 'session') {
    if (this.rec || !this.canvas.captureStream || !window.MediaRecorder) return false;
    const stream = this.canvas.captureStream(30);
    const audio = this.sfx?.streamTrack?.();
    if (audio) stream.addTrack(audio);
    // VP8 first: VP9 software encoding starves the game on a 2-core laptop CPU
    const type = ['video/webm;codecs=vp8,opus', 'video/webm;codecs=vp8', 'video/webm'].find((t) => MediaRecorder.isTypeSupported(t));
    this.chunks = [];
    this.label = label;
    this.rec = new MediaRecorder(stream, { mimeType: type, videoBitsPerSecond: 4_000_000 });
    this.rec.ondataavailable = (e) => { if (e.data.size) this.chunks.push(e.data); };
    this.rec.onstop = () => this.save(new Blob(this.chunks, { type: 'video/webm' }), `${this.label}-${stamp()}.webm`);
    this.rec.start(1000);
    this.showBadge(true);
    return true;
  }

  stop() {
    if (!this.rec) return;
    this.rec.stop(); this.rec = null;
    this.showBadge(false);
  }

  /** Queue a screenshot; taken in afterRender() right after the frame is drawn (WebGL clears the buffer later). */
  screenshot(label = 'shot') { this.wantShot = label; }

  afterRender() {
    if (!this.wantShot) return;
    const label = this.wantShot; this.wantShot = null;
    this.canvas.toBlob((b) => b && this.save(b, `${label}-${stamp()}.png`), 'image/png');
  }

  async save(blob, name) {
    if (import.meta.env.DEV) {
      try {
        const r = await fetch(`/__save?name=${encodeURIComponent(name)}`, { method: 'POST', body: blob });
        if (r.ok) { console.info(`[recorder] saved recordings/${name}`); window.__lastSaved = name; return; }
      } catch { /* fall through to download */ }
    }
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob); a.download = name; a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 5000);
  }

  showBadge(on) {
    if (!this.badge) {
      this.badge = document.createElement('div');
      this.badge.className = 'rec-badge'; this.badge.textContent = '● REC';
      document.body.appendChild(this.badge);
    }
    this.badge.hidden = !on;
  }
}
