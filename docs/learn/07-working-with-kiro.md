# 7. Working with Kiro

## Goal

Show how this project was steered: what was asked, what Kiro did with it, and where a human still has to check.

## The requests, in order

| # | What you asked | What Kiro did | Commit |
|---|---|---|---|
| 1 | "make it multiplayer by session or solo, make a menu, plan it, which model" | read all 5 source files, found 11 bugs, proposed a stack and 8 phases, recommended models | - |
| 2 | "save this plan as PLAN.md" | wrote `PLAN.md` | `16652cd` |
| 3 | "start phase 0 and 1" | git backup, then the Vite + TS rewrite with the bug fixes, a headless browser check | `16652cd`, `a9d4b4d` |
| 4 | a goal loop (auto-nudge) | kept going: game loop, state snapshot, menu | `77f2396` |
| 5 | "add TDD documentation, progressive, before/after" | tests for phases 1-3 (`0a5d0aa`), phase 4 test-first (`f49eeac`), these docs (`8d72845`, later chapters in `5286526` and `3b3be63`) | see left |
| 6 | goal loop | phase 5 online rooms, test-first, checked with two real browsers | `5286526` |
| 7 | goal loop | phase 6 pause, mute, best score, test-first | `3b3be63` |
| 8 | "cut music to a loop and deploy" | 3-minute AAC loop, Vercel production deploy | `7d825e6` |
| 9 | "GitHub release, CI/CD, unit testing and automation" | CI, Release and Dependabot workflows (`fb8dd85`), old-history merge (`9b9623e`), review fixes (`8997ed0`) | see left |
| 10 | "update README and releases with what I learned, generate images" | new README, release notes, screenshots and diagrams, chapter 10 | see `git log` |

## Habits that worked

1. **Plan before code.** `PLAN.md` fixed the scope ("don't overengineer"). Every later choice could be checked against it.
2. **One commit per step.** Mostly one per phase (phases 2 and 3 share `77f2396`). Each can be read alone (`git show <hash>`) and undone alone.
3. **Small phases, in an order that matters.** The state snapshot (phase 2) came before online play (phase 5), because online play is built on it.
4. **Proof every time.** Phase 0 was only a backup, checked with `git log`. From phase 1 on, each phase ended with `npm run build`, a real browser run with screenshots, and (from the test suite onward) `npm test`.

## Where you still have to look

| Kiro can check | Only you can check |
|---|---|
| it compiles, tests pass | it feels like the game you made in college |
| no errors in the browser console | the ghosts are fun, not unfair |
| the keys map to the right player | the controls are comfortable for 2 people on one laptop |
| the tests cover the rules it was told | the rules are the ones you want |

Chapter 6 step 3b shows a real case: Kiro wrote a test that was wrong. The test runner caught it, and the fix was to the test, not the code. Always read the tests too.

## Which model for which step

Prices are Kiro credit multipliers from the Kiro docs (checked 2026-12-03). Recheck them in your own account.

| Step | Model | Why |
|---|---|---|
| planning, state/network design | Opus 5.5 (2.0x) | the hard thinking, done once |
| routine phases (rewrite, menu, polish, deploy) | Auto (1x) | good enough, cheaper |
| stuck on one hard bug | GPT-5.6 Sol (4.4x) | only for that bug |
| README and small text edits | Haiku 5.5 (0.06x) | very cheap |

## Prompts that work well

- "Read X first, then plan. Don't write code yet."
- "Do phase N only. Run the build and tests and show me the output."
- "Write the failing test first and show me the red output before you fix it."
- "What did you *not* test?"
