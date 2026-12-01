// world.js — aturan main PENJAGA MERCUSUAR.
// Satu-satunya tempat skor, nyawa, gelombang, dan tabrakan diputuskan.
// Render hanya menggambar keadaan yang disimpan di sini.

import { CONFIG, COLORS } from './config.js';
import { Ship, Crow, Rock, Particle, burst, pointInBeam } from './entities.js';
import { makeRng, range } from './rng.js';

export class World {
  constructor(sound) {
    this.sound = sound;
    this.reset();
  }

  reset() {
    this.score = 0;
    this.lives = CONFIG.START_LIVES;
    this.wave = 1;
    this.ships = [];
    this.crows = [];
    this.rocks = [];
    this.particles = [];
    this.beamAngle = 0.25;
    this.flareCooldown = 0;
    this.flareActive = 0; // detik suar masih menyala (visual)
    this.combo = 0;
    this.comboTimer = 0;
    this.comboBest = 0;
    this.shipsDocked = 0;
    this.shipsLost = 0;
    this.waveDocked = 0; // per gelombang, untuk penghitung "kapal tersisa"
    this.waveLost = 0;
    this.zaps = 0;
    this.waveShipsTotal = 0;
    this.waveShipsSpawned = 0;
    this.spawnTimer = 0;
    this.crowTimer = 2.2;
    this.waveState = 'playing'; // playing | clear | done
    this.waveClearT = 0;
    this.shake = 0;
    this.flash = 0;
    this.floaters = []; // teks skor melayang {x,y,text,life,color}
    this.lastEvent = ''; // alasan kematian terakhir, untuk HUD
    this.rng = makeRng((Math.random() * 1e9) | 0);
    this.placeRocks();
    this.beginWave(1);
  }

  placeRocks() {
    this.rocks = [];
    const count = Math.min(
      CONFIG.ROCK_BASE_COUNT + (this.wave - 1) * CONFIG.ROCK_PER_WAVE,
      CONFIG.ROCK_MAX_COUNT,
    );
    const rng = this.rng;
    let tries = 0;
    while (this.rocks.length < count && tries < 400) {
      tries++;
      const x = range(rng, 320, 1080);
      const y = range(rng, CONFIG.SEA_TOP + 60, CONFIG.SEA_BOTTOM - 60);
      const r = range(rng, CONFIG.ROCK_RADIUS_MIN, CONFIG.ROCK_RADIUS_MAX);
      // Karang tidak boleh menutup jalur pelabuhan atau menempel lampu.
      if (x > 1060) continue;
      let ok = true;
      for (const o of this.rocks) {
        if (Math.hypot(o.x - x, o.y - y) < o.r + r + 90) { ok = false; break; }
      }
      if (ok) this.rocks.push(new Rock(x, y, r));
    }
  }

  beginWave(n) {
    this.wave = n;
    this.waveShipsTotal = CONFIG.SHIPS_PER_WAVE_BASE + n;
    this.waveShipsSpawned = 0;
    this.waveDocked = 0;
    this.waveLost = 0;
    this.spawnTimer = 0.4;
    this.crowTimer = 1.6;
    this.waveState = 'playing';
    this.placeRocks();
  }

  get waveShipsLeft() {
    return this.waveShipsTotal - this.waveDocked - this.waveLost;
  }

  get fog() {
    return Math.min(0.3, (this.wave - 1) * CONFIG.FOG_PER_WAVE);
  }

  addFloater(x, y, text, color) {
    this.floaters.push({ x, y, text, life: 1.1, color });
  }

  // Sorot diarahkan mouse (langsung, frame yang sama) atau panah.
  aimBeam(input, dt) {
    if (input.mouseInside) {
      const dx = input.mouseX - CONFIG.LAMP_X;
      const dy = input.mouseY - CONFIG.LAMP_Y;
      const target = Math.atan2(dy, dx);
      this.beamAngle = Math.max(CONFIG.BEAM_MIN_ANGLE, Math.min(CONFIG.BEAM_MAX_ANGLE, target));
    }
    const rotSpeed = 2.6;
    if (input.isDown('ArrowLeft') || input.isDown('a')) this.beamAngle -= rotSpeed * dt;
    if (input.isDown('ArrowRight') || input.isDown('d')) this.beamAngle += rotSpeed * dt;
    this.beamAngle = Math.max(CONFIG.BEAM_MIN_ANGLE, Math.min(CONFIG.BEAM_MAX_ANGLE, this.beamAngle));
  }

