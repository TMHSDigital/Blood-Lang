# todo

A to-do list that remembers. It keeps its tasks in a JSON file, in the folder where you run it, and it is careful with that file: a mistake or a damaged file never costs you the list.

```sh
blood build todo.main -o todo
./todo add "write a demo"
./todo add "ship it"
./todo done 1
```

## Worth a look

**The package says what it may touch.** `caps` in `package.blood` allows the shell's arguments, files and the terminal. If somebody adds a network call later, it does not compile until this line changes too:

```blood
    caps: [.Env, .Fs, .Stdio]
```

**Deciding is kept apart from doing.** `parse` turns words into a `Command` and `apply` changes a list. Neither needs any service, so their tests are plain questions and answers:

```blood
test "words become commands" {
    assert parse([])? == Command.List
    assert parse(["add", "buy", "milk"])? == Command.Add { text: "buy milk" }
    assert parse(["done", "2"])? == Command.Done { number: 2 }
}
```

**JSON comes from the type.** `@derive(std.Json)` writes the code to save and load a `Task`. A property test then checks that any list comes back as it went in, quotes and line breaks included:

```blood
test "the list survives a save and a load" (seed: u64, mut t: std.Tape) {
```

**A damaged file is left alone.** The program could treat unreadable JSON as an empty list, and then save over it. This one stops instead:

```blood
test "a damaged file is reported, not overwritten" {
    provide { std.sys.MemFs, std.sys.Stdio.Capture } {
        std.sys.write_text(FILE, "not json")?
        assert run(["add", "one"]) == 1
        assert std.sys.Fs.read_text(FILE)? == "not json"
    }
}
```

## Try it

- Add `todo remove NUMBER`. Start with the `Command` enum and follow the compiler.
- Add `todo clear`, which removes the finished tasks.
