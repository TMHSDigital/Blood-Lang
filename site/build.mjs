// Builds the website into _site/ from the lessons, the refused programs and docs/setup.md.
import { execFileSync } from "node:child_process";
import { cpSync, mkdirSync, rmSync, statSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { Marked } from "marked";
import { fences, projects, read, refusals, root, toolchain } from "../tools/lib.mjs";
import { escape, highlight } from "./highlight.mjs";
import { lessons } from "./lessons.mjs";

const REPO = "https://github.com/TMHSDigital/Blood-Lang";
const SITE = "https://tmhsdigital.github.io/Blood-Lang/";
const out = join(root, "_site");
const version = toolchain();

rmSync(out, { recursive: true, force: true });
mkdirSync(join(out, "fonts"), { recursive: true });

const list = projects()
  .filter((p) => p.group === "lessons")
  .map((p, i) => {
    if (!lessons[p.slug]) throw new Error(`Add ${p.slug} to site/lessons.mjs`);
    const markdown = read(p.dir, "README.md");
    const [, title, summary] = markdown.match(/^# (.+)\n\n(.+)\n/);
    if (title !== lessons[p.slug].title) throw new Error(`${p.slug}: titles differ`);
    return { ...p, ...lessons[p.slug], number: i + 1, markdown, summary };
  });
const refused = refusals();

const slug = (text) => text.toLowerCase().replace(/<[^>]+>|&\w+;/g, "").replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");

/** Snippets are cut from the middle of functions, so drop the indent they share. */
function dedent(code) {
  const lines = code.split("\n");
  const indent = Math.min(...lines.filter((l) => l.trim()).map((l) => l.search(/\S/)));
  return lines.map((l) => l.slice(indent)).join("\n");
}

function codeBlock(code, lang) {
  const copy = lang === "text" ? "" : '<button class="copy" type="button">Copy</button>';
  const body = lang === "blood" ? highlight(code) : escape(code);
  const label = lang === "text" ? ' aria-label="What the compiler says"' : "";
  return `<div class="code ${lang || "plain"}"${label}><pre tabindex="0"><code>${body}</code></pre>${copy}</div>\n`;
}

const md = new Marked({
  renderer: {
    code({ text, lang }) {
      return codeBlock(lang === "blood" ? dedent(text) : text, lang);
    },
    heading({ tokens, depth }) {
      const text = this.parser.parseInline(tokens);
      return `<h${depth} id="${slug(text)}">${text}</h${depth}>\n`;
    },
    table(token) {
      const cell = (c, tag) => `<${tag}>${this.parser.parseInline(c.tokens)}</${tag}>`;
      const head = token.header.map((c) => cell(c, "th")).join("");
      const rows = token.rows.map((r) => `<tr>${r.map((c) => cell(c, "td")).join("")}</tr>`).join("");
      return `<div class="scroll"><table><thead><tr>${head}</tr></thead><tbody>${rows}</tbody></table></div>\n`;
    },
  },
});

function page(path, { title, description, body, current = "" }) {
  const up = "../".repeat(path.split("/").length - 1) || "./";
  // GitHub Pages serves 404.html at any depth, so that page needs absolute links.
  const base = path === "404.html" ? SITE : up;
  const canonical = SITE + path.replace(/index\.html$/, "");
  const nav = [["lessons", `${base}#lessons`, "Lessons"], ["refused", `${base}refused/`, "Refused"], ["setup", `${base}setup/`, "Set up"]]
    .map(([id, href, text]) => `<a href="${href}"${id === current ? ' aria-current="page"' : ""}>${text}</a>`)
    .join("\n    ");
  const html = `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${escape(title)}</title>
<meta name="description" content="${escape(description)}">
<link rel="canonical" href="${canonical}">
<meta property="og:type" content="website">
<meta property="og:title" content="${escape(title)}">
<meta property="og:description" content="${escape(description)}">
<meta property="og:url" content="${canonical}">
<meta property="og:image" content="${SITE}social.png">
<meta name="twitter:card" content="summary_large_image">
<meta name="color-scheme" content="light dark">
<link rel="icon" href="${base}favicon.svg" type="image/svg+xml">
<link rel="preload" href="${base}fonts/sofia-sans.woff2" as="font" type="font/woff2" crossorigin>
<link rel="preload" href="${base}fonts/sofia-sans-condensed.woff2" as="font" type="font/woff2" crossorigin>
<link rel="stylesheet" href="${base}style.css">
<script type="module" src="${base}site.js"></script>
</head>
<body>
<a class="skip" href="#main">Skip to content</a>
<header class="top">
  <a class="name" href="${base}">Blood-Lang</a>
  <nav aria-label="Site">
    ${nav}
    <a href="${REPO}">GitHub</a>
  </nav>
</header>
<main id="main">
${body(base)}
</main>
<footer>
  <p>An unofficial guide, not made or endorsed by Anomaly. The language lives at <a href="https://blood-lang.org">blood-lang.org</a>.</p>
  <p>Tested on Blood ${version}. Blood is pre-alpha: learn it, enjoy it, and keep it out of production for now.</p>
  <p>MIT licensed. <a href="${REPO}/issues">Report a mistake</a></p>
</footer>
</body>
</html>
`;
  const file = join(out, path);
  mkdirSync(dirname(file), { recursive: true });
  writeFileSync(file, html);
}

// The module behind the microscope on the home page.
const wasm = join(out, "cells.wasm");
execFileSync("blood", ["build", "cells", "--target", "wasm32-unknown-unknown", "--emit", "cdylib", "--opt", "z", "-o", wasm], {
  cwd: root,
  stdio: "inherit",
});
const wasmSize = `${(statSync(wasm).size / 1000).toFixed(1)} KB`;

const tube = (l, base) => `<li style="--cap:${l.cap}" data-lesson="${l.slug}">
  <a href="${base}lessons/${l.slug}/">
    <span class="tube" aria-hidden="true"><span class="fill"></span></span>
    <span class="label"><b>${l.number}</b> <span>${l.short}</span></span>
  </a>
</li>`;

const stepSource = read("lessons/10-wasm/cells.blood").match(/\/\/\/ Writes the next[\s\S]*?\n}\n/)[0].trimEnd();
const sample = refused.find((r) => r.id === "use_after_move");
const program = (r) => r.source.replace(/^namespace refused\n\n/, "").trimEnd();
const message = (r) => r.expected.split("\n")[0];

page("index.html", {
  title: "Blood-Lang: learn the Blood programming language",
  description: "Ten short, tested lessons in Blood, the new systems language from Anomaly. Unofficial and free.",
  body: (base) => `<section class="hero">
  <h1>Learn Blood, one sample at a time.</h1>
  <div class="intro">
    <p>Blood is a new systems language from Anomaly, the team behind OpenCode. These are ten short lessons in it. Every example has been compiled and run, and every error message is one the compiler really gave.</p>
    <p class="actions"><a class="button" href="${base}lessons/${list[0].slug}/" id="start">Start lesson 1</a> <a href="${base}setup/">Set up Blood first</a></p>
  </div>
</section>
<section class="rack-section" id="lessons" aria-labelledby="rack-title">
  <h2 id="rack-title" class="visually-hidden">Lessons</h2>
  <ol class="rack">
${list.map((l) => tube(l, base)).join("\n")}
  </ol>
  <p class="note" id="progress">Finish a lesson and its tube fills up. Progress is kept in this browser only.</p>
</section>
<section class="scope">
  <div class="eyepiece"><canvas id="cells" width="576" height="576" role="img" aria-label="A round view of red cells living and dying by the rules of Conway's Game of Life"></canvas></div>
  <div class="scope-text">
    <h2>This is Blood, running in your browser</h2>
    <p>Conway's Game of Life, compiled from lesson 10 to a ${wasmSize} WebAssembly file. Draw on the slide to add cells. Bright cells are new and dark ones have survived a while.</p>
    <p class="actions" id="controls" hidden><button class="button" type="button" id="toggle">Pause</button> <button class="button quiet" type="button" id="reseed">New sample</button></p>
    <p id="scope-status" role="status"></p>
    ${codeBlock(stepSource, "blood")}
    <p><a href="${base}lessons/10-wasm/">Read lesson 10</a></p>
  </div>
</section>
<section class="split">
  <div>
    <h2>Half of learning Blood is learning what it refuses</h2>
    <p>The compiler turns down programs that other languages would happily run into a wall. So each lesson comes with one that does not work, and what Blood says about it.</p>
    <p><a href="${base}refused/">See all ${refused.length} refused programs</a></p>
  </div>
  <div>
    ${codeBlock(program(sample), "blood")}
    ${codeBlock(message(sample), "text")}
  </div>
</section>`,
});

for (const [i, l] of list.entries()) {
  const prev = list[i - 1];
  const next = list[i + 1];
  const [, , rest] = l.markdown.match(/^# (.+)\n\n.+\n([\s\S]*)$/);
  page(`lessons/${l.slug}/index.html`, {
    title: `${l.title} | Blood-Lang lesson ${l.number}`,
    description: l.summary.replaceAll("`", ""),
    current: "lessons",
    body: (base) => `<article class="lesson" style="--cap:${l.cap}" data-lesson="${l.slug}">
  <header>
    <span class="tube flat" aria-hidden="true"><span class="fill"></span></span>
    <p class="count">Lesson ${l.number} of ${list.length}</p>
    <h1>${escape(l.title)}</h1>
    <p class="lede">${md.parseInline(l.summary)}</p>
  </header>
  <aside aria-label="Run this lesson">
    ${l.entry ? `<h2>Run it</h2>${codeBlock(`blood run ${l.entry}`, "sh")}` : ""}
    <h2>Test it</h2>${codeBlock(`blood test ${l.name}`, "sh")}
    ${l.expected ? `<h2>It prints</h2>${codeBlock(l.expected.trimEnd(), "output")}` : ""}
    <p><a href="${REPO}/tree/main/${l.dir}">Files on GitHub</a></p>
  </aside>
  <div class="prose">
${md.parse(rest)}
    <h2 id="full-program">The full program</h2>
    ${l.files.map((f) => `<details><summary>${f}</summary>${codeBlock(read(l.dir, f).trimEnd(), "blood")}</details>`).join("\n    ")}
  </div>
  <div class="done"><button class="button" type="button" id="done" aria-pressed="false" hidden>Mark as finished</button></div>
  <nav class="pager" aria-label="Lessons">
    ${prev ? `<a rel="prev" href="${base}lessons/${prev.slug}/"><small>Previous</small>${escape(prev.title)}</a>` : "<span></span>"}
    ${next ? `<a rel="next" href="${base}lessons/${next.slug}/"><small>Next</small>${escape(next.title)}</a>` : `<a rel="next" href="${base}"><small>That was the last one</small>Back to the rack</a>`}
  </nav>
</article>`,
  });
}

page("refused/index.html", {
  title: "What Blood refuses | Blood-Lang",
  description: `${refused.length} small programs that Blood turns down, with the compiler's exact words.`,
  current: "refused",
  body: (base) => `<div class="plain-page">
  <h1>What Blood refuses</h1>
  <p class="lede">Each of these looks reasonable at first glance. Find the problem before you open the compiler's answer.</p>
  ${refused
    .map((r) => {
      const l = list.find((x) => x.slug === r.lesson);
      return `<section class="refusal" id="${r.id}">
    <h2>${r.id.replaceAll("_", " ").replace(/^./, (c) => c.toUpperCase())}</h2>
    ${codeBlock(program(r), "blood")}
    <details><summary>What Blood says</summary>${codeBlock(r.expected.trimEnd(), "text")}</details>
    <p>From lesson ${l.number}, <a href="${base}lessons/${l.slug}/">${escape(l.title)}</a></p>
  </section>`;
    })
    .join("\n  ")}
</div>`,
});

page("setup/index.html", {
  title: "Set up Blood on Windows, Linux or macOS | Blood-Lang",
  description: `Install Blood ${version} and run the lessons on Windows with WSL, Linux or macOS.`,
  current: "setup",
  body: () => `<div class="plain-page prose">${md.parse(read("docs/setup.md"))}</div>`,
});

page("404.html", {
  title: "Page not found | Blood-Lang",
  description: "That page is not here.",
  body: (base) => `<div class="plain-page"><h1>No sample with that label</h1><p class="lede">The page may have moved. <a href="${base}">Go back to the rack</a>.</p></div>`,
});

const fonts = {
  "sofia-sans": "@fontsource-variable/sofia-sans/files/sofia-sans-latin-wght-normal.woff2",
  "sofia-sans-condensed": "@fontsource-variable/sofia-sans-condensed/files/sofia-sans-condensed-latin-wght-normal.woff2",
  "commit-mono": "@fontsource/commit-mono/files/commit-mono-latin-400-normal.woff2",
};
for (const [name, from] of Object.entries(fonts)) cpSync(join(root, "node_modules", from), join(out, "fonts", `${name}.woff2`));
cpSync(join(root, "site/static"), out, { recursive: true });

const urls = ["", ...list.map((l) => `lessons/${l.slug}/`), "refused/", "setup/"];
writeFileSync(
  join(out, "sitemap.xml"),
  `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls.map((u) => `<url><loc>${SITE}${u}</loc></url>`).join("\n")}\n</urlset>\n`,
);
console.log(`Built ${urls.length + 1} pages with ${list.reduce((n, l) => n + fences(l.markdown).length, 0)} snippets into _site/`);
