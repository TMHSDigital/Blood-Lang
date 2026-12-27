# Doing things at once

Tasks in Blood live inside a block. When the block ends, they have all finished.

```blood
/// `all` runs both arms and waits for both. No task can outlive the block.
pub fn both(a: u64, b: u64) -> (u64, u64) needs { std.tasks.Tasks } {
    all { count_primes(a), count_primes(b) }
}
```

There is nothing to wait for by hand and no forgotten background work. If one arm fails, the other is cancelled and the failure is passed on.

For many items, use `par_map`. The results come back in the order you put the items in, whichever finishes first:

```blood
/// One task per item, with results in the original order.
pub fn primes_below(limits: Vec<u64>) -> Vec<u64> needs { std.tasks.Tasks } {
    std.tasks.par_map(limits, count_primes)
}
```

## Threads are a service too

`Tasks` is a service like the ones in lesson 5. `main` provides a pool of real threads:

```blood
    provide { std.tasks.PoolTasks } {
```

A test can provide a predictable version:

```blood
test "results keep their order" {
    provide { std.tasks.Tasks.Deterministic } {
        assert primes_below([100, 10, 2]) == [25, 4, 0]
    }
}
```

## What gets refused

Two tasks changing the same list is a data race:

```blood
        let a = fork { hits.push(1) }
        let b = fork { hits.push(2) }
```

```text
[access] rejected worker_violation: cannot mutate `hits` of type `std.Vec<u64>` in a concurrent task: return the result and update the binding after the task finishes
```

It comes with its own advice: return the result, then combine. When tasks really must share something, `std.sync` has `Mutex`, `Atomic` and `Channel`. Run `blood guide concurrency` to read about them offline.

## Try it

- Rewrite `shared_counter.blood` so each task returns a number.
- Swap `all` for `race` in a copy of `both`. What does the type of the result become, and why?
