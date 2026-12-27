# Set up Blood

This repo uses Blood `0.0.25`. Blood is pre-alpha and any release can break older code, so use the same version while you follow along.

## Windows

Use WSL. Blood's native Windows support is still experimental, and WSL behaves like the Linux build that these lessons are tested on. In PowerShell:

```powershell
wsl --install -d Ubuntu-24.04
wsl -d Ubuntu-24.04
```

Then follow the Linux steps inside it. If you want to try the native build anyway, Blood has a [Windows guide](https://github.com/anomalyco/blood/blob/dev/docs/windows-bootstrap.md).

## Linux

You need glibc 2.27 or newer and a 64-bit Intel or AMD processor with AVX2, which most have had since about 2013. Clang 16 or newer does the linking, and `lld` is only for the WebAssembly lesson.

```sh
sudo apt update && sudo apt install -y clang lld curl git
curl -fsSLO https://raw.githubusercontent.com/anomalyco/blood/v0.0.25/tools/install/install.sh
less install.sh
sh install.sh --version 0.0.25
```

It is a script from the internet, so do read it before you run it. It installs into `~/.blood`. Add that to your path:

```sh
echo 'export PATH="$HOME/.blood/bin:$PATH"' >> ~/.bashrc
source ~/.bashrc
blood --version
```

## macOS

You need Apple silicon and macOS 15 or newer. Run `xcode-select --install`, then the same `curl`, `less` and `sh` lines as above. For the WebAssembly lesson, also run `brew install llvm lld`.

## Get the lessons

```sh
git clone https://github.com/TMHSDigital/Blood-Lang.git
cd Blood-Lang
blood test
blood run hello.main
```

`blood test` should end with `ok`. Every lesson runs the same way: `blood run shapes.main`, `blood run errors.main` and so on. Lesson pages show the command.

## Everyday commands

| Command | What it does |
| :--- | :--- |
| `blood check` | Type-checks everything |
| `blood test errors` | Runs one lesson's tests |
| `blood run errors.main` | Runs one lesson's program |
| `blood lint` | Points out things worth tidying |
| `blood new hello` | Starts a project of your own |
| `blood guide ownership` | Opens a reference card, offline |

## When something goes wrong

**`blood: command not found`**: open a new terminal, or run the `export PATH` line again.

**A question about downloading a toolchain**: you have a different Blood version installed. Say yes, or run `blood toolchain install 0.0.25`.

**An error about `wasm-ld`**: install `lld`. Only lesson 10 needs it.

**An error about Clang**: check `clang --version`. It has to be 16 or newer.
