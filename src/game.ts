import { browserStore, createBest, type Best } from "./best";
import { Dir, FPS, TILE } from "./constants";
import { Ghost } from "./ghost";
import { countFood, newGrid, type Grid } from "./map";
import { Pacman } from "./pacman";
import { drawFood, drawHud, drawOverlay, drawWalls, HEIGHT, WIDTH } from "./render";
import { sound } from "./sound";
import type { Phase, State } from "./state";

export type Art = { pacman: HTMLImageElement; ghost: HTMLImageElement };
/** host = runs the real game online, guest = only sends keys and draws what the host sends. */
export type Mode = "solo" | "local" | "host" | "guest";

const isRestartKey = (code: string) => code === "Enter" || code === "Space";

const STEP_MS = 1000 / FPS;
const MAX_STEPS_PER_FRAME = 5; // after a stall, skip ahead instead of fast-forwarding

const SPAWNS = [
  { x: TILE, y: TILE },
  { x: 18 * TILE, y: TILE },
];
const GHOST_TILES = [[9, 10], [11, 10], [9, 11], [11, 11]];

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

/** Own keys only. A plain KEYS[code] would find inherited names like "toString". */
const bindingFor = (code: string) => (Object.hasOwn(KEYS, code) ? KEYS[code] : undefined);

export class Game {
  private grid: Grid = newGrid();
  private players: Pacman[] = [];
  private ghosts: Ghost[] = [];
  private foodLeft = 0;
  private phase: Phase = "menu";
  private mode: Mode = "solo";
  private readonly ctx: CanvasRenderingContext2D;
  private readonly art: Art;
  private readonly onMenu: () => void;
  private readonly best: Best;
  private newBest = false;

  /** Online hooks, set by main.ts. Guest -> host: key codes. Host -> guest: state. */
  onSend?: (code: string) => void;
  onState?: (state: State) => void;

  constructor(
    ctx: CanvasRenderingContext2D,
    art: Art,
    onMenu: () => void,
    best: Best = createBest(browserStore()),
  ) {
    this.ctx = ctx;
    this.art = art;
    this.onMenu = onMenu;
    this.best = best;
    this.reset(2);
  }

  /** Fresh map, players and ghosts. */
  private reset(playerCount: number): void {
    this.grid = newGrid();
    this.foodLeft = countFood(this.grid);
    this.players = SPAWNS.slice(0, playerCount).map((s) => new Pacman(s.x, s.y));
    this.ghosts = GHOST_TILES.map(([col, row], i) => new Ghost(col * TILE, row * TILE, i, 6 + i));
  }

  play(mode: Mode): void {
    this.mode = mode;
    this.reset(mode === "solo" ? 1 : 2);
    this.phase = "playing";
    sound.startMusic();
  }

  toMenu(): void {
    this.phase = "menu";
    sound.stopMusic();
    this.onMenu();
  }

  /** Fixed-step loop: game speed is the same on 60 Hz and 144 Hz screens. */
  run(): void {
    let last = performance.now();
    let behind = 0;
    const frame = (now: number) => {
      behind += now - last;
      last = now;
      let steps = 0;
      while (behind >= STEP_MS && steps < MAX_STEPS_PER_FRAME) {
        if (this.phase === "playing") this.step();
        behind -= STEP_MS;
        steps++;
      }
      if (steps === MAX_STEPS_PER_FRAME) behind = 0;
      // Send at most once per frame, not once per tick, to keep traffic low.
      if (this.mode === "host" && this.phase !== "menu" && steps > 0) this.onState?.(this.toState());
      this.draw();
      requestAnimationFrame(frame);
    };
    requestAnimationFrame(frame);
  }

  /** Returns true if the key was used, so the page can skip scrolling. */
  handleKey(code: string): boolean {
    if (this.phase === "menu") return false;
    if (code === "Escape") {
      this.toMenu();
      return true;
    }
    if (code === "KeyM") {
      sound.toggleMute(); // local only, even online
      return true;
    }
    if (this.mode === "guest") {
      if (!bindingFor(code) && !isRestartKey(code) && code !== "KeyP") return false;
      this.onSend?.(code);
      return true;
    }
    if (code === "KeyP") {
      this.togglePause();
      return true;
    }
    if (this.phase === "paused") return false;
    if (this.phase !== "playing") {
      if (!isRestartKey(code)) return false;
      this.play(this.mode);
      return true;
    }
    const binding = bindingFor(code);
    if (!binding) return false;
    // Only local 2P splits the keyboard. Solo and online host: both key sets steer P1.
    const player = this.mode === "local" ? binding[0] : 0;
    this.setInput(player, binding[1]);
    return true;
  }

