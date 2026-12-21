import assert from "node:assert/strict";
import { test } from "node:test";
import { targets } from "../src/app/features/targets.js";
import { today } from "../src/app/features/today.js";
import { DEFAULT_TARGETS, NUTRIENTS, dayOf, fill, foodProblem, progress, readAmounts, recentFoods, targetsFrom, totals } from "../src/app/rules/food.js";
import { createFrame } from "../src/core/frame.js";
import { newPage, tick } from "./helpers.js";

// Lists held in memory
function memoryStore() {
  const lists = new Map();
  const watchers = new Map();
  const entries = (list) => lists.get(list) ?? lists.set(list, new Map()).get(list);
  const change = async (list, edit) => {
    edit(entries(list));
    for (const callback of watchers.get(list) ?? []) callback([...entries(list).values()]);
  };
  return {
    watch(list, callback) {
      watchers.set(list, [...(watchers.get(list) ?? []), callback]);
      callback([...entries(list).values()]);
      return () => {};
    },
    save: (list, id, entry) => change(list, (all) => all.set(id, entry)),
    remove: (list, id) => change(list, (all) => all.delete(id))
  };
}

test("a day is the local calendar day", () => {
  assert.equal(dayOf(new Date(2027, 0, 5, 23, 59)), "2027-01-05");
});

test("a food needs a name and calories, and no negative or unreadable amounts", () => {
  assert.match(foodProblem({ name: "" }), /name/);
  assert.match(foodProblem({ name: "Egg" }), /calories/);
  assert.match(foodProblem({ name: "Egg", ...readAmounts({ calories: "70", fat: "-1" }) }), /Fat/);
  assert.match(foodProblem({ name: "Egg", ...readAmounts({ calories: "seventy" }) }), /Calories/);
  assert.equal(foodProblem({ name: "Egg", ...readAmounts({ calories: "70", protein: "6,3" }) }), "");
});

test("totals include all five, without rounding errors or netting carbs", () => {
  assert.deepEqual(totals([{ calories: 100, carbs: 20, fiber: 0.1 }, { calories: 50, carbs: 5, fiber: 0.2 }]),
    { calories: 150, protein: 0, carbs: 25, fat: 0, fiber: 0.3 });
});

test("progress says what is left, over or reached", () => {
  const [calories, protein] = NUTRIENTS;
  assert.equal(progress(calories, 1500, 2000), "500 kcal left");
  assert.equal(progress(calories, 2100, 2000), "100 kcal over");
  assert.equal(progress(protein, 90, 120), "30 g to go");
  assert.equal(progress(protein, 130, 120), "Target reached");
  assert.equal(progress(protein, 130, undefined), "No target set");
});

test("a bar fills toward the target and stops when full", () => {
  assert.equal(fill(50, 200), 25);
  assert.equal(fill(300, 200), 100);
  assert.equal(fill(50, undefined), 0);
  assert.equal(fill(0, 0), 0);
});

test("recommended targets apply until a person sets their own", () => {
  assert.deepEqual(targetsFrom(), DEFAULT_TARGETS);
  assert.deepEqual(targetsFrom({ id: "daily", protein: 140, fat: 0 }), { ...DEFAULT_TARGETS, protein: 140, fat: 0 });
});

test("recent foods list each name once, newest first", () => {
  const foods = [{ name: "Oats", at: "1", calories: 1 }, { name: "Egg", at: "2" }, { name: "oats", at: "3", calories: 2 }];
  assert.deepEqual(recentFoods(foods).map((food) => [food.name, food.calories]), [["oats", 2], ["Egg", undefined]]);
});

test("a food can be added against a target, repeated and deleted", async () => {
  const app = newPage();
  createFrame(app.root, "Test").mount([today, targets], { user: {}, isAdmin: true, store: memoryStore() });
  app.$("#target-fiber").value = "30";
  await app.submit("#target-form");
  app.$("#food-name").value = "Beans";
  app.$("#food-calories").value = "200";
  app.$("#food-fiber").value = "12";
  await app.submit("#food-form");
  assert.match(app.$("#today-totals").textContent, /12 \/ 30 g18 g to go/);
  app.$("#recent-rows button").click();
  await tick();
  assert.match(app.$("#today-totals").textContent, /24 \/ 30 g/);
  app.$("#food-rows button").click();
  await tick();
  assert.match(app.$("#today-totals").textContent, /12 \/ 30 g/);
});
