// Written BEFORE the fix (TDD red step), after a code review found that
// data from the other player was trusted without any checks.
import { describe, expect, it } from "vitest";
import { Game, type Art, type Mode } from "./game";
import { parseMessage } from "./protocol";

function newGame(mode: Mode) {
  const game = new Game({} as CanvasRenderingContext2D, {} as Art, () => {});
  game.play(mode);
  return game;
}

describe("Remote keys", () => {
  // Review finding P1: KEYS["toString"] is an inherited function, not undefined.
  it("ignores names that exist on every object, like toString", () => {
    const game = newGame("host");
    for (const code of ["toString", "constructor", "__proto__", "hasOwnProperty"]) {
      game.handleRemoteKey(code);
    }
    expect(game.toState().players[1].nextDirection).toBe(4);
    expect(() => game.step()).not.toThrow();
  });

  it("does not forward inherited names from the guest either", () => {
    const game = newGame("guest");
    const sent: string[] = [];
    game.onSend = (c) => sent.push(c);
    game.handleKey("toString");
    expect(sent).toEqual([]);
  });
});

describe("parseMessage (checks data from the other player)", () => {
  const goodState = () => newGame("host").toState();

  it("accepts a real state and a real key", () => {
    expect(parseMessage({ t: "state", s: goodState() })).toBeDefined();
    expect(parseMessage({ t: "key", code: "ArrowUp" })).toEqual({ t: "key", code: "ArrowUp" });
    expect(parseMessage({ t: "full" })).toEqual({ t: "full" });
  });

  it("rejects things that are not messages", () => {
    for (const junk of [null, 42, "hi", [], {}, { t: "nope" }, { t: "key", code: 5 }]) {
      expect(parseMessage(junk)).toBeUndefined();
    }
  });

  it("rejects a state with the wrong map size", () => {
    const s = goodState();
    s.grid = s.grid.slice(1);
    expect(parseMessage({ t: "state", s })).toBeUndefined();
  });

  it("rejects a state with an unknown phase or bad numbers", () => {
    const bad = [
      (s: any) => (s.phase = "hacked"),
      (s: any) => (s.players[0].x = Number.NaN),
      (s: any) => (s.players[0].direction = 9),
      (s: any) => (s.players = [...s.players, ...s.players]), // 4 players
      (s: any) => (s.ghosts = []),
      (s: any) => (s.grid[1][1] = 7),
    ];
    for (const change of bad) {
      const s = goodState();
      change(s);
      expect(parseMessage({ t: "state", s })).toBeUndefined();
    }
  });

  it("rejects very long key names", () => {
    expect(parseMessage({ t: "key", code: "x".repeat(1000) })).toBeUndefined();
  });
});
