# Starting from a web AI

For starting a project from an AI you use in your browser, whichever one it is. A link to a repository lets an AI
read it at best. To build in it, the AI needs tools, which you may have to set up.

## 1. Make your repository

**By hand:** create a [GitHub](https://github.com) account. On the template's page, choose **Use this template >
Create a new repository**. Your AI works on this new repository, never on the template.

## 2. Find out what your AI can do

Ask it:

```text
Without doing anything yet: with the tools you have here, can you (1) read a GitHub repository, (2) edit its
files, (3) run terminal commands such as npm, and (4) commit, push and open a pull request?
```

**What is enough:** to build the app with you, an AI must do all of 1 to 3. Without 4, you commit and open pull
requests yourself. An AI that can only read or chat is **not sufficient** to do the work, only to coach you.

If yours falls short, connect it to tools (route B) or use one that already has them:

| Tools that meet the need, according to their makers | Where it works | Installing |
|------------------------------------------------------|----------------|------------|
| [Codex cloud](https://learn.chatgpt.com/docs/cloud), [Claude Code on the web](https://code.claude.com/docs/en/claude-code-on-the-web) | In the browser | Nothing |
| [Claude Code](https://code.claude.com/docs), [Codex](https://developers.openai.com/codex) | On your computer | The tool |
| [Cursor](https://cursor.com), [Antigravity](https://antigravity.google), [Cline](https://cline.bot) in an editor | On your computer | The app or extension |

Most need a paid plan or a paid model key; check before you choose.

**What has been tried:** the template was built, set up and tested using Claude Code, by the people writing it.
No tool has yet been tried as a new user would, starting from nothing with only these instructions.

Then take the first route that fits:

| Your AI | Route |
|---------|-------|
| Has, or is offered with, an agent that works on GitHub repositories on its own computers | [A. Cloud coding agent](#a-cloud-coding-agent) |
| Accepts extra tools: connectors, apps, plugins or "MCP servers" | [B. Connect it to your computer](#b-connect-it-to-your-computer) |
| Neither | [C. Guided by chat](#c-guided-by-chat) |

## 3. The message to send

Whichever route, start with this, using your repository's address:

```text
Set up a new project in https://github.com/YOU/YOUR-PROJECT from its template.
Read AGENTS.md and README.md there first. Tell me honestly what you can and cannot do with your tools.
Ask me the setup questions one at a time and explain the choices plainly. If I am not sure, suggest the
recommended path in README.md. Do not run setup until I agree, because it deletes what I do not choose. Then take me through SETUP.md one step at a time.
```

## A. Cloud coding agent

Nothing to install. The steps are much the same everywhere:

1. Open the agent and connect your GitHub account. Give it your new repository only, if it lets you choose.
2. Start a task with the message above.
3. Review the changes before they are committed, then open or merge the pull request.

It usually cannot sign in to your Firebase account or change GitHub settings, so do those parts of `SETUP.md`
yourself.

Examples: [Codex cloud](https://learn.chatgpt.com/docs/cloud) (ChatGPT Plus and up) and
[Claude Code on the web](https://code.claude.com/docs/en/claude-code-on-the-web) (Claude Pro and up).

## B. Connect it to your computer

A web AI cannot reach your computer until a remote MCP server gives it a way in.
[Desktop Commander](https://github.com/desktop-commander/remote-desktop-commander) (in beta) lets it edit files
and run commands there. That includes `git` and `gh`, so you need no separate GitHub connector.

> **This gives the AI, through an outside service, the same access to your computer that you have.** Keep it
> asking before it acts, read each command, and stop the connection when you finish.

1. **By hand:** install [Git](https://git-scm.com), [Node.js 24](https://nodejs.org) and the
   [GitHub CLI](https://cli.github.com), and run `gh auth login`.
2. **By hand:** in a terminal, start the connection, then sign in and confirm the matching code in the browser.
   Leave the terminal open:

   ```bash
   npx @wonderwhy-er/desktop-commander@latest remote
   ```

3. **By hand:** in your AI's settings, look for **Connectors**, **Apps** or **Plugins**, add a custom MCP server
   with the address `https://mcp.desktopcommander.app/mcp`, and sign in. In a work account, an admin may have to
   allow it.
4. Send the message above, adding: "Clone it into a new folder and work only there."
5. When finished, press **Ctrl+C** in the terminal. You can remove the device at https://mcp.desktopcommander.app.

| AI | Custom servers on the web | Instructions |
|----|---------------------------|--------------|
| ChatGPT | Business, Enterprise and Edu | [OpenAI](https://help.openai.com/en/articles/12584461-developer-mode-apps-and-full-mcp-connectors-in-chatgpt-beta) |
| Claude | All plans; one server on Free | [Anthropic](https://support.claude.com/en/articles/11175166-get-started-with-custom-connectors-using-remote-mcp) |
| Gemini | Reported for some personal accounts; no official page checked | Look under its settings |
| Another | Search its help for "custom MCP server" | |

If yours has no way to add one, use route C, or a tool from [AI-SETUP.md](AI-SETUP.md) that runs on your computer.

## C. Guided by chat

Any chat can coach you. Copy the text of `AGENTS.md` and `README.md` into it, since it may not be able to open
your link, then send the message above and add: "You cannot run anything, so give me one command at a time and
wait for me to paste the result." Do not paste passwords or keys.

A chat that can edit your repository through a GitHub connector, but cannot run commands, belongs here too: run
setup and the tests yourself.

## How current this is

Plans and product details are from their makers' pages or search results in December 2026, and **none of these
routes has been tried with this template**. These products change often. Where this page and the product
disagree, trust the product.
