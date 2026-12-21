// For the template only: every combination of choices makes a project that starts and passes its own checks.
// Setup deletes this file.
import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { cpSync, existsSync, mkdtempSync, readdirSync, readFileSync, rmSync, symlinkSync } from "node:fs";
import path from "node:path";
import { after, test } from "node:test";
import { fileURLToPath, pathToFileURL } from "node:url";
import { agents, development, setupGuide } from "../scripts/docs.js";
import { AI, LEVELS, RECOMMENDED, setUp, TYPES } from "../scripts/setup.js";
import { newPage, tick } from "./helpers.js";

const template = fileURLToPath(new URL("../", import.meta.url));
// Inside the project, so that copies find its packages
const work = mkdtempSync(path.join(template, ".combinations-"));
after(() => rmSync(work, { recursive: true, force: true }));

const run = (folder, command, ...args) => {
  const env = { ...process.env };
  delete env.NODE_TEST_CONTEXT;
  try {
    execFileSync(command, args, { cwd: folder, env, encoding: "utf8", stdio: "pipe" });
  } catch (error) {
    assert.fail(`${error.stdout}${error.stderr}`);
  }
};

for (const type of TYPES) {
  for (const level of LEVELS) {
    test(`${type}, ${level}`, async () => {
      const folder = path.join(work, `${type}-${level}`);
      // One entry at a time: a folder cannot be copied into itself
      for (const entry of readdirSync(template)) {
        if (/^(node_modules$|\.git$|\.combinations-)/.test(entry)) continue;
        cpSync(path.join(template, entry), path.join(folder, entry), { recursive: true });
      }
      symlinkSync(path.join(template, "node_modules"), path.join(folder, "node_modules"));
      const root = pathToFileURL(`${folder}/`);
      setUp(root, { name: 'Tool "Crib" & Co', type, level, offline: false, color: "#00205b" });
      const has = (file) => existsSync(path.join(folder, file));
      const read = (file) => readFileSync(path.join(folder, file), "utf8");

      assert.equal(has("src/core/cloud"), type !== "local");
      assert.equal(has("firestore.rules"), type !== "local");
      assert.equal(has("package.json"), level !== "bare");
      assert.equal(has("sw.js"), level === "full");
      assert.equal(has("HANDOVER.md"), level === "full");
      assert.equal(has("LICENSE"), false);
      assert.equal(has("standards") || has("scripts/migrate.js") || has("WEB-CHAT.md"), false);
      assert.match(read("index.html"), /<title>Tool "Crib" &amp; Co<\/title>/);
      assert.match(read("SETUP.md"), /## 1\. Your computer/);
      assert.equal(read("SETUP.md").includes("## 2. Firebase"), type !== "local");

      if (type !== "local" && level !== "bare") assert.match(read("security/rules.mjs"), /"\.\.\/firestore\.rules"/);

      // It starts
      const app = newPage();
      globalThis.location = app.window.location;
      await import(pathToFileURL(path.join(folder, "src/main.js")).href);
      await tick();
      assert.ok(app.tabs().includes("Tasks"), app.root.textContent);

      // Its own checks pass
      if (level !== "bare") {
        run(folder, "git", "init", "-q");
        run(folder, "git", "add", "-A");
        run(folder, process.execPath, "--test");
        run(folder, process.execPath, path.join(template, "node_modules/eslint/bin/eslint.js"), ".");
      }
    });
  }
}

// The AI choice changes only the instructions, so they are checked without building each project again
test("instructions match how much AI helps", () => {
  for (const type of TYPES) {
    for (const level of LEVELS) {
      assert.match(agents({ type, level, ai: "vibe" }), /does not read the code/);
      assert.doesNotMatch(agents({ type, level, ai: "assisted" }), /does not read the code/);
      assert.equal(agents({ type, level, ai: "vibe" }).includes("npm test"), level !== "bare");
      assert.equal(setupGuide({ type, level, ai: "none" }).includes("AI assistant"), false);
      assert.match(development({ type, level, ai: "none" }), /## Branches/);
    }
  }
});

test("setup writes AI instructions only when asked for", (t) => {
  for (const level of LEVELS) {
    for (const ai of AI) {
      const folder = path.join(work, `ai-${level}-${ai}`);
      for (const entry of readdirSync(template)) {
        if (/^(node_modules$|\.git$|\.combinations-)/.test(entry)) continue;
        cpSync(path.join(template, entry), path.join(folder, entry), { recursive: true });
      }
      t.diagnostic(`${level}, ${ai}`);
      setUp(pathToFileURL(`${folder}/`), { name: "Try", type: "local", level, ai, color: "#00205b" });
      for (const file of ["AGENTS.md", "CLAUDE.md", "AI-SETUP.md"]) {
        assert.equal(existsSync(path.join(folder, file)), ai !== "none", `${level}, ${ai}, ${file}`);
      }
      // Every file an instruction file brings in is there
      if (ai !== "none") {
        for (const [, name] of readFileSync(path.join(folder, "CLAUDE.md"), "utf8").matchAll(/^@(\S+)$/gm)) {
          assert.ok(existsSync(path.join(folder, name)), `${level}, ${ai}, ${name}`);
        }
      }
    }
  }
});

test("the questions can be answered by piping them in", () => {
  const folder = path.join(work, "piped");
  for (const entry of readdirSync(template)) {
    if (/^(node_modules$|\.git$|\.combinations-)/.test(entry)) continue;
    cpSync(path.join(template, entry), path.join(folder, entry), { recursive: true });
  }
  execFileSync(process.execPath, ["scripts/setup.js"], { cwd: folder, input: "Piped\nlocal\nchecked\nvibe\n#00205b\nyes\n", stdio: "pipe" });
  assert.match(readFileSync(path.join(folder, "AGENTS.md"), "utf8"), /does not read the code/);
});

test("setup refuses choices it does not know", () => {
  assert.throws(() => setUp(new URL("file:///nowhere/"), { name: "x", type: "public", level: "full", color: "#00205b" }), /type/);
});

test("pressing Enter through setup takes the recommended path", () => {
  const folder = path.join(work, "recommended");
  for (const entry of readdirSync(template)) {
    if (/^(node_modules$|\.git$|\.combinations-)/.test(entry)) continue;
    cpSync(path.join(template, entry), path.join(folder, entry), { recursive: true });
  }
  // An empty name first, which is asked again; then Enter for everything, and yes to deleting
  const output = execFileSync("node", ["scripts/setup.js"], { cwd: folder, input: "\nMy App\n\n\n\n\n\nyes\n", encoding: "utf8" });
  assert.match(output, /The name needs letters or numbers/);
  assert.deepEqual(JSON.parse(readFileSync(path.join(folder, "package.json"), "utf8")).template, RECOMMENDED);
  assert.match(readFileSync(path.join(folder, "src/app/config.js"), "utf8"), /offline: true,/);
});
