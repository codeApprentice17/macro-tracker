# Setting up your AI

The project's instructions for AI agents are in `AGENTS.md`. You do not need to copy them into your tool: open
the project folder itself, and each tool below picks them up.

## Is your tool enough?

It must read and edit the project's files and run terminal commands such as `npm`. A chat that cannot is only
able to coach you. [WEB-CHAT.md](https://github.com/codeApprentice17/template-project/blob/main/WEB-CHAT.md)
lists tools that can.

## Check that it worked

Before asking for changes, ask your AI:

> Which instruction files did you read, where does business logic go, and what do you do before committing?

It should name `AGENTS.md`, give the same place for business logic as that file does, and say it waits for your
approval. If it cannot, tell it: "Read AGENTS.md and follow it."

## Your tool

These follow each tool's documentation in December 2026. **None has been tried with this template**, and tools
change quickly, so run the check above.

| Tool | What to do | Its documentation |
|------|------------|-------------------|
| Claude Code | Start it in the project folder. It reads `CLAUDE.md`, which brings in `AGENTS.md`. `/context` lists what was loaded | [Memory](https://code.claude.com/docs/en/memory) |
| Codex | Start it in the project folder. It reads `AGENTS.md`. A file of your own in `~/.codex` applies too | [AGENTS.md](https://developers.openai.com/codex/guides/agents-md) |
| Cline (editor extension) | Open the project folder in your editor. It reads the `AGENTS.md` at the top of it | [Rules](https://docs.cline.bot/customization/cline-rules) |
| Cursor | Open the project folder. It reads the `AGENTS.md` at the top of it | [Rules](https://cursor.com/docs/rules) |
| Antigravity | Open the project folder as the workspace. It reads the `AGENTS.md` at the top of it | [Rules](https://antigravity.google/docs/rules/) |
| Local model | See below | |

## Local model

A model on your own computer needs an agent program to read files and run commands. One option is
[OpenCode](https://opencode.ai/docs/rules) with [Ollama](https://docs.ollama.com/integrations/opencode), which
reads `AGENTS.md`.

- Pick a model that supports tool calling. Without it, the model describes changes instead of making them.
- Give it a long context. Ollama's guide recommends at least 64,000 tokens, which needs plenty of memory:

  ```bash
  OLLAMA_CONTEXT_LENGTH=64000 ollama serve
  ```

- Small models miss instructions more often. Ask for one small change at a time, and let tests and branch
  protection catch mistakes.

## For every tool

- Leave it asking before it runs commands, at least until you trust it with this project.
- Enter passwords, keys and payment details yourself. Do not paste them into a chat.
- Instructions guide an AI but do not force it. Tests, CI and branch protection do.
