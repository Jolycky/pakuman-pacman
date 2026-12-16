# 6. TDD for real: lives per player (phase 4)

## Goal

Change the rules so each player has their own 3 lives. This chapter was built test-first, and the output below is the real output from that session.

## New words

| Word | Meaning |
|---|---|
| red | the new test fails, because the feature does not exist yet |
| green | the smallest code change that makes it pass |
| refactor | tidy up while all tests stay green |
| out | a player with 0 lives: off the board, ignored by ghosts |

## Before (the rule)

```ts
// game.ts: ONE shared life counter
private lives = 3;

private loseLife(): void {
  this.lives--;
  if (this.lives <= 0) { this.phase = "over"; return; }
  this.players.forEach((p) => p.reset());   // BOTH players sent home
  this.ghosts.forEach((g) => g.reset());
}
```

In 2P, if P1 got caught, P2 also lost progress and was sent back to spawn. One weak player ended the game for both.

## Step 1: decide the rules, as tests

Before touching `game.ts`, the new rules were written down as tests in `src/lives.test.ts`:

| Rule | Test |
|---|---|
| everyone starts with 3 | `starts every player with 3 lives` |
| only the caught player pays | `costs only the caught player a life, and sends only them home` |
| 0 lives = off the board, game goes on | `takes a player off the board at 0 lives, but the game goes on` |
| game over only when all are out | `is game over only when every player is out` |
| solo still ends at 0 | `is game over in solo when the last life is lost` |
| ghosts stop chasing out players | `makes ghosts ignore a player who is out` |

A small helper keeps each test short. It takes the state, changes it, and loads it back:

```ts
function edit(game: Game, change: (s: State) => void) {
  const s = game.toState();
  change(s);
  game.fromState(s);
}

it("is game over only when every player is out", () => {
  const game = newGame("local");
  edit(game, (s) => {
    s.players[0].lives = 0;       // P1 already out
    s.players[1].lives = 1;       // P2 on the last life
    s.ghosts[0] = ghostOn(18, 1); // ghost on P2's spawn tile
  });
  game.step();
  expect(game.toState().phase).toBe("over");
});
```

The old test `is over when the last life is lost` used the shared `s.lives` and was deleted. Its job moved to the new solo test. When rules change, tests change with them, and that is normal.

## Step 2: RED

```
$ npx vitest run src/lives.test.ts
     × starts every player with 3 lives
     × costs only the caught player a life, and sends only them home
     × takes a player off the board at 0 lives, but the game goes on
     × is game over only when every player is out
     × is game over in solo when the last life is lost
     × makes ghosts ignore a player who is out
AssertionError: expected undefined to be 3
AssertionError: expected undefined to be 2
AssertionError: expected undefined to be +0
AssertionError: expected 'playing' to be 'over'
AssertionError: expected 'playing' to be 'over'
AssertionError: expected 2 to be 4
      Tests  6 failed (6)
```

Read each failure. They fail **for the right reason**:

- `undefined to be 3`: players have no `lives` field yet.
- `'playing' to be 'over'`: the game ignores per-player lives.
- `2 to be 4`: `2` is `Dir.Left`, `4` is `Dir.Right`. The ghost still chases the out player.

A test that fails for the *wrong* reason, such as a typo or a crash in setup, teaches you nothing. Always read the red messages.

## Step 3: GREEN

`src/pacman.ts`: each player owns their lives.

```ts
lives = START_LIVES;

get isOut(): boolean {
  return this.lives <= 0;
}
```

`src/game.ts`: only active players move, eat and get chased.

```ts
step(): void {
  const active = this.players.filter((p) => !p.isOut);
  for (const p of active) { p.update(this.grid); /* eat */ }
  for (const g of this.ghosts) g.update(this.grid, active);   // ghosts only see active players

  const caught = active.filter((p) => this.ghosts.some((g) => g.touches(p)));
  if (caught.length > 0) this.catchPlayers(caught);

  if (this.players.every((p) => p.isOut)) this.phase = "over";
  else if (this.foodLeft === 0) this.phase = "won";
}

private catchPlayers(caught: Pacman[]): void {
  for (const p of caught) { p.lives--; p.reset(); }   // only the caught go home
  this.ghosts.forEach((g) => g.reset());
}
```

Then `lives` moved from `State` into `PacState`, and the HUD shows lives per player, or `OUT`.

## Step 3b: a test was wrong

The first green run had one failure left:

```
     × costs only the caught player a life, and sends only them home
AssertionError: expected 3 to be 2
      Tests  1 failed | 26 passed (27)
```

The code was fine. The **test** was wrong. It ran 10 ticks so P2 would leave its spawn, but P1 walked for those 10 ticks too. The ghost was then placed on P1's *spawn* tile, where P1 no longer stood, so nobody was caught.

The fix was to put the ghost where P1 actually is:

```ts
// before
edit(game, (s) => (s.ghosts[0] = ghostOn(1, 1)));
// after
edit(game, (s) => (s.ghosts[0] = { x: s.players[0].x, y: s.players[0].y, direction: Dir.Right }));
```

Lesson: when a test fails, first ask "is the test right?" Do not bend the code until the test passes.

## Step 4: all green

```
 ✓ src/map.test.ts (4 tests)
 ✓ src/pacman.test.ts (5 tests)
 ✓ src/lives.test.ts (6 tests)
 ✓ src/game.test.ts (7 tests)
 ✓ src/ghost.test.ts (5 tests)
      Tests  27 passed (27)
```

The 21 old tests stayed green too, so the new rules broke nothing that already worked.

## After

| Situation | Before | After |
|---|---|---|
| P1 caught in 2P | both players lose, both go home | only P1 loses a life and goes home |
| P1 at 0 lives, P2 alive | game over | P1 is OUT, P2 plays on |
| both at 0 | game over | game over |
| ghost near an OUT player | (not possible) | ignores them |
| HUD | one shared `LIVES` row | one row per player, or `OUT` |

## Try it (your turn to do TDD)

Feature: **a 2-second shield after respawn**, so a ghost waiting at spawn cannot catch you twice in a row.

1. **Red.** In `src/lives.test.ts`, write a test: catch P1, put a ghost on P1's spawn, `step()` once, and expect `lives` to still be `2`. Run it and watch it fail.
2. **Green.** Add `shieldTicks` to `Pacman`. Set it to `60` in `reset()`, count it down in `update()`, and skip shielded players in the `caught` filter.
3. Write one more test: set `shieldTicks` to 30, then `toState()`, `fromState()` into a new game, and expect 30. It fails until you add `shieldTicks` to `PacState`. (The existing save/load test would *not* catch this, because a field missing from both snapshots still compares equal.)
4. **Refactor.** Make the sprite blink while shielded.

## With Kiro

You asked for TDD docs in the middle of the work. Kiro kept phase 4 for that moment so there would be one honest red-to-green example, with real output, instead of only an explanation.

**What to check:**

- Run `git show f49eeac -- src/lives.test.ts` and read the tests before the code.
- Go back to step 3b. The AI wrote a wrong test. Tests written by an AI need the same review as code written by an AI.
