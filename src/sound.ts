import { browserStore } from "./best";

const url = (file: string) => `${import.meta.env.BASE_URL}assets/sounds/${file}`;

const effects = {
  munch: url("munch.wav"),
  death: url("death.wav"),
};

const MUTE_KEY = "pakuman.muted";
const store = browserStore();

// Audio is created on first use, so tests (which run in Node, with no Audio) can import this file.
const canPlay = () => typeof Audio !== "undefined";
let music: HTMLAudioElement | undefined;
let muted = store.getItem(MUTE_KEY) === "1";

export const sound = {
  startMusic(): void {
    if (!canPlay()) return;
    music ??= Object.assign(new Audio(url("Pacma.mp3")), { loop: true, volume: 0.4 });
    music.currentTime = 0;
    if (!muted) music.play().catch(() => {});
  },
  stopMusic(): void {
    music?.pause();
  },
  /** Mute or unmute everything. Remembered for the next visit. */
  toggleMute(): void {
    muted = !muted;
    store.setItem(MUTE_KEY, muted ? "1" : "0");
    if (muted) music?.pause();
    else music?.play().catch(() => {});
  },
  play(name: keyof typeof effects): void {
    if (muted || !canPlay()) return;
    const a = new Audio(effects[name]);
    a.volume = 0.5;
    a.play().catch(() => {});
  },
};
