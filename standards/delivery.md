## Delivery

The standard: finished work collects on `develop` and gets a test address; `main` is what is live and deploys by itself; a handover document says how to pass the project on. This layer needs passing checks in CI first.

Look for: how and where the app is deployed now, who can deploy it, and where its secrets live.

<!-- report -->
Report how releases happen today and what differs from the standard. Change nothing.
<!-- end -->

<!-- adopt -->
Keep the current host. Automate the deploy that is done by hand, only after the `Tests` job passes, and add `HANDOVER.md`. Keep the existing branches.
<!-- end -->

<!-- conform -->
Keep the current host. Introduce `develop` and `main` as described, with a test address for `develop` if the host offers one, automatic deployment from each, and `HANDOVER.md`. Ask before changing which branch is live.
<!-- end -->

<!-- adopt conform -->
The owner creates deploy keys and adds them as repository secrets; give them the steps and never handle the key yourself. `migration-reference/.github/workflows/ci.yml.txt` shows Firebase and GitHub Pages deployment. It deploys only when the repository variable `FIREBASE_PROJECT` is set: if the project names its host's project elsewhere, keep that, so deployment is not silently off.

Done when:
- [ ] A merged change appears at the expected address with no command run by hand.
- [ ] A failing check stops the deploy.
<!-- end -->
