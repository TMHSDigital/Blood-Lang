# Contributing

Found something wrong or unclear? [Open an issue](https://github.com/TMHSDigital/Blood-Lang/issues) or send a pull request.

## Changing a lesson

1. Edit the `.blood` files first, then the lesson's `README.md`. Snippets must be copied exactly from a `.blood` file in that lesson, or from its folder in `refused/`.
2. Run `npm run check`.
3. If a program's output or a compiler message changed on purpose, run `node tools/check.mjs --update` and read the diff before you commit it.

## Adding a lesson

1. Create `lessons/NN-name/` with `package.blood`, the program, its tests and a `README.md`. The README starts with a `#` title and a one-paragraph summary.
2. Add its title, short name and cap colour to `site/lessons.mjs`.
3. Add a program that Blood refuses to `refused/NN-name/`, if the topic has a good one.
4. Run `node tools/check.mjs --update`, then `npm run build`.

## Moving to a new Blood release

1. Change `toolchain` in `workspace.blood`, and the version in `README.md`, `docs/setup.md` and the workflows.
2. Run `blood toolchain install X.Y.Z`, then `npm run check`.
3. Fix what broke. `blood guide upgrading` lists what changed.
4. Run `node tools/check.mjs --update` and read the diff. The compiler's wording often changes.

## Writing

Short sentences, plain words, no hype. Say what a thing does before you name it. Explain a rule by showing what goes wrong without it.
