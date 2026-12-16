# 4. Game loop and state (phase 2)

## Goal

Make the game run at the same speed on every screen, and make the whole game copyable as plain data. Online play (phase 5) needs both.

## New words

| Word | Meaning |
|---|---|
| tick | one step of game logic (1/30 of a second here) |
| fixed time step | logic always moves in equal ticks, however fast the screen draws |
| `requestAnimationFrame` | the browser calls you once per screen refresh |
| state | every value needed to redraw the game exactly |
| serialize | turn objects into plain data you can save or send |

## Before

```js
let gameInterval = setInterval(gameLoop, 1000 / fps);
```

`setInterval` keeps firing while the tab is hidden, and it drifts. Also, the game lived inside class instances and globals. There was no way to say "give me the whole game as data".

## After: the loop

```ts
run(): void {
  let last = performance.now();
  let behind = 0;
  const frame = (now: number) => {
    behind += now - last;             // how much real time passed
    last = now;
    let steps = 0;
    while (behind >= STEP_MS && steps < MAX_STEPS_PER_FRAME) {
      if (this.phase === "playing") this.step();   // logic: fixed 1/30 s ticks
      behind -= STEP_MS;
      steps++;
    }
    if (steps === MAX_STEPS_PER_FRAME) behind = 0; // after a long pause, don't fast-forward
    this.draw();                       // drawing: once per screen refresh
    requestAnimationFrame(frame);
  };
  requestAnimationFrame(frame);
}
```

| Screen | Frames drawn per second | Ticks per second |
|---|---|---|
| 60 Hz | 60 | 30 |
| 144 Hz | 144 | 30 |
| slow laptop at 20 fps | 20 | 30 (1-2 ticks per frame) |

Game speed depends on ticks, not frames. One exception: after a long freeze (more than 5 ticks behind), the extra time is dropped, so the game resumes instead of fast-forwarding.

## After: the state

`src/state.ts` describes the game as plain data:

```ts
export type State = {
  grid: Grid;                 // the maze with the dots left
  players: PacState[];        // x, y, direction, nextDirection, score, lives, frame
  ghosts: GhostState[];       // x, y, direction
  foodLeft: number;
  phase: Phase;               // "menu" | "playing" | "paused" | "over" | "won"
};
```

`game.toState()` gives you a copy, and `game.fromState(s)` loads one. That gives three wins:

1. **Tests** set up any scene in a few lines (chapter 3).
2. **Online play**: the host sends `toState()` to the guest at most once per screen frame (only when a tick ran), and the guest calls `fromState()`.
3. **Debugging**: `JSON.stringify(game.toState())` shows the whole game at once.

## Proof

```ts
// Note: this checks everything the guest needs to draw. Host-only timers (which corner a
// ghost wanders to) are not in State, so a loaded copy can wander differently later.
it("can save and load its full state", () => {
  const game = newGame("local");
  for (let i = 0; i < 20; i++) game.step();
  const saved = game.toState();
  const copy = newGame("local");
  copy.fromState(structuredClone(saved));
  expect(copy.toState()).toEqual(saved);
});
```

## Try it

1. Set `MAX_STEPS_PER_FRAME` to `1` in `src/game.ts`.
2. Open DevTools, then Performance, and throttle the CPU 6x. The game now runs in slow motion.
3. Set it back to `5`. The game keeps its real speed by taking extra ticks.

## With Kiro

`PLAN.md` put the loop and state together as phase 2, before the menu, because phase 5 (online) depends on them. Kiro kept the classes and added `toState()`/`fromState()` instead of rewriting everything as plain data. That was the smaller change.

**What to check:** `fromState()` must set *every* field the game reads. If you add a field to `Pacman` later, add it to `PacState` too, or online play will lose it.
