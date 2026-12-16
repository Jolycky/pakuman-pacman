# 1. Backup with git (phase 0)

## Goal

Make every later change easy to undo. Before this step, the folder was not a git repository, so one bad edit could not be taken back.

## New words

| Word | Meaning |
|---|---|
| repository | a folder whose history git tracks |
| commit | one saved snapshot of the files, with a message |
| `.gitignore` | a list of files git should never track |

## Before

```
pakuman-pacman-main/
  index.html  pacman.html  game.js  ghost.js  pacman.js  assets/
```

There was no history at all.

## After

```bash
git init -b main
printf 'node_modules/\ndist/\n.DS_Store\n' > .gitignore
git add .gitattributes .gitignore README.md PLAN.md index.html pacman.html game.js ghost.js pacman.js assets
git commit -m "Initial commit: original college project"
```

Commit `16652cd` now holds the exact original code.

Two habits to notice:

1. **Files are named one by one in `git add`.** `git add -A` would also grab anything you did not mean to commit.
2. **`node_modules/` and `dist/` are ignored.** They are rebuilt by `npm install` and `npm run build`, so tracking them only bloats the repo.

## Proof

```bash
git log --oneline
# 16652cd Initial commit: original college project
```

## Try it

1. Open `game.js` (the original file at this point), change something, and save.
2. Run `git diff` to see your change.
3. Run `git checkout -- game.js` to throw it away.

## With Kiro

You asked for a plan first. Kiro read all the files, then wrote `PLAN.md` with a phase list. Phase 0 is the backup, because the rewrite deletes the old `.js` files.

**What to check:** run `git show 16652cd --stat` and confirm the old files are really in it before trusting the rewrite.
