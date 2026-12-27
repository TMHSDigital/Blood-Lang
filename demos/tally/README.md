# tally

A small command-line program that counts the words in text files and prints the ten most common. It uses most of what the lessons cover: a `Map`, typed errors, exit codes, and a test that runs the whole program on files in memory.

```sh
blood run tally.main -- README.md
blood build tally.main -o tally
```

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
