# tally

Counts the words in text files and prints the ten most common. It is one file long and uses most of what the lessons cover: a `Map`, typed errors, exit codes, and a test that runs the whole program on files in memory.

```sh
blood run tally.main -- README.md
blood build tally.main -o tally
```

## Worth a look

Ties are settled in alphabetical order. A `Map` hands its entries back in the order they went in, so without that second comparison, naming the same files in a different order could change the list:

```blood
    rows.sort_by { a, b =>
        match b.times.cmp(a.times) {
            .Equal => a.word.cmp(b.word),
            other => other,
        }
    }
```

The last test runs `main` itself. `MemFs` stands in for the disk, `Env.Test` for the shell and `Stdio.Capture` for the screen:

```blood
test "the whole program, on files in memory" {
    provide { std.sys.MemFs, std.sys.Env.Test, std.sys.Stdio.Capture } {
        std.sys.write_text("/a.txt", "red red blue")?
        std.sys.Env.Test.push_arg("/a.txt")
        assert main() == 0
        assert std.sys.Stdio.Capture.stdout_text()? == "2\tred\n1\tblue\n"
    }
}
```

Exit codes: `0` for success, `1` if a file cannot be read, `2` for no arguments.
