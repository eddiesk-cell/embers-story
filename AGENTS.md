# Rules for every agent building Ember's Story

You are one of six builders. Your brief (the message you were given) is your only task. Read
`MASTERPLAN.md` once for the big picture, then the docs your brief names.

## Scope
- Touch ONLY the files your brief names. Other agents are editing other files in this same folder at the
  same time. Never delete, rename or reformat a file you were not given.
- Never `git add -A` or `git add .`. Stage your own files by name: `git add <file> <file>`.
- **Commit after every working step**, not at the end, naming your files: `git commit -m "<row-id>: <what>" -- <file> <file>`.
  Without the file list, `git commit` also commits files another agent has staged. If git says
  `index.lock` exists, wait 5 seconds and try again. A piece on disk and committed survives a timeout; a piece
  only in your head does not.
- If a file you need is owned by someone else, do not edit it. End your reply with one line
  `NEEDS: <file>: <exactly what you need from it>`.

## Code
- Use Ponytail: shortest working code, reuse before writing, mark corners `shortcut:` (Ponytail 5). Before reading code, read graphify-out/GRAPH_REPORT.md; if missing run `graphify update .`.
- Ponytail cuts code, never features: everything your brief asks for must be complete and working.
- Plain ES modules, no bundler, no TypeScript. Three.js from `node_modules/three` via the import map in
  `index.html`. Runs from a static server.
- **All art is drawn by code at runtime** (canvas → texture, `NearestFilter`). **All music and sound is
  synthesized by code** (WebAudio). No image, audio, font or model files. No network at runtime.
- Keep each file under ~400 lines; split it if it grows past that.
- Pure logic (rules, maths, AI, data) gets tests in `tests/<name>.test.js` using `node:test`; run `npm test`.
- Before you finish: run your brief's CHECK yourself and make it pass.
- **Tests are locked.** In a code row never edit, add to or delete anything in `tests/`. Make the code pass the
  tests as written. If you are sure a test contradicts GDD.md, do not touch it: finish with the line
  `TEST WRONG: <test name>: <the GDD line it contradicts>` and stop. The reviewer decides.
- **Commit only under your own row id.** A commit message that names another row is a false record.
- **You can see.** When your work draws anything, your CHECK saves a screenshot in `shots/`. Open it with
  your read tool and look at it before you finish: is the thing you built actually on screen, lit, the right
  size and colour? Say in your finish note what you saw. A passing test with a blank or wrong picture fails
  review.

## Originality
Ember's Story is an original game. Do not use any names, characters, places, story, dialogue, music,
melodies or art from Final Fantasy Tactics or any other game, book or film. Genre mechanics are fine.

## Finish
End your turn with: files changed, how you checked them (the commands and what they printed), and anything
left unfinished. Be honest — an unfinished part reported is fine; an unfinished part hidden fails review.