  /** Host only: a key the guest pressed. The guest is always P2. */
  handleRemoteKey(code: string): void {
    if (this.mode !== "host") return;
    if (code === "KeyP") return this.togglePause();
    if (this.phase === "paused") return;
    if (this.phase !== "playing") {
      if (isRestartKey(code)) this.play("host");
      return;
    }
    const binding = bindingFor(code);
    if (binding) this.setInput(1, binding[1]);
  }

  private togglePause(): void {
    if (this.phase === "playing") this.phase = "paused";
    else if (this.phase === "paused") this.phase = "playing";
  }

  setInput(player: number, dir: Dir): void {
    const p = this.players[player];
    if (p) p.nextDirection = dir;
  }

  toState(): State {
    return {
      grid: this.grid.map((row) => [...row]),
      players: this.players.map((p) => p.toState()),
      ghosts: this.ghosts.map((g) => g.toState()),
      foodLeft: this.foodLeft,
      phase: this.phase,
    };
  }

  fromState(s: State): void {
    this.grid = s.grid;
    this.foodLeft = s.foodLeft;
    this.phase = s.phase;
    while (this.players.length < s.players.length) {
      const spawn = SPAWNS[this.players.length];
      this.players.push(new Pacman(spawn.x, spawn.y));
    }
    this.players.length = s.players.length;
    s.players.forEach((p, i) => this.players[i].fromState(p));
    s.ghosts.forEach((g, i) => this.ghosts[i]?.fromState(g));
  }

  /** One fixed game tick: move, eat, check hits. Public so tests can drive it. */
  step(): void {
    if (this.mode === "guest" || this.phase !== "playing") return; // the host decides; nothing moves when paused
    const active = this.players.filter((p) => !p.isOut);
    for (const p of active) {
      p.update(this.grid);
      if (p.eat(this.grid)) {
        this.foodLeft--;
        sound.play("munch");
      }
    }
    for (const g of this.ghosts) g.update(this.grid, active);

    const caught = active.filter((p) => this.ghosts.some((g) => g.touches(p)));
    if (caught.length > 0) this.catchPlayers(caught);

    if (this.players.every((p) => p.isOut)) this.finish("over");
    else if (this.foodLeft === 0) this.finish("won");
  }

  /** End of a round. Solo scores count toward the best score. */
  private finish(phase: "over" | "won"): void {
    this.phase = phase;
    this.newBest = this.mode === "solo" && this.best.record(this.players[0].score);
  }

  /** Each caught player loses a life and goes home. Ghosts go home too, for a fair restart. */
  private catchPlayers(caught: Pacman[]): void {
    sound.play("death");
    for (const p of caught) {
      p.lives--;
      p.reset();
    }
    this.ghosts.forEach((g) => g.reset());
  }

  private draw(): void {
    const { ctx, art } = this;
    // Visible to the browser smoke test (and DevTools) without reading pixels.
    ctx.canvas.dataset.phase = this.phase;
    ctx.canvas.dataset.players = String(this.players.length);
    ctx.fillStyle = "black";
    ctx.fillRect(0, 0, WIDTH, HEIGHT);
    drawWalls(ctx, this.grid);
    drawFood(ctx, this.grid);
    this.ghosts.forEach((g) => g.draw(ctx, art.ghost));
    this.players.filter((p) => !p.isOut).forEach((p) => p.draw(ctx, art.pacman));
    drawHud(ctx, this.players.map((p) => ({ score: p.score, lives: p.lives })), art.pacman);

    if (this.phase === "paused") drawOverlay(ctx, "PAUSED", "P: RESUME / ESC: MENU");
    if (this.phase === "over") drawOverlay(ctx, "GAME OVER", "ENTER: RETRY / ESC: MENU", this.bestText());
    if (this.phase === "won") drawOverlay(ctx, "CLEARED!", this.winnerText(), this.bestText());
  }

  private bestText(): string | undefined {
    if (this.mode !== "solo") return undefined;
    return this.newBest ? "NEW BEST!" : `BEST ${this.best.get()}`;
  }

  private winnerText(): string {
    const scores = this.players.map((p) => p.score);
    if (scores.length === 1) return `SCORE ${scores[0]} / ENTER: REPLAY`;
    const [a, b] = scores;
    if (a === b) return "TIE / ENTER: REPLAY";
    return `P${a > b ? 1 : 2} WINS / ENTER: REPLAY`;
  }
}
