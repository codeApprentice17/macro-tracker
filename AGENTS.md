# Instructions for AI agents

Before changing anything, read [DEVELOPMENT.md](DEVELOPMENT.md): how to design, build, check and release work here.

## Where things go

- A screen is a file in `src/app/features/`, listed in `index.js` there. It is `{ id, title, mount(container, context) }`, and `context.list("name")` gives `watch`, `save` and `remove` for a saved list. `src/app/features/tasks.js`, with `src/app/rules/tasks.js` and `tests/tasks.test.js`, is an example to replace.
- Rules and calculations go in `src/app/rules/`, with no page or database code.
- `src/core/` is the frame shared with the template. Build on it rather than changing it, and do not add a framework or build step.
- `firestore.rules` decides who can read and write.

## Setting up

[SETUP.md](SETUP.md) lists the one-time steps: repository, Firebase and branch protection. If they are not done, say so and follow it with the user. Its commits go straight to `main`, before the workflow below applies; still ask before each commit, push or publish.

## Workflow

1. Create a feature branch off `develop` and do the work there until it is done.
2. Let the user see the changes running on their machine, then wait for their approval.
3. Only after approval, commit and push the feature branch.
4. Open a pull request into `develop`, or give the user the link to open it. Merge only once the `Tests` check passes.
5. After it is merged, update the local `develop` and delete the feature branch, including its copy on origin.

If there is no local `develop`, run `git fetch` and `git switch develop`. If origin has none either, `SETUP.md` is not finished.

`main` is the live app. Change it only when the user asks, through a pull request from `develop`. Merging it deploys to production.

GitHub Actions does the deploying, so don't run `firebase deploy` by hand unless the user asks. The test link uses the live accounts and database.

Never commit real names or other personal information.
