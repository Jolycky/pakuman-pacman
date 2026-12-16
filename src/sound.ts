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
const playing = new Set<HTMLAudioElement>();

const getMusic = () => (music ??= Object.assign(new Audio(url("music.m4a")), { loop: true, volume: 0.4 }));

export const sound = {
  /**
   * Call from a click or key handler. Online games start later, from a network
   * callback, and some browsers (Safari) only allow audio an earlier click touched.
   */
  unlock(): void {
    if (!canPlay()) return;
    const m = getMusic();
    m.play().then(() => m.pause(), () => {});
  },
  startMusic(): void {
    if (!canPlay()) return;
    const m = getMusic();
    m.currentTime = 0;
    if (!muted) m.play().catch(() => {});
  },
  stopMusic(): void {
    music?.pause();
  },
  /** Mute or unmute everything, effects that are already playing too. Remembered for the next visit. */
  toggleMute(): void {
    muted = !muted;
    store.setItem(MUTE_KEY, muted ? "1" : "0");
    if (muted) {
      music?.pause();
      playing.forEach((a) => a.pause());
      playing.clear();
    } else {
      music?.play().catch(() => {});
    }
  },
  play(name: keyof typeof effects): void {
    if (muted || !canPlay()) return;
    const a = new Audio(effects[name]);
    a.volume = 0.5;
    playing.add(a);
    a.onended = () => playing.delete(a);
    a.play().catch(() => playing.delete(a));
  },
};
