import { demoBackend } from "../src/core/cloud/demo.js";
import { startShell } from "../src/core/cloud/start.js";
import { newPage, tick } from "./helpers.js";

// Starts the app in a fresh page. "changes" replaces parts of the demo backend, which otherwise behaves
// like a real one.
export async function startApp({ access, features, changes = {}, phone }) {
  const page = newPage({ phone });
  const backend = { ...demoBackend(page.window.localStorage), demo: false, ...changes };
  startShell({ app: { name: "Test" }, access, features, backend, root: page.root });
  await tick();
  return { ...page, backend };
}