  fireFlare() {
    if (this.flareCooldown > 0) return false;
    this.flareCooldown = CONFIG.FLARE_COOLDOWN;
    this.flareActive = 0.45;
    this.sound.flare();
    // Suar menghanguskan semua gagak yang sedang berada di sorot.
    for (const crow of this.crows) {
      if (pointInBeam(crow.x, crow.y, this.beamAngle)) {
        crow.scorch = 1;
        crow.zapped = true;
        crow.dead = true;
        this.registerZap(crow);
      }
    }
    return true;
  }

  registerZap(crow) {
    this.zaps++;
    if (this.comboTimer > 0) this.combo = Math.min(CONFIG.COMBO_MAX, this.combo + 1);
    else this.combo = 1;
    this.comboTimer = CONFIG.COMBO_WINDOW;
    this.comboBest = Math.max(this.comboBest, this.combo);
    const pts = CONFIG.SCORE_ZAP * this.combo;
    this.score += pts;
    this.addFloater(crow.x, crow.y - 18, `+${pts}${this.combo > 1 ? ' x' + this.combo : ''}`, COLORS.good);
    burst(this.particles, crow.x, crow.y, 14, '#ffcf5e', 200);
    burst(this.particles, crow.x, crow.y, 8, '#ff8a3d', 120);
    this.sound.zap();
  }

  loseLife(reason) {
    this.lives -= 1;
    this.lastEvent = reason;
    this.shake = CONFIG.SHAKE_ON_HIT;
    this.flash = CONFIG.FLASH_ON_HIT;
    this.combo = 0;
    this.comboTimer = 0;
    if (this.lives <= 0) {
      this.sound.gameOver();
    } else {
      this.sound.lampHit();
    }
  }

