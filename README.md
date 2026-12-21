# template-project

A starting point for small web apps. Choose what kind of app you want and how much scaffolding, then write
the business logic.

**Starting from ChatGPT or another web chat?** Follow [WEB-CHAT.md](WEB-CHAT.md).
**AI assistants:** read [AGENTS.md](AGENTS.md) first.

## Not sure what to choose?

Take the recommended path. It is how the template's authors work: you describe a feature, an AI builds it on its
own branch, you try it and approve it, tests run, and only then is it merged and published.

| Choice | Recommended |
|--------|-------------|
| Scaffolding | `full` |
| AI help | `assisted` |
| App type | `open` for people, families and roommates; `invite` for a club or workplace team with roles |
| Offline use | yes for `open`, no for `invite`, whose computers are often shared |

Choose `vibe` for AI help if you will not read the code at all. Choose `local` instead if nobody needs to sign in or see their data on a second device. The two cloud types need
a free Firebase project, which you create by hand; `SETUP.md` takes you through it, and the app runs in a demo
mode until then. In setup, press Enter to take each recommended answer.

## Start a new project

1. **By hand:** install [Git](https://git-scm.com) and [Node.js 24](https://nodejs.org).
2. **By hand:** on GitHub, choose **Use this template > Create a new repository**. Public or private: branch
   protection and GitHub Pages on a private repository need a paid plan.
3. Clone it, using your repository's address:

   ```bash
   git clone https://github.com/YOU/YOUR-PROJECT.git
   ```

4. In that folder, answer the setup questions. Setup needs no packages installed:

   ```bash
   npm run setup
   ```

   An AI assistant can answer them all at once instead, for example
   `npm run setup -- --name "My App" --type open --level full --ai assisted --offline yes --color "#00205b" --yes`.

5. Follow the `SETUP.md` it writes. It lists everything left for your choices, both commands and steps done
   by hand on GitHub and Firebase.

Working with an AI? [AI-SETUP.md](AI-SETUP.md) covers Claude Code, Codex, Cline, Cursor, Antigravity and local
models.

## The choices

| App type | Sign-in | Data | Needs Firebase |
|----------|---------|------|----------------|
| `local` | None | In the browser, with backup files | No |
| `open` | Anyone can create an account and must verify their email | Private, shareable with a household | Yes |
| `invite` | Only people the owner invites | Shared by a team, with owner, admin and staff roles | Yes |

| Level | What you get |
|-------|--------------|
| `bare` | The app only. No tests, lint, CI or workflow rules |
| `checked` | Adds lint, tests, CI on pull requests, a protected `main` and `DEVELOPMENT.md` |
| `full` | Adds `develop`, automatic deployment, offline use and handover notes |

| AI help | What the instructions say |
|---------|---------------------------|
| `none` | A guide for people; no AI files |
| `assisted` | `AGENTS.md`, `CLAUDE.md` and `AI-SETUP.md`: propose, show, wait for approval, then commit |
| `vibe` | The same, with stricter limits for an owner who will not read the code: plain language, ask before risky changes, tests and a browser check for every change |

The AI choice changes only instruction files. Sign-in, database rules, CI and branch protection are the same
tested files and scripts whichever you pick. The limits are instructions to the AI: only CI and branch
protection enforce anything, so choose `checked` or `full` for `vibe`.

Setup also asks the name and color, and for cloud apps whether to keep data on the device for offline use.
It deletes what you did not choose.

## Bring an existing project up to these standards

Instead of starting fresh, you can have your AI agent migrate a project you already have. From a clone of this
template:

```bash
npm run migrate
```

It asks which project, what kind of app it is, and how closely to follow each layer:

| Layer | What it covers |
|-------|----------------|
| `workflow` | `AGENTS.md`, `CLAUDE.md`, `DEVELOPMENT.md`, feature branches and approval |
| `checks` | Lint, tests, CI and branch protection |
| `delivery` | `develop`, test address, automatic deployment and handover |
| `data-safety` | Access rules in the repository, with tests |
| `structure` | Business rules separate from screens and storage |

| Compliance | What the agent does |
|------------|---------------------|
| `skip` | Nothing |
| `report` (default) | Lists the gaps and changes nothing |
| `adopt` | Adds what is missing and keeps the project's conventions |
| `conform` | Also changes conventions to match, after you approve the list |

Start with `report`, which is safe. Once you have read the gaps, `adopt` is the recommended next step.

It writes `MIGRATE.md` and `migration-reference/` into that project and changes nothing else. Then open the
project with your agent and say "Follow MIGRATE.md". Commit your work there first.

The standards are in `standards/`, one file for each layer.

## Write your app

Everything you normally touch is in `src/app/`:

| Path | What goes there |
|------|-----------------|
| `config.js` | Name, access, offline use, color |
| `features/` | One file for each screen, listed in `features/index.js` |
| `rules/` | Business rules and calculations, with no page or database code |

A screen looks like this:

```js
export const stock = {
  id: "stock",
  title: "Stock",
  mount(container, context) {
    const items = context.list("items"); // watch(callback), save(entry), remove(id)
    items.watch((list) => { /* draw it */ });
  }
};
```

`features/tasks.js` is a working example. Replace it, `rules/tasks.js` and `tests/tasks.test.js` with your own.

The rest:

| Path | What it is |
|------|------------|
| `src/core/` | The frame: `local/` keeps data in the browser, `cloud/` has sign-in and Firebase |
| `firestore.rules` | Who can read and write. `rules/` holds the starting point for each access model |
| `tests/`, `security/` | App tests and database rule tests |
| `scripts/` | Setup, the instructions it writes, and the list of files saved for offline use |

## Checks

```bash
npm run lint
```

```bash
npm test
```

```bash
npm run test:rules
```

The last needs Java 25 or newer, and downloads Firebase's emulator the first time. GitHub Actions runs all
three on every pull request. `npm test` also builds all nine type and level combinations and runs each one's own checks.

## Branches

| Branch | Purpose |
|--------|---------|
| `main` | The live app. Changed only by pull request from `develop` |
| `develop` | Where finished features come together |
| `feature/...` | One feature each, branched from `develop` |

How to work in the project is in [DEVELOPMENT.md](DEVELOPMENT.md).

## License

[MIT](LICENSE): use and change the template as you like, keeping the copyright notice. Setup removes the file from a
new project, so that you can choose your own.
