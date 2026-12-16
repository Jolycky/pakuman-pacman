import "./style.css";
import { Game, type Mode } from "./game";
import { HEIGHT, WIDTH } from "./render";

const img = (file: string) =>
  new Promise<HTMLImageElement>((resolve, reject) => {
    const el = new Image();
    el.onload = () => resolve(el);
    el.onerror = () => reject(new Error(`Could not load ${file}`));
    el.src = `${import.meta.env.BASE_URL}assets/img/${file}`;
  });

const byId = <T extends HTMLElement>(id: string) => {
  const el = document.getElementById(id);
  if (!el) throw new Error(`#${id} not found`);
  return el as T;
};

/** Show one menu panel and focus its first button, so keyboard users can go on. */
function showPanel(id: string): void {
  for (const panel of document.querySelectorAll<HTMLElement>(".panel")) {
    panel.hidden = panel.id !== id;
  }
  byId(id).querySelector<HTMLButtonElement>("button:not(:disabled)")?.focus();
}

async function main(): Promise<void> {
  const canvas = byId<HTMLCanvasElement>("game");
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("Canvas 2D not supported");
  canvas.width = WIDTH;
  canvas.height = HEIGHT;

  const [pacman, ghost] = await Promise.all([
    img("animations.gif"),
    img("ghost.png"),
    document.fonts.load("10px Emulogic"),
  ]);

  const menu = byId("menu");
  const game = new Game(ctx, { pacman, ghost }, () => {
    menu.hidden = false;
    showPanel("menu-main");
  });

  menu.addEventListener("click", (e) => {
    const button = (e.target as HTMLElement).closest("button");
    if (!button) return;
    if (button.dataset.show) showPanel(button.dataset.show);
    if (button.dataset.mode) {
      menu.hidden = true;
      button.blur();
      game.play(button.dataset.mode as Mode);
    }
  });

  window.addEventListener("keydown", (e) => {
    if (game.handleKey(e.code)) e.preventDefault();
  });

  showPanel("menu-main");
  game.run();
}

main();
