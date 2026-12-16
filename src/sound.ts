const url = (file: string) => `${import.meta.env.BASE_URL}assets/sounds/${file}`;

const effects = {
  munch: url("munch.wav"),
  death: url("death.wav"),
};

// Audio is created on first use, so tests (which run in Node, with no Audio) can import this file.
const canPlay = () => typeof Audio !== "undefined";
let music: HTMLAudioElement | undefined;

export const sound = {
  startMusic(): void {
    if (!canPlay()) return;
    music ??= Object.assign(new Audio(url("Pacma.mp3")), { loop: true, volume: 0.4 });
    music.currentTime = 0;
    music.play().catch(() => {});
  },
  stopMusic(): void {
    music?.pause();
  },
  play(name: keyof typeof effects): void {
    if (!canPlay()) return;
    const a = new Audio(effects[name]);
    a.volume = 0.5;
    a.play().catch(() => {});
  },
};
