# Learning path: rebuilding Pakuman

This folder tells the story of turning a college Pac-Man clone into a tested, multiplayer browser game. Each chapter is one step. Read them in order: each one builds on the last.

Most chapters use these parts (chapter 7 is a summary and skips some):

| Part | What it gives you |
|---|---|
| Goal | what the step is for |
| New words | terms you meet for the first time |
| Before | the old code or behavior |
| After | the new code or behavior |
| Proof | the test that shows it works |
| Try it | a small exercise to do by hand |
| With Kiro | what was asked, what Kiro did, what you should check |

## Chapters

| # | Chapter | Phase | Main idea |
|---|---|---|---|
| 1 | [Backup with git](01-backup-with-git.md) | 0 | never change code you cannot undo |
| 2 | [From scripts to modules](02-modules-and-typescript.md) | 1 | Vite, TypeScript, one job per file |
| 3 | [Tests for code that already exists](03-tests-for-existing-code.md) | 1-3 | pin down behavior before you change more |
| 4 | [Game loop and state](04-game-loop-and-state.md) | 2 | fixed time steps, the game as plain data |
| 5 | [The menu](05-menu.md) | 3 | HTML over canvas, keyboard first |
| 6 | [TDD for real: lives per player](06-tdd-lives-per-player.md) | 4 | red, green, refactor, with the real output |
| 7 | [Working with Kiro](07-working-with-kiro.md) | all | how to steer an AI helper and check its work |
| 8 | [Online rooms](08-online-rooms.md) | 5 | one host is the boss, the guest only draws |
| 9 | [Polish](09-polish.md) | 6 | stubs, fake stores, pause and best score |
| 10 | [Code review, CI/CD and releases](10-review-ci-release.md) | 7 | ship it, automate the checks, never trust peer data |

## TDD in one page

TDD means test-driven development. You write a test that fails first, then write just enough code to make it pass.

```
RED       write a test for behavior that does not exist yet -> it fails
GREEN     write the smallest code that makes it pass       -> it passes
REFACTOR  clean up the code; the tests stay green          -> still passes
```

Why bother?

1. The test is the spec. You decide what "done" means before you write code.
2. A failing test proves the test can catch a problem. A test that never failed proves nothing.
3. When you change code later, the old tests tell you right away if you broke something.

In this project, chapters 2 to 5 were built code-first, and their tests were added afterwards (chapter 3). Chapter 6 is true TDD: the tests came first. Comparing the two styles is part of the lesson.

## Commands

```bash
npm install          # once
npm test             # run all tests once
npm run test:watch   # rerun tests every time you save a file
npm run dev          # play at http://127.0.0.1:5173
npm run build        # typecheck + production build
```

## Commit history

Each phase has a commit (phases 2 and 3 share one), so you can see exactly what changed:

```bash
git log --oneline
git show 16652cd --stat   # the original college code
git diff 16652cd a9d4b4d  # everything phase 1 changed
```
