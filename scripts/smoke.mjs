#!/usr/bin/env node
// Browser smoke test: starts headless Chrome, plays through the menu, Solo, Esc, Local 2P and pause.
// Fails (exit 1) on a broken check or any page error. No extra npm packages: it talks to Chrome over CDP.
//
//   npm run build && npx vite preview --port 4173 &
//   node scripts/smoke.mjs http://127.0.0.1:4173/ [screenshot-dir]
import { spawn } from "node:child_process";
import { mkdtempSync, mkdirSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

const url = process.argv[2] ?? "http://127.0.0.1:4173/";
const shotDir = process.argv[3];
const PORT = 9339;
const CHROME =
  process.env.CHROME_PATH ??
  (process.platform === "darwin"
    ? "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome"
    : "google-chrome");

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const chrome = spawn(
  CHROME,
  [
    "--headless=new",
    "--no-sandbox",
    `--remote-debugging-port=${PORT}`,
    `--user-data-dir=${mkdtempSync(join(tmpdir(), "pakuman-smoke-"))}`,
    "--no-first-run",
    "about:blank",
  ],
  { stdio: ["ignore", "ignore", "pipe"] },
);
// Keep Chrome's last error lines, to explain a failed start.
let chromeLog = "";
chrome.stderr.on("data", (d) => (chromeLog = (chromeLog + d).slice(-2000)));
chrome.on("error", (err) => (chromeLog += `\nspawn failed: ${err.message}`));

let ws;
try {
  let page;
  // A cold CI runner can take well over 10 s to start Chrome the first time.
  for (let i = 0; i < 160 && !page; i++) {
    await sleep(250);
    try {
      const list = await (await fetch(`http://127.0.0.1:${PORT}/json/list`)).json();
      page = list.find((t) => t.type === "page");
    } catch {
      /* Chrome still starting */
    }
  }
  if (!page) throw new Error(`Chrome did not start within 40 s (${CHROME}).\n${chromeLog}`);

  ws = new WebSocket(page.webSocketDebuggerUrl);
  await new Promise((r) => (ws.onopen = r));
  let id = 0;
  const pending = new Map();
  const errors = [];
  ws.onmessage = (m) => {
    const msg = JSON.parse(m.data);
    if (msg.id && pending.has(msg.id)) pending.get(msg.id)(msg.result);
    if (msg.method === "Runtime.exceptionThrown") errors.push(msg.params.exceptionDetails.exception?.description);
    if (msg.method === "Runtime.consoleAPICalled" && msg.params.type === "error") {
      errors.push(msg.params.args.map((a) => a.value ?? a.description).join(" "));
    }
  };
  const send = (method, params = {}) =>
    new Promise((r) => {
      const i = ++id;
      pending.set(i, r);
      ws.send(JSON.stringify({ id: i, method, params }));
    });
  const js = async (expression) => (await send("Runtime.evaluate", { expression })).result?.value;
  const VK = { Enter: 13, Escape: 27, ArrowDown: 40, ArrowLeft: 37, KeyS: 83, KeyP: 80 };
  const key = async (code) => {
    const extra = code === "Enter" ? { text: "\r" } : {};
    await send("Input.dispatchKeyEvent", { type: "keyDown", code, key: code, windowsVirtualKeyCode: VK[code], ...extra });
    await send("Input.dispatchKeyEvent", { type: "keyUp", code, key: code, windowsVirtualKeyCode: VK[code] });
  };
  const shot = async (name) => {
    if (!shotDir) return;
    mkdirSync(shotDir, { recursive: true });
    const { data } = await send("Page.captureScreenshot", { format: "png" });
    writeFileSync(join(shotDir, `${name}.png`), Buffer.from(data, "base64"));
  };
  const menuHidden = () => js("document.getElementById('menu').hidden");

  await send("Runtime.enable");
  await send("Page.enable");
  await send("Emulation.setDeviceMetricsOverride", { width: 640, height: 900, deviceScaleFactor: 1, mobile: false });
  await send("Page.navigate", { url });
  const waitFor = async (expr, ms = 15000) => {
    for (let t = 0; t < ms; t += 200) {
      if (await js(expr)) return true;
      await sleep(200);
    }
    return false;
  };
  const board = (key) => js(`document.getElementById('game').dataset.${key}`);

  const checks = {};
  checks["menu shows, Solo has focus"] = await waitFor("document.activeElement?.textContent === 'Solo'");
  await shot("menu");
  await key("Enter");
  await sleep(400);
  checks["Enter starts Solo (1 player)"] = (await menuHidden()) && (await board("players")) === "1";
  await key("ArrowDown");
  await sleep(1500);
  await shot("solo");
  await key("Escape");
  await sleep(300);
  checks["Esc returns to menu"] = !(await menuHidden());
  await js("document.querySelector('[data-mode=local]').click()");
  await sleep(400);
  checks["Local 2P starts (2 players)"] = (await menuHidden()) && (await board("players")) === "2";
  await key("KeyS");
  await key("ArrowLeft");
  await sleep(2500);
  await shot("local");
  await key("KeyP");
  await sleep(300);
  checks["P pauses"] = (await board("phase")) === "paused";
  await shot("paused");
  await key("KeyP");
  await sleep(300);
  checks["P resumes"] = (await board("phase")) === "playing";
  checks["no page errors"] = errors.length === 0;

  for (const [name, ok] of Object.entries(checks)) console.log(`${ok ? "PASS" : "FAIL"}  ${name}`);
  if (errors.length) console.log("Page errors:\n" + errors.join("\n"));
  process.exitCode = Object.values(checks).every(Boolean) ? 0 : 1;
} catch (err) {
  console.error(err);
  process.exitCode = 1;
} finally {
  ws?.close();
  chrome.kill();
}
