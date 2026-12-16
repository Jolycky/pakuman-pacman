import Peer, { type DataConnection } from "peerjs";
import type { State } from "./state";

/**
 * One online session over PeerJS (WebRTC, browser to browser).
 * PeerJS's free public server only helps the two browsers find each other;
 * after that, game data goes straight between them.
 */

const PREFIX = "pakuman-v1-"; // keeps our room ids apart from other PeerJS apps
const ALPHABET = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789"; // no 0/O or 1/I mix-ups
const CODE_LENGTH = 4;
const JOIN_TIMEOUT_MS = 10_000;

export type Message = { t: "state"; s: State } | { t: "key"; code: string };

export function makeCode(): string {
  let code = "";
  for (let i = 0; i < CODE_LENGTH; i++) code += ALPHABET[Math.floor(Math.random() * ALPHABET.length)];
  return code;
}

export const normalizeCode = (raw: string) => raw.trim().toUpperCase().replace(/[^A-Z0-9]/g, "");

type Handlers = {
  onReady: () => void;
  onMessage: (m: Message) => void;
  onClose: () => void;
  onError: (text: string) => void;
};

export class Session {
  private peer?: Peer;
  private conn?: DataConnection;
  private closed = false;
  private readonly h: Handlers;

  constructor(handlers: Handlers) {
    this.h = handlers;
  }

  /** Open a room. Calls onCode with the code to share, then onReady when someone joins. */
  host(onCode: (code: string) => void): void {
    const code = makeCode();
    const peer = new Peer(PREFIX + code);
    this.peer = peer;
    peer.on("open", () => onCode(code));
    peer.on("connection", (conn) => {
      if (this.conn) {
        conn.on("open", () => conn.close()); // room is full
        return;
      }
      this.attach(conn);
    });
    peer.on("error", (err) => {
      if (err.type === "unavailable-id") {
        peer.destroy(); // that code is taken: try another
        this.host(onCode);
      } else {
        this.fail("Could not open a room. Check your connection.");
      }
    });
  }

  join(code: string): void {
    const peer = new Peer();
    this.peer = peer;
    const timer = setTimeout(() => this.fail("No answer. Check the code."), JOIN_TIMEOUT_MS);
    peer.on("open", () => {
      const conn = peer.connect(PREFIX + code, { reliable: true, serialization: "json" });
      conn.on("open", () => clearTimeout(timer));
      this.attach(conn);
    });
    peer.on("error", (err) => {
      clearTimeout(timer);
      this.fail(err.type === "peer-unavailable" ? `Room ${code} not found.` : "Could not connect.");
    });
  }

  send(m: Message): void {
    if (this.conn?.open) this.conn.send(m);
  }

  /** Leave on purpose. Does not call onClose. */
  close(): void {
    this.closed = true;
    this.peer?.destroy();
  }

  private attach(conn: DataConnection): void {
    this.conn = conn;
    conn.on("open", () => this.h.onReady());
    conn.on("data", (data) => this.h.onMessage(data as Message));
    conn.on("close", () => {
      if (this.closed) return;
      this.close();
      this.h.onClose();
    });
  }

  private fail(text: string): void {
    if (this.closed) return;
    this.close();
    this.h.onError(text);
  }
}
