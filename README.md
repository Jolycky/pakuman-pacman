# pakuman-pacman
![image](https://github.com/Jolycky/pakuman-pacman/assets/126927999/8edb8f9c-1b7c-486b-9e27-6ffce9e3e8c5)

A Pacman Clone Game Multiplayer

## Run

```bash
npm install
npm run dev      # http://127.0.0.1:5173
npm run build    # typecheck + production build in dist/
```

## Controls

| Player | Keys |
|---|---|
| P1 | W A S D |
| P2 | Arrow keys |
| Retry | Enter |
| Menu | Esc |

## Modes

| Mode | How |
|---|---|
| Solo | one player, WASD or arrows |
| Local 2P | one keyboard, WASD vs arrows |
| Online 2P | Host a room, share the 4-letter code; the friend picks Join |

## Tests

```bash
npm test             # once
npm run test:watch   # on every save
```

## Learn how it was built

Start at [docs/learn/README.md](docs/learn/README.md): a step-by-step guide from the original college code to now, with before/after code and the TDD steps.
