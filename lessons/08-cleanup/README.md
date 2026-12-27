# Cleaning up

Memory looks after itself. Files, locks and connections need closing, and the hard part is closing them on every way out of a function.

```blood
/// `fd` is a linear value: the program has to give it up exactly once.
/// `defer` does that on every way out, including the `?` lines below it.
pub fn append_line(path: str, line: str) needs { std.sys.Fs } fails { std.sys.IoError } {
    let fd = std.sys.Fs.open(path, std.sys.OpenHow.Append)?
    defer std.sys.Fs.close_quiet(move fd)
    std.sys.Fs.write_all(fd, line)?
    std.sys.Fs.write_all(fd, "\n")?
}
```

`defer` schedules a line to run when the function ends. Either write can fail and leave early. The file is closed all the same.

## In what order

Deferred lines run in reverse, like taking plates off a stack. `errdefer` joins in only when the function fails:

```blood
pub fn steps(mut log: Vec<str>, stop: bool) fails { Stopped } {
    defer log.push("first in, last out")
    defer log.push("last in, first out")
    errdefer log.push("only after a failure")
    if stop { fail Stopped { step: 1 } }
}
```

`errdefer` suits work that you undo only if a later step goes wrong, such as deleting a half-written file.

One limit: a trap (an index out of range, a broken `requires`) stops the program on the spot and skips your `defer` lines.

## What gets refused

Leave out the `defer` and the file would stay open. An open file is a linear value, so the compiler notices:

```blood
    let fd = std.sys.Fs.open(path, std.sys.OpenHow.Append)?
    std.sys.Fs.write_all(fd, "hi")?
```

```text
[access] rejected linear_not_consumed: linear value `fd` must be consumed before scope exit
```

Most languages leave this one to code review.

## Try it

- Write `copy_first_line(from: str, to: str)` and test it with `MemFs`.
- Use `errdefer` to remove a file when writing its second line fails.
