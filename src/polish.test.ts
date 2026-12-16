// Phase 6, written BEFORE the code (TDD red step): pause and best score.
import { describe, expect, it } from "vitest";
import { createBest, type KeyValueStore } from "./best";
import { Game, type Art, type Mode } from "./game";

/** A fake localStorage that lives in memory, so tests never touch the real one. */
function memoryStore(start: Record<string, string> = {}): KeyValueStore {
  const data = { ...start };
  return {
    getItem: (k) => data[k] ?? null,
    setItem: (k, v) => void (data[k] = v),
  };
}

function newGame(mode: Mode, store = memoryStore()) {
  const game = new Game({} as CanvasRenderingContext2D, {} as Art, () => {}, createBest(store));
  game.play(mode);
  return game;
}

describe("Pause", () => {
  it("pauses and resumes with P", () => {
    const game = newGame("solo");
    game.handleKey("KeyP");
    expect(game.toState().phase).toBe("paused");
    game.handleKey("KeyP");
    expect(game.toState().phase).toBe("playing");
  });

  it("freezes everything while paused", () => {
    const game = newGame("local");
    game.handleKey("KeyP");
    const before = game.toState();
    for (let i = 0; i < 10; i++) game.step();
    expect(game.toState()).toEqual(before);
  });

  it("ignores movement keys while paused", () => {
    const game = newGame("solo");
    game.handleKey("KeyP");
    game.handleKey("ArrowDown");
    game.handleKey("KeyP");
    expect(game.toState().players[0].nextDirection).not.toBe(1);
  });

  it("lets the online guest pause too (guest key -> host)", () => {
    const host = newGame("host");
    const guest = newGame("guest");
    guest.onSend = (code) => host.handleRemoteKey(code); // stands in for the network
    guest.handleKey("KeyP");
    expect(host.toState().phase).toBe("paused");
  });
});

describe("Best score", () => {
  it("starts at 0, and treats junk in storage as 0", () => {
    expect(createBest(memoryStore()).get()).toBe(0);
    expect(createBest(memoryStore({ "pakuman.best": "lol" })).get()).toBe(0);
  });

  // Found in code review: parseInt("42junk") is 42.
  it("treats partly numeric junk as 0", () => {
    expect(createBest(memoryStore({ "pakuman.best": "42junk" })).get()).toBe(0);
  });

  it("keeps the game running when storage refuses to save", () => {
    const full: KeyValueStore = {
      getItem: () => null,
      setItem: () => {
        throw new Error("QuotaExceededError");
      },
    };
    expect(createBest(full).record(10)).toBe(false);
  });

  it("saves only a higher score, and says when it is a new record", () => {
    const store = memoryStore();
    const best = createBest(store);
    expect(best.record(10)).toBe(true);
    expect(best.record(5)).toBe(false);
    expect(best.get()).toBe(10);
    expect(createBest(store).get()).toBe(10); // survives a page reload
  });

  it("is updated when a solo game ends", () => {
    const store = memoryStore();
    const game = newGame("solo", store);
    const s = game.toState();
    s.players[0].score = 42;
    s.players[0].lives = 0;
    game.fromState(s);
    game.step();
    expect(game.toState().phase).toBe("over");
    expect(createBest(store).get()).toBe(42);
  });

  it("is not touched by 2-player games", () => {
    const store = memoryStore();
    const game = newGame("local", store);
    const s = game.toState();
    s.players.forEach((p) => ((p.score = 99), (p.lives = 0)));
    game.fromState(s);
    game.step();
    expect(createBest(store).get()).toBe(0);
  });
});
