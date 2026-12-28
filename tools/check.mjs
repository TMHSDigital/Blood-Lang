// Checks everything this repo claims about Blood, against the real compiler.
//
//   node tools/check.mjs                run every check
//   node tools/check.mjs --update       rewrite the recorded outputs, then review the diff
//   node tools/check.mjs --show NAME    run one program from refused/ and print what happens
//   node tools/check.mjs --latest       use whichever compiler is on PATH, ignoring the pin
import { spawnSync } from "node:child_process";
import { cpSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { answers, fences, projects, read, refusals, root, toolchain } from "./lib.mjs";

const args = process.argv.slice(2);
const update = args.includes("--update");
const latest = args.includes("--latest");
const env = { ...process.env, BLOOD_TOOLCHAIN: latest ? "local" : toolchain() };
const problems = [];

function blood(argv, cwd = root) {
  const run = spawnSync("blood", [...argv, "--no-color"], { cwd, env, encoding: "utf8" });
  if (run.error) {
    console.error(`Could not run blood: ${run.error.message}\nSee docs/setup.md.`);
    process.exit(2);
  }
  return { ok: run.status === 0, stdout: run.stdout, all: run.stdout + run.stderr };
}

function report(label, ok, detail = "") {
  console.log(`${ok ? "ok  " : "FAIL"}  ${label}`);
  if (!ok) {
    problems.push(label);
    if (detail) console.log(detail.trimEnd().replace(/^/gm, "      "));
  }
}

function inTemp(work) {
  const dir = mkdtempSync(join(tmpdir(), "blood-lang-"));
  try {
    return work(dir);
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
}

/** Compiles one refused program on its own. If it compiles, its test has to fail instead. */
function refuse(item) {
  return inTemp((dir) => {
    writeFileSync(join(dir, "package.blood"), 'Package { name: "refused" }\n');
    cpSync(join(root, item.path), join(dir, "main.blood"));
    const checked = blood(["check"], dir);
    if (!checked.ok) return { refused: true, text: checked.all };
    const tested = blood(["test"], dir);
    // Keep the verdict and the replay tokens. The stack dump below them is compiler internals.
    const text = tested.all.split("\n").filter((l) => /^refused\.|^ {2}(fail|original|reduced)/.test(l));
    return { refused: !tested.ok && text.length > 0, text: `${text.join("\n")}\n` };
  });
}

function recorded(label, file, before, now) {
  if (update) {
    writeFileSync(join(root, file), now);
    report(`${label} (recorded)`, true);
  } else {
    report(label, before === now, `expected:\n${before ?? "(nothing recorded)"}\ngot:\n${now}`);
  }
}

const show = args.indexOf("--show");
if (show >= 0) {
  const item = refusals().find((r) => r.id === args[show + 1]);
  if (!item) {
    console.error(`Pick one of: ${refusals().map((r) => r.id).join(", ")}`);
    process.exit(2);
  }
  console.log(`${item.source}\n${"-".repeat(72)}\n${refuse(item).text}`);
  process.exit(0);
}

console.log(blood(["--version"]).stdout.trim());

function verify(label, cwd) {
  for (const verb of ["check", "lint", "test"]) {
    const run = blood([verb], cwd);
    const clean = run.ok && !(verb === "lint" && /warning/.test(run.all));
    report(`${label}: blood ${verb}`, clean, run.all);
  }
}

verify("workspace");

for (const p of projects().filter((p) => p.standalone)) {
  report(`${p.dir} pins Blood ${toolchain()}`, p.standalone === toolchain(), `it pins ${p.standalone}`);
  if (!latest) {
    const fetched = blood(["pkg", "fetch"], join(root, p.dir));
    if (fetched.ok) verify(p.dir, join(root, p.dir));
    else report(`${p.dir} fetches its packages`, false, fetched.all);
    continue;
  }
  // Its dependencies come from the same release as the compiler, so lock them again.
  inTemp((dir) => {
    cpSync(join(root, p.dir), dir, { recursive: true });
    const locked = blood(["pkg", "lock"], dir);
    if (locked.ok) verify(p.dir, dir);
    else report(`${p.dir} finds its packages`, false, locked.all);
  });
}

for (const p of projects().filter((p) => p.group === "lessons")) {
  const found = answers(p.slug).includes('\ntest "');
  report(`${p.dir} has tested answers`, found, `solutions/${p.slug}/answers.blood has no tests`);
}

for (const p of projects()) {
  if (!p.entry || p.group === "demos") continue;
  inTemp((dir) => {
    const exe = join(dir, process.platform === "win32" ? "program.exe" : "program");
    const built = blood(["build", p.entry, "--dev", "-o", exe]);
    if (!built.ok) return report(`${p.dir} builds`, false, built.all);
    const run = spawnSync(exe, { cwd: dir, encoding: "utf8" });
    if (run.status !== 0) return report(`${p.dir} runs`, false, run.stderr);
    recorded(`${p.dir} prints what it should`, `${p.dir}/expected.txt`, p.expected, run.stdout);
  });
}

for (const item of refusals()) {
  const { refused, text } = refuse(item);
  if (!refused) report(`${item.path} is refused`, false, "Blood accepted it.");
  // A newer compiler may word things differently. Only the pinned one has to match exactly.
  else if (latest) report(`${item.path} is refused`, true);
  else recorded(`${item.path} is refused`, item.output, item.expected, text);
}

// Every snippet and every compiler message in the docs has to exist in a checked file.
const refused = refusals();
for (const p of projects()) {
  const sources = [
    read(p.dir, "package.blood"),
    ...p.files.map((f) => read(p.dir, f)),
    ...refused.filter((r) => r.lesson === p.slug).map((r) => r.source),
  ];
  const outputs = refused.filter((r) => r.lesson === p.slug).map((r) => r.expected ?? "");
  for (const { lang, code, line } of fences(read(p.dir, "README.md"))) {
    const pool = { blood: sources, text: outputs }[lang];
    if (pool && !pool.some((s) => s.includes(code))) {
      report(`${p.dir}/README.md:${line} matches a checked file`, false, code);
    }
  }
}
report("snippets in the docs match checked files", !problems.some((p) => p.includes("README.md:")));

// Install instructions have to name the version the lessons are tested on.
for (const file of ["README.md", "docs/setup.md"]) {
  const others = [...new Set(read(file).match(/(?<![\d.])0\.0\.\d+\b/g))].filter((v) => v !== toolchain());
  report(`${file} names Blood ${toolchain()}`, !others.length, `also mentions ${others.join(", ")}`);
}

console.log(problems.length ? `\n${problems.length} problem(s).` : "\nEverything holds.");
process.exit(problems.length ? 1 : 0);
