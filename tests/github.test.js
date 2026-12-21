// For the template only: "npm run setup:github" against a stand-in for the GitHub CLI. Setup deletes this file.
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { chmodSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { test } from "node:test";
import { fileURLToPath } from "node:url";

const script = fileURLToPath(new URL("../scripts/github.js", import.meta.url));

// "answers" is what each attempt to add the ruleset does: "ok", or the error GitHub gives
function protect(t, answers, template = { type: "local", level: "checked" }) {
  const folder = mkdtempSync(path.join(tmpdir(), "github-"));
  t.after(() => rmSync(folder, { recursive: true }));
  if (template) writeFileSync(path.join(folder, "package.json"), JSON.stringify({ template }));
  writeFileSync(path.join(folder, "answers.json"), JSON.stringify(answers));
  writeFileSync(path.join(folder, "gh"), `#!/usr/bin/env node
const fs = require("node:fs");
const args = process.argv.slice(2);
if (args[0] === "repo") console.log("someone/app");
else if (args.includes("POST")) {
  fs.writeFileSync("sent.json", fs.readFileSync(0, "utf8"));
  const answers = JSON.parse(fs.readFileSync("answers.json", "utf8"));
  const answer = answers.shift();
  fs.writeFileSync("answers.json", JSON.stringify(answers));
  if (answer !== "ok") { console.error(answer); process.exit(1); }
}
`);
  chmodSync(path.join(folder, "gh"), 0o755);
  const result = spawnSync(process.execPath, [script],
    { cwd: folder, encoding: "utf8", env: { ...process.env, PATH: `${folder}${path.delimiter}${process.env.PATH}` } });
  const sent = () => JSON.parse(readFileSync(path.join(folder, "sent.json"), "utf8")).conditions.ref_name.include;
  return { ...result, sent };
}

const options = { skip: process.platform === "win32" };

test("a server error is tried again", options, (t) => {
  const result = protect(t, ["gh: Server Error (HTTP 502)", "ok"]);
  assert.equal(result.status, 0, result.stderr);
  assert.match(result.stdout, /Protected the branches/);
});

test("a failure says the branches are open, and fails", options, (t) => {
  const result = protect(t, Array(3).fill("gh: Server Error (HTTP 502)"));
  assert.equal(result.status, 1);
  assert.match(result.stderr, /NOT PROTECTED[\s\S]*HTTP 502[\s\S]*again/);
  assert.doesNotMatch(result.stderr, /paid/);
});

test("the plan is blamed only when GitHub says so", options, (t) => {
  const result = protect(t, ["gh: Upgrade to GitHub Pro or make this repository public (HTTP 403)"]);
  assert.equal(result.status, 1);
  assert.match(result.stderr, /paid GitHub plan/);
});

test("a migrated project gets its default branch protected", options, (t) => {
  const result = protect(t, ["ok"], null);
  assert.equal(result.status, 0, result.stderr);
  assert.deepEqual(result.sent(), ["~DEFAULT_BRANCH"]);
});
