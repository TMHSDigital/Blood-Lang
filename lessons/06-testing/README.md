# Testing

You have been writing tests since lesson 1. This lesson is about tests that think of their own examples.

The code under test squeezes repeats together and unpacks them again:

```blood
/// Run-length encoding: `[7, 7, 7, 2]` becomes `7 three times, 2 once`.
pub fn encode(values: Vec<u64>) -> Vec<Run> {
```

One example is easy to write and proves little:

```blood
test "one example" {
    let runs = encode([7, 7, 7, 2])
    assert runs.len() == 2
    assert runs[0] == Run { value: 7, count: 3 }
}
```

## Property tests

What should be true for every list? Decoding an encoded list gives back the original. Say that, and let Blood invent the lists:

```blood
test "decoding an encoded list gives it back" (seed: u64, mut t: std.Tape) {
    let values = draw_values(mut t)
    assert decode(encode(values)) == values
}
```

A test that takes a `seed` and a `std.Tape` runs several times with different random choices. `t.pick(20)` gives a number below 20, and you build your input out of picks:

```blood
priv fn draw_values(mut t: std.Tape) -> Vec<u64> {
    let values: Vec<u64> = []
    for _ in 0..t.pick(20) { values.push(t.pick(3)) }
    values
}
```

Picking from only three values makes repeats common. Repeats are what this code is about, so that is where the test should spend its time.

## What gets caught

`lost_run.blood` compiles, but its `encode` forgets the last run. The property test finds it on the first try:

```text
  fail cases=1 seed=0: assertion_failed
```

It then looks for a simpler input that still fails and prints a token for it. Pass that to `blood test --replay` and you get exactly the same failure again, on any machine. Run it yourself:

```sh
node tools/check.mjs --show lost_run
```

## Try it

- Fix `lost_run.blood`.
- Add a property: the counts in `encode(values)` add up to `values.len()`.
- Run `blood test testing --seeds 200` to try many more cases.
