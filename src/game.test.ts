import { describe, expect, it, vi } from "vitest";
import { Dir, TILE } from "./constants";
import { Game, type Art, type Mode } from "./game";
import { EMPTY, FOOD } from "./map";

// The game never draws in these tests, so a blank canvas and art are enough.
function newGame(mode: Mode, onMenu = () => {}) {
  const game = new Game({} as CanvasRenderingContext2D, {} as Art, onMenu);
  game.play(mode);
  return game;
}

describe("Game setup", () => {
  // Bug in the original: it made ghostCount * 2 = 8 ghosts.
  it("spawns 4 ghosts", () => {
    expect(newGame("solo").toState().ghosts).toHaveLength(4);
  });

  it("has 1 player in solo and 2 in local", () => {
    expect(newGame("solo").toState().players).toHaveLength(1);
    expect(newGame("local").toState().players).toHaveLength(2);
  });
});

describe("Game input", () => {
  it("lets arrows steer P1 in solo", () => {
    const game = newGame("solo");
    game.handleKey("ArrowDown");
    expect(game.toState().players[0].nextDirection).toBe(Dir.Down);
  });

  it("gives arrows to P2 in local", () => {
    const game = newGame("local");
    game.handleKey("ArrowDown");
    const [p1, p2] = game.toState().players;
    expect(p1.nextDirection).toBe(Dir.Right);
    expect(p2.nextDirection).toBe(Dir.Down);
  });

  it("goes back to the menu on Esc", () => {
    const onMenu = vi.fn();
    const game = newGame("solo", onMenu);
    game.handleKey("Escape");
    expect(onMenu).toHaveBeenCalled();
    expect(game.toState().phase).toBe("menu");
  });
});

describe("Game rules", () => {
  // Missing in the original: eating every dot did nothing.
  it("is won when the last dot is eaten", () => {
    const game = newGame("solo");
    const s = game.toState();
    s.grid = s.grid.map((row) => row.map((t) => (t === FOOD ? EMPTY : t)));
    s.grid[1][1] = FOOD; // the dot P1 stands on
    s.foodLeft = 1;
    game.fromState(s);
    game.step();
    expect(game.toState().phase).toBe("won");
  });

  it("is over when the last life is lost", () => {
    const game = newGame("solo");
    const s = game.toState();
    s.lives = 1;
    s.ghosts[0] = { x: TILE, y: TILE, direction: Dir.Right }; // ghost on top of P1
    game.fromState(s);
    game.step();
    expect(game.toState().phase).toBe("over");
  });

  it("can save and load its full state", () => {
    const game = newGame("local");
    for (let i = 0; i < 20; i++) game.step();
    const saved = game.toState();
    const copy = newGame("local");
    copy.fromState(structuredClone(saved));
    expect(copy.toState()).toEqual(saved);
  });
});
