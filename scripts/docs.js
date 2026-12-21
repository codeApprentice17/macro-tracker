// The instructions a new project gets, written for the app type and scaffolding level chosen
const steps = (list) => list.filter(Boolean).map((text, at) => `${at + 1}. ${text}`).join("\n");
const block = (command) => `\n\n   \`\`\`bash\n   ${command}\n   \`\`\``;
const join = (parts) => `${parts.filter(Boolean).join("\n\n")}\n`;

const TYPES = {
  local: "No sign-in. Data stays in each person's browser, with backups from the **Data** tab.",
  open: "Anyone can create an account. Data is private to each person, who can invite others into a household.",
  invite: "Only people the owner invites can sign in. One team shares the data, with owner, admin and staff roles."
};

export function readme({ name, type, level }) {
  const cloud = type !== "local";
  return join([
    `# ${name}`,
    TYPES[type],
    `## Run it\n\n${level === "bare" ? "" : "Requires Node.js 24.\n\n"}\`\`\`bash\n${level === "bare" ? "python3 -m http.server 8000" : "npm start"}\n\`\`\`\n\nThen open http://localhost:8000.${cloud ? " Until Firebase is set up it runs in demo mode: you are signed in and data stays in your browser." : ""}`,
    `## Set up\n\n[SETUP.md](SETUP.md) lists everything to do, in order.`,
    `## Layout\n\n| Path | What goes there |\n|------|-----------------|\n| \`src/app/config.js\` | Name, color${cloud ? ", offline use" : ""} |\n| \`src/app/features/\` | One file for each screen, listed in \`index.js\` |\n| \`src/app/rules/\` | Business rules and calculations, with no page or database code |\n| \`src/core/\` | The frame the screens sit in |${cloud ? "\n| `firestore.rules` | Who can read and write |" : ""}`,
    `A screen is \`{ id, title, mount(container, context) }\`, where \`context.list("name")\` gives \`watch\`, \`save\` and \`remove\` for a saved list. ${example(level)} is an example to replace.`,
    level !== "bare" && `## Check\n\n\`\`\`bash\nnpm run lint\n\`\`\`\n\n\`\`\`bash\nnpm test\n\`\`\`${cloud ? "\n\nDatabase rules (needs Java 25 or newer):\n\n```bash\nnpm run test:rules\n```" : ""}`
  ]);
}

