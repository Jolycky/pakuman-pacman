import "./style.css";
import { Game } from "./game";
import { HEIGHT, WIDTH } from "./render";

const img = (file: string) =>
  new Promise<HTMLImageElement>((resolve, reject) => {
    const el = new Image();
    el.onload = () => resolve(el);
    el.onerror = () => reject(new Error(`Could not load ${file}`));
    el.src = `${import.meta.env.BASE_URL}assets/img/${file}`;
  });

async function main(): Promise<void> {
  const canvas = document.querySelector<HTMLCanvasElement>("#game");
  const ctx = canvas?.getContext("2d");
  if (!canvas || !ctx) throw new Error("Canvas not found");
  canvas.width = WIDTH;
  canvas.height = HEIGHT;

  const [pacman, ghost] = await Promise.all([
    img("animations.gif"),
    img("ghost.png"),
    document.fonts.load("10px Emulogic"),
  ]);
  const game = new Game(ctx, { pacman, ghost });

  window.addEventListener("keydown", (e) => {
    if (game.handleKey(e.code)) e.preventDefault();
  });
  canvas.addEventListener("click", () => game.start());
  game.run();
}

main();
