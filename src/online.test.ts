// Phase 5, written BEFORE the code (TDD red step).
// Online: the host runs the real game. The guest only sends keys and draws what the host sends.
import { describe, expect, it, vi } from "vitest";
import { Dir, TILE } from "./constants";
import { Game, type Art, type Mode } from "./game";

function newGame(mode: Mode) {
  const game = new Game({} as CanvasRenderingContext2D, {} as Art, () => {});
  game.play(mode);
  return game;
}

describe("Online host", () => {
  it("has 2 players", () => {
    expect(newGame("host").toState().players).toHaveLength(2);
  });

  it("lets both WASD and arrows steer the host's own Pac-Man (P1)", () => {
    const game = newGame("host");
    game.handleKey("ArrowDown");
    expect(game.toState().players[0].nextDirection).toBe(Dir.Down);
    game.handleKey("KeyA");
    expect(game.toState().players[0].nextDirection).toBe(Dir.Left);
    expect(game.toState().players[1].nextDirection).toBe(Dir.Right); // P2 untouched
  });

  it("steers P2 with keys that come from the guest", () => {
    const game = newGame("host");
    game.handleRemoteKey("KeyS");
    expect(game.toState().players[1].nextDirection).toBe(Dir.Down);
    expect(game.toState().players[0].nextDirection).toBe(Dir.Right);
  });

  it("restarts when the guest presses Enter after game over", () => {
    const game = newGame("host");
    const s = game.toState();
    s.players.forEach((p) => (p.lives = 0));
    s.phase = "over";
    game.fromState(s);
    game.handleRemoteKey("Enter");
    expect(game.toState().phase).toBe("playing");
  });

  it("ignores Esc from the guest (only you can send yourself to the menu)", () => {
    const game = newGame("host");
    game.handleRemoteKey("Escape");
    expect(game.toState().phase).toBe("playing");
  });
});

describe("Online guest", () => {
  it("sends keys to the host instead of moving anything itself", () => {
    const game = newGame("guest");
    const send = vi.fn();
    game.onSend = send;
    expect(game.handleKey("ArrowDown")).toBe(true);
    expect(send).toHaveBeenCalledWith("ArrowDown");
    expect(game.toState().players[1].nextDirection).toBe(Dir.Right);
  });

  it("does not run game logic, so it can never disagree with the host", () => {
    const game = newGame("guest");
    const before = game.toState();
    game.step();
    expect(game.toState()).toEqual(before);
  });

  it("shows exactly the state the host sends", () => {
    const host = newGame("host");
    for (let i = 0; i < 15; i++) host.step();
    const guest = newGame("guest");
    guest.fromState(structuredClone(host.toState()));
    expect(guest.toState()).toEqual(host.toState());
    expect(guest.toState().players[0].x).not.toBe(TILE); // P1 really moved
  });

  it("does not send Esc to the host, it just leaves", () => {
    const onMenu = vi.fn();
    const game = new Game({} as CanvasRenderingContext2D, {} as Art, onMenu);
    game.play("guest");
    const send = vi.fn();
    game.onSend = send;
    game.handleKey("Escape");
    expect(send).not.toHaveBeenCalled();
    expect(onMenu).toHaveBeenCalled();
  });
});
