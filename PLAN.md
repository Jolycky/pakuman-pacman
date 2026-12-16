# Pakuman rewrite plan

## Modes

| Mode | How it works |
|---|---|
| Solo | 1 player, WASD or arrows |
| Local 2P | 2 players, one keyboard |
| Online 2P | host gets a room code (e.g. `PAKU-4821`), friend joins with it |

## Stack

| Part | Pick |
|---|---|
| Build | Vite + TypeScript |
| Draw | Canvas 2D |
| Online | PeerJS (WebRTC, browser to browser) |
| Host | Vercel, static site |

Online model: the host's browser runs the real game. The guest sends only inputs and draws the state the host sends back. No custom server. No React.

## Bugs to fix

| Bug | File |
|---|---|
| One dot adds to both scores | `pacman.js` |
| Ghosts chase only player 1 | `ghost.js` |
| P2 score drawn off screen (y=1440) | `game.js` |
| Animation/direction timers pile up on every restart | `pacman.js`, `ghost.js` |
| 8 ghosts spawned instead of 4 | `game.js` |
| `ghostCount.length` loop never runs | `game.js` |
| `console.log` every frame | `ghost.js` |
| No win when all dots are eaten | `game.js` |
| Canvas size does not match the map (21x23 tiles) | `pacman.html` |
| Ghost `draw()` calls `save()` without `restore()` | `ghost.js` |
| `keyCode` is deprecated, use `event.key` | `game.js` |

## Phases

| # | Phase | Result |
|---|---|---|
| 0 | `git init` + first commit | safe backup |
| 1 | Move to Vite + TS, fix the bugs | same game, cleaner |
| 2 | Fixed-step game loop, one `state` object | ready for online |
| 3 | Menu: Solo / Local 2P / Online / Controls | start screen |
| 4 | Rules: win, game over, per-player lives, ghosts chase nearest player | real game |
| 5 | Online: host/join by code, send inputs, send state | room play |
| 6 | Polish: pause, sound toggle, high score in `localStorage` | done |
| 7 | Deploy to Vercel | live link |

## File layout after the rewrite

```
src/
  main.ts        // menu + screen switch
  game.ts        // loop, rules, state
  pacman.ts
  ghost.ts
  map.ts
  input.ts       // keys -> player input
  net.ts         // PeerJS host/join
  render.ts
public/assets/   // existing img, sounds, fonts
```

## Model per phase

| Job | Model | Cost |
|---|---|---|
| Plan, phase 2 and 5 design | Opus 5.5 | 2.0x |
| Phases 1, 3, 4, 6, 7 | Auto | 1x |
| Stuck on one network bug | GPT-5.6 Sol | 4.4x |
| README, small text | Haiku 5.5 | 0.06x |

Prices from Kiro docs on 2026-12-03. Recheck in your account.
