import { Dir, FPS, TILE } from "./constants";
import { Ghost } from "./ghost";
import { countFood, newGrid, type Grid } from "./map";
import { Pacman } from "./pacman";
import { drawFood, drawHud, drawOverlay, drawWalls, HEIGHT, WIDTH } from "./render";
import { sound } from "./sound";

export type Art = { pacman: HTMLImageElement; ghost: HTMLImageElement };
type Phase = "ready" | "playing" | "over" | "won";

const START_LIVES = 3;

const KEYS: Record<string, [player: number, dir: Dir]> = {
  KeyW: [0, Dir.Up],
  KeyA: [0, Dir.Left],
  KeyS: [0, Dir.Down],
  KeyD: [0, Dir.Right],
  ArrowUp: [1, Dir.Up],
  ArrowLeft: [1, Dir.Left],
  ArrowDown: [1, Dir.Down],
  ArrowRight: [1, Dir.Right],
};

export class Game {
  private grid: Grid = newGrid();
  private players: Pacman[] = [];
  private ghosts: Ghost[] = [];
  private lives = START_LIVES;
  private foodLeft = 0;
  private phase: Phase = "ready";
  private readonly ctx: CanvasRenderingContext2D;
  private readonly art: Art;

  constructor(ctx: CanvasRenderingContext2D, art: Art) {
    this.ctx = ctx;
    this.art = art;
    this.newRound();
  }

  /** Fresh map, players and ghosts. */
  private newRound(): void {
    this.grid = newGrid();
    this.foodLeft = countFood(this.grid);
    this.lives = START_LIVES;
    this.players = [new Pacman(TILE, TILE), new Pacman(18 * TILE, TILE)];
    const spawns = [[9, 10], [11, 10], [9, 11], [11, 11]];
    this.ghosts = spawns.map(([col, row], i) => new Ghost(col * TILE, row * TILE, i, 6 + i));
  }

  run(): void {
    setInterval(() => {
      if (this.phase === "playing") this.update();
      this.draw();
    }, 1000 / FPS);
  }

  /** Returns true if the key was used, so the page can skip scrolling. */
  handleKey(code: string): boolean {
    if (this.phase !== "playing") {
      if (code !== "Enter" && code !== "Space") return false;
      this.start();
      return true;
    }
    const binding = KEYS[code];
    if (!binding) return false;
    this.players[binding[0]].nextDirection = binding[1];
    return true;
  }

  start(): void {
    if (this.phase === "playing") return;
    if (this.phase !== "ready") this.newRound();
    this.phase = "playing";
    sound.startMusic();
  }

  private update(): void {
    for (const p of this.players) {
      p.update(this.grid);
      if (p.eat(this.grid)) {
        this.foodLeft--;
        sound.play("munch");
      }
    }
    for (const g of this.ghosts) g.update(this.grid, this.players);

    if (this.ghosts.some((g) => this.players.some((p) => g.touches(p)))) {
      this.loseLife();
    } else if (this.foodLeft === 0) {
      this.phase = "won";
    }
  }

  private loseLife(): void {
    this.lives--;
    sound.play("death");
    if (this.lives <= 0) {
      this.phase = "over";
      return;
    }
    this.players.forEach((p) => p.reset());
    this.ghosts.forEach((g) => g.reset());
  }

  private draw(): void {
    const { ctx, art } = this;
    ctx.fillStyle = "black";
    ctx.fillRect(0, 0, WIDTH, HEIGHT);
    drawWalls(ctx, this.grid);
    drawFood(ctx, this.grid);
    this.ghosts.forEach((g) => g.draw(ctx, art.ghost));
    this.players.forEach((p) => p.draw(ctx, art.pacman));
    drawHud(ctx, this.players.map((p) => p.score), this.lives, art.pacman);

    if (this.phase === "ready") drawOverlay(ctx, "PAKUMAN", "PRESS ENTER");
    if (this.phase === "over") drawOverlay(ctx, "GAME OVER", "ENTER TO RETRY");
    if (this.phase === "won") drawOverlay(ctx, "CLEARED!", this.winnerText());
  }

  private winnerText(): string {
    const [a, b] = this.players.map((p) => p.score);
    if (a === b) return "TIE - ENTER TO REPLAY";
    return `P${a > b ? 1 : 2} WINS - ENTER TO REPLAY`;
  }
}
