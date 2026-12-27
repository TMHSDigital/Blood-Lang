# Effects

In lesson 1, `main` had to say that it needs `Stdio`. The same rule covers files, the clock, the network and anything you define yourself. Blood calls these services.

```blood
pub fn record_visit(path: str) -> u64 needs { std.sys.Fs } fails { std.sys.IoError, std.Malformed } {
    let seen = if std.sys.Fs.exists(path)? {
        std.num.parse_u64(std.sys.Fs.read_text(path)?) ?? 0
    } else {
        0
    }
    std.sys.write_text(path, "${seen + 1}")?
    seen + 1
}
```

`record_visit` can use the file system. It cannot open a connection or read the clock, and you know that from one line.

## Swapping the real world out

`needs` asks for a service without choosing which one. Whoever calls it chooses. In a test, that can be a file system that lives in memory:

```blood
test "visits add up, without touching the disk" {
    provide { std.sys.MemFs } {
        assert record_visit("/visits.txt")? == 1
        assert record_visit("/visits.txt")? == 2
    }
}
```

No mocking library, no temporary folder, no clean-up. `record_visit` did not have to be written differently to allow it.

## Your own services

A `service` is an interface. A `layer` is one implementation of it.

```blood
/// Your own service: an interface that callers ask for by name.
pub service Greeter {
    fn greet(name: str) -> str;
}

/// A layer is one implementation of a service.
pub layer Greeter.Friendly: Greeter {
    fn greet(name: str) -> str { "hey $name!" }
}
```

`provide` puts a layer in place for everything inside its braces:

```blood
    provide { Greeter.Friendly } {
        std.sys.Stdio.write_out("${welcome("ada", visits)}\n")?
    }
```

If you have used dependency injection, this is that, checked by the compiler and with no framework.

## What gets refused

A service that nobody provided:

```blood
test "nobody provided a greeter" {
    assert Greeter.greet("ada") == "hello, ada"
}
```

```text
[check] rejected service_wiring: this call needs `refused.Greeter`, which the enclosing definition does not hold
```

In many frameworks you would find this out when the program starts. Here it does not build.

## Try it

- Write a `Greeter.Shouting` layer and a test that provides it.
- Add `needs { std.sys.Clock }` to a function, then test it with `provide { std.sys.Clock.Fixed }`.
