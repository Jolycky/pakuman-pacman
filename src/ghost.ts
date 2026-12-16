import { delta, Dir, DIRS, FPS, TILE } from "./constants";
import { COLS, isWall, ROWS, type Grid } from "./map";
import { Mover } from "./mover";
import type { Pacman } from "./pacman";
import type { GhostState } from "./state";

// Where each ghost sits in ghost.png (300x236).
const SPRITES = [
  { x: 0, y: 0 },
  { x: 176, y: 0 },
  { x: 0, y: 121 },
  { x: 176, y: 121 },
];
const SPRITE_W = 124;
const SPRITE_H = 115; // bottom row starts at y=121 in a 236 px image: 121 + 115 = 236

// Corners ghosts wander to when no player is close.
const CORNERS = [
  { col: 1, row: 1 },
  { col: 1, row: ROWS - 2 },
  { col: COLS - 2, row: 1 },
  { col: COLS - 2, row: ROWS - 2 },
];
const CORNER_SWITCH_TICKS = FPS * 10;

type Tile = { col: number; row: number };

/** Breadth-first search. Returns the first step on the shortest path. */
export function firstStep(grid: Grid, from: Tile, to: Tile): Dir | undefined {
  if (from.col === to.col && from.row === to.row) return undefined;
  const seen = new Set([from.row * COLS + from.col]);
  const queue: (Tile & { first: Dir })[] = [];

  const visit = (col: number, row: number, first: Dir) => {
    const key = row * COLS + col;
    if (isWall(grid, col, row) || seen.has(key)) return;
    seen.add(key);
    queue.push({ col, row, first });
  };

  for (const dir of DIRS) {
    const { dx, dy } = delta(dir);
    visit(from.col + dx, from.row + dy, dir);
  }
  for (let i = 0; i < queue.length; i++) {
    const cur = queue[i];
    if (cur.col === to.col && cur.row === to.row) return cur.first;
    for (const dir of DIRS) {
      const { dx, dy } = delta(dir);
      visit(cur.col + dx, cur.row + dy, cur.first);
    }
  }
  return undefined;
}

export class Ghost extends Mover {
  private cornerIndex = Math.floor(Math.random() * CORNERS.length);
  private tick = 0;
  private readonly spawnX: number;
  private readonly spawnY: number;
  private readonly sprite: number;
  private readonly range: number;

  constructor(spawnX: number, spawnY: number, sprite: number, range: number) {
    super(spawnX, spawnY, TILE / 10);
    this.spawnX = spawnX;
    this.spawnY = spawnY;
    this.sprite = sprite;
    this.range = range;
  }

  reset(): void {
    this.x = this.spawnX;
    this.y = this.spawnY;
    this.direction = Dir.Right;
  }

  toState(): GhostState {
    return { x: this.x, y: this.y, direction: this.direction };
  }

  fromState(s: GhostState): void {
    Object.assign(this, s);
  }

  /** The closest player within range, else the current corner. */
  private target(players: Pacman[]): Tile {
    let best: Tile | undefined;
    let bestDist = this.range;
    for (const p of players) {
      const dist = Math.hypot(p.col - this.col, p.row - this.row);
      if (dist <= bestDist) {
        best = { col: p.col, row: p.row };
        bestDist = dist;
      }
    }
    return best ?? CORNERS[this.cornerIndex];
  }

  update(grid: Grid, players: Pacman[]): void {
    this.tick++;
    if (this.tick % CORNER_SWITCH_TICKS === 0) {
      this.cornerIndex = (this.cornerIndex + 1) % CORNERS.length;
    }
    // Only turn on exact tiles, so ghosts never clip into walls.
    if (this.isAligned()) {
      const dir = firstStep(grid, { col: this.col, row: this.row }, this.target(players));
      if (dir !== undefined) this.direction = dir;
    }
    if (this.canMove(grid, this.direction)) this.step(this.direction);
  }

  touches(p: Pacman): boolean {
    return this.col === p.col && this.row === p.row;
  }

  draw(ctx: CanvasRenderingContext2D, sheet: CanvasImageSource): void {
    const s = SPRITES[this.sprite % SPRITES.length];
    ctx.drawImage(sheet, s.x, s.y, SPRITE_W, SPRITE_H, this.x, this.y, TILE, TILE);
  }
}