export function setupGuide({ type, level, ai }) {
  const cloud = type !== "local";
  const bare = level === "bare";
  const full = level === "full";
  const branches = full ? "`main` and `develop`" : "`main`";

  const computer = steps([
    bare ? "Install [Git](https://git-scm.com). Python 3 runs the app locally." : "Install [Git](https://git-scm.com), [Node.js 24](https://nodejs.org) and the [GitHub CLI](https://cli.github.com), then sign in:" + block("gh auth login"),
    cloud && bare && "Install [Node.js 24](https://nodejs.org), which publishes to Firebase.",
    cloud && !bare && "To run the database rule tests locally, install Java 25 or newer.",
    !bare && "Install the packages:" + block("npm install"),
    "Commit what setup made and push it:" + block('git add -A && git commit -m "Set up the project" && git push') +
      (bare ? "" : "\n\n   This and any other commit made while following this list goes straight to `main`, which is not protected yet. After that, changes arrive by pull request.")
  ]);

  const firebase = cloud && steps([
    "**By hand:** in the [Firebase console](https://console.firebase.google.com), create a project. Google Analytics is not needed.",
    "**By hand:** add a web app (the `</>` button). Copy the `firebaseConfig` object it shows into `src/core/cloud/firebase-config.js`, as `export const firebaseConfig = { ... };`.",
    "**By hand:** under **Authentication > Sign-in method**, enable **Email/Password**.",
    "**By hand:** under **Authentication > Settings > User actions**, turn on **Enable create (sign-up)**." + (type === "invite" ? " Invites need it; signing up gives no access by itself." : ""),
    "**By hand:** under **Firestore Database**, create a database in production mode.",
    "Sign in to Firebase from this folder and choose the project:" + block("npx -y firebase-tools@16.0.1 login") + block("npx -y firebase-tools@16.0.1 use --add"),
    "Publish the database rules and the app, which is then at `https://YOUR_PROJECT_ID.web.app`." + (full ? " This first time is by hand; later merges publish for you." : "") + " The address is public at once:" + block("npx -y firebase-tools@16.0.1 deploy --only firestore:rules,hosting"),
    type === "invite" && "**By hand:** make yourself the owner. Under **Authentication > Users**, add yourself and copy your **User UID**. In **Firestore**, add a document to the `staff` collection with that ID and the fields `name`, `email` and `role` = `owner`. Invite everyone else from the app's **Team** tab.",
    "Commit and push `.firebaserc` and `src/core/cloud/firebase-config.js`. Neither is secret:" + block('git add -A && git commit -m "Connect Firebase" && git push')
  ]);

  const protect = !bare && join([
    `${full ? "This creates `develop` and protects" : "This protects"} ${branches}, so changes arrive by pull request with passing tests. A private repository needs a paid GitHub plan for protection.`,
    "```bash\nnpm run setup:github\n```",
    "If it says the branches are not protected, they are not: run it again or add the rule by hand.",
    full && "Then start working from `develop`:\n\n```bash\ngit fetch && git switch develop\n```",
    `To do it by hand instead: ${full ? "create a `develop` branch from `main`, then " : ""}open the repository's **Settings > Rules > Rulesets > New branch ruleset**. Set it to **Active**, add ${branches} as targets, and tick **Restrict deletions**, **Block force pushes**, **Require a pull request before merging** and **Require status checks to pass**, adding the check \`Tests\`. The check can be picked once the workflow has run once.`
  ]).trim();

  const deploy = cloud && full && steps([
    "**By hand:** in the [Google Cloud console](https://console.cloud.google.com/iam-admin/serviceaccounts), choose the Firebase project and create a service account, for example `github-deploy`.",
    "**By hand:** give it **Firebase Hosting Admin**, **Firebase Rules Admin**, **Service Usage Consumer** and **API Keys Viewer**.",
    "**By hand:** under **Keys**, choose **Add key > Create new key > JSON**.",
    "**By hand:** in GitHub, open **Settings > Secrets and variables > Actions > New repository secret**. Name it `FIREBASE_SERVICE_ACCOUNT` and paste the whole file.",
    "**By hand:** delete the downloaded file. It can publish to your project, so never commit or send it.",
    "Turn deployment on:" + block("npm run setup:github"),
    "**By hand, only if the API key is restricted** in Google Cloud: add each new web address, such as a test link, or sign-in fails there."
  ]);

  return join([
    "# Setup",
    "Do these once, in order. Steps marked **By hand** happen on a website; the rest are commands run in this folder.",
    ai !== "none" && "[AI-SETUP.md](AI-SETUP.md) explains how to set up your AI tool. Your AI assistant can run the commands and talk you through the **By hand** steps: ask it to follow this file with you. Sign in, and enter passwords and keys, yourself.",
    `## 1. Your computer and repository\n\n${computer}`,
    cloud && `## 2. Firebase\n\nThe free Spark plan is enough.\n\n${firebase}`,
    protect && `## ${cloud ? 3 : 2}. Protect ${branches.replaceAll("`", "")}\n\n${protect}`,
    deploy && `## 4. Automatic deployment\n\nMerging into \`develop\` publishes a test link that lasts 7 days; merging into \`main\` publishes the live app and database rules.\n\n${deploy}`,
    !cloud && full && `## 3. Publish (optional)\n\nTo use the app on a phone it needs a web address. GitHub Pages provides one; a private repository needs a paid plan, and the page itself is public either way (your data stays in your browser).\n\n\`\`\`bash\nnpm run setup:github -- --pages\n\`\`\`\n\nMerging into \`main\` then publishes it. To do it by hand: under **Settings > Pages**, set the source to **GitHub Actions**, and under **Settings > Secrets and variables > Actions > Variables**, add \`PUBLISH_PAGES\` = \`true\`.`,
    !cloud && !full && "## Publishing\n\nThe app is plain files: any static web host can serve this folder.",
    cloud && !full && "## Publishing again\n\n```bash\nnpx -y firebase-tools@16.0.1 deploy --only firestore:rules,hosting\n```",
    `## On a phone\n\nOpen the app's address and choose **Add to Home Screen** (Safari) or **Install app** (Chrome).${full ? "" : " It needs a connection to open."}`,
    `## Changing your mind later\n\nSetup removed the parts this project did not choose. To add ${level === "full" ? "" : "tooling or "}another app type, make a second project from the template with the choices you want and copy your \`src/app/\` folder${cloud ? " and any changes to `firestore.rules`" : ""} into it.${cloud ? "" : " Your data moves with **Data > Download a backup**, then **Import a backup** in the new app."}`
  ]);
}

