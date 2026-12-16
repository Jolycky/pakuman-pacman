# 10. Code review, CI/CD and releases (phase 7)

## Goal

Ship it: put the game online, check every change automatically, cut versioned releases, and act on an outside code review.

## New words

| Word | Meaning |
|---|---|
| CI | continuous integration: a robot runs your checks on every push and PR |
| CD | continuous delivery: a robot deploys what passed |
| workflow | a YAML file in `.github/workflows/` that GitHub Actions runs |
| artifact | a file a workflow saves for you to download (coverage report, screenshots) |
| tag | a named commit such as `v2.0.0`; pushing one triggers a release |
| untrusted input | data from outside your program; here, the other online player |

## Before

| | Before |
|---|---|
| hosting | none; open the HTML file |
| checks | run by hand, when remembered |
| releases | none |
| online data | applied as received |

## Step 1: shrink what you ship

The background music was a 1-hour, 72 MB mp3. Every online player would stream it. There was no ffmpeg on the machine, so it took two steps:

1. **Trim.** An mp3 is a chain of small frames, so the first 3 minutes can be cut out by bytes. A short Python script skipped the ID3 tag, kept 180 s x 160 kbit/s of data, and cut at the next frame start (bytes `FF Ex`), giving `music-3min.mp3`.
2. **Re-encode** with the macOS built-in `afconvert`, which also writes a correct duration header:

```bash
git show 16652cd:assets/sounds/Pacma.mp3 > Pacma.mp3   # the original
# (trim to music-3min.mp3 as in step 1)
afconvert -f m4af -d aac -b 96000 music-3min.mp3 public/assets/sounds/music.m4a
# 72 MB -> 2.4 MB
```

The original is still in git history (`git show 16652cd:assets/sounds/Pacma.mp3`).

## Step 2: deploy

```bash
vercel login
vercel deploy --prod --yes --name pakuman
# Aliased https://pakuman.vercel.app
```

The same browser scripts used locally were pointed at the live URL. All checks passed there too, including two real browsers playing online.

## Step 3: CI on every pull request

`.github/workflows/ci.yml`, in order:

```
npm ci  ->  typecheck  ->  unit tests + coverage  ->  build  ->  browser smoke test
```

The smoke test (`scripts/smoke.mjs`) starts headless Chrome, talks to it over the DevTools protocol (no extra npm package), and plays: menu, Solo, Esc, Local 2P, pause. It fails the build on any page error. Screenshots and the coverage report are uploaded as artifacts.

Why `npm ci` and not `npm install`? `npm ci` installs exactly what `package-lock.json` says, and fails if the lockfile and `package.json` disagree. CI should test the same thing every time.

## Step 4: an outside code review

The PR was reviewed by an automatic reviewer (cubic). It reported 57 findings. Each was checked, never applied blindly:

| Kind | Example | Action |
|---|---|---|
| **real bug, P1** | a guest sending key `"toString"` makes `KEYS[code]` return an inherited function; the host crashes next tick | fixed test-first |
| real bug | the guest applied any state the network delivered | added `src/protocol.ts` checks, test-first |
| real bug | `parseInt("42junk")` is 42, so a broken best score was accepted | `Number()` + `Number.isInteger`, with a test |
| real bug | a leftover room callback could start a game after you left | every callback checks `session === s` |
| weak test | the "guest can pause" test called the host directly | now goes guest -> host |
| weak exercise | ch. 2 promised a test would fail that did not | added `keeps roaming the maze instead of getting stuck` and checked it really fails |
| doc mistake | the docs said state is sent "every tick"; it is at most once per frame | docs fixed |
| **wrong finding** | "P2 never leaves spawn, so the lives test fails" | not true: the test passes, because column 19 of row 1 is a dot, not a wall. Answered on the PR |

### The P1 bug, red then green

```ts
const KEYS: Record<string, ...> = { KeyW: ..., ArrowUp: ... };
KEYS["toString"]   // -> a function, not undefined!
```

Every plain object inherits `toString`, `constructor`, and more. So `if (KEYS[code])` was true for those names.

```
     × ignores names that exist on every object, like toString
     × does not forward inherited names from the guest either
     × rejects things that are not messages
     × rejects a state with the wrong map size
     × rejects a state with an unknown phase or bad numbers
     × rejects very long key names
      Tests  6 failed | 1 passed (7)
```

```ts
const bindingFor = (code: string) => (Object.hasOwn(KEYS, code) ? KEYS[code] : undefined);
```

And every incoming message now goes through `parseMessage()`. It checks the type, the map size (23x21), the tile values, the player and ghost counts, the number ranges and the phase name. Anything else is dropped.

```
      Tests  54 passed (54)
```

## Step 5: releases

`.github/workflows/release.yml` runs when a tag like `v2.0.0` is pushed. It runs typecheck, unit tests and build again (the browser smoke test already ran in CI on the PR), zips `dist/`, and publishes a GitHub Release. The notes come from `docs/releases/<tag>.md` when that file exists, or a short default note when it does not. GitHub's list of merged PRs is added after either one.

```bash
git tag v2.0.0
git push origin v2.0.0
```

`.github/dependabot.yml` opens weekly update PRs for npm packages and GitHub Actions. CI runs on each one, so a breaking update shows up red instead of landing silently.

## After

| | After |
|---|---|
| hosting | [pakuman.vercel.app](https://pakuman.vercel.app) |
| checks | every PR: typecheck, 54 tests, coverage, build, headless browser |
| releases | push a tag, get a release with a zip and notes |
| dependency updates | weekly PRs, tested by CI |
| online data | validated, junk dropped |

## Try it

1. Open a PR that changes `TILE / 10` to `TILE / 7` in `src/ghost.ts`. Watch CI go red on `keeps roaming the maze instead of getting stuck`.
2. Download the `smoke-screens` artifact from a CI run and look at what the robot saw.

## With Kiro

You asked for "CI/CD, unit testing and other automation" and a GitHub release. Kiro kept your old GitHub history instead of force-pushing over it. It merged the old `main` into the new branch with `git merge -s ours --allow-unrelated-histories`, so both histories are kept and `main` only changes through a PR.

**What to check:**

- Read the review findings marked "real bug" and decide if you agree. One finding was wrong, so a reviewer, human or AI, can be wrong too.
- Before tagging, open the release notes file and make sure they say what *you* want to say.
