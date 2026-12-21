// Lists the app's files in sw.js, so that it opens offline. Run "npm run files" after adding one.
import { readdirSync, readFileSync, writeFileSync } from "node:fs";
import { pathToFileURL } from "node:url";

export function appFiles(root) {
  const inside = (folder) => readdirSync(new URL(folder, root), { recursive: true, withFileTypes: true })
    .filter((entry) => entry.isFile() && !entry.name.startsWith("."))
    .map((entry) => pathToFileURL(`${entry.parentPath}/${entry.name}`).href.slice(root.href.length));
  return ["./", "index.html", "styles.css", "manifest.webmanifest", ...inside("src/").sort(), ...inside("icons/").sort()];
}

export const withFiles = (worker, files) =>
  worker.replace(/const FILES = \[[\s\S]*?\];/, `const FILES = [\n${files.map((file) => `  ${JSON.stringify(file)}`).join(",\n")}\n];`);

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const root = new URL("../", import.meta.url);
  const worker = new URL("sw.js", root);
  writeFileSync(worker, withFiles(readFileSync(worker, "utf8"), appFiles(root)));
}
