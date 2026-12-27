# Hello, Blood

A first program, and the first thing that makes Blood different: a function's signature tells you what it touches.

```blood
/// Builds a greeting. `$name` puts a value inside text.
pub fn greet(name: str) -> str {
    "hello, $name"
}
```

There is no `return` here. The last expression in a function is its result. `str` is text, and `$name` drops a value into it. For anything longer than a name, use `${...}`.

```blood
/// Printing talks to the outside world, so `main` says that it needs `Stdio`.
pub fn main() needs { std.sys.Stdio } fails { std.sys.IoError } {
    std.sys.Stdio.write_out("${greet("blood")}\n")?
}
```

Read that first line as a sentence: `main` needs standard input and output, and it can fail with an I/O error. `greet` has neither clause, so you know it only works with what you hand it. The `?` passes a failed write up to the caller.

Tests sit next to the code they check:

```blood
test "greets by name" {
    assert greet("ada") == "hello, ada"
}
```

There are no imports. `std.sys.Stdio` is the full name of a thing, and you can write it anywhere.

## What gets refused

This function prints without saying so:

```blood
pub fn shout(name: str) {
    std.sys.Stdio.eprintln("HELLO $name")
}
```

```text
[check] rejected service_wiring: this call needs `std.sys.Stdio`, which the enclosing definition does not hold
```

Nothing can print, read a file or open a connection behind your back. That is lesson 5's subject.

## Try it

- Change the greeting and run `blood test`. Read how the failing `assert` shows both sides.
- Write `greet_all(names: Vec<str>)` that joins names with `std.text.join`.
