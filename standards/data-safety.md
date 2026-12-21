## Data safety

The standard: who can read and write each piece of data is enforced on the server, written down in the repository, and tested. Nothing is allowed unless a rule says so.

Look for: where data is stored, the sign-in method, existing access rules, and personal data or secrets in the repository. A project that keeps data only in the browser needs a way to back it up and restore it instead.

<!-- report -->
Report who can currently read and write what, and any gap. Change nothing.
<!-- end -->

<!-- adopt -->
Keep the database and access model. Put the rules in the repository if they only exist in a web console, and add tests for what is allowed and refused today. Report gaps and fix them only with approval.
<!-- end -->

<!-- conform -->
Keep the database. Bring access in line with the matching reference in `migration-reference/rules/`: private to each person with households, or a team with owner, admin and staff roles. Propose the change and how existing data and accounts fit it, and wait for approval.
<!-- end -->

<!-- adopt conform -->
Test against a local emulator or test database, never live data. `migration-reference/security/rules.mjs.txt` shows how; write tests for this project's own data. For Firebase, add the script `"test:rules": "npx -y firebase-tools@16.0.1 emulators:exec --only firestore --project demo-test \"node --test security/rules.mjs\""`, keeping the `demo-` project ID so the real project is never touched. It needs Java 25 or newer, locally and in the CI `Tests` job. Ask before adding any dependency, and keep the emulator's `*-debug.log` files and the tests out of git or the published site.

Done when:
- [ ] Tests show a signed-out person and another user are refused.
- [ ] The rules in the repository are the ones deployed.
<!-- end -->
