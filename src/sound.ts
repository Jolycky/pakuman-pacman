const url = (file: string) => `${import.meta.env.BASE_URL}assets/sounds/${file}`;

const music = new Audio(url("Pacma.mp3"));
music.loop = true;
music.volume = 0.4;

const effects = {
  munch: url("munch.wav"),
  death: url("death.wav"),
};

export const sound = {
  startMusic(): void {
    music.play().catch(() => {});
  },
  play(name: keyof typeof effects): void {
    const a = new Audio(effects[name]);
    a.volume = 0.5;
    a.play().catch(() => {});
  },
};
