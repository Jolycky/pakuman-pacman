import { describe, expect, it } from "vitest";
import { COLS, countFood, EMPTY, FOOD, isWall, newGrid, ROWS } from "./map";

describe("map", () => {
  it("is 21 columns by 23 rows", () => {
    expect(COLS).toBe(21);
    expect(ROWS).toBe(23);
  });

  it("treats anything outside the map as wall", () => {
    const grid = newGrid();
    expect(isWall(grid, -1, 5)).toBe(true);
    expect(isWall(grid, COLS, 5)).toBe(true);
    expect(isWall(grid, 5, ROWS)).toBe(true);
  });

  it("gives a fresh copy each time, so one game cannot eat another game's dots", () => {
    const a = newGrid();
    const b = newGrid();
    a[1][1] = EMPTY;
    expect(b[1][1]).toBe(FOOD);
  });

  it("counts the dots", () => {
    const grid = newGrid();
    const before = countFood(grid);
    grid[1][1] = EMPTY;
    expect(countFood(grid)).toBe(before - 1);
  });
});
