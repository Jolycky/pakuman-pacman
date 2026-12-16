import { TILE } from "./constants";
import { COLS, EMPTY, FOOD, ROWS, WALL } from "./map";
import type { GhostState, PacState, Phase, State } from "./state";

/**
 * Messages between the two browsers, and the checks on them.
 * Data from the other player is never trusted: a broken or hostile peer
 * must not be able to crash this game.
 */
export type Message = { t: "state"; s: State } | { t: "key"; code: string } | { t: "full" };

const PHASES: readonly Phase[] = ["menu", "playing", "paused", "over", "won"];
const TILES = new Set([0, WALL, FOOD, EMPTY]);
const MAX_KEY_LENGTH = 32;
const MAX_X = COLS * TILE;
const MAX_Y = ROWS * TILE;

type Obj = Record<string, unknown>;
const isObj = (v: unknown): v is Obj => typeof v === "object" && v !== null && !Array.isArray(v);
const isInt = (v: unknown, min: number, max: number) => Number.isInteger(v) && (v as number) >= min && (v as number) <= max;
const isDir = (v: unknown) => isInt(v, 1, 4);

function isGrid(v: unknown): boolean {
  return (
    Array.isArray(v) &&
    v.length === ROWS &&
    v.every((row) => Array.isArray(row) && row.length === COLS && row.every((t) => TILES.has(t)))
  );
}

function isPlayer(v: unknown): v is PacState {
  return (
    isObj(v) &&
    isInt(v.x, 0, MAX_X) && isInt(v.y, 0, MAX_Y) &&
    isDir(v.direction) && isDir(v.nextDirection) &&
    isInt(v.score, 0, ROWS * COLS) && isInt(v.lives, 0, 9) && isInt(v.frame, 0, 6)
  );
}

function isGhost(v: unknown): v is GhostState {
  return isObj(v) && isInt(v.x, 0, MAX_X) && isInt(v.y, 0, MAX_Y) && isDir(v.direction);
}

function isState(v: unknown): v is State {
  return (
    isObj(v) &&
    isGrid(v.grid) &&
    Array.isArray(v.players) && v.players.length >= 1 && v.players.length <= 2 && v.players.every(isPlayer) &&
    Array.isArray(v.ghosts) && v.ghosts.length === 4 && v.ghosts.every(isGhost) &&
    isInt(v.foodLeft, 0, ROWS * COLS) &&
    PHASES.includes(v.phase as Phase)
  );
}

/** Returns the message if it is well formed, else undefined (and the caller drops it). */
export function parseMessage(data: unknown): Message | undefined {
  if (!isObj(data)) return undefined;
  if (data.t === "full") return { t: "full" };
  if (data.t === "key" && typeof data.code === "string" && data.code.length <= MAX_KEY_LENGTH) {
    return { t: "key", code: data.code };
  }
  if (data.t === "state" && isState(data.s)) return { t: "state", s: data.s };
  return undefined;
}
