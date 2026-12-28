<div align="center">

<a href="https://tmhsdigital.github.io/Blood-Lang/"><picture><source media="(prefers-color-scheme: dark)" srcset=".github/assets/banner-dark.png"><img src=".github/assets/banner-light.png" alt="Learn Blood. Below the title, one function signature is taken apart: what it borrows, what it returns, what it needs and how it fails." width="100%"></picture></a>

[![Checks](https://github.com/TMHSDigital/Blood-Lang/actions/workflows/ci.yml/badge.svg?branch=main)](https://github.com/TMHSDigital/Blood-Lang/actions/workflows/ci.yml)
[![Site](https://github.com/TMHSDigital/Blood-Lang/actions/workflows/pages.yml/badge.svg?branch=main)](https://github.com/TMHSDigital/Blood-Lang/actions/workflows/pages.yml)
[![Blood 0.0.25](https://img.shields.io/badge/Blood-0.0.25-1559b7?labelColor=2c2e31)](workspace.blood)
[![License: MIT](https://img.shields.io/badge/license-MIT-6b6e73?labelColor=2c2e31)](LICENSE)

**[Read it on the website](https://tmhsdigital.github.io/Blood-Lang/)** &nbsp;|&nbsp; [Lessons](#lessons) &nbsp;|&nbsp; [Quick start](#quick-start) &nbsp;|&nbsp; [What Blood refuses](#what-blood-refuses) &nbsp;|&nbsp; [How it is checked](#how-it-is-checked)

</div>

[Blood](https://blood-lang.org) is a new systems language from Anomaly, the team behind OpenCode. It compiles to native code and WebAssembly, frees memory without a garbage collector, and makes every function say what it touches and how it can fail.

This repo teaches it in ten short lessons. Each one is a small program that you can run, test and break.

> [!NOTE]
> This is an unofficial guide, not made or endorsed by Anomaly. Blood is pre-alpha and changes quickly. Everything here is pinned to **0.0.25**. Keep Blood out of production for now.

## A taste

```blood
/// The signature lists every way this can go wrong.
pub fn parse_age(text: str) -> u64 fails { AgeError } {
    let age = std.num.parse_u64(text.trim()) catch { _ => fail AgeError.NotANumber }
    if age > 130 { fail AgeError.TooOld { age } }
    age
}
```

And a test that uses the file system without touching the disk:

```blood
test "visits add up, without touching the disk" {
    provide { std.sys.MemFs } {
        assert record_visit("/visits.txt")? == 1
        assert record_visit("/visits.txt")? == 2
    }
}
```

## Lessons

| | Lesson | You will learn |
| :-: | :--- | :--- |
| 1 | [Hello, Blood](lessons/01-hello) | Functions, text, tests, and why `main` says it needs `Stdio` |
| 2 | [Structs, enums and match](lessons/02-types) | Describing data, covering every case, life without null |
| 3 | [Ownership](lessons/03-ownership) | Borrow, `mut` and `move`, with no lifetimes to write |
| 4 | [Errors](lessons/04-errors) | `fails`, `?`, `catch` and `??` |
| 5 | [Effects](lessons/05-effects) | `needs`, `provide`, and swapping the real world out in tests |
| 6 | [Testing](lessons/06-testing) | Property tests that invent their own examples |
| 7 | [Contracts](lessons/07-contracts) | Types with rules, such as a percentage that cannot be 250 |
| 8 | [Cleaning up](lessons/08-cleanup) | `defer`, `errdefer`, and files you cannot forget to close |
| 9 | [Doing things at once](lessons/09-concurrency) | Tasks that always finish, and data races that do not compile |
| 10 | [Into the browser](lessons/10-wasm) | A 2.7 KB WebAssembly module, called from plain JavaScript |

Every lesson ends with exercises. Tested answers are in [`solutions/`](solutions), and folded away on the website.

## Demos

| Demo | What it is | What it shows |
| :--- | :--- | :--- |
| [tally](demos/tally) | Counts the words in text files | A whole program in one file, tested on files in memory |
| [todo](demos/todo) | A to-do list that saves to JSON | Capabilities, derived JSON, and never damaging the user's file |
| [links](demos/links) | A small web service | One `service` that becomes a router, a client and a test double |

## Quick start

On Windows, do this inside WSL. [docs/setup.md](docs/setup.md) covers Windows, Linux and macOS step by step.

```sh
# Blood needs Clang 16 or newer. lld is only for lesson 10.
sudo apt install -y clang lld curl git

curl -fsSLO https://raw.githubusercontent.com/anomalyco/blood/v0.0.25/tools/install/install.sh
less install.sh   # read it before you run it
sh install.sh --version 0.0.25
export PATH="$HOME/.blood/bin:$PATH"

git clone https://github.com/TMHSDigital/Blood-Lang.git
cd Blood-Lang
blood test
blood run hello.main
```

## What Blood refuses

Half of learning Blood is learning what it turns down. [`refused/`](refused) has a program for every lesson up to the ninth that looks reasonable and is not, next to the compiler's exact answer:

```blood
pub fn lunch() -> u64 {
    let snacks: Vec<str> = ["apple", "crisps"]
    let eaten = eat(move snacks)
    eaten + snacks.len()
}
```

```text
[access] rejected use_after_move: use of moved value `snacks`
```

[All ten are on the website](https://tmhsdigital.github.io/Blood-Lang/refused/), with the answers folded away so you can guess first.

## How it is checked

Tutorials for a young language go stale fast. This one is tested against the real compiler on every push:

- Every lesson, answer and demo compiles, passes its tests and lints clean.
- Every lesson program prints exactly what its `expected.txt` says.
- Every program in `refused/` is still refused, in the same words.
- Every Blood snippet and compiler message in a lesson or demo exists in one of those checked files.

A [weekly job](.github/workflows/next.yml) runs the lessons on the newest Blood release, so a breaking change shows up as a failed run and not as a confused reader.

## Working on this repo

You need Blood and [Node.js](https://nodejs.org) 22 or newer.

```sh
npm ci
npm run check        # everything in the list above
npm run build        # build the website into _site/
npm run check:site   # look for broken links
npm run serve        # http://127.0.0.1:8080
```

```text
lessons/    ten lessons: a README, the program, its tests, its output
solutions/  tested answers to the exercises
refused/    programs that must not compile (or whose test must fail)
demos/      larger programs
docs/       setup guide
site/       website source, built from the folders above
tools/      the checker
```

Corrections are welcome. See [CONTRIBUTING.md](CONTRIBUTING.md).

## License

[MIT](LICENSE). Blood itself is a separate MIT-licensed project by Anomaly: [anomalyco/blood](https://github.com/anomalyco/blood).
