import { HUD_HEIGHT, TILE } from "./constants";
import { COLS, FOOD, ROWS, WALL, type Grid } from "./map";

const WALL_COLOR = "#342DCA";
const FOOD_COLOR = "#FEB897";
const PLAYER_COLORS = ["#ff4040", "#40a0ff"];
const INNER = TILE / 1.6;
const INNER_OFFSET = (TILE - INNER) / 2;

export const WIDTH = COLS * TILE;
export const HEIGHT = ROWS * TILE + HUD_HEIGHT;

const isWallAt = (grid: Grid, col: number, row: number) =>
  row >= 0 && row < ROWS && col >= 0 && col < COLS && grid[row][col] === WALL;

/** Blue wall blocks with a black channel joining neighbors, so walls look outlined. */
export function drawWalls(ctx: CanvasRenderingContext2D, grid: Grid): void {
  for (let row = 0; row < ROWS; row++) {
    for (let col = 0; col < COLS; col++) {
      if (grid[row][col] !== WALL) continue;
      const x = col * TILE;
      const y = row * TILE;
      ctx.fillStyle = WALL_COLOR;
      ctx.fillRect(x, y, TILE, TILE);
      ctx.fillStyle = "black";
      if (isWallAt(grid, col - 1, row)) ctx.fillRect(x, y + INNER_OFFSET, INNER + INNER_OFFSET, INNER);
      if (isWallAt(grid, col + 1, row)) ctx.fillRect(x + INNER_OFFSET, y + INNER_OFFSET, INNER + INNER_OFFSET, INNER);
      if (isWallAt(grid, col, row + 1)) ctx.fillRect(x + INNER_OFFSET, y + INNER_OFFSET, INNER, INNER + INNER_OFFSET);
      if (isWallAt(grid, col, row - 1)) ctx.fillRect(x + INNER_OFFSET, y, INNER, INNER + INNER_OFFSET);
    }
  }
}

export function drawFood(ctx: CanvasRenderingContext2D, grid: Grid): void {
  ctx.fillStyle = FOOD_COLOR;
  const size = TILE / 3;
  for (let row = 0; row < ROWS; row++) {
    for (let col = 0; col < COLS; col++) {
      if (grid[row][col] === FOOD) ctx.fillRect(col * TILE + size, row * TILE + size, size, size);
    }
  }
}

const ICON = 14;

/** One row per player: score on the left, lives on the right (or OUT). */
export function drawHud(
  ctx: CanvasRenderingContext2D,
  players: { score: number; lives: number }[],
  pacSprite: CanvasImageSource,
): void {
  const rowHeight = HUD_HEIGHT / players.length;
  ctx.font = "10px Emulogic";
  ctx.textBaseline = "middle";
  players.forEach(({ score, lives }, i) => {
    const y = ROWS * TILE + rowHeight * (i + 0.5);
    ctx.fillStyle = PLAYER_COLORS[i];
    ctx.textAlign = "left";
    ctx.fillText(`P${i + 1} ${score}`, 6, y);
    if (lives <= 0) {
      ctx.textAlign = "right";
      ctx.fillText("OUT", WIDTH - 6, y);
      return;
    }
    for (let n = 0; n < lives; n++) {
      const x = WIDTH - 6 - (n + 1) * (ICON + 2);
      ctx.drawImage(pacSprite, 2 * TILE, 0, TILE, TILE, x, y - ICON / 2, ICON, ICON);
    }
  });
}

/** Dim the board and show a title plus a hint line. */
export function drawOverlay(ctx: CanvasRenderingContext2D, title: string, hint: string, note?: string): void {
  const mid = (ROWS * TILE) / 2;
  ctx.fillStyle = "rgba(0, 0, 0, 0.7)";
  ctx.fillRect(0, 0, WIDTH, ROWS * TILE);
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillStyle = "yellow";
  ctx.font = "24px Emulogic";
  ctx.fillText(title, WIDTH / 2, mid - 16);
  ctx.fillStyle = "white";
  ctx.font = "10px Emulogic";
  ctx.fillText(hint, WIDTH / 2, mid + 20);
  if (note) {
    ctx.fillStyle = "yellow";
    ctx.fillText(note, WIDTH / 2, mid + 44);
  }
}
