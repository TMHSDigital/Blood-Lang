// Checks the built site: every local link, asset and #anchor has to exist.
import { existsSync, readFileSync, readdirSync, statSync } from "node:fs";
import { dirname, join, relative } from "node:path";
import { root } from "./lib.mjs";

const site = join(root, "_site");
const SITE = "https://tmhsdigital.github.io/Blood-Lang/";
const pages = readdirSync(site, { recursive: true }).filter((f) => f.endsWith(".html"));
const ids = (file) => new Set([...readFileSync(file, "utf8").matchAll(/\sid="([^"]+)"/g)].map((m) => m[1]));
const broken = [];
let count = 0;

for (const page of pages) {
  const file = join(site, page);
  for (const [, raw] of readFileSync(file, "utf8").matchAll(/\s(?:href|src|content)="([^"]+)"/g)) {
    const isOurs = raw.startsWith(SITE);
    if (!isOurs && (/^[a-z]+:/i.test(raw) || !/^[.#\w/-]+$/.test(raw) || !/^[.#]/.test(raw))) continue;
    count++;
    const [path, anchor] = (isOurs ? raw.slice(SITE.length) : raw).split("#");
    let target = path ? join(isOurs ? site : dirname(file), path) : isOurs ? site : file;
    if (existsSync(target) && statSync(target).isDirectory()) target = join(target, "index.html");
    if (!existsSync(target)) broken.push(`${page}: ${raw}`);
    else if (anchor && !ids(target).has(anchor)) broken.push(`${page}: no #${anchor} in ${relative(site, target)}`);
  }
}
console.log(broken.length ? broken.join("\n") : `ok: ${count} local links in ${pages.length} pages`);
process.exit(broken.length ? 1 : 0);
