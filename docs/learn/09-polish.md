# 9. Polish: pause, mute, best score (phase 6)

## Goal

Small things players expect: pause with **P**, mute with **M**, and a best solo score that is still there tomorrow.

## New words

| Word | Meaning |
|---|---|
| `localStorage` | a small key-value store in the browser that survives reloads |
| dependency injection | passing a helper in (here: the store) instead of reaching for a global, so tests can pass a fake |
| stub | a fake version that compiles but does nothing useful yet |

## Before

| | Before |
|---|---|
| pause | none |
| sound | always on |
| best score | gone on reload |

## RED: tests first, with a stub

`src/polish.test.ts` imports `createBest` from `src/best.ts`. That file did not exist yet. Without it, the whole test file would crash on import, and you would see *one* error instead of *eight* clear failures. So the first version of `best.ts` was a stub that returns wrong answers on purpose:

```ts
export type KeyValueStore = Pick<Storage, "getItem" | "setItem">;
export type Best = { get(): number; record(score: number): boolean };

export function createBest(_store: KeyValueStore): Best {
  return { get: () => -1, record: () => false };
}
```

The types are real from the start. Only the behavior is fake. That way the test file compiles and every test can fail on its own check.

```
     × pauses and resumes with P
     × freezes everything while paused
     × ignores movement keys while paused
     × lets the online guest pause too
     × starts at 0, and treats junk in storage as 0
     × saves only a higher score, and says when it is a new record
     × is updated when a solo game ends
     × is not touched by 2-player games
AssertionError: expected 'playing' to be 'paused'
AssertionError: expected -1 to be +0
...
      Tests  8 failed (8)
```

## The fake store

Tests must never write to your real browser storage. So `createBest` takes the store as a parameter, and tests give it a memory one:

```ts
function memoryStore(start: Record<string, string> = {}): KeyValueStore {
  const data = { ...start };
  return { getItem: (k) => data[k] ?? null, setItem: (k, v) => void (data[k] = v) };
}

const game = new Game(ctx, art, onMenu, createBest(memoryStore()));
```

In the real game, `Game` uses `createBest(browserStore())` by default. `browserStore()` falls back to memory when `localStorage` is blocked, for example in some private windows.

## GREEN

```ts
// best.ts
record(score) {
  if (score <= get()) return false;
  store.setItem(KEY, String(score));
  return true;          // true = new record, so the game can say "NEW BEST!"
}

// game.ts
private togglePause(): void {
  if (this.phase === "playing") this.phase = "paused";
  else if (this.phase === "paused") this.phase = "playing";
}

step(): void {
  if (this.mode === "guest" || this.phase !== "playing") return;
  ...
}

private finish(phase: "over" | "won"): void {
  this.phase = phase;
  this.newBest = this.mode === "solo" && this.best.record(this.players[0].score);
}
```

```
      Tests  44 passed (44)
```

## After

| Key | What | Online |
|---|---|---|
| P | pause / resume | either player can pause both |
| M | mute / unmute, remembered | only your own sound |
| - | best solo score shown on game over | 2P games do not count |

## Try it

The guest hears no munch or death sounds, because those play inside `step()`, which only runs on the host.

1. Write a test: after a host `step()` where P1 eats a dot, `toState()` should carry a `sounds: ["munch"]` list.
2. Make it pass, then have the guest play the sounds it receives.

## With Kiro

**What to check:** play solo, get a score, reload the page, and lose again. The overlay should say `BEST <your old score>`.
