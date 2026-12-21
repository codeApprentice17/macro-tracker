# Macro Tracker

Anyone can create an account. Data is private to each person, who can invite others into a household.

## Run it

Requires Node.js 24.

```bash
npm start
```

Then open http://localhost:8000. Until Firebase is set up it runs in demo mode: you are signed in and data stays in your browser.

## Set up

[SETUP.md](SETUP.md) lists everything to do, in order.

## Layout

| Path | What goes there |
|------|-----------------|
| `src/app/config.js` | Name, color, offline use |
| `src/app/features/` | One file for each screen, listed in `index.js` |
| `src/app/rules/` | Business rules and calculations, with no page or database code |
| `src/core/` | The frame the screens sit in |
| `firestore.rules` | Who can read and write |

A screen is `{ id, title, mount(container, context) }`, where `context.list("name")` gives `watch`, `save` and `remove` for a saved list. `src/app/features/tasks.js`, with `src/app/rules/tasks.js` and `tests/tasks.test.js`, is an example to replace.

## Check

```bash
npm run lint
```

```bash
npm test
```

Database rules (needs Java 25 or newer):

```bash
npm run test:rules
```
