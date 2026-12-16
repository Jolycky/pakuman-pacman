import type { Dir } from "./constants";
import type { Grid } from "./map";

/** Plain data for one frame of the game. Easy to copy or send over the network. */
export type Phase = "menu" | "playing" | "paused" | "over" | "won";

export type PacState = {
  x: number;
  y: number;
  direction: Dir;
  nextDirection: Dir;
  score: number;
  lives: number;
  frame: number;
};

export type GhostState = { x: number; y: number; direction: Dir };

export type State = {
  grid: Grid;
  players: PacState[];
  ghosts: GhostState[];
  foodLeft: number;
  phase: Phase;
};
