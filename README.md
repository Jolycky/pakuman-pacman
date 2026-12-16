# Pakuman

[![CI](https://github.com/Jolycky/pakuman-pacman/actions/workflows/ci.yml/badge.svg)](https://github.com/Jolycky/pakuman-pacman/actions/workflows/ci.yml)
[![Release](https://img.shields.io/github/v/release/Jolycky/pakuman-pacman)](https://github.com/Jolycky/pakuman-pacman/releases)

A Pac-Man clone you can play alone, with a friend on one keyboard, or online with a 4-character room code.

**Play now: [pakuman.vercel.app](https://pakuman.vercel.app)**

| Menu | Local 2P | Online: host waits for a friend |
|---|---|---|
| ![Menu](docs/images/menu.png) | ![Local 2P](docs/images/local-2p.png) | ![Online host](docs/images/online-host.png) |

This started as my college project (v1). In v2 I rebuilt it step by step, test-first where it mattered, with Kiro as a pair programmer. The whole path is written up as a learning guide in [`docs/learn/`](docs/learn/README.md).

## Modes and controls

| Mode | How |
|---|---|
| Solo | one player, WASD or arrows; best score is saved |
| Local 2P | one keyboard: P1 WASD, P2 arrows |
| Online 2P | **Host a room**, share the code; your friend types it and picks **Join** |

| Key | Action |
|---|---|
| W A S D / arrows | move |
| P | pause (online: pauses both) |
| M | mute (remembered) |
| Enter | play again |
| Esc | back to menu (online: leave the room) |

## Before and after

| v1 (college) | v2 |
|---|---|
| ![v1 original](docs/images/before-original.png) | ![v2 solo](docs/images/solo.png) |

| | v1 | v2 |
|---|---|---|
| Code | 3 scripts sharing globals | 13 TypeScript modules, one job each |
| Modes | 2P on one keyboard only | Solo, Local 2P, Online 2P |
| Scores | one dot added to **both** scores | each player has their own |
| P2 score | drawn off screen (y = 1440) | on screen |
| Ghosts | 8 (meant 4), chased only P1 | 4, chase the closest player |
| Lives | shared, one player could end it for both | per player; out players leave the board |
| Winning | eating all dots did nothing | round ends, winner shown |
| Timers | a new `setInterval` on every death | none; one fixed-step loop |
| Music | 72 MB, 1 hour | 2.4 MB, 3-minute loop |
| Tests | 0 | 54 unit tests + a browser smoke test |
| Shipping | open the HTML file | CI on every PR, Vercel deploy, tagged releases |

## What I did

![Phases and test count](docs/images/journey.svg)

| Phase | What | Docs |
|---|---|---|
| 0 | git backup of the original | [ch. 1](docs/learn/01-backup-with-git.md) |
| 1 | rewrite in Vite + TypeScript, fix 11 bugs | [ch. 2](docs/learn/02-modules-and-typescript.md) |
| - | tests that pin down the existing behavior | [ch. 3](docs/learn/03-tests-for-existing-code.md) |
| 2 | fixed-step game loop, game state as plain data | [ch. 4](docs/learn/04-game-loop-and-state.md) |
| 3 | start menu | [ch. 5](docs/learn/05-menu.md) |
| 4 | lives per player, **test-first** | [ch. 6](docs/learn/06-tdd-lives-per-player.md) |
| 5 | online rooms over PeerJS, **test-first** | [ch. 8](docs/learn/08-online-rooms.md) |
| 6 | pause, mute, best score, **test-first** | [ch. 9](docs/learn/09-polish.md) |
| 7 | code review fixes, CI/CD, deploy, release | [ch. 10](docs/learn/10-review-ci-release.md) |

## What I learned

1. **Back up before you rewrite.** One `git commit` of the old code made every later step safe to try.
2. **Red first, then green.** A test that never failed proves nothing. Reading *why* a red test fails catches wrong tests early. One of mine was wrong (ch. 6, step 3b).
3. **Make the game plain data.** `toState()`/`fromState()` made tests short, online play simple, and bugs easy to inspect.
4. **One boss online.** The host runs the game, and the guest only sends keys and draws. Two copies of a random game always drift apart.
5. **Never trust the other player's data.** Code review found a guest could crash the host by sending the key `"toString"`. Every message is now checked (`src/protocol.ts`).
6. **Fixed time steps.** The game speed is the same on 60 Hz and 144 Hz screens.
7. **Automate the boring checks.** CI runs typecheck, tests, build and a headless-browser run on every PR, so a red X shows a problem before merge.
8. **Review AI output like any other code.** Kiro wrote code and tests fast, but tests, docs and claims still needed checking (ch. 7).

## How it works

![Architecture](docs/images/architecture.svg)

| Part | Tech |
|---|---|
| Build | Vite 8, TypeScript 7 (strict) |
| Drawing | Canvas 2D, 30 fixed ticks/second, `requestAnimationFrame` |
| Ghost AI | breadth-first search on the tile grid, turns only on exact tiles |
| Online | PeerJS (WebRTC data channel), host-authoritative, validated messages |
| Tests | Vitest + V8 coverage; `scripts/smoke.mjs` drives headless Chrome over CDP |
| Hosting | Vercel (static) |
| Automation | GitHub Actions (CI, Release), Dependabot |

## Run it

Needs Node 22.12 or newer.

```bash
npm install
npm run dev             # http://127.0.0.1:5173
npm test                # unit tests
npm run test:coverage   # with coverage report in coverage/
npm run build           # typecheck + production build in dist/
npm run preview &       # serve dist/ on :4173
npm run test:browser    # headless Chrome smoke test against :4173
```

## CI/CD and releases

| Workflow | When | What |
|---|---|---|
| [CI](.github/workflows/ci.yml) | every PR, every push to `main` | typecheck, tests + coverage, build, browser smoke test; uploads coverage and screenshots |
| [Release](.github/workflows/release.yml) | push a `v*` tag | runs the checks, zips `dist/`, publishes a GitHub Release with notes from `docs/releases/` |
| [Dependabot](.github/dependabot.yml) | weekly | update PRs for npm packages and Actions; CI runs on each |
| Vercel | push to `main` (once the Vercel GitHub app is installed on this repo) | production deploy to [pakuman.vercel.app](https://pakuman.vercel.app); a preview link on every PR |

To cut a release, optionally write `docs/releases/<tag>.md` first. Without it, the release gets a short default note plus GitHub's list of merged PRs.

```bash
git tag v2.0.1 && git push origin v2.0.1
```

## Learn more

- [Learning guide](docs/learn/README.md): 10 chapters, each with before/after and exercises
- [Release notes](docs/releases/)
- [Plan](PLAN.md): the phase plan this was built from
