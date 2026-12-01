// audio.js — semua bunyi disintesis WebAudio, tanpa berkas audio.
// Tiap efek adalah osilator + gain envelope; musik latar berupa drone
// rendah + arpeggio pelan yang dibuat dari osilator yang sama.

export class SoundBank {
  constructor() {
    this.ctx = null;
    this.master = null;
    this.muted = false;
    this.musicTimer = null;
    this.musicStep = 0;
  }

  // Dipanggil dari gestur pengguna pertama (klik / tombol) agar
  // AudioContext diizinkan browser.
  ensure() {
    if (this.ctx) {
      if (this.ctx.state === 'suspended') void this.ctx.resume();
      return;
    }
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return;
    this.ctx = new AC();
    this.master = this.ctx.createGain();
    this.master.gain.value = 0.5;
    this.master.connect(this.ctx.destination);
  }

  toggleMute() {
    this.muted = !this.muted;
    if (this.master) this.master.gain.value = this.muted ? 0 : 0.5;
    return this.muted;
  }

  // Satu nada pendek: frekuensi awal -> akhir, bentuk gelombang, durasi.
  blip(freqFrom, freqTo, dur, type, vol, delay = 0) {
    if (!this.ctx || this.muted) return;
    const t0 = this.ctx.currentTime + delay;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(Math.max(1, freqFrom), t0);
    osc.frequency.exponentialRampToValueAtTime(Math.max(1, freqTo), t0 + dur);
    gain.gain.setValueAtTime(0.0001, t0);
    gain.gain.exponentialRampToValueAtTime(vol, t0 + 0.012);
    gain.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    osc.connect(gain);
    gain.connect(this.master);
    osc.start(t0);
    osc.stop(t0 + dur + 0.05);
  }

  // Derau putih singkat untuk tabrakan / debur ombak.
  noise(dur, vol, lowpass, delay = 0) {
    if (!this.ctx || this.muted) return;
    const t0 = this.ctx.currentTime + delay;
    const len = Math.max(1, Math.floor(this.ctx.sampleRate * dur));
    const buf = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
    const src = this.ctx.createBufferSource();
    src.buffer = buf;
    const filt = this.ctx.createBiquadFilter();
    filt.type = 'lowpass';
    filt.frequency.value = lowpass;
    const gain = this.ctx.createGain();
    gain.gain.setValueAtTime(vol, t0);
    gain.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    src.connect(filt);
    filt.connect(gain);
    gain.connect(this.master);
    src.start(t0);
  }

  zap() {
    this.blip(1400, 180, 0.14, 'square', 0.16);
    this.noise(0.08, 0.10, 5200);
  }

  dock() {
    // Lonceng dua nada: kapal selamat sampai pelabuhan.
    this.blip(660, 660, 0.16, 'sine', 0.22);
    this.blip(880, 880, 0.28, 'sine', 0.20, 0.12);
  }

  nearMiss() {
    this.blip(520, 940, 0.12, 'triangle', 0.16);
  }

  crash() {
    this.noise(0.45, 0.30, 900);
    this.blip(160, 42, 0.4, 'sawtooth', 0.22);
  }

  lampHit() {
    this.blip(320, 70, 0.5, 'sawtooth', 0.26);
    this.noise(0.3, 0.18, 1400);
  }

  flare() {
    this.blip(300, 1600, 0.22, 'sine', 0.18);
    this.noise(0.18, 0.12, 3600);
  }

  waveClear() {
    // Fanfare kecil empat nada naik.
    const notes = [523, 659, 784, 1047];
    notes.forEach((f, i) => this.blip(f, f, 0.22, 'triangle', 0.18, i * 0.11));
  }

  gameOver() {
    const notes = [392, 330, 262, 196];
    notes.forEach((f, i) => this.blip(f, f * 0.94, 0.34, 'triangle', 0.18, i * 0.16));
  }

  startMusic() {
    if (!this.ctx || this.musicTimer) return;
    // Drone rendah + arpeggio pelan, tempo santai ala laut malam.
    const roots = [110, 98, 87.3, 98];
    const arp = [220, 261.6, 329.6, 261.6, 220, 196, 164.8, 196];
    this.musicTimer = window.setInterval(() => {
      if (this.muted) return;
      const bar = Math.floor(this.musicStep / 8) % roots.length;
      const note = arp[this.musicStep % arp.length];
      if (this.musicStep % 8 === 0) this.blip(roots[bar], roots[bar], 1.6, 'sine', 0.05);
      this.blip(note, note, 0.5, 'sine', 0.035);
      this.musicStep++;
    }, 340);
  }

  stopMusic() {
    if (this.musicTimer) {
      window.clearInterval(this.musicTimer);
      this.musicTimer = null;
    }
  }
}
