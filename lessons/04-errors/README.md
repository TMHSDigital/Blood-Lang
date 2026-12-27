# Errors

There are no exceptions. A function that can go wrong says how in its signature, and callers have to deal with it.

```blood
/// The signature lists every way this can go wrong.
pub fn parse_age(text: str) -> u64 fails { AgeError } {
    let age = std.num.parse_u64(text.trim()) catch { _ => fail AgeError.NotANumber }
    if age > 130 { fail AgeError.TooOld { age } }
    age
}
```

`fail` leaves the function with an error. The `catch` on the second line turns the standard library's parsing errors into our own.

A caller has three options.

**Pass it on** with `?`. The failure then shows up in your own signature:

```blood
/// `?` passes a failure up, so this function has to list `AgeError` as well.
pub fn years_apart(a: str, b: str) -> u64 fails { AgeError } {
    let x = parse_age(a)?
    let y = parse_age(b)?
    if x > y { x - y } else { y - x }
}
```

**Handle it** with `try` and `catch`. Once every case is covered, the `fails` clause goes away:

```blood
/// `catch` handles each case. After this, nothing can fail.
pub fn describe(text: str) -> str {
    try {
        let age = parse_age(text)?
        "age $age"
    } catch {
        AgeError.NotANumber => "that is not a number",
        AgeError.TooOld { age } => "$age is a stretch",
    }
}
```

**Replace it** with a default, using `??`:

```blood
    assert (parse_age("abc") ?? 0) == 0
```

## What gets refused

`small` can fail with `TooBig`. This function passes that on without mentioning it:

```blood
pub fn double(n: u64) -> u64 {
    small(n)? * 2
}
```

```text
[check] rejected unhandled_failure: `refused.TooBig` is not handled here
```

## Try it

- Add an `Empty` variant for blank input. Which functions does the compiler send you to?
- Write `oldest(texts: Vec<str>) -> u64` that skips anything it cannot parse.
