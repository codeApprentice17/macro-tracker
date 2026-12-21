// Turns the template into your project: "npm run setup". It deletes what you did not choose, so run it once.
import { execFileSync } from "node:child_process";
import { existsSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { createInterface } from "node:readline";
import { parseArgs, styleText } from "node:util";
import { pathToFileURL } from "node:url";
import { agents, claudeFile, development, handover, readme, setupGuide } from "./docs.js";
import { appFiles, withFiles } from "./files.js";

export const TYPES = ["local", "open", "invite"];
export const LEVELS = ["bare", "checked", "full"];
// How much AI helps. It changes only the instruction files.
export const AI = ["none", "assisted", "vibe"];
// The way the template's authors work, offered to anyone who is not sure. Offline use depends on the type.
export const RECOMMENDED = { type: "open", level: "full", ai: "assisted" };

export const slug = (name) => name.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");

const main = ({ cloud, access, offline }) => `import { APP } from "./app/config.js";
import { FEATURES } from "./app/features/index.js";
import { start } from "./core/${cloud ? "cloud" : "local"}/start.js";
${cloud ? `import { access } from "./core/cloud/${access}.js";\n` : ""}
const root = document.getElementById("root");
document.title = APP.name;
document.documentElement.style.setProperty("--accent", APP.color);
${offline ? `
// Offline support
if ("serviceWorker" in navigator) {
  navigator.serviceWorker.register("sw.js").catch((error) => console.warn("Offline support is unavailable:", error));
}
` : ""}
${cloud ? "await start({ app: APP, features: FEATURES, access, root });" : "start({ app: APP, features: FEATURES, root });"}
`;

// The workflow for the choices made: the template's own is the fullest
function workflow(template, type, level) {
  let tests = template.slice(0, template.indexOf("  # A temporary test link"));
  if (type === "local") {
    tests = tests.replace(/ {6}- uses: actions\/setup-java[\s\S]*?java-version: 25\n/, "").replace("      - run: npm run test:rules\n", "");
  }
  if (level === "checked") {
    return tests
      .replace(/^# Tests every[\s\S]*?\nname: CI/, "# Lints and tests every pull request and every change to main\nname: CI")
      .replace("branches: [develop, main]", "branches: [main]")
      .replace(/env:\n[\s\S]*?(?=# A newer)/, "")
      .replace("A deploy is never cut off half way.", "").trimEnd() + "\n";
  }
  if (type !== "local") return template;
  return `${tests.replace(/env:\n[\s\S]*?(?=# A newer)/, "").replace(/^# Tests every[\s\S]*?\nname: CI/,
    "# Tests every pull request. After a merge to main, publishes to GitHub Pages if PUBLISH_PAGES is true.\nname: CI")}  publish:
    name: Publish to GitHub Pages
    needs: test
    if: github.event_name == 'push' && github.ref == 'refs/heads/main' && vars.PUBLISH_PAGES == 'true'
    runs-on: ubuntu-latest
    timeout-minutes: 10
    permissions:
      contents: read
      pages: write
      id-token: write
    steps:
      - uses: actions/checkout@v7
      - name: Collect the app's files
        run: mkdir site && cp -r index.html styles.css manifest.webmanifest sw.js src icons site/
      - uses: actions/upload-pages-artifact@v4
        with:
          path: site
      - uses: actions/deploy-pages@v4
`;
}

export function setUp(root, { name, type, level, ai = "assisted", offline = true, color }) {
  if (!slug(name)) throw new Error("The name needs letters or numbers.");
  if (!TYPES.includes(type)) throw new Error(`The type is one of: ${TYPES.join(", ")}.`);
  if (!LEVELS.includes(level)) throw new Error(`The level is one of: ${LEVELS.join(", ")}.`);
  if (!AI.includes(ai)) throw new Error(`The AI choice is one of: ${AI.join(", ")}.`);
  if (!/^#[0-9a-f]{6}$/i.test(color)) throw new Error("The color looks like #1c5cab.");
  const at = (file) => new URL(file, root);
  const read = (file) => readFileSync(at(file), "utf8");
  const write = (file, text) => writeFileSync(at(file), text);
  const edit = (file, change) => write(file, change(read(file)));
  const json = (file, change) => edit(file, (text) => {
    const data = JSON.parse(text);
    change(data);
    return `${JSON.stringify(data, null, 2)}\n`;
  });
  const remove = (...files) => files.forEach((file) => rmSync(at(file), { recursive: true, force: true }));
  const cloud = type !== "local";
  const choices = { name, type, level, ai };
  // The template's own instructions are replaced by the project's, or removed for someone working alone
  const instruct = () => {
    if (ai === "none") return remove("AGENTS.md", "CLAUDE.md", "AI-SETUP.md");
    write("AGENTS.md", agents(choices));
    write("CLAUDE.md", claudeFile(choices));
  };

  edit("src/app/config.js", (text) => text
    .replace(/ {2}id: .*,/, () => `  id: "${slug(name)}",`)
    .replace(/ {2}name: .*,/, () => `  name: ${JSON.stringify(name)},`)
    .replace(/ {2}access: .*,/, `  access: "${type}",`)
    .replace(/ {2}offline: .*,/, `  offline: ${cloud && Boolean(offline)},`)
    .replace(/ {2}color: .*/, `  color: "${color}"`));
  const html = name.replace(/&/g, "&amp;").replace(/</g, "&lt;");
  edit("index.html", (text) => text
    .replace(/<title>.*<\/title>/, () => `<title>${html}</title>`)
    .replace(/(name="theme-color" content=")[^"]*/, `$1${color}`));
  json("manifest.webmanifest", (data) => Object.assign(data, { name, short_name: name, theme_color: color }));
  write("src/main.js", main({ cloud, access: type, offline: level === "full" }));

  if (cloud) {
    write("firestore.rules", read(`rules/${type}.rules`));
    remove("src/core/local", "tests/local.test.js", ...(type === "open"
      ? ["src/core/cloud/invite.js", "src/core/cloud/team.js", "tests/invite.test.js", "tests/roles.test.js"]
      : ["src/core/cloud/open.js", "src/core/cloud/household.js", "tests/open.test.js"]));
    // Only the rule tests for the access chosen
    edit("security/rules.mjs", (text) => {
      const open = text.indexOf('describe("open"');
      const invite = text.indexOf('describe("invite"');
      const kept = type === "open"
        ? text.slice(0, invite).trimEnd().replace("deleteDoc, ", "").replace(", writeBatch", "") + "\n"
        : text.slice(0, open) + text.slice(invite);
      // A project has one rules file, so the tests read that
      return kept.replace("const rulesFile = (access) => new URL(`../rules/${access}.rules`, import.meta.url);",
        'const rulesFile = () => new URL("../firestore.rules", import.meta.url);');
    });
  } else {
    remove("src/core/cloud", "firestore.rules", "firebase.json", ".firebaserc", "security",
      "tests/cloud-helpers.js", "tests/open.test.js", "tests/invite.test.js", "tests/roles.test.js");
    edit("sw.js", (text) => text.replace(/const LIBRARIES = .*;/, "const LIBRARIES = [];"));
  }
  if (!cloud) edit("eslint.config.js", (text) => text.replace(', "security/**/*.mjs"', ""));
  // The license is the template's; the owner of a new project chooses their own
  remove("LICENSE", "rules", "standards", "WEB-CHAT.md", "tests/template.test.js", "tests/migrate.test.js", "tests/github.test.js", "scripts/setup.js", "scripts/migrate.js", "scripts/docs.js");

  write("README.md", readme(choices));
  write("SETUP.md", setupGuide(choices));

  if (level === "bare") {
    remove(".github", "tests", "security", "scripts", "package.json", "package-lock.json", "eslint.config.js",
      "sw.js", "DEVELOPMENT.md", "HANDOVER.md");
    instruct();
    return;
  }

  json("package.json", (data) => {
    data.name = slug(name);
    data.template = { type, level, ai };
    delete data.scripts.setup;
    delete data.scripts.migrate;
    if (!cloud) {
      delete data.scripts["test:rules"];
      delete data.devDependencies["@firebase/rules-unit-testing"];
      delete data.devDependencies.firebase;
    }
    if (level !== "full") delete data.scripts.files;
  });
  edit(".github/workflows/ci.yml", (text) => workflow(text, type, level));
  instruct();
  write("DEVELOPMENT.md", development(choices));
  if (level === "full") {
    write("HANDOVER.md", handover(choices));
    edit("sw.js", (text) => text.replace(/const APP = ".*";/, `const APP = "${slug(name)}";`));
    edit("sw.js", (text) => withFiles(text, appFiles(at("./"))));
  } else {
    remove("sw.js", "scripts/files.js", "HANDOVER.md");
  }
}

// Setup deletes files, so it only runs where everything can be brought back
function uncommitted() {
  if (!existsSync(".git")) return false;
  return Boolean(execFileSync("git", ["status", "--porcelain", "--untracked-files=no"], { encoding: "utf8" }).trim());
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const { values } = parseArgs({
    options: { ...Object.fromEntries(["name", "type", "level", "ai", "offline", "color"].map((key) => [key, { type: "string" }])), yes: { type: "boolean" } }
  });
  if (uncommitted()) {
    console.error("Commit or undo your changes first: setup deletes files.");
    process.exit(1);
  }
  const prompt = createInterface({ input: process.stdin, output: process.stdout });
  // Reads line by line, so that answers can also be piped in
  const lines = prompt[Symbol.asyncIterator]();
  const ask = async (key, question, fallback) => {
    if (values[key] !== undefined) return values[key];
    // Readline is told the question too: it redraws its own prompt when the terminal is resized
    const text = `${question}${fallback ? styleText("dim", ` (${fallback})`) : ""}: `;
    prompt.setPrompt(text);
    process.stdout.write(text);
    return (await lines.next()).value?.trim() || fallback;
  };
  console.log("Not sure what to pick? Press Enter to take the recommended answer, shown in brackets.\n");
  let name = (await ask("name", "App name")) ?? "";
  // Asked again here, so a missing name does not fail after all the other questions
  while (!slug(name) && values.name === undefined) {
    console.log("The name needs letters or numbers.");
    const line = await lines.next();
    if (line.done) process.exit(1);
    name = line.value.trim();
  }
  console.log("\nWho will use it?\n  open    people sign in and keep their own data on all their devices, and can share it, as a family or roommates would (Firebase)\n  invite  a club or workplace team, with roles, by invitation only (Firebase)\n  local   no sign-in or syncing: data stays in one browser, and there is nothing else to set up");
  const type = await ask("type", "Type", RECOMMENDED.type);
  console.log("\nScaffolding:\n  bare     the app only\n  checked  adds lint, tests, CI and a protected main\n  full     adds develop, deployment, offline use and handover notes (recommended)");
  const level = await ask("level", "Level", RECOMMENDED.level);
  console.log("\nHow will you write it?\n  none      on your own\n  assisted  with AI, and you read what it does and approve it (recommended)\n  vibe      AI writes it, with stricter limits since you will not read the code");
  const ai = await ask("ai", "AI help", RECOMMENDED.ai);
  if (ai === "vibe" && level === "bare") console.log("Note: bare has no tests to catch the AI's mistakes. Consider checked or full.");
  const offline = type === "open" || type === "invite"
    ? /^y/i.test(await ask("offline", "Keep data on the device for offline use? yes/no (no for shared computers)", type === "open" ? "yes" : "no"))
    : false;
  const color = await ask("color", "Main color", "#1c5cab");
  const sure = values.yes || /^y/i.test(await ask("sure", "Setup deletes the parts you did not choose. Continue? yes/no", "no"));
  prompt.close();
  if (!sure) process.exit(1);
  setUp(pathToFileURL(`${process.cwd()}/`), { name, type, level, ai, offline, color });
  console.log("\nDone. Follow SETUP.md for the rest.");
}
