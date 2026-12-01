// entities.js — semua benda di laut: kapal, gagak badai, karang,
// partikel percik, dan suar. Tiap kelas hanya tahu bentuk dan geraknya;
// aturan main (skor, nyawa, gelombang) tinggal di world.js.

import { CONFIG } from './config.js';

let nextId = 1;

export class Ship {
  constructor(x, y, speedMul) {
    this.id = nextId++;
    this.x = x;
    this.y = y;
    this.speedMul = speedMul;
    this.lit = false;
    this.litTime = 0; // berapa lama terus-menerus disorot
    this.sinkT = 0; // >0 saat tenggelam (animasi)
    this.causeOfDeath = ''; // 'rock' | 'drift': alasan karam, untuk HUD
    this.docked = false;
    this.dead = false;
    this.nearMissGiven = false;
    this.bobPhase = Math.random() * Math.PI * 2;
    this.hullTint = ['#b0703a', '#a05a68', '#4f7d8a', '#8a6fb0'][this.id % 4];
  }

  get r() {
    return CONFIG.SHIP_RADIUS;
  }

  // Kapal yang disorot mengarah ke pelabuhan dan melaju; yang gelap
  // hanyut pelan ke bawah, menuju karang.
  update(dt, beamAngle, harborY) {
    if (this.sinkT > 0) {
      this.sinkT += dt;
      this.y += 26 * dt;
      if (this.sinkT > 0.9) this.dead = true;
      return;
    }
    const inBeam = this.lit;
    const speed = (inBeam ? CONFIG.SHIP_LIT_SPEED : CONFIG.SHIP_DARK_SPEED) * this.speedMul;
    this.x += speed * dt;
    if (inBeam) {
      this.litTime += dt;
      const dy = harborY - this.y;
      this.y += Math.max(-58, Math.min(58, dy * 0.9)) * dt;
    } else {
      this.litTime = 0;
      this.y += CONFIG.SHIP_DRIFT_DOWN * dt;
    }
    this.bobPhase += dt * 2.2;
    if (this.x > CONFIG.HARBOR_X - 8) {
      this.docked = true;
      this.dead = true;
    }
    if (this.y > CONFIG.SEA_BOTTOM - 6 || this.y < CONFIG.SEA_TOP + 4) {
      // Kapal yang hanyut keluar arena karam di dangkal.
      if (this.sinkT === 0) this.causeOfDeath = 'drift';
      this.sinkT = 0.001;
    }
  }

  sink() {
    if (this.sinkT === 0) {
      this.causeOfDeath = 'rock';
      this.sinkT = 0.001;
    }
  }
}

export class Crow {
  constructor(x, y, speed) {
    this.id = nextId++;
    this.x = x;
    this.y = y;
    this.baseY = y;
    this.speed = speed;
    this.scorch = 0; // 0..1: panas yang terkumpul dari sorot
    this.dead = false;
    this.zapped = false;
    this.flap = Math.random() * Math.PI * 2;
    this.drift = (Math.random() - 0.5) * 26;
  }

  get r() {
    return CONFIG.CROW_RADIUS;
  }

  // Terbang ke kiri menuju lampu; sorot menghanguskannya.
  update(dt, inBeam) {
    this.flap += dt * 14;
    this.x -= this.speed * dt;
    this.y = this.baseY + Math.sin(this.flap * 0.45) * 26 + this.drift * dt * 0.4;
    if (inBeam) {
      this.scorch += dt / CONFIG.CROW_SCORCH_TIME;
      if (this.scorch >= 1) {
        this.zapped = true;
        this.dead = true;
      }
    } else {
      this.scorch = Math.max(0, this.scorch - dt * 1.6);
    }
    if (this.x < CONFIG.LIGHTHOUSE_X - 90) this.dead = true;
  }
}

export class Rock {
  constructor(x, y, r) {
    this.x = x;
    this.y = y;
    this.r = r;
    this.spikes = [];
    // Siluet karang: 5 tonjolan acak yang tetap.
    for (let i = 0; i < 5; i++) {
      const a = (i / 5) * Math.PI * 2 + (Math.random() - 0.5) * 0.5;
      this.spikes.push({ a, len: r * (0.72 + Math.random() * 0.5) });
    }
  }
}

export class Particle {
  constructor(x, y, vx, vy, life, size, color) {
    this.x = x;
    this.y = y;
    this.vx = vx;
    this.vy = vy;
    this.life = life;
    this.maxLife = life;
    this.size = size;
    this.color = color;
  }

  update(dt) {
    this.x += this.vx * dt;
    this.y += this.vy * dt;
    this.vy += 190 * dt;
    this.life -= dt;
  }

  get alive() {
    return this.life > 0;
  }

  get alpha() {
    return Math.max(0, this.life / this.maxLife);
  }
}

export function burst(particles, x, y, n, color, speed = 160) {
  for (let i = 0; i < n; i++) {
    const a = Math.random() * Math.PI * 2;
    const s = speed * (0.35 + Math.random() * 0.75);
    particles.push(new Particle(
      x, y, Math.cos(a) * s, Math.sin(a) * s - 60,
      0.5 + Math.random() * 0.5, 2 + Math.random() * 3.5, color,
    ));
  }
}

// Apakah titik (x,y) berada di dalam kerucut sorot?
export function pointInBeam(x, y, angle) {
  const dx = x - CONFIG.LAMP_X;
  const dy = y - CONFIG.LAMP_Y;
  const dist = Math.hypot(dx, dy);
  if (dist > CONFIG.BEAM_LENGTH) return false;
  if (dist < 30) return true; // pangkal sorot selalu terang
  let diff = Math.atan2(dy, dx) - angle;
  while (diff > Math.PI) diff -= Math.PI * 2;
  while (diff < -Math.PI) diff += Math.PI * 2;
  return Math.abs(diff) <= CONFIG.BEAM_HALF_ANGLE;
}