  update(dt, input) {
    if (this.flash > 0) this.flash -= dt;
    if (this.shake > 0) this.shake = Math.max(0, this.shake - dt * 34);
    if (this.flareCooldown > 0) this.flareCooldown -= dt;
    if (this.flareActive > 0) this.flareActive -= dt;
    if (this.comboTimer > 0) {
      this.comboTimer -= dt;
      if (this.comboTimer <= 0) this.combo = 0;
    }
    for (const f of this.floaters) { f.y -= 34 * dt; f.life -= dt; }
    this.floaters = this.floaters.filter((f) => f.life > 0);
    for (const p of this.particles) p.update(dt);
    this.particles = this.particles.filter((p) => p.alive);

    this.aimBeam(input, dt);
    if (input.wasPressed(' ') || input.clicked) this.fireFlare();

    if (this.waveState === 'clear') {
      this.waveClearT += dt;
      this.updateShipsOnly(dt);
      if (this.waveClearT > 2.4) {
        if (this.wave >= CONFIG.MAX_WAVES_FOR_WIN) {
          this.waveState = 'done';
        } else {
          this.beginWave(this.wave + 1);
          this.sound.waveClear();
        }
      }
      return;
    }

    // --- Spawn kapal gelombang ini.
    if (this.waveShipsSpawned < this.waveShipsTotal) {
      this.spawnTimer -= dt;
      if (this.spawnTimer <= 0) {
        this.spawnTimer = CONFIG.SHIP_SPAWN_GAP;
        this.waveShipsSpawned++;
        const y = range(this.rng, CONFIG.SEA_TOP + 80, CONFIG.SEA_BOTTOM - 180);
        const speedMul = 1 + (this.wave - 1) * 0.07;
        this.ships.push(new Ship(-30, y, speedMul));
      }
    }

    // --- Spawn gagak badai.
    this.crowTimer -= dt;
    if (this.crowTimer <= 0) {
      const interval = Math.max(
        CONFIG.CROW_SPAWN_MIN,
        CONFIG.CROW_SPAWN_BASE - (this.wave - 1) * 0.32,
      );
      this.crowTimer = interval * (0.75 + this.rng() * 0.5);
      const y = range(this.rng, CONFIG.HORIZON_Y + 30, CONFIG.SEA_TOP + 130);
      const speed = (CONFIG.CROW_SPEED_BASE + (this.wave - 1) * CONFIG.CROW_SPEED_PER_WAVE)
        * (0.9 + this.rng() * 0.25);
      this.crows.push(new Crow(CONFIG.VIEW_W + 30, y, speed));
    }

    // --- Tandai kapal yang disorot, lalu gerakkan semuanya.
    const harborMidY = (CONFIG.HARBOR_TOP + CONFIG.HARBOR_BOTTOM) / 2;
    for (const ship of this.ships) {
      ship.lit = pointInBeam(ship.x, ship.y, this.beamAngle);
      ship.update(dt, this.beamAngle, harborMidY);
      // Bonus NEKAT: kapal selamat melintas sangat dekat dengan karang.
      if (ship.lit && !ship.nearMissGiven) {
        for (const rock of this.rocks) {
          const d = Math.hypot(ship.x - rock.x, ship.y - rock.y);
          if (d < rock.r + CONFIG.NEAR_MISS_DIST) {
            ship.nearMissGiven = true;
            this.score += CONFIG.SCORE_NEAR_MISS;
            this.addFloater(ship.x, ship.y - 30, `NEKAT +${CONFIG.SCORE_NEAR_MISS}`, '#ffd166');
            this.sound.nearMiss();
            break;
          }
        }
      }
    }

    // --- Gagak: sorot menghanguskan, lampu yang kena memakan nyawa.
    for (const crow of this.crows) {
      const inBeam = pointInBeam(crow.x, crow.y, this.beamAngle);
      crow.update(dt, inBeam);
      if (crow.zapped) this.registerZap(crow);
      const dl = Math.hypot(crow.x - CONFIG.LAMP_X, crow.y - CONFIG.LAMP_Y);
      if (!crow.dead && dl < CONFIG.CROW_LAMP_HIT_DIST) {
        crow.dead = true;
        burst(this.particles, CONFIG.LAMP_X, CONFIG.LAMP_Y, 22, '#ff5a4e', 240);
        this.loseLife('Gagak badai mematikan lampu!');
      }
    }

    // --- Kapal menabrak karang = karam (nyawa dihitung saat resolusi).
    for (const ship of this.ships) {
      if (ship.sinkT > 0 || ship.docked) continue;
      for (const rock of this.rocks) {
        const d = Math.hypot(ship.x - rock.x, ship.y - rock.y);
        if (d < rock.r + ship.r * 0.72) {
          ship.sink();
          burst(this.particles, ship.x, ship.y, 20, '#9fd8e8', 200);
          burst(this.particles, ship.x, ship.y, 10, '#b0703a', 140);
          this.sound.crash();
          break;
        }
      }
    }

    // --- Resolusi kapal: berlabuh atau karam (tiap karam = 1 nyawa).
    for (const ship of this.ships) {
      if (ship.docked) {
        this.shipsDocked++;
        this.waveDocked++;
        const pts = CONFIG.SCORE_DOCK + (this.wave - 1) * 25;
        this.score += pts;
        this.addFloater(CONFIG.HARBOR_X - 90, ship.y - 24, `SELAMAT +${pts}`, COLORS.good);
        burst(this.particles, CONFIG.HARBOR_X - 40, ship.y, 12, '#7dff9b', 150);
        this.sound.dock();
      } else if (ship.dead && ship.sinkT > 0) {
        this.shipsLost++;
        this.waveLost++;
        this.loseLife(ship.causeOfDeath === 'rock'
          ? 'Kapal karam di karang!'
          : 'Kapal hanyut dan karam!');
      }
    }
    this.ships = this.ships.filter((s) => !s.dead);
    this.crows = this.crows.filter((c) => !c.dead);

    // --- Gelombang selesai bila semua kapal sudah berlabuh / karam.
    if (this.waveShipsSpawned >= this.waveShipsTotal
      && this.ships.length === 0
      && this.waveState === 'playing') {
      this.waveState = 'clear';
      this.waveClearT = 0;
      const bonus = CONFIG.WAVE_CLEAR_BONUS * this.wave;
      this.score += bonus;
      this.addFloater(640, 300, `GELOMBANG ${this.wave} SELESAI  +${bonus}`, COLORS.hudText);
      this.sound.waveClear();
    }
  }

  // Selama banner gelombang-selesai, kapal yang tersisa tetap bergerak.
  updateShipsOnly(dt) {
    const harborMidY = (CONFIG.HARBOR_TOP + CONFIG.HARBOR_BOTTOM) / 2;
    for (const ship of this.ships) {
      ship.lit = pointInBeam(ship.x, ship.y, this.beamAngle);
      ship.update(dt, this.beamAngle, harborMidY);
    }
    this.ships = this.ships.filter((s) => !s.dead);
    for (const p of this.particles) p.update(dt);
    this.particles = this.particles.filter((p) => p.alive);
  }

  get isGameOver() {
    return this.lives <= 0;
  }

  get isWon() {
    return this.waveState === 'done';
  }
}
