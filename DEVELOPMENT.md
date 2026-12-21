# Development guide

How to do work well here, for people and coding agents alike. [README.md](README.md) explains the layout.

## Understand the request

- Read the code the request touches first. Say what the app does today before saying what you will add.
- A small, clear request: build it.
- A feature with real choices (a new screen, new saved data): propose it first, with the choices the owner might change, and wait.
- Stay within what was asked. Offer extras in a sentence instead of building them.

## Build it

- Plain HTML, CSS and JavaScript modules. No build step, no framework, and no new dependency without asking.
- Rules and calculations go in `src/app/rules/`, screens in `src/app/features/`. `src/core/` is shared with the template; change it only when the frame itself must change.
- Calculations take today's date and the lists as arguments, so they can be tested without a page.
- Calendar days are `YYYY-MM-DD` strings; moments are ISO timestamps. Add up money in cents.
- Entries have an `id`. Leave out empty fields. Give a new kind of record a new list rather than adding it to one that older code would misread.
- Messages say what happened and what to do. Nothing relies on color alone. Think about a phone first.
- After adding, renaming or removing a file, run `npm run files` so the offline copy is right.
- Narrower access goes in `firestore.rules`, with a test in `security/rules.mjs`.

## Check it

- Add tests with the change.
- `npm run lint` and `npm test` must both pass, and `npm run test:rules` if the rules changed.
- Look at the app in a real browser at phone width (375px) and desktop width. Tests do not catch layout problems.
- When something fails, find the cause before changing things.

## Hand it over

- Let the owner try it (`npm start`, then a hard reload) before committing. If port 8000 is busy, find out what is serving it before trusting the page. Some embedded browsers cannot register a service worker, so test offline use in a normal one. Once Firebase is set up, `localhost` uses the live data, so say so.
- Say what changed, how to try it, what you checked and **what you could not check**.

## Release

1. Pull request into `develop`; merge once `Tests` passes.
2. Fast-forward local `develop`, then delete the branch here and on origin.
3. Only when the owner asks: pull request from `develop` into `main`, merged with a merge commit. Check changes to `firestore.rules` first: they deploy only from `main`.
4. Check the workflow run succeeded and the live app shows the change.
