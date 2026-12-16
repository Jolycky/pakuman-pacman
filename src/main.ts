import "./style.css";
import { Game, type Mode } from "./game";
import { normalizeCode, Session } from "./net";
import { sound } from "./sound";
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
  byId(id).querySelector<HTMLElement>("input, button:not(:disabled)")?.focus();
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
  const status = byId("online-status");
  const defaultStatus = status.innerHTML;
  let session: Session | undefined;

  const leaveOnline = () => {
    session?.close();
    session = undefined;
    game.onSend = undefined;
    game.onState = undefined;
  };

  const game = new Game(ctx, { pacman, ghost }, () => {
    leaveOnline();
    menu.hidden = false;
    showPanel("menu-main");
  });

  const startGame = (mode: Mode) => {
    menu.hidden = true;
    (document.activeElement as HTMLElement | null)?.blur();
    game.play(mode);
  };

  /** Something went wrong online: back to the online panel with a message. */
  const onlineError = (text: string) => {
    game.toMenu();
    showPanel("menu-online");
    status.textContent = text;
  };

  const openSession = (role: "host" | "guest") => {
    leaveOnline();
    // Every callback checks `session === s`: a room you already left must not start a game.
    const s: Session = new Session({
      onReady: () => {
        if (session !== s) return;
        if (role === "host") game.onState = (state) => s.send({ t: "state", s: state });
        else game.onSend = (code) => s.send({ t: "key", code });
        startGame(role);
      },
      onMessage: (m) => {
        if (session !== s) return;
        if (role === "guest" && m.t === "state") game.fromState(m.s);
        if (role === "host" && m.t === "key") game.handleRemoteKey(m.code);
      },
      onClose: () => session === s && onlineError("The other player left."),
      onError: (text) => session === s && onlineError(text),
    });
    session = s;
    return s;
  };

  byId("host-btn").addEventListener("click", () => {
    sound.unlock();
    status.textContent = "Opening a room...";
    openSession("host").host((code) => {
      status.innerHTML = `Share this code. Waiting for player 2...<strong>${code}</strong>`;
    });
  });

  byId<HTMLFormElement>("join-form").addEventListener("submit", (e) => {
    e.preventDefault();
    const input = byId<HTMLInputElement>("join-code");
    const code = normalizeCode(input.value);
    if (code.length !== 4) {
      status.textContent = "Type the 4-character code from the host.";
      return;
    }
    sound.unlock();
    status.textContent = `Joining ${code}...`;
    openSession("guest").join(code);
  });

  menu.addEventListener("click", (e) => {
    const button = (e.target as HTMLElement).closest("button");
    if (!button) return;
    if (button.dataset.leave !== undefined) {
      leaveOnline();
      status.innerHTML = defaultStatus;
    }
    if (button.dataset.show) showPanel(button.dataset.show);
    if (button.dataset.mode) startGame(button.dataset.mode as Mode);
  });

  window.addEventListener("keydown", (e) => {
    if (game.handleKey(e.code)) e.preventDefault();
  });

  showPanel("menu-main");
  game.run();
}

main();
