import { afterEach, describe, expect, it, vi } from "vitest";
import { Dir, TILE } from "./constants";
import { EMPTY, newGrid } from "./map";
import { Pacman } from "./pacman";

afterEach(() => vi.restoreAllMocks());

describe("Pacman", () => {
  it("moves 4 px per tick", () => {
    const p = new Pacman(TILE, TILE);
    p.update(newGrid());
    expect(p.x).toBe(TILE + 4);
  });

  it("does not walk into a wall", () => {
    const p = new Pacman(TILE, TILE);
    p.direction = p.nextDirection = Dir.Up; // row 0 is all wall
    p.update(newGrid());
    expect(p.y).toBe(TILE);
  });

  it("remembers a turn until the gap arrives", () => {
    // Row 1, moving right from x=84. The first gap going down is at column 5 (x=100).
    const p = new Pacman(84, TILE);
    p.nextDirection = Dir.Down;
    const grid = newGrid();
    for (let i = 0; i < 4; i++) p.update(grid);
    expect(p.direction).toBe(Dir.Right);
    expect(p.x).toBe(100);
    p.update(grid);
    expect(p.direction).toBe(Dir.Down);
  });

  // Bug in the original: eat() did score++ AND score2++.
  it("adds the dot only to its own score", () => {
    const grid = newGrid();
    const p1 = new Pacman(TILE, TILE);
    const p2 = new Pacman(18 * TILE, TILE);
    expect(p1.eat(grid)).toBe(true);
    expect(p1.score).toBe(1);
    expect(p2.score).toBe(0);
    expect(grid[1][1]).toBe(EMPTY);
    expect(p1.eat(grid)).toBe(false);
  });

  // Bug in the original: every new Pacman started a setInterval that never stopped.
  it("animates without starting any timer", () => {
    const spy = vi.spyOn(globalThis, "setInterval");
    const p = new Pacman(TILE, TILE);
    for (let i = 0; i < 3; i++) p.update(newGrid());
    expect(spy).not.toHaveBeenCalled();
    expect(p.frame).toBe(1);
  });
});
