// For the template only; setup deletes this file
import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { existsSync, mkdtempSync, readdirSync, readFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { test } from "node:test";
import { fileURLToPath } from "node:url";
import { COMPLIANCE, guide, LAYERS, pick, writeMigration } from "../scripts/migrate.js";

const all = (level) => ({ type: "open", ai: "assisted", ...Object.fromEntries(LAYERS.map((layer) => [layer, level])) });
const standard = (layer) => readFileSync(new URL(`../standards/${layer}.md`, import.meta.url), "utf8");

function folder(t) {
  const made = mkdtempSync(path.join(tmpdir(), "migrate-"));
  t.after(() => rmSync(made, { recursive: true }));
  return made;
}

test("only the blocks for the chosen level are kept", () => {
  const text = "always\n<!-- report -->\nA\n<!-- end -->\n<!-- adopt conform -->\nB\n<!-- end -->\n";
  assert.equal(pick(text, "report"), "always\nA");
  assert.equal(pick(text, "conform"), "always\nB");
});

test("every layer has something for each level, and no stray markers", () => {
  for (const layer of LAYERS) {
    const texts = COMPLIANCE.slice(1).map((level) => pick(standard(layer), level));
    assert.equal(new Set(texts).size, texts.length, layer);
    for (const text of texts) assert.doesNotMatch(text, /<!--/, layer);
    assert.match(texts[0], /Change nothing/, layer);
    assert.doesNotMatch(texts[0], /Done when/, layer);
    assert.match(texts[1], /Done when/, layer);
  }
});

test("the guide holds only what was chosen, and always the safety rules", () => {
  const text = guide({ ...all("skip"), checks: "report" });
  assert.match(text, /## Rules that always apply/);
  assert.match(text, /## Checks/);
  assert.doesNotMatch(text, /## (Workflow|Delivery|Data safety|Structure)|Protect the main branch/);
  assert.throws(() => guide(all("skip")), /at least one/);
});

test("every combination of layers and levels writes a guide with just those layers", () => {
  const headings = ["Workflow", "Checks", "Delivery", "Data safety", "Structure"];
  for (let number = 1; number < COMPLIANCE.length ** LAYERS.length; number += 1) {
    const levels = LAYERS.map((layer, at) => COMPLIANCE[Math.floor(number / COMPLIANCE.length ** at) % COMPLIANCE.length]);
    const text = guide({ type: "local", ai: "assisted", ...Object.fromEntries(LAYERS.map((layer, at) => [layer, levels[at]])) });
    assert.deepEqual(headings.filter((heading) => text.includes(`\n## ${heading}\n`)), headings.filter((heading, at) => levels[at] !== "skip"));
    assert.doesNotMatch(text, /<!--|\n\n\n/);
  }
});

test("the project gets the guide and reference files, and keeps its own", (t) => {
  const target = folder(t);
  writeMigration(target, all("adopt"));
  const files = readdirSync(path.join(target, "migration-reference"), { recursive: true, withFileTypes: true })
    .filter((entry) => entry.isFile()).map((entry) => entry.name);
  assert.ok(files.includes("AGENTS.md.txt") && files.includes("open.rules.txt"));
  assert.ok(files.every((name) => name.endsWith(".txt")), files.join());
  assert.throws(() => writeMigration(target, all("adopt")), /already there/);
});

test("nothing is written for a choice it does not know, or into the template", (t) => {
  const target = folder(t);
  assert.throws(() => writeMigration(target, { ...all("adopt"), checks: "strict" }), /checks is one of/);
  assert.equal(existsSync(path.join(target, "MIGRATE.md")), false);
  assert.throws(() => writeMigration(fileURLToPath(new URL("../", import.meta.url)), all("adopt")), /not the template/);
});

test("the questions can be answered by piping them in", (t) => {
  const target = folder(t);
  execFileSync(process.execPath, [fileURLToPath(new URL("../scripts/migrate.js", import.meta.url))],
    { input: `${target}\nlocal\nvibe\nadopt\nskip\nskip\nskip\nskip\n`, stdio: "pipe" });
  assert.match(readFileSync(path.join(target, "migration-reference/AGENTS.md.txt"), "utf8"), /does not read the code/);
});
