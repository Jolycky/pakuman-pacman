# 8. Online rooms (phase 5)

## Goal

Two people on two computers play the same game. One player hosts a room and gets a 4-character code (letters and digits, like `KNU4`). The other types the code to join.

## New words

| Word | Meaning |
|---|---|
| WebRTC | a browser feature for sending data straight from one browser to another |
| PeerJS | a small library that makes WebRTC easy; its free server only helps the two browsers find each other |
| host | the browser that runs the real game |
| guest | the browser that sends keys and draws what the host sends |
| authoritative | "the host is the boss": only one side decides what really happened |

## Before

Two players had to share one keyboard.

## The design: one boss

```
guest keys ──"ArrowLeft"──►  HOST runs step() 30x/s  ──toState()──►  guest fromState() + draw
```

Why not let both browsers run the game?

1. Ghost corners are random, so two copies would drift apart within seconds.
2. Who ate a dot first? With one boss, there is only one answer.
3. Thanks to chapter 4, the guest needs no game logic at all: it just loads `State` and draws it.

What gets sent:

| Direction | Message | How often |
|---|---|---|
| guest -> host | `{ t: "key", code: "ArrowLeft" }` | on each key press |
| host -> guest | `{ t: "state", s: State }` | at most once per screen frame, only when a tick ran; about 1.5 KB |

## Step 1: RED (tests first)

`src/online.test.ts` was written before the code:

```
     ✓ has 2 players
     × lets both WASD and arrows steer the host's own Pac-Man (P1)
     × steers P2 with keys that come from the guest
     × restarts when the guest presses Enter after game over
     × ignores Esc from the guest (only you can send yourself to the menu)
     × sends keys to the host instead of moving anything itself
     × does not run game logic, so it can never disagree with the host
     ✓ shows exactly the state the host sends
     ✓ does not send Esc to the host, it just leaves
TypeError: game.handleRemoteKey is not a function
      Tests  6 failed | 3 passed (9)
```

3 tests passed right away. That is fine. They describe rules the code already met: any non-solo game has 2 players, `fromState` already copied everything (chapter 4), and Esc already went to the menu. They stay as guards.

## Step 2: GREEN

`src/game.ts` got two new modes and two hooks:

```ts
export type Mode = "solo" | "local" | "host" | "guest";

onSend?: (code: string) => void;     // guest -> host
onState?: (state: State) => void;    // host -> guest

step(): void {
  if (this.mode === "guest") return; // the host decides everything
  ...
}

handleRemoteKey(code: string): void {  // host only; the guest is always P2
  if (this.mode !== "host") return;
  if (this.phase !== "playing") { if (isRestartKey(code)) this.play("host"); return; }
  const binding = KEYS[code];
  if (binding) this.setInput(1, binding[1]);
}
```

`Game` knows nothing about PeerJS. It only calls `onSend` and `onState`. That is why it could be tested without a network.

```
      Tests  36 passed (36)
```

## Step 3: the network (`src/net.ts`)

```ts
const PREFIX = "pakuman-v1-";                         // keeps our ids apart from other apps
const ALPHABET = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";  // no 0/O or 1/I mix-ups

host(onCode) {
  const code = makeCode();
  const peer = new Peer(PREFIX + code);       // the PeerJS id is PREFIX + code, e.g. pakuman-v1-KNU4
  peer.on("open", () => onCode(code));
  peer.on("connection", (conn) => { if (this.conn) { /* full */ } else this.attach(conn); });
  peer.on("error", (err) => { if (err.type === "unavailable-id") { /* code taken: new code */ } });
}

join(code) {
  const peer = new Peer();
  peer.on("open", () => this.attach(peer.connect(PREFIX + code, { reliable: true, serialization: "json" })));
  peer.on("error", (err) => this.fail(err.type === "peer-unavailable" ? `Room ${code} not found.` : "Could not connect."));
}
```

`main.ts` wires it together: when the connection opens, it sets `onSend` or `onState` and starts the game.

## Proof: two real browsers

A test script started two separate headless Chrome browsers. One hosted and one joined with the code typed in **lower case**, to check the code is case-insensitive.

```
code:                 "KNU4"
hostInGame:           true
guestInGame:          true
guestScreenMoves:     true                      (the guest draws the host's game)
hostToldPartnerLeft:  "The other player left."  (guest pressed Esc)
badCode:              "Room ZZZZ not found."
errors:               [] on both
```

**A lesson from testing:** the first try used two *tabs* in one browser, and `guestScreenMoves` came back `false`. Browsers pause `requestAnimationFrame` in background tabs, so the hidden tab did not draw. The code was fine, but the test setup was wrong. With two separate browsers, it passed.

That lesson also applies to real players: **if the host switches to another tab, the game pauses for both**. For a casual 2-player game that is acceptable, and it was left as is.

## After

| | Before | After |
|---|---|---|
| players | 1 keyboard | 1 keyboard, or 2 computers |
| menu | Online greyed out | Host a room / Join with code |
| host keys | - | WASD or arrows -> P1 (red) |
| guest keys | - | WASD or arrows -> P2 (blue) |
| guest presses Enter after game over | - | host restarts the round |
| someone presses Esc | - | they leave; the other sees "The other player left." |

## Try it

1. `npm run dev`, then open the page in Chrome **and** in Safari (or a second Chrome profile).
2. Host in one, join in the other.
3. Open DevTools on the guest, then the Network tab, then WS. You will see only the PeerJS server handshake. Game data goes peer to peer and does not show up there.

## With Kiro

The plan named PeerJS in phase 1 because it needs no server of your own, which keeps hosting free and simple on Vercel. Kiro wrote the game-side tests first, then the network code, then checked it with two real browsers.

**What to check:**

- Play one real round with a friend on a different Wi-Fi. Some strict networks block direct WebRTC links. PeerJS's free server has no relay (TURN) for those cases. If joining fails on a school or office network but works at home, that is the reason.
- The room code is the only "password". Anyone with the code can join while the room is open. For a casual game that is fine.
