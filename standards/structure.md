## Structure

The standard: business rules are plain functions that take what they need as arguments; screens are separate from them; sign-in, storage and navigation form a frame the screens do not reach around.

Look for: where calculations and validation live, and where screens talk to storage directly.

<!-- report -->
Report where business rules are mixed with screens or storage. Change nothing.
<!-- end -->

<!-- adopt -->
Apply the separation to new and touched code only. Write the convention into the development guide, and move an existing rule only when a change already touches it.
<!-- end -->

<!-- conform -->
Reorganize step by step: rules first, each with tests, then screens, using `migration-reference/src/` as the model. Behaviour and saved data must not change. Compare each screen before and after. Do not rewrite the project onto the template's frame.
<!-- end -->

<!-- adopt conform -->
Done when:
- [ ] Each business rule that was moved has a test that needs no page or database.
- [ ] The app behaves as before.
<!-- end -->
