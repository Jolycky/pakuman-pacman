import { Dir, TILE } from "./constants";
import { EMPTY, FOOD, type Grid } from "./map";
import { Mover } from "./mover";
import type { PacState } from "./state";

const FRAMES = 7; // animations.gif is a 140x20 strip of 7 frames
const TICKS_PER_FRAME = 3; // about 100 ms at 30 fps
export const START_LIVES = 3;

export class Pacman extends Mover {
  nextDirection: Dir = Dir.Right;
  score = 0;
  lives = START_LIVES;
  frame = 0;
  private tick = 0;
  private readonly spawnX: number;
  private readonly spawnY: number;

  constructor(spawnX: number, spawnY: number) {
    super(spawnX, spawnY, TILE / 5);
    this.spawnX = spawnX;
    this.spawnY = spawnY;
  }

  /** Out of lives: off the board, ghosts ignore them. */
  get isOut(): boolean {
    return this.lives <= 0;
  }

  /** Back to spawn after a death. Score is kept. */
  reset(): void {
    this.x = this.spawnX;
    this.y = this.spawnY;
    this.direction = Dir.Right;
    this.nextDirection = Dir.Right;
  }

  toState(): PacState {
    const { x, y, direction, nextDirection, score, lives, frame } = this;
    return { x, y, direction, nextDirection, score, lives, frame };
  }

  fromState(s: PacState): void {
    Object.assign(this, s);
  }

  update(grid: Grid): void {
    if (this.nextDirection !== this.direction && this.canMove(grid, this.nextDirection)) {
      this.direction = this.nextDirection;
    }
    if (this.canMove(grid, this.direction)) this.step(this.direction);

    this.tick++;
    if (this.tick % TICKS_PER_FRAME === 0) this.frame = (this.frame + 1) % FRAMES;
  }

  /** Eats the dot under this Pac-Man. Returns true if one was eaten. */
  eat(grid: Grid): boolean {
    if (grid[this.row][this.col] !== FOOD) return false;
    grid[this.row][this.col] = EMPTY;
    this.score++;
    return true;
  }

  draw(ctx: CanvasRenderingContext2D, sprite: CanvasImageSource): void {
    const cx = this.x + TILE / 2;
    const cy = this.y + TILE / 2;
    ctx.save();
    ctx.translate(cx, cy);
    ctx.rotate((this.direction * Math.PI) / 2);
    ctx.drawImage(sprite, this.frame * TILE, 0, TILE, TILE, -TILE / 2, -TILE / 2, TILE, TILE);
    ctx.restore();
  }
}
