// The example feature and its rules. Replace with tests of your own.
import assert from "node:assert/strict";
import { test } from "node:test";
import { tasks } from "../src/app/features/tasks.js";
import { sortTasks, taskProblem } from "../src/app/rules/tasks.js";
import { createFrame } from "../src/core/frame.js";
import { newPage, tick } from "./helpers.js";

// A list held in memory
function memoryStore() {
  const entries = new Map();
  let tell = () => {};
  const change = async (edit) => {
    edit();
    tell([...entries.values()]);
  };
  return {
    watch(list, callback) {
      tell = callback;
      callback([]);
      return () => {};
    },
    save: (list, id, entry) => change(() => entries.set(id, entry)),
    remove: (list, id) => change(() => entries.delete(id))
  };
}

test("a task needs a title", () => {
  assert.match(taskProblem({ title: "" }), /Enter/);
  assert.equal(taskProblem({ title: "Call" }), "");
});

test("tasks are sorted soonest first, undated last", () => {
  const list = [{ title: "c" }, { title: "b", due: "2027-02-01" }, { title: "a", due: "2027-03-01" }];
  assert.deepEqual(sortTasks(list).map((task) => task.title), ["b", "a", "c"]);
});

test("a task can be added, then removed when done", async () => {
  const app = newPage();
  createFrame(app.root, "Test").mount([tasks], { user: {}, isAdmin: true, store: memoryStore() });
  app.$("#task-title").value = "Order labels";
  await app.submit("#task-form");
  assert.match(app.$("#task-rows").textContent, /Order labels/);
  app.$("#task-rows button").click();
  await tick();
  assert.equal(app.$("#task-rows").textContent, "");
});
