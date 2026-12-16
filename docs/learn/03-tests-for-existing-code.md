# 3. Tests for code that already exists (phases 1-3)

## Goal

Phases 1 to 3 were written code first. Before building anything new, add tests that pin down how the game behaves now, so later changes cannot quietly break it.

## New words

| Word | Meaning |
|---|---|
| Vitest | the test runner; it finds `*.test.ts` files and runs them |
| `describe` / `it` | a group of tests / one test |
| `expect(x).toBe(y)` | the check; the test fails if `x` is not `y` |
| characterization test | a test that records what code does *today* |
| spy | a fake that records calls, e.g. "was `setInterval` called?" |

## Before

No tests. The only way to check a change was to play the game by hand.

## Making the code testable

Tests run in Node, not in a browser. Two small changes made that possible.

**1. Sound is created on first use, not on import.** Node has no `Audio`, so the old `sound.ts` crashed as soon as a test imported it.

```ts
// before: runs at import time
const music = new Audio(url("Pacma.mp3"));

// after: runs only when music starts, and skips when there is no Audio
const canPlay = () => typeof Audio !== "undefined";
let music: HTMLAudioElement | undefined;
startMusic() {
  if (!canPlay()) return;
  music ??= Object.assign(new Audio(url("Pacma.mp3")), { loop: true, volume: 0.4 });
  ...
}
```

**2. `Game.step()` is public.** One call is one game tick. A test can now say "move one tick" without waiting for real time.

## After: 22 tests in 4 files

| File | What it pins down |
|---|---|
| `src/map.test.ts` | map size, edges count as walls, each game gets a fresh copy |
| `src/pacman.test.ts` | 4 px per tick, walls stop you, a buffered turn waits for a gap, own score only, no timers |
| `src/ghost.test.ts` | path finding, chase the closest player, never inside a wall, no timers |
| `src/game.test.ts` | 4 ghosts, player counts, key mapping, Esc to menu, winning, save/load |

## A test, line by line

```ts
// Bug in the original: eat() did score++ AND score2++.
it("adds the dot only to its own score", () => {
  const grid = newGrid();
  const p1 = new Pacman(TILE, TILE);        // P1 on tile (1,1), which has a dot
  const p2 = new Pacman(18 * TILE, TILE);
  expect(p1.eat(grid)).toBe(true);          // P1 ate something
  expect(p1.score).toBe(1);
  expect(p2.score).toBe(0);                 // the original bug would make this 1
  expect(grid[1][1]).toBe(EMPTY);           // the dot is gone
  expect(p1.eat(grid)).toBe(false);         // and cannot be eaten twice
});
```

## Using the saved state to set up a scene

`toState()` and `fromState()` (chapter 4) make tests easy to set up. Take the state, change it, and load it back:

```ts
const s = game.toState();
s.grid = s.grid.map((row) => row.map((t) => (t === FOOD ? EMPTY : t)));  // clear all dots
s.grid[1][1] = FOOD;                                                    // leave one under P1
s.foodLeft = 1;
game.fromState(s);
game.step();
expect(game.toState().phase).toBe("won");
```

There's no need to play for 5 minutes to reach the end of a round.

## Proof

```
 ✓ src/map.test.ts (4 tests)
 ✓ src/pacman.test.ts (5 tests)
 ✓ src/game.test.ts (8 tests)
 ✓ src/ghost.test.ts (5 tests)
      Tests  22 passed (22)
```

## The weak spot of tests written after the code

These tests never failed. They were written against code that already worked, so they have not proved they can catch a bug. To check one, break the code on purpose:

## Try it

1. In `src/pacman.ts`, inside `eat()`, change `this.score++` to `this.score += 2`.
2. Run `npm test`. `adds the dot only to its own score` should fail.
3. Undo the change.

If a test still passes after you break the thing it guards, the test is wrong.

## With Kiro

You asked for "tdd documentation" partway through the work. Phases 1 to 3 already existed, so Kiro wrote these tests afterwards and said so openly, instead of pretending they came first. From phase 4 on, tests come first (chapter 6).

**What to check:** do the same kind of check in each test file: break one line the test guards, watch the test fail, then undo it.
