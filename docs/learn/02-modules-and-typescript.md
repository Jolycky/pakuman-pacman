# 2. From scripts to modules (phase 1)

## Goal

Keep the same game, but move it to Vite + TypeScript, give each file one job, and fix the bugs in the original.

## New words

| Word | Meaning |
|---|---|
| Vite | a dev server and bundler; `npm run dev` gives you live reload |
| TypeScript | JavaScript with types; mistakes show up before you run the code |
| module | a file that `export`s things and `import`s what it needs |
| global | a variable every file can see and change; hard to track |
| base class | a class that others `extend` to share code |

## Before: three scripts sharing globals

`pacman.html` loaded three files in a set order:

```html
<script src="ghost.js"></script>
<script src="pacman.js"></script>
<script src="game.js"></script>
```

They talked through globals. `ghost.js` read `pacman` (a global made in `game.js`), and `pacman.js` changed `score` and `score2` directly. If you swapped the script order, the game broke.

`Pacman` and `Ghost` also had the same 40 lines copied twice: `moveForwards`, `moveBackwards`, `checkCollisions`, `getMapX`, and so on.

## After: one job per file

```
src/
  constants.ts   tile size, FPS, directions
  map.ts         the maze, isWall(), countFood()
  mover.ts       shared movement + wall checks (base class)
  pacman.ts      Pacman extends Mover: turning, eating, animation
  ghost.ts       Ghost extends Mover: path finding, chasing
  render.ts      drawing walls, dots, HUD, overlays
  sound.ts       music and sound effects
  game.ts        rules: who moves, who eats, who dies
  main.ts        loads images, wires keys, starts the game
```

Each file imports only what it needs, so the compiler knows the order for you.

## The bugs, before and after

| # | Before (original code) | After | Proof (test name) |
|---|---|---|---|
| 1 | `eat()` did `score++; score2++;`, so any dot scored for both | each `Pacman` has its own `score` | `adds the dot only to its own score` |
| 2 | `isInRange()` only read `pacman`, never `pacman2` | ghost picks the closest player | `chases whichever player is closer` |
| 3 | P2 score drawn at `y = 60 * 24 = 1440`, off a 500 px canvas | HUD rows inside the canvas | browser screenshot |
| 4 | every `new Pacman()` started a `setInterval` that never stopped, so each death added one more timer | animation counts ticks inside `update()` | `animates without starting any timer` |
| 5 | `ghostCount * 2` made 8 ghosts | 4 ghosts | `spawns 4 ghosts` |
| 6 | `for (i < ghostCount.length)`: a number has no `.length`, so the loop never ran | loop removed, ghosts move once | `spawns 4 ghosts` |
| 7 | `console.log(this.direction)` 8 ghosts x 30 times a second | removed | - |
| 8 | eating every dot did nothing | round ends, winner shown | `is won when the last dot is eaten` |
| 9 | canvas 500x500, map only 420x460 | canvas 420x500, scaled up with CSS | screenshot |
| 10 | `Ghost.draw()` called `save()` with no `restore()`, so canvas state piled up | `save()` removed | - |
| 11 | `event.keyCode` is deprecated | `event.code` (`"KeyW"`, `"ArrowUp"`) | `lets arrows steer P1 in solo` |

One more fix that was not on the list: the ghost path search checked `x` against the number of **rows** and `y` against the number of **columns**. Those were swapped. Now `isWall()` treats anything outside the map as a wall, so no mover can ever read past the edge.

## Example: the shared base class

Before, both classes had this, copied:

```js
// pacman.js AND ghost.js
checkCollisions() {
  let isCollided = false;
  if (map[parseInt(this.y / oneBlockSize)][parseInt(this.x / oneBlockSize)] == 1 || ...
```

After, it lives once in `src/mover.ts`:

```ts
export class Mover {
  protected canMove(grid: Grid, dir: Dir): boolean {
    this.step(dir, 1);           // try the move
    const blocked = this.hitsWall(grid);
    this.step(dir, -1);          // undo it
    return !blocked;
  }
}

export class Pacman extends Mover { ... }
export class Ghost extends Mover { ... }
```

## Example: ghosts only turn on exact tiles

Before, the ghost code had special cases to stop ghosts clipping into walls when they turned between tiles. After, a ghost only picks a new direction when it sits exactly on a tile:

```ts
if (this.isAligned()) {
  const dir = firstStep(grid, { col: this.col, row: this.row }, this.target(players));
  if (dir !== undefined) this.direction = dir;
}
```

Ghost speed is 2 px and a tile is 20 px, so a ghost is aligned every 10 ticks. That is the reason the special cases are no longer needed. The tests `never ends up inside a wall` and `keeps roaming the maze instead of getting stuck` run a ghost for 3000 ticks to prove it.

## Try it

1. In `src/ghost.ts`, change `TILE / 10` to `TILE / 7`. Ghosts now never land exactly on a tile.
2. Run `npm test`. Watch `keeps roaming the maze instead of getting stuck` fail: the ghost reaches its first wall and stops for good.
3. Change it back.

This shows why the speed must divide the tile size evenly.

## With Kiro

You said: "rewrite it to any code or framework, make it better but don't overengineer it." Kiro chose Vite + TypeScript with plain canvas, and no React, because a canvas game gains nothing from React here.

**What to check:**

- Play both modes yourself. A test cannot tell you if the game *feels* the same.
- Read `src/mover.ts` first. It is the base of everything else.
- Kiro found bugs 1 to 11 by reading the old code. Run `git show 16652cd:pacman.js` and find bug 1 yourself.
