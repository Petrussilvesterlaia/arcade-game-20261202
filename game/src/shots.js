// shots.js — staging deterministik untuk tangkapan layar.
// ?shot=start|play|end|win&seed=N membangun satu keadaan tetap dari
// World, lalu main.js menggambarnya tanpa perlu memainkan game.
// Bukan gameplay: hanya panggung foto.

import { CONFIG } from './config.js';
import { Ship, Crow, Rock } from './entities.js';
import { makeRng, range } from './rng.js';

export function stageShot(world, shot, seed) {
  const rng = makeRng(seed * 7919 + 13);
  world.reset();
  world.rng = rng;
  world.placeRocks();

  if (shot === 'start') {
    // Layar judul: beberapa kapal berlayar di bawah sorot, gagak jauh.
    world.beamAngle = 0.32;
    world.waveDocked = 1; // 4 kapal gelombang 1 - 1 selamat = 3 tersisa
    world.ships.push(new Ship(430, 330, 1));
    world.ships.push(new Ship(250, 480, 1));
    world.ships.push(new Ship(620, 560, 1));
    world.ships[0].lit = true;
    world.ships[1].lit = true;
    world.crows.push(new Crow(980, 240, 70));
    world.crows.push(new Crow(1120, 300, 70));
    world.score = 0;
    return 'title';
  }

  if (shot === 'play') {
    // Tengah permainan: skor berjalan, kombo aktif, kapal + gagak ramai.
    world.score = 1240;
    world.lives = 2;
    world.wave = 3;
    world.waveShipsTotal = 6; // gelombang 3 = 3+3 kapal; 6 - 1 selamat = 5 tersisa
    world.combo = 4;
    world.comboTimer = 2.5;
    world.beamAngle = 0.42;
    world.shipsDocked = 1; // 6 kapal gelombang 3 - 1 selamat = 5 tersisa, sesuai layar
    world.waveDocked = 1;
    world.zaps = 11;
    const shipYs = [300, 420, 520, 600, 360];
    shipYs.forEach((y, i) => {
      const s = new Ship(300 + i * 130, y, 1);
      s.lit = i % 2 === 0;
      world.ships.push(s);
    });
    world.crows.push(new Crow(760, 250, 80));
    world.crows.push(new Crow(900, 330, 80));
    world.crows.push(new Crow(1040, 210, 80));
    world.crows[0].scorch = 0.7;
    world.crows[1].scorch = 0.25;
    world.rocks = [
      new Rock(560, 470, 30),
      new Rock(830, 600, 26),
      new Rock(700, 260, 22),
      new Rock(1010, 480, 28),
    ];
    world.addFloater(700, 260, '+100', '#7dff9b');
    world.addFloater(900, 300, '+50 x4', '#7dff9b');
    return 'playing';
  }

  if (shot === 'end') {
    // Game over: lampu padam semua, skor akhir besar, alasan jelas.
    world.score = 2480;
    world.lives = 0;
    world.wave = 4;
    world.waveShipsTotal = 13; // 13 - 12 selamat = 1 tersisa (kapal yang tenggelam)
    world.shipsDocked = 12;
    world.waveDocked = 12;
    world.zaps = 19;
    world.comboBest = 6;
    world.lastEvent = 'Gagak badai mematikan lampu!';
    world.beamAngle = -0.2;
    const s = new Ship(480, 520, 1);
    s.sinkT = 0.5;
    world.ships.push(s);
    world.crows.push(new Crow(180, 300, 70));
    return 'over';
  }

  if (shot === 'win') {
    // Layar menang: gelombang 5 dilewati, skor akhir, kapal berlabuh.
    world.score = 5310;
    world.lives = 2;
    world.wave = 5;
    world.waveState = 'done';
    world.waveShipsTotal = 22; // 22 - 21 selamat = 1 tersisa, sesuai kapal di layar
    world.shipsDocked = 21;
    world.waveDocked = 21;
    world.zaps = 34;
    world.comboBest = 8;
    world.beamAngle = 0.1;
    world.ships.push(new Ship(1150, 420, 1));
    world.ships[0].lit = true;
    world.crows.push(new Crow(900, 220, 70));
    return 'win';
  }

  return 'title';
}
