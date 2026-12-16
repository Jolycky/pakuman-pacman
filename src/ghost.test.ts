import { afterEach, describe, expect, it, vi } from "vitest";
import { Dir, TILE } from "./constants";
import { firstStep, Ghost } from "./ghost";
import { isWall, newGrid } from "./map";
import { Pacman } from "./pacman";

afterEach(() => vi.restoreAllMocks());

const at = (col: number, row: number) => new Pacman(col * TILE, row * TILE);

describe("firstStep (path finding)", () => {
  const grid = newGrid();

  it("finds the first move toward the target", () => {
    expect(firstStep(grid, { col: 1, row: 1 }, { col: 3, row: 1 })).toBe(Dir.Right);
    expect(firstStep(grid, { col: 1, row: 1 }, { col: 1, row: 4 })).toBe(Dir.Down);
  });

  it("returns nothing when already there", () => {
    expect(firstStep(grid, { col: 1, row: 1 }, { col: 1, row: 1 })).toBeUndefined();
  });
});

describe("Ghost", () => {
  // Bug in the original: ghosts only ever looked at player 1.
  it("chases whichever player is closer", () => {
    const grid = newGrid();

    const left = new Ghost(5 * TILE, 4 * TILE, 0, 6);
    left.update(grid, [at(2, 4), at(9, 4)]); // P1 is 3 away, P2 is 4 away
    expect(left.direction).toBe(Dir.Left);

    const right = new Ghost(5 * TILE, 4 * TILE, 0, 6);
    right.update(grid, [at(1, 4), at(7, 4)]); // P1 is 4 away, P2 is 2 away
    expect(right.direction).toBe(Dir.Right);
  });

  it("never ends up inside a wall", () => {
    const grid = newGrid();
    const g = new Ghost(9 * TILE, 10 * TILE, 0, 6);
    const players = [at(1, 1), at(19, 21)];
    for (let i = 0; i < 3000; i++) {
      g.update(grid, players);
      const corners = [
        [g.x, g.y], [g.x + TILE - 1, g.y], [g.x, g.y + TILE - 1], [g.x + TILE - 1, g.y + TILE - 1],
      ];
      for (const [x, y] of corners) {
        expect(isWall(grid, Math.floor(x / TILE), Math.floor(y / TILE))).toBe(false);
      }
    }
  });

  // A ghost only turns on exact tiles. If its speed did not divide TILE evenly,
  // it would never be on an exact tile, never turn, and get stuck on the first wall.
  it("keeps roaming the maze instead of getting stuck", () => {
    const grid = newGrid();
    const g = new Ghost(9 * TILE, 10 * TILE, 0, 6);
    // No players: the ghost wanders from corner to corner (it switches corners every 10 s).
    // With players, it would stop on the first one it reaches, which is a catch, not a bug.
    const visited = new Set<string>();
    for (let i = 0; i < 3000; i++) {
      g.update(grid, []);
      visited.add(`${g.col},${g.row}`);
    }
    expect(visited.size).toBeGreaterThan(20);
  });

  it("does not start any timer", () => {
    const spy = vi.spyOn(globalThis, "setInterval");
    new Ghost(9 * TILE, 10 * TILE, 0, 6);
    expect(spy).not.toHaveBeenCalled();
  });
});
