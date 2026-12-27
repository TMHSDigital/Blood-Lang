// Draws what lesson 10 computes. The rules are in cells.wasm; this file only seeds and paints.
const canvas = document.getElementById("cells");
// One canvas pixel per cell. A narrow screen gets a smaller, squarer grid.
if (matchMedia("(max-width: 48rem)").matches) [canvas.width, canvas.height] = [64, 48];
const { width: WIDTH, height: HEIGHT } = canvas;
const SIZE = WIDTH * HEIGHT;
const paper = canvas.getContext("2d");
const toggle = document.getElementById("toggle");
const status = document.getElementById("life-status");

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
      if (cells_step(grid, SIZE, next, SIZE, WIDTH) !== 1) throw new Error("cells_step refused the grid");
      [grid, next] = [next, grid];
    },
  };
}

function start(life) {
  const image = paper.createImageData(WIDTH, HEIGHT);
  const dark = matchMedia("(prefers-color-scheme: dark)");

  // New cells are blue, and settle into the text colour as they age.
  function draw() {
    const [young, old] = dark.matches ? [[125, 180, 255], [236, 238, 240]] : [[21, 89, 183], [27, 29, 32]];
    life.cells().forEach((age, i) => {
      const t = Math.min(age, 12) / 12;
      for (let c = 0; c < 3; c++) image.data[i * 4 + c] = young[c] + (old[c] - young[c]) * t;
      image.data[i * 4 + 3] = age ? 255 : 0;
    });
    paper.putImageData(image, 0, 0);
  }
  dark.addEventListener("change", draw);

  function seed() {
    life.cells().forEach((_, i, cells) => (cells[i] = Math.random() < 0.28 ? 1 : 0));
    // Let the first rush settle, so old and new cells show up side by side.
    for (let i = 0; i < 30; i++) life.step();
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
      life.step();
      draw();
    }
    requestAnimationFrame(frame);
  }

  const add = (event) => {
    const box = canvas.getBoundingClientRect();
    const cx = Math.floor(((event.clientX - box.left) / box.width) * WIDTH);
    const cy = Math.floor(((event.clientY - box.top) / box.height) * HEIGHT);
    const cells = life.cells();
    for (const [dx, dy] of [[0, 0], [1, 0], [0, 1], [-1, 0], [1, -1]]) {
      cells[((cy + dy + HEIGHT) % HEIGHT) * WIDTH + ((cx + dx + WIDTH) % WIDTH)] = 1;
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
  status.textContent = "The WebAssembly file did not load, so the grid is empty. Reload to try again.";
});
