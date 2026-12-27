// Draws what lesson 10 computes. The rules are in cells.wasm; this file only seeds and paints.
const SIDE = 72;
const SIZE = SIDE * SIDE;
const canvas = document.getElementById("cells");
const paper = canvas.getContext("2d");
const toggle = document.getElementById("toggle");
const status = document.getElementById("scope-status");

async function open() {
  const url = new URL("cells.wasm", import.meta.url);
  const { instance } = await WebAssembly.instantiate(await (await fetch(url)).arrayBuffer());
  const { memory, blood_alloc, cells_step, __wasm_call_ctors } = instance.exports;
  __wasm_call_ctors?.();
  let grid = blood_alloc(SIZE, 16) >>> 0;
  let next = blood_alloc(SIZE, 16) >>> 0;
  return {
    cells: () => new Uint8Array(memory.buffer, grid, SIZE),
    step() {
      if (cells_step(grid, SIZE, next, SIZE, SIDE) !== 1) throw new Error("cells_step refused the grid");
      [grid, next] = [next, grid];
    },
  };
}

function start(slide) {
  const scale = canvas.width / SIDE;
  const tint = (age) => {
    const t = Math.min(age - 1, 24) / 24;
    return `rgb(${Math.round(222 - 122 * t)} ${Math.round(44 - 32 * t)} ${Math.round(52 - 28 * t)})`;
  };
  const shades = Array.from({ length: 256 }, (_, age) => tint(Math.max(age, 1)));

  function draw() {
    paper.clearRect(0, 0, canvas.width, canvas.height);
    slide.cells().forEach((age, i) => {
      if (!age) return;
      const x = ((i % SIDE) + 0.5) * scale;
      const y = (Math.floor(i / SIDE) + 0.5) * scale;
      paper.fillStyle = shades[age];
      paper.beginPath();
      paper.arc(x, y, scale * 0.5, 0, 7);
      paper.fill();
      // Red cells are thinner in the middle.
      paper.fillStyle = "rgb(255 255 255 / 0.2)";
      paper.beginPath();
      paper.arc(x, y, scale * 0.2, 0, 7);
      paper.fill();
    });
  }

  function seed() {
    slide.cells().forEach((_, i, cells) => (cells[i] = Math.random() < 0.28 ? 1 : 0));
    // Let the first rush settle, so old and new cells show up side by side.
    for (let i = 0; i < 30; i++) slide.step();
    draw();
  }

  let running = !matchMedia("(prefers-reduced-motion: reduce)").matches;
  let visible = true;
  let last = 0;
  let drawing = false;
  const label = () => (toggle.textContent = running ? "Pause" : "Play");

  function frame(now) {
    if (running && visible && !drawing && now - last > 110) {
      last = now;
      slide.step();
      draw();
    }
    requestAnimationFrame(frame);
  }

  const add = (event) => {
    const box = canvas.getBoundingClientRect();
    const cx = Math.floor(((event.clientX - box.left) / box.width) * SIDE);
    const cy = Math.floor(((event.clientY - box.top) / box.height) * SIDE);
    const cells = slide.cells();
    for (const [dx, dy] of [[0, 0], [1, 0], [0, 1], [-1, 0], [1, -1]]) {
      cells[((cy + dy + SIDE) % SIDE) * SIDE + ((cx + dx + SIDE) % SIDE)] = 1;
    }
    draw();
  };
  canvas.addEventListener("pointerdown", (e) => {
    drawing = true;
    canvas.setPointerCapture(e.pointerId);
    add(e);
  });
  canvas.addEventListener("pointermove", (e) => drawing && add(e));
  for (const end of ["pointerup", "pointercancel"]) canvas.addEventListener(end, () => (drawing = false));

  toggle.addEventListener("click", () => {
    running = !running;
    label();
  });
  document.getElementById("reseed").addEventListener("click", seed);
  new IntersectionObserver(([entry]) => (visible = entry.isIntersecting)).observe(canvas);

  document.getElementById("controls").hidden = false;
  label();
  seed();
  requestAnimationFrame(frame);
}

open().then(start, () => {
  status.textContent = "The WebAssembly file did not load, so there is nothing on the slide. Reload to try again.";
});
