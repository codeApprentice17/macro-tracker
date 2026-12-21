// Prepares an existing project for an AI agent to bring up to these standards: "npm run migrate".
// It writes MIGRATE.md and some reference files into that project, and changes nothing else there.
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import path from "node:path";
import { createInterface } from "node:readline";
import { parseArgs, styleText } from "node:util";
import { fileURLToPath, pathToFileURL } from "node:url";
import { agents, claudeFile, development, handover } from "./docs.js";

const TEMPLATE = fileURLToPath(new URL("../", import.meta.url));

// In the order they are carried out
export const LAYERS = ["workflow", "checks", "delivery", "data-safety", "structure"];
export const COMPLIANCE = ["skip", "report", "adopt", "conform"];

// Keeps the blocks marked for this level. A block starts with <!-- level level --> and ends with <!-- end -->.
export const pick = (text, level) => text
  .replace(/<!-- ((?:report|adopt|conform)(?: (?:report|adopt|conform))*) -->\n([\s\S]*?)<!-- end -->\n?/g,
    (block, levels, body) => (levels.split(" ").includes(level) ? body : ""))
  .replace(/\n{3,}/g, "\n\n")
  .trim();

const source = (file) => readFileSync(path.join(TEMPLATE, file), "utf8");

export function guide(choices) {
  const chosen = LAYERS.filter((layer) => choices[layer] !== "skip");
  if (!chosen.length) throw new Error("Choose at least one layer.");
  const table = chosen.map((layer) => `| ${layer} | \`${choices[layer]}\` |`).join("\n");
  return `${[
    "# Migration",
    "Instructions for an AI agent bringing this project up to a set of standards. Follow them in order. The owner chose:",
    `| Layer | Compliance |\n|-------|------------|\n${table}`,
    "`report`: list the gaps and change nothing. `adopt`: add what is missing, keeping the project's conventions. `conform`: also change existing conventions to match, once the owner approves the list.",
    source("standards/rules.md").trim(),
    ...chosen.map((layer) => pick(source(`standards/${layer}.md`), choices[layer])),
    "## Finishing\n\nSummarize what changed, what was only reported and what is left. Once the owner agrees, delete `MIGRATE.md` and `migration-reference/`."
  ].join("\n\n")}\n`;
}

// The template's files each layer refers to, and the documents written for this kind of app
export function references(choices) {
  const { type, ai } = choices;
  const about = { type, ai, level: choices.delivery === "skip" ? "checked" : "full" };
  const files = {
    workflow: { "AGENTS.md": agents(about), "CLAUDE.md": claudeFile(about), "DEVELOPMENT.md": development(about), "AI-SETUP.md": source("AI-SETUP.md") },
    checks: [".github/workflows/ci.yml", "eslint.config.js", "scripts/github.js"],
    delivery: { ".github/workflows/ci.yml": source(".github/workflows/ci.yml"), "HANDOVER.md": handover(about) },
    "data-safety": type === "local" ? ["src/core/backup.js"] : ["rules/open.rules", "rules/invite.rules", "security/rules.mjs", "firebase.json"],
    structure: ["src/core/frame.js", "src/app/features/tasks.js", "src/app/rules/tasks.js"]
  };
  return Object.assign({}, ...LAYERS.filter((layer) => choices[layer] !== "skip").map((layer) =>
    Array.isArray(files[layer]) ? Object.fromEntries(files[layer].map((file) => [file, source(file)])) : files[layer]));
}

export function writeMigration(target, choices) {
  for (const layer of LAYERS) {
    if (!COMPLIANCE.includes(choices[layer])) throw new Error(`${layer} is one of: ${COMPLIANCE.join(", ")}.`);
  }
  if (!["local", "open", "invite"].includes(choices.type)) throw new Error("The type is one of: local, open, invite.");
  if (!["assisted", "vibe"].includes(choices.ai)) throw new Error("The AI choice is one of: assisted, vibe.");
  if (!existsSync(target)) throw new Error(`There is no folder ${target}.`);
  if (path.resolve(target) === path.resolve(TEMPLATE)) throw new Error("Choose the project to migrate, not the template.");
  for (const name of ["MIGRATE.md", "migration-reference"]) {
    if (existsSync(path.join(target, name))) throw new Error(`${name} is already there. Finish or delete it first.`);
  }
  const text = guide(choices);
  // ".txt" keeps the project's test runner and linter from picking these up
  for (const [file, content] of Object.entries(references(choices))) {
    const to = path.join(target, "migration-reference", `${file}.txt`);
    mkdirSync(path.dirname(to), { recursive: true });
    writeFileSync(to, content);
  }
  writeFileSync(path.join(target, "MIGRATE.md"), text);
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const { values } = parseArgs({
    options: Object.fromEntries(["to", "type", "ai", ...LAYERS].map((key) => [key, { type: "string" }]))
  });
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
  const target = await ask("to", "Folder of the project to migrate", "");
  console.log("\nClosest kind of app:\n  local   data stays in the browser\n  open    anyone can create an account\n  invite  a team, by invitation");
  const choices = { type: await ask("type", "Type", "local") };
  choices.ai = await ask("ai", "AI help: assisted (you read what it does) or vibe (stricter)", "assisted");
  console.log("\nFor each layer: skip, report (list gaps), adopt (add what is missing) or conform (match the template).");
  for (const layer of LAYERS) choices[layer] = await ask(layer, layer, "report");
  prompt.close();
  try {
    writeMigration(path.resolve(target || "."), choices);
    console.log('\nWrote MIGRATE.md. Open that project with your AI agent and say: "Follow MIGRATE.md."');
  } catch (error) {
    console.error(error.message);
    process.exit(1);
  }
}
