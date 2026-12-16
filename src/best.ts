/** Best solo score, kept between visits. */
export type KeyValueStore = Pick<Storage, "getItem" | "setItem">;

export type Best = {
  get(): number;
  /** Saves the score if it beats the best. Returns true for a new record. */
  record(score: number): boolean;
};

const KEY = "pakuman.best";

export function createBest(store: KeyValueStore): Best {
  const get = () => {
    const n = Number(store.getItem(KEY)); // whole value must be a number: "42junk" -> NaN
    return Number.isInteger(n) && n > 0 ? n : 0;
  };
  return {
    get,
    record(score) {
      if (score <= get()) return false;
      try {
        store.setItem(KEY, String(score));
        return true;
      } catch {
        return false; // storage full or blocked: never stop the game over it
      }
    },
  };
}

/** localStorage when the browser allows it, else a memory store (private mode, tests). */
export function browserStore(): KeyValueStore {
  try {
    const ls = globalThis.localStorage;
    const probe = "pakuman.probe";
    ls.setItem(probe, "1");
    ls.removeItem(probe);
    return ls;
  } catch {
    const data = new Map<string, string>();
    return { getItem: (k) => data.get(k) ?? null, setItem: (k, v) => void data.set(k, v) };
  }
}
