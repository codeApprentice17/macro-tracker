## Workflow

The standard: `AGENTS.md` (which `CLAUDE.md` imports) and a development guide describe how work is proposed, built, checked and released, and work happens on feature branches that the owner approves before commit.

Look for: existing instruction files (`CLAUDE.md`, `AGENTS.md` and the like), contributing guides, branch names and how recent changes were merged.

<!-- report -->
Report how the project's way of working differs from `migration-reference/AGENTS.md.txt` and `DEVELOPMENT.md.txt`. Change nothing.
<!-- end -->

<!-- adopt -->
Add `AGENTS.md`, `CLAUDE.md`, `AI-SETUP.md` and `DEVELOPMENT.md` based on the references, merging any instructions the project already gives its AI. Where the project already has a convention (branch names, commit style, folder layout), write that down instead of the reference's.
<!-- end -->

<!-- conform -->
Add `AGENTS.md`, `CLAUDE.md`, `AI-SETUP.md` and `DEVELOPMENT.md` following the references. List every existing convention that would change, such as branch names, and after approval change them. Keep project facts from any existing guide.
<!-- end -->

<!-- adopt conform -->
Done when:
- [ ] Every command and path these files mention exists and works.
- [ ] A new session in the owner's AI tool can say from them alone how to make and release a change.
<!-- end -->
