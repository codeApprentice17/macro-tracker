# Instructions for AI agents

This is a template for small web apps.

**Say what you can do.** If you cannot run commands or change files here, say so before anything else, never
claim to have set something up. Tell the owner that this tool is not enough to do the work by itself, then
follow [WEB-CHAT.md](WEB-CHAT.md) with them: connect tools, switch to one of the tools listed there, or be
coached step by step, whichever they choose. Say the same if a needed tool stops working partway.

First work out which of these the owner wants, and ask if unsure.

**Start a new app from this copy.** Do not write app code yet. Ask the setup questions in
[README.md](README.md#the-choices): name, app type, scaffolding level, how much AI helps, offline use and
color. Explain the choices plainly. If the owner is unsure, suggest the
[recommended path](README.md#not-sure-what-to-choose), say why, and ask who will use the app to pick the type.
Then run setup with what they agree to, for example:

```bash
npm run setup -- --name "My App" --type open --level full --ai assisted --offline yes --color "#1c5cab" --yes
```

It deletes what was not chosen, including this file. Then read the new `AGENTS.md`, if there is one, and follow
`SETUP.md`.

**Bring an existing project up to these standards.** Run `npm run migrate` (see [README.md](README.md)), then
continue in that project with its `MIGRATE.md`. Change nothing else there first.

**Change the template itself.** Read [DEVELOPMENT.md](DEVELOPMENT.md) before changing anything, then:

1. Create a feature branch off `develop` and do the work there until it is done.
2. Let the owner see the changes running, then wait for their approval.
3. Only after approval, commit and push the branch, and open a pull request into `develop`.
4. Merge only once the `Tests` check passes. Then update `develop` and delete the branch, here and on origin.

`main` changes only when the owner asks, through a pull request from `develop`. Never commit real names, keys
or other personal information.
