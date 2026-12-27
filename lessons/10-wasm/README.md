# Into the browser

The same language builds WebAssembly. This lesson is the program behind the microscope on the [home page](https://tmhsdigital.github.io/Blood-Lang/): Conway's Game of Life.

A live cell with two or three live neighbours survives. An empty spot with exactly three comes alive. Everything else is empty next time round.

```blood
/// Writes the next generation into `next`. A live cell's number is its age.
pub fn step(grid: [u8], mut next: [u8], width: u64, height: u64) {
    for y in 0..height {
        for x in 0..width {
            let i = y * width + x
            let age = grid[i]
            next[i] = match neighbours(grid, width, height, x, y) {
                2 if age != 0 => older(age),
                3 => older(age),
                _ => 0,
            }
        }
    }
}
```

`[u8]` is a slice: a view of bytes that somebody else owns. `step` reads one and writes the other, and never allocates.

## The door to JavaScript

```blood
/// The function JavaScript calls. Each slice arrives as a pointer and a length.
/// Returns 0 without writing anything if the sizes do not match.
@export("cells_step")
pub fn cells_step(grid: [u8], mut next: [u8], width: u32) -> u32 {
```

An exported name has to be listed in the package file, so nothing leaves by accident:

```blood
    ffi: Ffi { symbols: ["cells_step"] }
```

Build it. This needs `wasm-ld`, which comes with LLVM:

```sh
blood build cells --target wasm32-unknown-unknown --emit cdylib --opt z -o cells.wasm
```

On the JavaScript side there is no glue library. Blood exports an allocator next to your function:

```js
const { instance } = await WebAssembly.instantiateStreaming(fetch("cells.wasm"));
const { memory, blood_alloc, cells_step } = instance.exports;

const size = 96 * 96;
const grid = blood_alloc(size, 16) >>> 0;
const next = blood_alloc(size, 16) >>> 0;

const cells = new Uint8Array(memory.buffer, grid, size);
cells.fill(0);
cells.set([1, 1, 1], 96 * 48 + 47);

cells_step(grid, size, next, size, 96);
```

Each slice became two arguments, a pointer and a length. `>>> 0` keeps large addresses from turning negative.

## Tests stay in Blood

The rules are ordinary functions, so they are tested without a browser:

```blood
test "a blinker flips and flips back" {
    let start: Vec<u8> = BLINKER.to_vec()
    let turned = advance(start, 5)
    assert turned[7] == 1 && turned[12] == 2 && turned[17] == 1
```

## Try it

- Change the rule so a cell also comes alive with six neighbours. That game is called HighLife.
- Export a `cells_count` function that returns how many cells are alive, and show it on the page.
