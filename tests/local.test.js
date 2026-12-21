import assert from "node:assert/strict";
import { test } from "node:test";
import { FEATURES } from "../src/app/features/index.js";
import { readBackup } from "../src/core/backup.js";
import { start } from "../src/core/local/start.js";
import { localStore } from "../src/core/local/store.js";
import { newPage } from "./helpers.js";

test("a local app needs no sign-in, and has a tab for its data", () => {
  const app = newPage();
  start({ app: { id: "test", name: "Test" }, features: FEATURES, root: app.root });
  assert.deepEqual(app.tabs(), [...FEATURES.map((feature) => feature.title), "Data"]);
});

test("saved entries are kept, and a backup holds them all", async () => {
  const { window } = newPage();
  const store = localStore("test", window.localStorage);
  await store.save("tasks", "1", { id: "1", title: "Call" });
  window.localStorage.setItem("another-app:tasks", "{}");
  const lists = localStore("test", window.localStorage).all();
  assert.deepEqual(lists, { tasks: [{ id: "1", title: "Call" }] });
  assert.deepEqual(readBackup(JSON.stringify({ lists })), [["tasks", { id: "1", title: "Call" }]]);
});

test("a file that is not a backup is refused", () => {
  for (const text of ["{}", "nonsense", '{"lists":{"tasks":[{}]}}']) assert.throws(() => readBackup(text));
});
