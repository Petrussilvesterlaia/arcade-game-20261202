// render.js — semua gambar di kanvas: langit, laut, mercusuar, sorot,
// kapal, gagak, HUD, dan layar judul / game over / menang.
// Tidak ada logika skor di sini; hanya membaca keadaan World.

import { CONFIG, COLORS } from './config.js';

export class Renderer {
  constructor(canvas) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d');
    this.time = 0;
    this.stars = [];
    for (let i = 0; i < 90; i++) {
      this.stars.push({
        x: Math.random() * CONFIG.VIEW_W,
        y: Math.random() * (CONFIG.HORIZON_Y - 14),
        r: 0.6 + Math.random() * 1.5,
        tw: Math.random() * Math.PI * 2,
      });
    }
  }

  draw(world, state, best) {
    const ctx = this.ctx;
    this.time += 1 / 60;
    ctx.save();
    // Guncang layar saat lampu kena.
    if (world.shake > 0) {
      ctx.translate((Math.random() - 0.5) * world.shake, (Math.random() - 0.5) * world.shake);
    }
    this.drawSky(ctx);
    this.drawSea(ctx);
    this.drawRocks(ctx, world);
    this.drawHarbor(ctx, world);
    this.drawShips(ctx, world);
    this.drawCrows(ctx, world);
    this.drawLighthouse(ctx, world);
    this.drawBeam(ctx, world);
    this.drawParticles(ctx, world);
    this.drawFloaters(ctx, world);
    this.drawFog(ctx, world);
    this.drawHud(ctx, world, state);
    if (state === 'title') this.drawTitle(ctx, world);
    if (state === 'clear') this.drawWaveClear(ctx, world);
    if (state === 'over') this.drawGameOver(ctx, world, best);
    if (state === 'win') this.drawWin(ctx, world, best);
    if (state === 'paused') this.drawPaused(ctx);
    if (world.flash > 0) {
      ctx.fillStyle = `rgba(255, 60, 40, ${world.flash * 0.55})`;
      ctx.fillRect(-20, -20, CONFIG.VIEW_W + 40, CONFIG.VIEW_H + 40);
    }
    ctx.restore();
  }

  drawSky(ctx) {
    const g = ctx.createLinearGradient(0, 0, 0, CONFIG.HORIZON_Y + 30);
    g.addColorStop(0, COLORS.skyTop);
    g.addColorStop(1, COLORS.skyMid);
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, CONFIG.VIEW_W, CONFIG.HORIZON_Y + 30);
    // Bintang berkelip.
    for (const s of this.stars) {
      const a = 0.35 + 0.6 * Math.abs(Math.sin(this.time * 1.4 + s.tw));
      ctx.fillStyle = `rgba(255, 250, 220, ${a.toFixed(2)})`;
      ctx.beginPath();
      ctx.arc(s.x, s.y, s.r, 0, Math.PI * 2);
      ctx.fill();
    }
    // Bulan sabit (digeser kiri agar tidak menabrak label GELOMBANG).
    ctx.fillStyle = '#f6ead0';
    ctx.beginPath();
    ctx.arc(1085, 84, 34, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = COLORS.skyMid;
    ctx.beginPath();
    ctx.arc(1099, 74, 30, 0, Math.PI * 2);
    ctx.fill();
    // Awan gelap bergerak pelan.
    ctx.fillStyle = 'rgba(20, 28, 52, 0.85)';
    for (let i = 0; i < 3; i++) {
      const cx = ((this.time * 6 + i * 430) % 1500) - 120;
      const cy = 34 + i * 36;
      ctx.beginPath();
      ctx.ellipse(cx, cy, 110, 16, 0, 0, Math.PI * 2);
      ctx.ellipse(cx + 70, cy + 8, 80, 13, 0, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  drawSea(ctx) {
    const g = ctx.createLinearGradient(0, CONFIG.SEA_TOP, 0, CONFIG.VIEW_H);
    g.addColorStop(0, COLORS.seaLight);
    g.addColorStop(0.45, COLORS.seaMid);
    g.addColorStop(1, COLORS.seaDeep);
    ctx.fillStyle = g;
    ctx.fillRect(0, CONFIG.SEA_TOP, CONFIG.VIEW_W, CONFIG.VIEW_H - CONFIG.SEA_TOP);
    // Garis ombak yang bergerak.
    ctx.strokeStyle = 'rgba(160, 220, 235, 0.20)';
    ctx.lineWidth = 2;
    for (let row = 0; row < 5; row++) {
      const y = CONFIG.SEA_TOP + 42 + row * 104;
      ctx.beginPath();
      for (let x = 0; x <= CONFIG.VIEW_W; x += 16) {
        const yy = y + Math.sin(x * 0.02 + this.time * 1.6 + row * 2.1) * 5;
        if (x === 0) ctx.moveTo(x, yy);
        else ctx.lineTo(x, yy);
      }
      ctx.stroke();
    }
    // Kilau bulan di permukaan laut.
    ctx.fillStyle = 'rgba(246, 234, 208, 0.10)';
    for (let i = 0; i < 12; i++) {
      const w = 60 + Math.random() * 0; // lebar tetap, posisi bergoyang
      const x = 1080 + Math.sin(this.time * 0.9 + i) * 26;
      const y = CONFIG.SEA_TOP + 18 + i * 42;
      ctx.fillRect(x - w / 2, y, w, 5);
    }
  }

  drawRocks(ctx, world) {
    for (const rock of world.rocks) {
      ctx.fillStyle = COLORS.rock;
      ctx.beginPath();
      ctx.moveTo(rock.x + rock.spikes[0].len * Math.cos(rock.spikes[0].a),
        rock.y + rock.spikes[0].len * Math.sin(rock.spikes[0].a));
      for (const s of rock.spikes) {
        ctx.lineTo(rock.x + s.len * Math.cos(s.a), rock.y + s.len * Math.sin(s.a));
      }
      ctx.closePath();
      ctx.fill();
      // Puncak karang yang lebih terang + buih ombak.
      ctx.fillStyle = COLORS.rockTop;
      ctx.beginPath();
      ctx.ellipse(rock.x, rock.y - rock.r * 0.45, rock.r * 0.55, rock.r * 0.3, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = 'rgba(220, 245, 255, 0.5)';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(rock.x, rock.y, rock.r + 4 + Math.sin(this.time * 2 + rock.x) * 2, 0.4, Math.PI - 0.4);
      ctx.stroke();
    }
  }

  drawHarbor(ctx, world) {
    const x = CONFIG.HARBOR_X;
    const top = CONFIG.HARBOR_TOP;
    const bot = CONFIG.HARBOR_BOTTOM;
    // Dermaga kayu + gerbang cahaya tempat kapal berlabuh.
    ctx.fillStyle = '#5d4126';
    ctx.fillRect(x - 14, top - 26, 60, bot - top + 52);
    ctx.fillStyle = '#7a5732';
    for (let y = top - 20; y < bot + 20; y += 26) {
      ctx.fillRect(x - 14, y, 60, 5);
    }
    const pulse = 0.55 + 0.35 * Math.sin(this.time * 3);
    const g = ctx.createLinearGradient(x - 60, 0, x + 10, 0);
    g.addColorStop(0, 'rgba(125, 255, 155, 0)');
    g.addColorStop(1, `rgba(125, 255, 155, ${pulse.toFixed(2)})`);
    ctx.fillStyle = g;
    ctx.fillRect(x - 60, top, 70, bot - top);
    ctx.fillStyle = COLORS.good;
    ctx.font = 'bold 20px sans-serif';
    ctx.textAlign = 'right';
    ctx.fillText('PELABUHAN', 1272, top - 40);
    ctx.textAlign = 'center';
    // Lampu pelabuhan.
    ctx.fillStyle = '#ffe9a3';
    ctx.beginPath();
    ctx.arc(x + 16, top - 8, 7, 0, Math.PI * 2);
    ctx.arc(x + 16, bot + 8, 7, 0, Math.PI * 2);
    ctx.fill();
    void world;
  }

  drawShips(ctx, world) {
    for (const ship of world.ships) {
      const bob = Math.sin(ship.bobPhase) * 3;
      const x = ship.x;
      const y = ship.y + bob;
      ctx.save();
      if (ship.sinkT > 0) {
        // Tenggelam: miring dan turun.
        ctx.translate(x, y + ship.sinkT * 30);
        ctx.rotate(ship.sinkT * 0.9);
        ctx.globalAlpha = Math.max(0, 1 - ship.sinkT);
      } else {
        ctx.translate(x, y);
      }
      // Lambung kayu.
      ctx.fillStyle = ship.hullTint;
      ctx.beginPath();
      ctx.moveTo(-24, -4);
      ctx.lineTo(24, -4);
      ctx.lineTo(18, 10);
      ctx.lineTo(-16, 10);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = 'rgba(0,0,0,0.25)';
      ctx.fillRect(-24, 4, 48, 6);
      // Tiang + layar.
      ctx.fillStyle = '#4a3220';
      ctx.fillRect(-1.5, -34, 3, 32);
      ctx.fillStyle = COLORS.sail;
      ctx.beginPath();
      ctx.moveTo(0, -34);
      ctx.lineTo(0, -6);
      ctx.lineTo(19, -6);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = COLORS.sailStripe;
      ctx.beginPath();
      ctx.moveTo(0, -34);
      ctx.lineTo(0, -6);
      ctx.lineTo(-16, -6);
      ctx.closePath();
      ctx.fill();
      // Lampu kapal menyala bila disorot — kapal yang aman terlihat jelas.
      if (ship.lit) {
        ctx.fillStyle = '#ffe9a3';
        ctx.beginPath();
        ctx.arc(14, -8, 4, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = 'rgba(255, 233, 163, 0.5)';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(14, -8, 8 + Math.sin(this.time * 6) * 2, 0, Math.PI * 2);
        ctx.stroke();
      }
      ctx.restore();
    }
  }

  drawCrows(ctx, world) {
    for (const crow of world.crows) {
      const flap = Math.sin(crow.flap) * 0.9;
      const x = crow.x;
      const y = crow.y;
      ctx.save();
      ctx.translate(x, y);
      // Gagak hangus memerah saat disorot.
      const heat = crow.scorch;
      ctx.fillStyle = heat > 0.4 ? '#7a2a1e' : COLORS.crow;
      // Sayap mengepak.
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.lineTo(-16, -12 - flap * 10);
      ctx.lineTo(-4, 2);
      ctx.closePath();
      ctx.fill();
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.lineTo(-16, 12 + flap * 10);
      ctx.lineTo(-4, -2);
      ctx.closePath();
      ctx.fill();
      // Badan + kepala + paruh.
      ctx.beginPath();
      ctx.ellipse(0, 0, 14, 8, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.beginPath();
      ctx.arc(12, -3, 6, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#ffcf5e';
      ctx.beginPath();
      ctx.moveTo(17, -4);
      ctx.lineTo(25, -1);
      ctx.lineTo(17, 0);
      ctx.closePath();
      ctx.fill();
      // Mata menyala.
      ctx.fillStyle = COLORS.crowEye;
      ctx.beginPath();
      ctx.arc(13, -5, 2, 0, Math.PI * 2);
      ctx.fill();
      // Meter hangus di atas gagak.
      if (heat > 0.05) {
        ctx.fillStyle = 'rgba(0,0,0,0.5)';
        ctx.fillRect(-14, -26, 28, 5);
        ctx.fillStyle = heat > 0.6 ? '#ff5a3d' : '#ffcf5e';
        ctx.fillRect(-14, -26, 28 * heat, 5);
      }
      ctx.restore();
    }
  }

  drawLighthouse(ctx, world) {
    const x = CONFIG.LIGHTHOUSE_X;
    const y = CONFIG.LIGHTHOUSE_Y;
    // Pulau batu di kaki mercusuar.
    ctx.fillStyle = COLORS.rock;
    ctx.beginPath();
    ctx.ellipse(x, y + 58, 86, 26, 0, Math.PI, 0);
    ctx.fill();
    ctx.fillStyle = COLORS.rockTop;
    ctx.beginPath();
    ctx.ellipse(x - 20, y + 48, 40, 10, -0.2, Math.PI, 0);
    ctx.fill();
    // Menara bergaris merah-putih.
    ctx.fillStyle = '#e8e2d2';
    ctx.beginPath();
    ctx.moveTo(x - 26, y + 52);
    ctx.lineTo(x - 16, y - 96);
    ctx.lineTo(x + 16, y - 96);
    ctx.lineTo(x + 26, y + 52);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#c0392b';
    ctx.beginPath();
    ctx.moveTo(x - 23.5, y + 22);
    ctx.lineTo(x - 19.5, y - 8);
    ctx.lineTo(x + 19.5, y - 8);
    ctx.lineTo(x + 23.5, y + 22);
    ctx.closePath();
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(x - 20.5, y - 62);
    ctx.lineTo(x - 17.5, y - 88);
    ctx.lineTo(x + 17.5, y - 88);
    ctx.lineTo(x + 20.5, y - 62);
    ctx.closePath();
    ctx.fill();
    // Ruang lampu + kubah.
    ctx.fillStyle = '#2c2c38';
    ctx.fillRect(x - 20, y - 122, 40, 28);
    const glow = 0.6 + 0.4 * Math.sin(this.time * 2.4);
    ctx.fillStyle = `rgba(255, 233, 163, ${glow.toFixed(2)})`;
    ctx.beginPath();
    ctx.arc(x, y - 108, 13, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#c0392b';
    ctx.beginPath();
    ctx.moveTo(x - 22, y - 122);
    ctx.lineTo(x, y - 140);
    ctx.lineTo(x + 22, y - 122);
    ctx.closePath();
    ctx.fill();
    void world;
  }

  drawBeam(ctx, world) {
    const a = world.beamAngle;
    const x = CONFIG.LAMP_X;
    const y = CONFIG.LAMP_Y;
    const len = CONFIG.BEAM_LENGTH;
    const half = CONFIG.BEAM_HALF_ANGLE;
    // Kerucut sorot: dua lapis, inti terang + tepi lembut.
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    const grad = ctx.createRadialGradient(x, y, 20, x, y, len);
    grad.addColorStop(0, 'rgba(255, 236, 160, 0.34)');
    grad.addColorStop(0.6, 'rgba(255, 214, 90, 0.14)');
    grad.addColorStop(1, 'rgba(255, 214, 90, 0)');
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.arc(x, y, len, a - half, a + half);
    ctx.closePath();
    ctx.fill();
    // Inti sorot yang lebih sempit dan terang.
    const core = ctx.createRadialGradient(x, y, 10, x, y, len);
    core.addColorStop(0, 'rgba(255, 246, 200, 0.5)');
    core.addColorStop(1, 'rgba(255, 236, 160, 0)');
    ctx.fillStyle = core;
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.arc(x, y, len, a - half * 0.45, a + half * 0.45);
    ctx.closePath();
    ctx.fill();
    // Kilat suar: lingkaran cahaya saat flare aktif.
    if (world.flareActive > 0) {
      const fa = world.flareActive / 0.45;
      ctx.fillStyle = `rgba(255, 240, 180, ${(0.5 * fa).toFixed(2)})`;
      ctx.beginPath();
      ctx.arc(x, y, 60 + (1 - fa) * 320, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }

  drawParticles(ctx, world) {
    for (const p of world.particles) {
      ctx.globalAlpha = p.alpha;
      ctx.fillStyle = p.color;
      ctx.fillRect(p.x - p.size / 2, p.y - p.size / 2, p.size, p.size);
    }
    ctx.globalAlpha = 1;
  }

  drawFloaters(ctx, world) {
    ctx.textAlign = 'center';
    ctx.font = 'bold 20px sans-serif';
    for (const f of world.floaters) {
      ctx.globalAlpha = Math.max(0, Math.min(1, f.life));
      ctx.fillStyle = f.color;
      ctx.fillText(f.text, f.x, f.y);
    }
    ctx.globalAlpha = 1;
  }

  drawFog(ctx, world) {
    const fog = world.fog;
    if (fog <= 0) return;
    const g = ctx.createLinearGradient(0, 0, CONFIG.VIEW_W, 0);
    g.addColorStop(0, 'rgba(160, 180, 200, 0)');
    g.addColorStop(1, `rgba(160, 180, 200, ${fog.toFixed(2)})`);
    ctx.fillStyle = g;
    ctx.fillRect(0, CONFIG.SEA_TOP, CONFIG.VIEW_W, CONFIG.VIEW_H - CONFIG.SEA_TOP);
  }

  drawHud(ctx, world, state) {
    ctx.textAlign = 'left';
    // Papan skor di atas tengah.
    ctx.fillStyle = 'rgba(6, 16, 32, 0.55)';
    ctx.fillRect(480, 8, 320, 54);
    ctx.strokeStyle = 'rgba(255, 233, 163, 0.4)';
    ctx.lineWidth = 1;
    ctx.strokeRect(480, 8, 320, 54);
    ctx.fillStyle = COLORS.hudDim;
    ctx.font = 'bold 13px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('SKOR', 640, 26);
    ctx.fillStyle = COLORS.hudText;
    ctx.font = 'bold 30px sans-serif';
    ctx.fillText(String(world.score), 640, 54);

    // Nyawa = lampu mercusuar, di sudut kiri atas.
    ctx.textAlign = 'left';
    ctx.fillStyle = COLORS.hudDim;
    ctx.font = 'bold 13px sans-serif';
    ctx.fillText('LAMPU', 18, 26);
    for (let i = 0; i < CONFIG.START_LIVES; i++) {
      const lx = 30 + i * 34;
      const ly = 44;
      const lit = i < world.lives;
      ctx.fillStyle = lit ? '#ffe9a3' : 'rgba(120, 120, 120, 0.35)';
      ctx.beginPath();
      ctx.arc(lx, ly, 10, 0, Math.PI * 2);
      ctx.fill();
      if (lit) {
        ctx.strokeStyle = 'rgba(255, 233, 163, 0.5)';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(lx, ly, 15, 0, Math.PI * 2);
        ctx.stroke();
      } else {
        ctx.strokeStyle = 'rgba(120,120,120,0.5)';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(lx - 7, ly - 7);
        ctx.lineTo(lx + 7, ly + 7);
        ctx.moveTo(lx + 7, ly - 7);
        ctx.lineTo(lx - 7, ly + 7);
        ctx.stroke();
      }
    }

    // Gelombang di sudut kanan atas + kapal tersisa.
    ctx.textAlign = 'right';
    ctx.fillStyle = COLORS.hudDim;
    ctx.font = 'bold 13px sans-serif';
    ctx.fillText('GELOMBANG', 1262, 26);
    ctx.fillStyle = COLORS.hudText;
    ctx.font = 'bold 30px sans-serif';
    ctx.fillText(String(world.wave), 1262, 54);
    ctx.fillStyle = COLORS.hudDim;
    ctx.font = 'bold 13px sans-serif';
    const left = world.waveShipsLeft;
    ctx.fillText(`kapal tersisa: ${Math.max(0, left)}`, 1262, 74);

    // Combo + cooldown suar di bawah papan skor.
    if (world.combo > 1) {
      ctx.textAlign = 'center';
      ctx.fillStyle = '#ffcf5e';
      ctx.font = 'bold 18px sans-serif';
      ctx.fillText(`KOMBO x${world.combo}`, 640, 84);
    }
    if (world.flareCooldown > 0 && state === 'playing') {
      ctx.textAlign = 'center';
      ctx.fillStyle = COLORS.hudDim;
      ctx.font = '13px sans-serif';
      ctx.fillText(`suar siap ${world.flareCooldown.toFixed(1)} dtk`, 640, 84);
    }
    // Alasan kematian terakhir, singkat, di bawah layar.
    if (world.lastEvent && state === 'playing') {
      ctx.textAlign = 'center';
      ctx.fillStyle = COLORS.danger;
      ctx.font = 'bold 16px sans-serif';
      ctx.fillText(world.lastEvent, 640, 700);
    }
  }

  panel(ctx, x, y, w, h) {
    ctx.fillStyle = 'rgba(5, 14, 30, 0.82)';
    ctx.fillRect(x, y, w, h);
    ctx.strokeStyle = 'rgba(255, 233, 163, 0.55)';
    ctx.lineWidth = 2;
    ctx.strokeRect(x, y, w, h);
  }

  drawTitle(ctx, world) {
    ctx.fillStyle = 'rgba(4, 10, 24, 0.45)';
    ctx.fillRect(0, 0, CONFIG.VIEW_W, CONFIG.VIEW_H);
    this.panel(ctx, 300, 150, 680, 400);
    ctx.textAlign = 'center';
    ctx.fillStyle = COLORS.hudText;
    ctx.font = 'bold 54px sans-serif';
    ctx.fillText('PENJAGA', 640, 230);
    ctx.fillText('MERCUSUAR', 640, 292);
    ctx.fillStyle = COLORS.hudDim;
    ctx.font = '20px sans-serif';
    ctx.fillText('Sorot lampumu adalah satu-satunya jalan pulang kapal.', 640, 336);
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 22px sans-serif';
    ctx.fillText('Arahkan sorot dengan MOUSE / ← →', 640, 386);
    ctx.fillText('SPASI / KLIK: tembak suar penghangus gagak', 640, 416);
    ctx.fillStyle = COLORS.good;
    ctx.font = '20px sans-serif';
    ctx.fillText('Kapal selamat = skor  •  Gagak hangus = kombo', 640, 452);
    ctx.fillStyle = COLORS.danger;
    ctx.fillText('Kapal karam atau lampu padam = 1 nyawa hilang', 640, 480);
    const blink = 0.8 + 0.2 * Math.sin(this.time * 4);
    ctx.fillStyle = `rgba(255, 233, 163, ${blink.toFixed(2)})`;
    ctx.font = 'bold 26px sans-serif';
    ctx.fillText('▶  KLIK / TEKAN SPASI UNTUK MULAI', 640, 528);
    void world;
  }

  drawWaveClear(ctx, world) {
    ctx.fillStyle = 'rgba(4, 10, 24, 0.35)';
    ctx.fillRect(0, 0, CONFIG.VIEW_W, CONFIG.VIEW_H);
    this.panel(ctx, 340, 250, 600, 170);
    ctx.textAlign = 'center';
    ctx.fillStyle = COLORS.good;
    ctx.font = 'bold 40px sans-serif';
    ctx.fillText(`GELOMBANG ${world.wave} SELESAI!`, 640, 312);
    ctx.fillStyle = COLORS.hudText;
    ctx.font = '22px sans-serif';
    ctx.fillText(`Bonus gelombang: +${CONFIG.WAVE_CLEAR_BONUS * world.wave}`, 640, 352);
    ctx.fillStyle = COLORS.hudDim;
    ctx.font = '18px sans-serif';
    ctx.fillText(world.wave >= CONFIG.MAX_WAVES_FOR_WIN
      ? 'Semua gelombang dilewati — kemenangan menanti!'
      : `Gelombang ${world.wave + 1} datang — badai makin kencang…`, 640, 386);
  }

  drawGameOver(ctx, world, best) {
    ctx.fillStyle = 'rgba(10, 4, 8, 0.6)';
    ctx.fillRect(0, 0, CONFIG.VIEW_W, CONFIG.VIEW_H);
    this.panel(ctx, 330, 150, 620, 400);
    ctx.textAlign = 'center';
    ctx.fillStyle = COLORS.danger;
    ctx.font = 'bold 52px sans-serif';
    ctx.fillText('LAMPU PADAM', 640, 228);
    ctx.fillStyle = COLORS.hudDim;
    ctx.font = '20px sans-serif';
    ctx.fillText(world.lastEvent || 'Badai memenangkan malam ini.', 640, 266);
    ctx.fillStyle = COLORS.hudDim;
    ctx.font = 'bold 16px sans-serif';
    ctx.fillText('SKOR AKHIR', 640, 320);
    ctx.fillStyle = COLORS.hudText;
    ctx.font = 'bold 64px sans-serif';
    ctx.fillText(String(world.score), 640, 386);
    ctx.fillStyle = COLORS.hudDim;
    ctx.font = '20px sans-serif';
    ctx.fillText(`Kapal selamat ${world.shipsDocked}  •  Gagak hangus ${world.zaps}`, 640, 426);
    ctx.fillText(`Kombo terbaik x${world.comboBest}  •  Gelombang ${world.wave}`, 640, 454);
    ctx.fillText(`Skor terbaik sesi ini: ${Math.max(best, world.score)}`, 640, 486);
    const blink = 0.8 + 0.2 * Math.sin(this.time * 4);
    ctx.fillStyle = `rgba(255, 233, 163, ${blink.toFixed(2)})`;
    ctx.font = 'bold 24px sans-serif';
    ctx.fillText('Tekan R untuk main lagi', 640, 524);
  }

  drawWin(ctx, world, best) {
    ctx.fillStyle = 'rgba(4, 16, 10, 0.55)';
    ctx.fillRect(0, 0, CONFIG.VIEW_W, CONFIG.VIEW_H);
    this.panel(ctx, 330, 150, 620, 400);
    ctx.textAlign = 'center';
    ctx.fillStyle = COLORS.good;
    ctx.font = 'bold 52px sans-serif';
    ctx.fillText('MENANG!', 640, 228);
    ctx.fillStyle = COLORS.hudDim;
    ctx.font = '20px sans-serif';
    ctx.fillText('Lima gelombang badai dilewati — semua kapal pulang.', 640, 266);
    ctx.fillStyle = COLORS.hudDim;
    ctx.font = 'bold 16px sans-serif';
    ctx.fillText('SKOR AKHIR', 640, 320);
    ctx.fillStyle = COLORS.hudText;
    ctx.font = 'bold 64px sans-serif';
    ctx.fillText(String(world.score), 640, 386);
    ctx.fillStyle = COLORS.hudDim;
    ctx.font = '20px sans-serif';
    ctx.fillText(`Kapal selamat ${world.shipsDocked}  •  Gagak hangus ${world.zaps}`, 640, 426);
    ctx.fillText(`Kombo terbaik x${world.comboBest}  •  Gelombang ${world.wave}`, 640, 454);
    ctx.fillText(`Skor terbaik sesi ini: ${Math.max(best, world.score)}`, 640, 486);
    const blink = 0.8 + 0.2 * Math.sin(this.time * 4);
    ctx.fillStyle = `rgba(255, 233, 163, ${blink.toFixed(2)})`;
    ctx.font = 'bold 24px sans-serif';
    ctx.fillText('Tekan R untuk main lagi', 640, 524);
  }

  drawPaused(ctx) {
    ctx.fillStyle = 'rgba(4, 10, 24, 0.55)';
    ctx.fillRect(0, 0, CONFIG.VIEW_W, CONFIG.VIEW_H);
    ctx.textAlign = 'center';
    ctx.fillStyle = COLORS.hudText;
    ctx.font = 'bold 44px sans-serif';
    ctx.fillText('JEDA', 640, 350);
    ctx.fillStyle = COLORS.hudDim;
    ctx.font = '20px sans-serif';
    ctx.fillText('Tekan P untuk lanjut', 640, 388);
  }
}
