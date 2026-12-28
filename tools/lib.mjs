// Helpers shared by the checker and the site builder. No dependencies.
import { readFileSync, readdirSync, existsSync } from "node:fs";
import { join, dirname } from "node:path";
import { fileURLToPath } from "node:url";

export const root = join(dirname(fileURLToPath(import.meta.url)), "..");
export const read = (...parts) => readFileSync(join(root, ...parts), "utf8").replaceAll("\r\n", "\n");

const folders = (dir) =>
  readdirSync(join(root, dir), { withFileTypes: true })
    .filter((e) => e.isDirectory())
    .map((e) => e.name)
    .sort();

const bloodFiles = (dir) =>
  existsSync(join(root, dir)) ? readdirSync(join(root, dir)).filter((f) => f.endsWith(".blood")).sort() : [];

export const toolchain = () => read("workspace.blood").match(/toolchain:\s*"([^"]+)"/)[1];

/** Every lesson and demo: its files, its entry point, and what it should print. */
export function projects() {
  return ["lessons", "demos"].flatMap((group) =>
    folders(group).map((slug) => {
      const dir = `${group}/${slug}`;
      const manifest = read(dir, "package.blood");
      return {
        group,
        slug,
        dir,
        name: manifest.match(/name:\s*"([^"]+)"/)[1],
        entry: manifest.match(/entry:\s*"([^"]+)"/)?.[1],
        files: bloodFiles(dir),
        // A demo that pins its own toolchain is a package of its own, outside the workspace.
        standalone: manifest.match(/toolchain:\s*"([^"]+)"/)?.[1],
        expected: existsSync(join(root, dir, "expected.txt")) ? read(dir, "expected.txt") : undefined,
      };
    }),
  );
}

/** One tested answer to a lesson's "Try it" exercises. */
export const answers = (lesson) => read("solutions", lesson, "answers.blood");

/** Programs that must not compile (or whose test must fail), with the compiler's words. */
export function refusals() {
  return folders("refused").flatMap((lesson) =>
    bloodFiles(`refused/${lesson}`).map((file) => {
      const path = `refused/${lesson}/${file}`;
      const output = path.replace(/\.blood$/, ".txt");
      return {
        lesson,
        id: file.replace(/\.blood$/, ""),
        path,
        output,
        source: read(path),
        expected: existsSync(join(root, output)) ? read(output) : undefined,
      };
    }),
  );
}

/** Fenced code blocks in a Markdown file, as { lang, code, line }. */
export function fences(markdown) {
  const found = [];
  const re = /^```(\w*)\n([\s\S]*?)^```$/gm;
  for (const m of markdown.matchAll(re)) {
    found.push({ lang: m[1], code: m[2].trimEnd(), line: markdown.slice(0, m.index).split("\n").length });
  }
  return found;
}
