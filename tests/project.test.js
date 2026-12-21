// Checks that keep the project's parts in step with each other
import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { existsSync, readFileSync } from "node:fs";
import { test } from "node:test";

const root = new URL("../", import.meta.url);
const read = (file) => readFileSync(new URL(file, root), "utf8");
const has = (file) => existsSync(new URL(file, root));

test('the offline copy lists every file (run "npm run files" if not)', { skip: !has("sw.js") }, async () => {
  const { appFiles, withFiles } = await import("../scripts/files.js");
  assert.equal(read("sw.js"), withFiles(read("sw.js"), appFiles(root)));
});

test("the security rules are for the access model in the config", { skip: !has("firestore.rules") }, async () => {
  const { APP } = await import("../src/app/config.js");
  assert.ok(read("firestore.rules").includes(`// Access: ${APP.access}.`));
});

test("every icon named is there", () => {
  const named = [...JSON.parse(read("manifest.webmanifest")).icons.map((icon) => icon.src),
    ...[...read("index.html").matchAll(/href="([^"]+\.png)"/g)].map((match) => match[1])];
  assert.deepEqual(named.filter((file) => !has(file)), []);
});

test("demo mode provides everything Firebase does", { skip: !has("src/core/cloud") }, () => {
  const names = (file) => new Set([...read(file).matchAll(/^ {4}(?:async )?(\w+)[:(]/gm)].map((match) => match[1]));
  const demo = names("src/core/cloud/demo.js");
  assert.ok(demo.has("watch"));
  assert.deepEqual([...names("src/core/cloud/firebase.js")].filter((name) => !demo.has(name)), []);
});

test("no spreadsheet, CSV or .env file is committed", () => {
  const tracked = execFileSync("git", ["ls-files", "-z"], { encoding: "utf8" }).split("\0");
  assert.deepEqual(tracked.filter((file) => /\.(xlsx?|xlsm|csv|tsv|ods|numbers)$|(^|\/)\.env/i.test(file)), []);
});
