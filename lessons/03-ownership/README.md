# Ownership

Blood has no garbage collector and no manual `free`. Every value has one owner, and its memory is released when that owner is done.

A function can receive a value in three ways:

| Parameter | Call | What it means |
| :--- | :--- | :--- |
| `prices: Vec<u64>` | `total(prices)` | Borrow. Look, don't touch. |
| `mut prices: Vec<u64>` | `add_fee(mut prices, 2)` | Borrow with permission to change it. |
| `move prices: Vec<u64>` | `into_receipt(move prices)` | Take it. The caller no longer has it. |

```blood
/// `mut` borrows with permission to change. The call site says `mut` too.
pub fn add_fee(mut prices: Vec<u64>, fee: u64) {
    prices.push(fee)
}

/// `move` takes ownership. The caller cannot use the list again.
pub fn into_receipt(move prices: Vec<u64>) -> str {
    "items: ${prices.len()}, total: ${total(prices)}"
}
```

The words appear at the call as well, so you can see what happens to a value without opening the function:

```blood
    let prices: Vec<u64> = [5, 7]
    add_fee(mut prices, 2)
    let sum = total(prices)
    let receipt = into_receipt(move prices)
```

If two places really do need their own copy, ask for one with `.clone()`. Blood never makes a hidden copy of a `Vec`.

If you know Rust, this will look familiar with one thing missing. There are no lifetime annotations to write. The compiler works out what each view borrows from.

## What gets refused

Using a value after giving it away:

```blood
    let eaten = eat(move snacks)
    eaten + snacks.len()
```

```text
[access] rejected use_after_move: use of moved value `snacks`
```

Changing a list while something still points into it:

```blood
    let first = names[0]
    names.push("edsger")
    "$first came first"
```

```text
[access] rejected live_view: cannot mutate or move `names` while view `first` borrows it
```

`push` may have to move the whole list to a bigger block of memory, which would leave `first` pointing at nothing. In C that is a bug you find in production.

## Try it

- Fix `change_while_viewed.blood` in two different ways: once with `.clone()`, once by reordering lines.
- Write `take_cheapest(mut prices: Vec<u64>) -> Option<u64>` that removes and returns the smallest price.