// The branch steps, shared by the AI instructions and the guide for people working on their own
function branchSteps({ level }, person) {
  const base = level === "full" ? "develop" : "main";
  return steps([
    `Create a feature branch off \`${base}\` and do the work there until it is done.`,
    person ? "Try the change running on your machine." : "Let the user see the changes running on their machine, then wait for their approval.",
    person ? "Commit and push the feature branch." : "Only after approval, commit and push the feature branch.",
    `Open a pull request into \`${base}\`${person ? "" : ", or give the user the link to open it"}. Merge only once the \`Tests\` check passes.`,
    `After it is merged, update the local \`${base}\` and delete the feature branch, including its copy on origin.`
  ]);
}

// Extra limits for an owner who will not be reading the code
function guardrails({ type, level }) {
  const cloud = type !== "local";
  const bare = level === "bare";
  const rules = [
    "- Talk in plain words. Before a change, say what the person using the app will see and what could go wrong. After it, give numbered steps to try it.",
    `- Ask first, and explain the risk, before changing what is saved, ${cloud ? "`firestore.rules`, sign-in, " : ""}\`src/core/\`${bare ? "" : ", CI, dependencies"} or deleting anything.`,
    "- One change at a time. If a request holds several, say so and do them one by one.",
    bare
      ? "- There are no automated tests here, so open the app in a browser and use what you changed, and what is near it, before saying it works. Suggest a project with tests once the app matters."
      : `- Every change comes with a test. Run \`npm run lint\` and \`npm test\`${cloud ? ", and `npm run test:rules` if the rules changed," : ""} and never weaken, skip or delete a test to make it pass.`,
    "- Look at it in a browser at phone width and desktop width before saying it is done.",
    "- If you could not check something, say so. Never report something as working that was not run.",
    `- Never put passwords or keys in the code, never force push${cloud ? ", and never open up the database rules to get past an error" : ""}.`
  ];
  return `## The owner does not read the code\n\nSo nothing else will catch a mistake. These rules come before speed.\n\n${rules.join("\n")}`;
}

// Every file of the example, so that replacing it leaves nothing behind
const example = (level) => (level === "bare"
  ? "`src/app/features/tasks.js`, with `src/app/rules/tasks.js`,"
  : "`src/app/features/tasks.js`, with `src/app/rules/tasks.js` and `tests/tasks.test.js`,");

// Claude Code reads CLAUDE.md; the other tools read AGENTS.md. One holds the instructions.
export const claudeFile = ({ level }) => (level === "bare" ? "@AGENTS.md\n" : "@AGENTS.md\n\n@DEVELOPMENT.md\n");

export function agents({ type, level, ai }) {
  const full = level === "full";
  const bare = level === "bare";
  const cloud = type !== "local";
  return join([
    "# Instructions for AI agents",
    !bare && "Before changing anything, read [DEVELOPMENT.md](DEVELOPMENT.md): how to design, build, check and release work here.",
    `## Where things go\n\n- A screen is a file in \`src/app/features/\`, listed in \`index.js\` there. It is \`{ id, title, mount(container, context) }\`, and \`context.list("name")\` gives \`watch\`, \`save\` and \`remove\` for a saved list. ${example(level)} is an example to replace.\n- Rules and calculations go in \`src/app/rules/\`, with no page or database code.\n- \`src/core/\` is the frame shared with the template. Build on it rather than changing it, and do not add a framework or build step.${cloud ? "\n- `firestore.rules` decides who can read and write." : ""}`,
    `## Setting up\n\n[SETUP.md](SETUP.md) lists the one-time steps: repository${cloud ? ", Firebase" : ""}${bare ? "" : " and branch protection"}. If they are not done, say so and follow it with the user. Its commits go straight to \`main\`, before the workflow below applies; still ask before each commit, push or publish.`,
    "## Workflow",
    bare
      ? steps([
        "Propose anything with real choices first, and wait.",
        "Let the user see the change running (`python3 -m http.server 8000`), then wait for their approval.",
        "Only after approval, commit and push."
      ])
      : branchSteps({ level }),
    full && "If there is no local `develop`, run `git fetch` and `git switch develop`. If origin has none either, `SETUP.md` is not finished.",
    full && "`main` is the live app. Change it only when the user asks, through a pull request from `develop`. Merging it deploys to production.",
    full && cloud && "GitHub Actions does the deploying, so don't run `firebase deploy` by hand unless the user asks. The test link uses the live accounts and database.",
    ai === "vibe" && guardrails({ type, level }),
    "Never commit real names or other personal information."
  ]);
}

