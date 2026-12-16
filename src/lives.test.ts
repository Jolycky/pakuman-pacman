// Phase 4, written BEFORE the code (TDD red step). Each player has their own lives.
import { describe, expect, it } from "vitest";
import { Dir, TILE } from "./constants";
import { Game, type Art, type Mode } from "./game";
import type { State } from "./state";

function newGame(mode: Mode) {
  const game = new Game({} as CanvasRenderingContext2D, {} as Art, () => {});
  game.play(mode);
  return game;
}

/** Change the saved state, then load it back. */
function edit(game: Game, change: (s: State) => void) {
  const s = game.toState();
  change(s);
  game.fromState(s);
}

const ghostOn = (col: number, row: number) => ({ x: col * TILE, y: row * TILE, direction: Dir.Right });

describe("Lives per player", () => {
  it("starts every player with 3 lives", () => {
    const [p1, p2] = newGame("local").toState().players;
    expect(p1.lives).toBe(3);
    expect(p2.lives).toBe(3);
  });

  it("costs only the caught player a life, and sends only them home", () => {
    const game = newGame("local");
    for (let i = 0; i < 10; i++) game.step(); // P2 walks away from its spawn
    const p2Before = game.toState().players[1];
    // Ghost on P1's CURRENT spot. (First try used P1's spawn tile, but P1 had already walked away.)
    edit(game, (s) => (s.ghosts[0] = { x: s.players[0].x, y: s.players[0].y, direction: Dir.Right }));
    game.step();

    const [p1, p2] = game.toState().players;
    expect(p1.lives).toBe(2);
    expect(p1.x).toBe(TILE); // back at spawn
    expect(p2.lives).toBe(3);
    expect(p2Before.x).not.toBe(18 * TILE); // P2 really did leave its spawn...
    expect(p2.x).toBe(p2Before.x); // ...and was not sent back
  });

  it("takes a player off the board at 0 lives, but the game goes on", () => {
    const game = newGame("local");
    edit(game, (s) => {
      s.players[0].lives = 1;
      s.ghosts[0] = ghostOn(1, 1);
    });
    game.step();
    const s = game.toState();
    expect(s.players[0].lives).toBe(0);
    expect(s.phase).toBe("playing");

    const x = s.players[0].x;
    game.step();
    expect(game.toState().players[0].x).toBe(x); // an out player stays still
  });

  it("is game over only when every player is out", () => {
    const game = newGame("local");
    edit(game, (s) => {
      s.players[0].lives = 0;
      s.players[1].lives = 1;
      s.ghosts[0] = ghostOn(18, 1); // ghost on P2's spawn tile
    });
    game.step();
    expect(game.toState().phase).toBe("over");
  });

  it("is game over in solo when the last life is lost", () => {
    const game = newGame("solo");
    edit(game, (s) => {
      s.players[0].lives = 1;
      s.ghosts[0] = ghostOn(1, 1);
    });
    game.step();
    expect(game.toState().phase).toBe("over");
  });

  it("makes ghosts ignore a player who is out", () => {
    const game = newGame("local");
    edit(game, (s) => {
      s.players[0] = { ...s.players[0], x: 3 * TILE, y: 4 * TILE, lives: 0 }; // close, but out
      s.players[1] = { ...s.players[1], x: 8 * TILE, y: 4 * TILE }; // farther, still in
      s.ghosts[0] = ghostOn(5, 4);
    });
    game.step();
    expect(game.toState().ghosts[0].direction).toBe(Dir.Right);
  });
});
