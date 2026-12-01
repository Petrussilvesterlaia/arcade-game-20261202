// config.js — semua angka penyeimbang game PENJAGA MERCUSUAR.
// Satu tempat untuk tuning: tidak ada angka ajaib tersebar di logika.

export const CONFIG = {
  // Kanvas logis (diskalakan CSS ke jendela, rasio tetap 16:9).
  VIEW_W: 1280,
  VIEW_H: 720,

  // Arena laut: langit di atas, laut di bawah garis horizon.
  HORIZON_Y: 150,
  SEA_TOP: 168,
  SEA_BOTTOM: 700,

  // Mercusuar (kiri) dan pelabuhan (kanan).
  LIGHTHOUSE_X: 118,
  LIGHTHOUSE_Y: 430,
  LAMP_X: 118,
  LAMP_Y: 330,
  BEAM_LENGTH: 1120,
  BEAM_HALF_ANGLE: 0.16, // radian; lebar sorot ~18 derajat
  BEAM_MIN_ANGLE: -1.15, // sorot tidak boleh menunjuk ke langit
  BEAM_MAX_ANGLE: 1.15,
  HARBOR_X: 1208,
  HARBOR_TOP: 240,
  HARBOR_BOTTOM: 640,

  // Nyawa dan gelombang.
  START_LIVES: 3,
  SHIPS_PER_WAVE_BASE: 3, // gelombang n mengirim 3 + n kapal
  MAX_WAVES_FOR_WIN: 5, // setelah gelombang 5: layar MENANG
  WAVE_CLEAR_BONUS: 150,

  // Kapal.
  SHIP_LIT_SPEED: 96, // piksel/detik saat disorot
  SHIP_DARK_SPEED: 34, // piksel/detik saat gelap
  SHIP_DRIFT_DOWN: 18, // hanyut ke bawah saat gelap (menuju karang)
  SHIP_RADIUS: 22,
  SHIP_SPAWN_GAP: 1.35, // detik antar kapal dalam satu gelombang

  // Karang.
  ROCK_BASE_COUNT: 5,
  ROCK_PER_WAVE: 1,
  ROCK_MAX_COUNT: 10,
  ROCK_RADIUS_MIN: 20,
  ROCK_RADIUS_MAX: 34,
  NEAR_MISS_DIST: 30, // jarak kapal-karang untuk bonus NEKAT

  // Gagak badai.
  CROW_SPEED_BASE: 66,
  CROW_SPEED_PER_WAVE: 9,
  CROW_SPAWN_BASE: 3.2, // detik antar gagak (gelombang 1)
  CROW_SPAWN_MIN: 1.0,
  CROW_RADIUS: 15,
  CROW_SCORCH_TIME: 0.30, // detik di dalam sorot sampai hangus
  CROW_LAMP_HIT_DIST: 46, // jarak ke lampu = lampu kena

  // Suar (flare): tembakan pemain.
  FLARE_COOLDOWN: 1.5, // detik
  FLARE_RANGE: 1120,

  // Skor.
  SCORE_DOCK: 100,
  SCORE_NEAR_MISS: 50,
  SCORE_ZAP: 25,
  COMBO_WINDOW: 4.0, // detik; zap beruntun menaikkan pengali
  COMBO_MAX: 8,

  // Nuansa.
  FOG_PER_WAVE: 0.05, // kabut menebal tiap gelombang (0..0.3)
  SHAKE_ON_HIT: 14, // piksel guncang saat lampu kena
  FLASH_ON_HIT: 0.35, // detik kilat merah saat lampu kena
};

export const COLORS = {
  skyTop: '#0b1030',
  skyMid: '#1b2a52',
  seaDeep: '#06283d',
  seaMid: '#0a4a63',
  seaLight: '#0f6b84',
  beamCore: 'rgba(255, 236, 160, 0.55)',
  beamEdge: 'rgba(255, 214, 90, 0.10)',
  lampGlow: '#ffe9a3',
  rock: '#3a3f4d',
  rockTop: '#565d70',
  hullWood: '#b0703a',
  hullDark: '#7a4a24',
  sail: '#f4ead2',
  sailStripe: '#d94f3d',
  crow: '#14121c',
  crowEye: '#ffb347',
  hudText: '#ffe9a3',
  hudDim: '#9fb4c8',
  danger: '#ff5a4e',
  good: '#7dff9b',
};
