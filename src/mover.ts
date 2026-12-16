import { delta, Dir, TILE } from "./constants";
import { isWall, type Grid } from "./map";

/** Shared movement and wall collision for Pac-Man and ghosts. */
export class Mover {
  direction: Dir = Dir.Right;
  x: number;
  y: number;
  speed: number;

  constructor(x: number, y: number, speed: number) {
    this.x = x;
    this.y = y;
    this.speed = speed;
  }

  protected step(dir: Dir, sign: 1 | -1 = 1): void {
    const { dx, dy } = delta(dir);
    this.x += dx * this.speed * sign;
    this.y += dy * this.speed * sign;
  }

  /** True if any corner of the sprite box overlaps a wall. */
  private hitsWall(grid: Grid): boolean {
    const left = Math.floor(this.x / TILE);
    const top = Math.floor(this.y / TILE);
    const right = Math.floor((this.x + TILE - 1) / TILE);
    const bottom = Math.floor((this.y + TILE - 1) / TILE);
    return (
      isWall(grid, left, top) || isWall(grid, right, top) ||
      isWall(grid, left, bottom) || isWall(grid, right, bottom)
    );
  }

  protected canMove(grid: Grid, dir: Dir): boolean {
    this.step(dir, 1);
    const blocked = this.hitsWall(grid);
    this.step(dir, -1);
    return !blocked;
  }

  /** Tile under the sprite's center. */
  get col(): number {
    return Math.floor((this.x + TILE / 2) / TILE);
  }

  get row(): number {
    return Math.floor((this.y + TILE / 2) / TILE);
  }

  protected isAligned(): boolean {
    return this.x % TILE === 0 && this.y % TILE === 0;
  }
}
