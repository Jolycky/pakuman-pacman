# 5. The menu (phase 3)

## Goal

Pick a mode before playing: Solo, Local 2P, Online 2P (later), and Controls.

## New words

| Word | Meaning |
|---|---|
| overlay | HTML placed on top of the canvas with `position: absolute` |
| focus | the element that receives the keyboard; Enter "clicks" a focused button |
| `data-*` attribute | your own data on an HTML element, read as `el.dataset` |

## Before

`index.html` was a separate page with one button that jumped to `pacman.html`:

```html
<button onclick="playAudio()">Start Game</button>
<audio src="./assets/sounds/250-milliseconds-of-silence.mp3" autoplay loop></audio>
<script>
function playAudio() {
  const bgAudio = document.getElementById("bg-audio");
  bgAudio.play();
  window.location.href = "pacman.html";
}
</script>
```

The silent mp3 was a trick to unlock browser audio. It did not carry over to the next page, so the game music often never started.

## After

One page. The menu is HTML on top of the canvas:

```html
<main class="stage">
  <canvas id="game"></canvas>
  <div id="menu" class="menu">
    <h1>PAKUMAN</h1>
    <div id="menu-main" class="panel">
      <button data-mode="solo">Solo</button>
      <button data-mode="local">Local 2P</button>
      <button data-mode="online" disabled>Online 2P (soon)</button>
      <button data-show="menu-controls">Controls</button>
    </div>
    ...
```

One click handler reads the `data-*` attributes:

```ts
menu.addEventListener("click", (e) => {
  const button = (e.target as HTMLElement).closest("button");
  if (!button) return;
  if (button.dataset.show) showPanel(button.dataset.show);
  if (button.dataset.mode) {
    menu.hidden = true;
    game.play(button.dataset.mode as Mode);   // the click also unlocks audio
  }
});
```

Why HTML and not drawn on the canvas?

1. Buttons work with mouse, Tab and Enter, and screen readers, for free.
2. Phase 5 needs a text box for the room code. That is easy in HTML and hard on a canvas.

| Key | In menu | In game | After game |
|---|---|---|---|
| Tab / Enter | move / press | - | - |
| WASD | - | P1 (or solo) | - |
| Arrows | - | P2 (or solo) | - |
| Enter | - | - | play again |
| Esc | - | back to menu | back to menu |

## Proof

The browser smoke test (`scripts/smoke.mjs`, run in CI and with `npm run test:browser`) checks this flow:

```
focused:             "Solo"   (first button has focus on load)
menuHiddenAfterSolo: true     (Enter on Solo starts the game)
menuBackAfterEsc:    true     (Esc brings the menu back)
errors:              []
```

Unit tests: `lets arrows steer P1 in solo`, `gives arrows to P2 in local`, `goes back to the menu on Esc`.

## Try it

Add a "Quit to title" hint to the game-over overlay in `src/game.ts` (`drawOverlay(...)`). It already handles Esc, so you only change the text.

## With Kiro

Kiro greyed out the Online button instead of hiding it, so the menu shape stayed the same. Phase 5 then turned it into a full Online panel: Host a room, a code box, and Join (chapter 8).

**What to check:** use the whole menu with the keyboard only, without touching the mouse.
