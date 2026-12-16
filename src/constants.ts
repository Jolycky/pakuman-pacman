export const TILE = 20;
export const FPS = 30;
export const HUD_HEIGHT = 40;

// Values double as rotation steps: direction * 90deg turns the sprite.
export const Dir = { Down: 1, Left: 2, Up: 3, Right: 4 } as const;
export type Dir = (typeof Dir)[keyof typeof Dir];

// Order matters for ghost pathfinding ties.
export const DIRS: readonly Dir[] = [Dir.Left, Dir.Right, Dir.Up, Dir.Down];

export function delta(dir: Dir): { dx: number; dy: number } {
  switch (dir) {
    case Dir.Right: return { dx: 1, dy: 0 };
    case Dir.Left: return { dx: -1, dy: 0 };
    case Dir.Up: return { dx: 0, dy: -1 };
    case Dir.Down: return { dx: 0, dy: 1 };
  }
}
