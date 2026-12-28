// Builds the website into _site/ from the lessons, the refused programs and docs/setup.md.
import { execFileSync } from "node:child_process";
import { cpSync, mkdirSync, rmSync, statSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { Marked } from "marked";
import { answers, fences, projects, read, refusals, root, toolchain } from "../tools/lib.mjs";
import { escape, highlight } from "./highlight.mjs";
import { demos, lessons } from "./lessons.mjs";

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
const demoList = Object.entries(demos).map(([name, learn]) => {
  const demo = projects().find((p) => p.group === "demos" && p.slug === name);
  if (!demo) throw new Error(`There is no demos/${name}`);
  const [, title, summary, rest] = read(demo.dir, "README.md").match(/^# (.+)\n\n(.+)\n([\s\S]*)$/);
  return { ...demo, learn, title, summary, rest };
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
  const nav = [["lessons", `${base}#lessons`, "Lessons"], ["demos", `${base}#demos`, "Demos"], ["refused", `${base}refused/`, "Refused"], ["setup", `${base}setup/`, "Set up"]]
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
<link rel="preload" href="${base}fonts/geist.woff2" as="font" type="font/woff2" crossorigin>
<link rel="preload" href="${base}fonts/geist-mono.woff2" as="font" type="font/woff2" crossorigin>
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

// The module behind the Game of Life on the home page.
const wasm = join(out, "cells.wasm");
execFileSync("blood", ["build", "cells", "--target", "wasm32-unknown-unknown", "--emit", "cdylib", "--opt", "z", "-o", wasm], {
  cwd: root,
  stdio: "inherit",
});
const wasmSize = `${(statSync(wasm).size / 1000).toFixed(1)} KB`;

const row = (l, base) => `<li data-lesson="${l.slug}"><a href="${base}lessons/${l.slug}/"><span class="n">${l.number}</span><b>${escape(l.title)}</b><span class="learn">${escape(l.learn)}</span><span class="state" aria-hidden="true">Finished</span></a></li>`;

// The signature at the top of the home page comes from lesson 5, so it is checked like the rest.
const signature = read("lessons/05-effects/main.blood").match(/pub fn record_visit.*(?= \{\n)/)[0];
const parts = [
  ["owns", "path: str", "Borrowed. The function can read the path. It cannot change or keep it.", 3],
  ["", "-> u64", "The answer: a whole number that is never negative.", 2],
  ["needs", "needs { std.sys.Fs }", "It may use files. It cannot open a connection or read the clock.", 5],
  ["fails", "fails { std.sys.IoError, std.Malformed }", "Two things can go wrong, and the caller has to deal with both.", 4],
];
const anatomy = (base, linked = true) => {
  let code = escape(signature);
  for (const [kind, text] of parts) {
    if (!code.includes(escape(text))) throw new Error(`The home page explains "${text}", which record_visit no longer has`);
    code = code.replace(escape(text), `<span class="part ${kind}">${escape(text)}</span>`);
  }
  code = code.replace(' <span class="part needs">', '\n    <span class="part needs">').replace(' <span class="part fails">', '\n    <span class="part fails">');
  const notes = parts.map(([kind, text, note, n]) => `<div><dt class="${kind}">${escape(text.replace(/ \{.*/, ""))}</dt><dd>${note}${linked ? `<br><a href="${base}lessons/${list[n - 1].slug}/">Lesson ${n}</a>` : ""}</dd></div>`);
  return `<div class="anatomy"><pre><code>${code}</code></pre><dl class="notes">${notes.join("")}</dl></div>`;
};

const stepSource = read("lessons/10-wasm/cells.blood").match(/\/\/\/ Writes the next[\s\S]*?\n}\n/)[0].trimEnd();
const sample = refused.find((r) => r.id === "use_after_move");
const program = (r) => r.source.replace(/^namespace refused\n\n/, "").trimEnd();
const message = (r) => r.expected.split("\n")[0];

page("index.html", {
  title: "Blood-Lang: learn the Blood programming language",
  description: "Ten short, tested lessons in Blood, the new systems language from Anomaly. Unofficial and free.",
  body: (base) => `<section class="hero">
  <h1>Learn Blood, a language that says what it does</h1>
  <div class="intro">
    <p>Blood is a new systems language from Anomaly, the team behind OpenCode. A function has to state what it touches and how it can fail. These ten short lessons teach you to read and write it, and every example is compiled and tested.</p>
    <p class="actions"><a class="button" href="${base}lessons/${list[0].slug}/" id="start">Start lesson 1</a> <a href="${base}setup/">Set up Blood first</a></p>
  </div>
</section>
${anatomy(base)}
<section class="block" id="lessons">
  <h2>Ten lessons</h2>
  <ol class="lessons">
${list.map((l) => row(l, base)).join("\n")}
  </ol>
  <p class="note" id="progress">Mark lessons as finished and this list keeps track, in this browser only.</p>
</section>
<section class="block" id="demos">
  <h2>Then read whole programs</h2>
  <ul class="lessons demos">
${demoList.map((d) => `<li><a href="${base}demos/${d.slug}/"><b>${d.title}</b><span class="learn">${escape(d.learn)}</span></a></li>`).join("\n")}
  </ul>
</section>
<section class="block split">
  <div>
    <h2>See what the compiler turns down</h2>
    <p>Most lessons come with a program that looks fine and is not, next to exactly what Blood says about it. Reading those messages early makes your own first errors much easier.</p>
    <p><a href="${base}refused/">See all ${refused.length} programs</a></p>
  </div>
  <div>
    ${codeBlock(program(sample), "blood")}
    ${codeBlock(message(sample), "text")}
  </div>
</section>
<section class="block life">
  <h2>Blood, running in this page</h2>
  <canvas id="cells" width="128" height="48" role="img" aria-label="Conway's Game of Life on a wide grid"></canvas>
  <div class="row">
    <div>
      <p>This is Conway's Game of Life, built from lesson 10 into a ${wasmSize} WebAssembly file. Draw on the grid to add to it.</p>
      <p class="actions" id="controls" hidden><button class="button" type="button" id="toggle">Pause</button> <button class="button quiet" type="button" id="reseed">Start over</button></p>
      <p id="life-status" role="status"></p>
      <p><a href="${base}lessons/10-wasm/">Read lesson 10</a></p>
    </div>
    ${codeBlock(stepSource, "blood")}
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
    body: (base) => `<article class="lesson" data-lesson="${l.slug}">
  <header>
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
    <details class="answers"><summary>Show one way to do these</summary>${codeBlock(answers(l.slug).replace(/^namespace \w+\n\n/, "").trimEnd(), "blood")}</details>
    <h2 id="full-program">The full program</h2>
    ${l.files.map((f) => `<details><summary>${f}</summary>${codeBlock(read(l.dir, f).trimEnd(), "blood")}</details>`).join("\n    ")}
  </div>
  <div class="done"><button class="button" type="button" id="done" aria-pressed="false" hidden>Mark as finished</button></div>
  <nav class="pager" aria-label="Lessons">
    ${prev ? `<a rel="prev" href="${base}lessons/${prev.slug}/"><small>Previous</small>${escape(prev.title)}</a>` : "<span></span>"}
    ${next ? `<a rel="next" href="${base}lessons/${next.slug}/"><small>Next</small>${escape(next.title)}</a>` : `<a rel="next" href="${base}"><small>That was the last one</small>All lessons</a>`}
  </nav>
</article>`,
  });
}

for (const d of demoList) {
  page(`demos/${d.slug}/index.html`, {
    title: `${d.title}, a program in Blood | Blood-Lang`,
    description: d.summary.replaceAll("`", ""),
    current: "demos",
    body: (base) => `<article class="plain-page prose">
  <h1>${escape(d.title)}</h1>
  <p class="lede">${md.parseInline(d.summary)}</p>
${md.parse(d.rest)}
  <h2 id="full-program">The full program</h2>
  ${d.files.map((f) => `<details><summary>${f}</summary>${codeBlock(read(d.dir, f).trimEnd(), "blood")}</details>`).join("\n  ")}
  <p><a href="${REPO}/tree/main/${d.dir}">Files on GitHub</a></p>
  <p>Other demos: ${demoList.filter((o) => o !== d).map((o) => `<a href="${base}demos/${o.slug}/">${o.title}</a>`).join(", ")}</p>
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
  body: (base) => `<div class="plain-page"><h1>Page not found</h1><p class="lede">The page may have moved. <a href="${base}">Go to the lessons</a>.</p></div>`,
});

const fonts = {
  geist: "@fontsource-variable/geist/files/geist-latin-wght-normal.woff2",
  "geist-mono": "@fontsource-variable/geist-mono/files/geist-mono-latin-wght-normal.woff2",
};
for (const [name, from] of Object.entries(fonts)) cpSync(join(root, "node_modules", from), join(out, "fonts", `${name}.woff2`));
cpSync(join(root, "site/static"), out, { recursive: true });

// Not linked from anywhere: the source of the README banner and the social card. See CONTRIBUTING.md.
if (process.argv.includes("--banner")) {
  writeFileSync(join(out, "banner.html"), read("site/banner.html").replace("{{signature}}", anatomy("", false)));
}

const urls = ["", ...list.map((l) => `lessons/${l.slug}/`), ...demoList.map((d) => `demos/${d.slug}/`), "refused/", "setup/"];
writeFileSync(
  join(out, "sitemap.xml"),
  `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls.map((u) => `<url><loc>${SITE}${u}</loc></url>`).join("\n")}\n</urlset>\n`,
);
console.log(`Built ${urls.length + 1} pages with ${list.reduce((n, l) => n + fences(l.markdown).length, 0)} snippets into _site/`);
