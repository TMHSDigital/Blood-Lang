# Structs, enums and match

Describe your data so that nonsense cannot be written down.

```blood
/// An enum is one of several shapes, and each shape carries its own data.
@derive(Copy, Eq, Show)
pub enum Shape {
    Circle { radius: u64 }
    Rect { width: u64, height: u64 }
    Empty
}
```

A `Circle` has a radius and no width. A `Rect` has both sides and no radius. `@derive` writes the routine code for you: `Eq` gives you `==`, `Show` lets you print the value, and `Copy` lets small values be copied freely.

`match` takes a value apart:

```blood
pub fn area(shape: Shape) -> u64 {
    match shape {
        .Circle(r) => 3 * r * r,
        .Rect { width, height } => width * height,
        .Empty => 0,
    }
}
```

The leading dot in `.Circle` means "the `Circle` of whatever type we are matching". A variant with one field can be written with parentheses. (Yes, 3 is a rough pi.)

## No null

A value that might be missing is an `Option`: either `.Some(v)` or `.None`.

```blood
/// `Option` stands in for null: a value is `.Some(v)` or `.None`.
pub fn largest(shapes: Vec<Shape>) -> Option<u64> {
    let best: Option<u64> = .None
    for shape in shapes {
        let a = area(shape)
        if a > (best ?? 0) { best = .Some(a) }
    }
    best
}
```

`best ?? 0` reads as "best, or 0 if there isn't one". You cannot use an `Option<u64>` as a number until you have said what happens when it is empty. Notice too that `let` variables can be reassigned. There is no `let mut`.

## What gets refused

Forget a case and the program does not compile:

```blood
    match light {
        .Red => false,
        .Green => true,
    }
```

```text
[check] rejected non_exhaustive_match: no arm matches `Amber`; add an arm for each, or a `_ =>` arm
```

This pays off later. Add a variant to `Shape` and the compiler lists every `match` you still have to update.

## Try it

- Add a `Square { side: u64 }` variant. Let the compiler tell you what to fix.
- Write `count_empty(shapes: Vec<Shape>) -> u64` using `shape is .Empty`.