export function development({ type, level, ai }) {
  const cloud = type !== "local";
  const full = level === "full";
  return join([
    "# Development guide",
    `How to do work well here${ai === "none" ? "" : ", for people and coding agents alike"}. [README.md](README.md) explains the layout.`,
    // With AI help the branch steps are in AGENTS.md
    ai === "none" && `## Branches\n\n${branchSteps({ level }, true)}`,
    "## Understand the request\n\n- Read the code the request touches first. Say what the app does today before saying what you will add.\n- A small, clear request: build it.\n- A feature with real choices (a new screen, new saved data): propose it first, with the choices the owner might change, and wait.\n- Stay within what was asked. Offer extras in a sentence instead of building them.",
    `## Build it\n\n- Plain HTML, CSS and JavaScript modules. No build step, no framework, and no new dependency without asking.\n- Rules and calculations go in \`src/app/rules/\`, screens in \`src/app/features/\`. \`src/core/\` is shared with the template; change it only when the frame itself must change.\n- Calculations take today's date and the lists as arguments, so they can be tested without a page.\n- Calendar days are \`YYYY-MM-DD\` strings; moments are ISO timestamps. Add up money in cents.\n- Entries have an \`id\`. Leave out empty fields. Give a new kind of record a new list rather than adding it to one that older code would misread.\n- Messages say what happened and what to do. Nothing relies on color alone. Think about a phone first.${full ? "\n- After adding, renaming or removing a file, run `npm run files` so the offline copy is right." : ""}${type === "invite" ? "\n- Name a list `admin_...` if only admins may change it." : ""}${cloud ? "\n- Narrower access goes in `firestore.rules`, with a test in `security/rules.mjs`." : "\n- Data lives only in the browser. Keep old saved entries readable, since there is no server to fix them."}`,
    `## Check it\n\n- Add tests with the change.\n- \`npm run lint\` and \`npm test\` must both pass${cloud ? ", and `npm run test:rules` if the rules changed" : ""}.\n- Look at the app in a real browser at phone width (375px) and desktop width. Tests do not catch layout problems.\n- When something fails, find the cause before changing things.`,
    `## Hand it over\n\n- Let the owner try it (\`npm start\`, then a hard reload) before committing. If port 8000 is busy, find out what is serving it before trusting the page.${full ? " Some embedded browsers cannot register a service worker, so test offline use in a normal one." : ""}${cloud ? " Once Firebase is set up, `localhost` uses the live data, so say so." : ""}\n- Say what changed, how to try it, what you checked and **what you could not check**.`,
    full && `## Release\n\n1. Pull request into \`develop\`; merge once \`Tests\` passes.\n2. Fast-forward local \`develop\`, then delete the branch here and on origin.\n3. Only when the owner asks: pull request from \`develop\` into \`main\`, merged with a merge commit.${cloud ? " Check changes to `firestore.rules` first: they deploy only from `main`." : ""}\n4. Check the workflow run succeeded and the live app shows the change.`
  ]);
}

export function handover({ type }) {
  const cloud = type !== "local";
  return join([
    "# Handing the app to someone else",
    "Do these in order. Nothing here moves or deletes data.",
    steps([
      type === "invite" && "**Owner role.** Under **Team**, invite the next person, then choose **Make owner**.",
      cloud && "**Firebase project.** In the Firebase console, **Project settings > Users and permissions**, add their Google account as **Owner**. After they accept, they remove you.",
      `**Code.** In the repository's GitHub Settings, choose **Transfer ownership**. Check the branch ruleset${cloud ? ", the `FIREBASE_SERVICE_ACCOUNT` secret and the `FIREBASE_PROJECT` variable are" : " is"} still there.`,
      !cloud && "**Data.** It lives in each person's browser and does not move with the code.",
      "**Check.** The new owner makes a small change through a pull request."
    ])
  ]);
}
