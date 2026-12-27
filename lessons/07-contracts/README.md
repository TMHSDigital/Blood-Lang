# Contracts

`u64` is a poor description of a discount. Plenty of `u64`s are not discounts. Blood lets you say which ones are.

```blood
/// A refined type: a `u64` that is always 100 or less.
pub type Percent = u64 where self <= 100

/// Callers must pass a real percentage, so there is nothing to check in here.
pub fn discount(price: u64, off: Percent) -> u64 {
    price - price * off / 100
}
```

Without that rule, `discount(80, 250)` would try to subtract more than the price. With it, `discount` never sees 250.

A number you type into the code is checked while compiling. A number that arrives at run time goes through `Percent.check`, which gives you an `Option`:

```blood
/// `Percent.check` turns an unknown number into an `Option`.
pub fn discount_from_user(price: u64, typed: u64) -> str {
    match Percent.check(typed) {
        .Some(off) => "you pay ${discount(price, off)}",
        .None => "$typed% is not a discount",
    }
}
```

So you check once, at the edge, and the type remembers.

## Rules on functions

Some rules belong to a function rather than a type:

```blood
/// `requires` is a rule for the caller. `ensures` is a promise about the result.
pub fn split_evenly(total: u64, people: u64) -> u64
    requires people > 0
    ensures { share => share <= total }
{
    total / people
}
```

These run when the function is called. Break a `requires` and the program stops and blames the caller. Break an `ensures` and it blames the function. They are not a proof that your code is right.

## What gets refused

```blood
    discount(80, 250)
```

```text
[check] rejected contract_violation_static: this value is always above 100, and the type's `where` rule allows nothing above that
```

## Try it

- Define `type Rating = u64 where self <= 5` and a function that prints that many stars.
- Call `split_evenly(90, 0)` from `main` and read what happens.
