// input.js — keyboard + mouse dalam satu tempat.
// Mouse mengarahkan sorot; panah kiri/kanan juga bisa; Spasi / klik
// menembakkan suar; R restart instan; M bisu; P jeda.

export class Input {
  constructor(canvas) {
    this.canvas = canvas;
    this.mouseX = canvas.width / 2;
    this.mouseY = canvas.height / 2;
    this.mouseInside = false;
    this.keys = new Set();
    this.pressed = new Set(); // tombol yang baru ditekan sejak frame lalu
    this.clicked = false; // klik mouse sejak frame lalu

    window.addEventListener('keydown', (e) => {
      if (['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown', ' '].includes(e.key)) {
        e.preventDefault();
      }
      if (!e.repeat) this.pressed.add(e.key.length === 1 ? e.key.toLowerCase() : e.key);
      this.keys.add(e.key.length === 1 ? e.key.toLowerCase() : e.key);
    });
    window.addEventListener('keyup', (e) => {
      this.keys.delete(e.key.length === 1 ? e.key.toLowerCase() : e.key);
    });
    canvas.addEventListener('mousemove', (e) => {
      const r = canvas.getBoundingClientRect();
      const sx = canvas.width / r.width;
      const sy = canvas.height / r.height;
      this.mouseX = (e.clientX - r.left) * sx;
      this.mouseY = (e.clientY - r.top) * sy;
      this.mouseInside = true;
    });
    canvas.addEventListener('mousedown', (e) => {
      e.preventDefault();
      this.clicked = true;
      const r = canvas.getBoundingClientRect();
      const sx = canvas.width / r.width;
      const sy = canvas.height / r.height;
      this.mouseX = (e.clientX - r.left) * sx;
      this.mouseY = (e.clientY - r.top) * sy;
      this.mouseInside = true;
    });
    canvas.addEventListener('mouseleave', () => {
      this.mouseInside = false;
    });
    // Sentuhan: jari mengarahkan sorot seperti mouse.
    canvas.addEventListener('touchstart', (e) => {
      e.preventDefault();
      const t = e.touches[0];
      const r = canvas.getBoundingClientRect();
      this.mouseX = (t.clientX - r.left) * (canvas.width / r.width);
      this.mouseY = (t.clientY - r.top) * (canvas.height / r.height);
      this.mouseInside = true;
      this.clicked = true;
    }, { passive: false });
    canvas.addEventListener('touchmove', (e) => {
      e.preventDefault();
      const t = e.touches[0];
      const r = canvas.getBoundingClientRect();
      this.mouseX = (t.clientX - r.left) * (canvas.width / r.width);
      this.mouseY = (t.clientY - r.top) * (canvas.height / r.height);
    }, { passive: false });
  }

  isDown(key) {
    return this.keys.has(key);
  }

  wasPressed(key) {
    return this.pressed.has(key);
  }

  // Dipanggil di akhir tiap frame: tombol sekali-tekan hangus.
  endFrame() {
    this.pressed.clear();
    this.clicked = false;
  }
}
