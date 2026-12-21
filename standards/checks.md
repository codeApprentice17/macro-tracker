## Checks

The standard: lint and tests run on every pull request in a CI job named `Tests`, and the main branch can only change through a pull request that passes it.

Look for: existing test and lint commands, whether they pass today, CI workflows and branch protection.

<!-- report -->
Report which of these exist and whether they pass. Change nothing.
<!-- end -->

<!-- adopt -->
Keep the project's test runner and linter; add one only where there is none. Add a `Tests` job that runs them, using the `test` job in `migration-reference/.github/workflows/ci.yml.txt` as a guide. Leave out steps for commands the project does not have, such as `test:rules`. Add tests for the most important business rules if there are none. Fix only what stops the checks from running, and list the other failures.
<!-- end -->

<!-- conform -->
Keep the project's test runner. Apply the lint rules in `migration-reference/eslint.config.js.txt`, or their equivalent, and add the `Tests` job from the reference workflow. Make business rules testable without a page or database, and test them. Fix every lint and test failure, without changing what the app does.
<!-- end -->

<!-- adopt conform -->
Protect the main branch as `migration-reference/scripts/github.js.txt` does: no deletion or force push, pull request required, `Tests` required. This changes the repository's settings, so ask first. With the GitHub CLI signed in, `node migration-reference/scripts/github.js.txt` will not run as it is: copy it to `scripts/github.js` and run `node scripts/github.js`, which protects the default branch. By hand: **Settings > Rules > Rulesets**.

Done when:
- [ ] Lint and tests pass locally and in CI.
- [ ] A deliberately failing test blocks a pull request, and is then removed.
<!-- end -->
