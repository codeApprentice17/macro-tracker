import assert from "node:assert/strict";
import { test } from "node:test";
import { foods } from "../src/app/features/foods.js";
import { targets } from "../src/app/features/targets.js";
import { today } from "../src/app/features/today.js";
import { DEFAULT_TARGETS, NUTRIENTS, dayOf, eatenFood, fill, foodProblem, matchingFoods, perServing, progress, readAmounts, recentFoods,
  servingName, servingsProblem, targetsFrom, totals } from "../src/app/rules/food.js";
import { cleanBarcode, productFood, sameBarcode } from "../src/app/rules/food-database.js";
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

test("servings multiply what one serving holds", () => {
  const food = eatenFood("Oats", { calories: 150, protein: 5.5 }, 1.5);
  assert.deepEqual([food.calories, food.protein, food.servings], [225, 8.3, 1.5]);
  assert.deepEqual(perServing(food), { calories: 150, protein: 5.5 });
  assert.deepEqual(perServing({ name: "Egg", calories: 70, day: "x" }), { calories: 70 });
  assert.match(servingsProblem(0), /above 0/);
  assert.match(servingsProblem(NaN), /above 0/);
});

test("a serving says how much it is, when given", () => {
  assert.equal(servingName(eatenFood("Oats", { calories: 150 }, 1, "40 g")), "serving (40 g)");
  assert.equal(servingName(eatenFood("Oats", { calories: 150 }, 1, "")), "serving");
});

test("suggestions match part of a name, those starting with it first", () => {
  const foods = [{ name: "Rice pudding", at: "1" }, { name: "Brown rice", at: "2" }, { name: "Egg", at: "3" }];
  assert.deepEqual(matchingFoods(foods, " RIC").map((food) => food.name), ["Rice pudding", "Brown rice"]);
  assert.deepEqual(matchingFoods(foods, ""), []);
});

test("choosing a suggestion fills in what one serving holds", async () => {
  const app = newPage();
  createFrame(app.root, "Test").mount([today], { user: {}, isAdmin: true, store: memoryStore() });
  app.$("#food-name").value = "Oats";
  app.$("#food-serving").value = "40 g";
  app.$("#food-calories").value = "150";
  app.$("#food-servings").value = "2";
  await app.submit("#food-form");
  app.$("#food-name").value = "oa";
  app.$("#food-name").dispatchEvent(new app.window.Event("input"));
  app.$("#food-suggestions button").click();
  assert.deepEqual(["name", "serving", "servings", "calories"].map((id) => app.$(`#food-${id}`).value),
    ["Oats", "40 g", "1", "150"]);
  assert.equal(app.$("#food-suggestions").textContent, "");
  assert.equal(app.$("#food-values").hidden, true);
  assert.match(app.$("#food-chosen").textContent, /Per serving \(40 g\): 150 kcal/);
  app.$("#food-chosen button").click();
  assert.equal(app.$("#food-values").hidden, false);
  app.$("#food-calories").value = "160";
  await app.submit("#food-form");
  assert.match(app.$("#today-totals").textContent, /460 \/ 2000 kcal/);
});

const BAR = { product_name: "Clif Bar", brands: "Clif", serving_size: "68 g", serving_quantity: 68,
  nutriments: { "energy-kcal_100g": 382.35, proteins_100g: 16.18, carbohydrates_100g: 58.82, fat_100g: 10.29 } };

test("a product record is given per serving, or per 100 g", () => {
  assert.deepEqual(productFood(BAR), { name: "Clif Bar", serving: "68 g", per: { calories: 260, protein: 11, carbs: 40, fat: 7 } });
  assert.deepEqual(productFood({ product_name: "Oats", brands: "Acme,Other", nutriments: { "energy-kcal_100g": 380 } }),
    { name: "Acme Oats", serving: "100 g", per: { calories: 380 } });
  assert.equal(productFood(undefined), null);
  assert.equal(cleanBarcode(" 7 22252 16081 2"), "722252160812");
  assert.equal(cleanBarcode("12ab"), "");
  assert.ok(sameBarcode("0722252160812", "722252160812"));
});

test("a barcode fills the form, and the next time uses the saved values", async () => {
  const app = newPage();
  const real = globalThis.fetch;
  let asked = 0;
  globalThis.fetch = async () => ({ ok: true, json: async () => ((asked += 1), { product: BAR }) });
  const lookUp = async () => {
    app.$("#barcode-number").value = "722252160812";
    [...app.window.document.querySelectorAll("button")].find((b) => b.textContent === "Look up").click();
    await tick();
  };
  try {
    createFrame(app.root, "Test").mount([today], { user: {}, isAdmin: true, store: memoryStore() });
    await lookUp();
    assert.equal(app.$("#food-calories").value, "260");
    assert.match(app.$("#food-message").textContent, /No fiber listed/);
    app.$("#food-fiber").value = "5";
    await app.submit("#food-form");
    await lookUp();
    assert.equal(app.$("#food-fiber").value, "5");
    assert.equal(app.$("#food-values").hidden, true);
    assert.equal(asked, 1);
  } finally {
    globalThis.fetch = real;
  }
});

test("the camera asks for a sharp picture, and the first barcode seen is used", async () => {
  const app = newPage();
  const real = globalThis.fetch;
  globalThis.fetch = async () => ({ ok: true, json: async () => ({ product: BAR }) });
  let asked;
  let stopped = 0;
  app.window.BarcodeDetectionAPI = { BarcodeDetector: class { detect = async () => [{ rawValue: "722252160812" }]; } };
  Object.defineProperty(app.window.navigator, "mediaDevices", { value: {
    getUserMedia: async ({ video }) => ((asked = video), { getTracks: () => [{ stop: () => (stopped += 1) }] })
  } });
  app.window.HTMLMediaElement.prototype.play = async () => {};
  try {
    createFrame(app.root, "Test").mount([today], { user: {}, isAdmin: true, store: memoryStore() });
    app.$("section").hidden = false;
    // The test page counts as out of sight unless told otherwise
    Object.defineProperty(app.window.document, "hidden", { value: false });
    Object.defineProperty(app.$("video"), "readyState", { value: 4 });
    [...app.window.document.querySelectorAll("button")].find((b) => b.textContent === "Scan barcode").click();
    await tick();
    await tick();
    assert.deepEqual([asked.facingMode, asked.width.ideal, asked.height.ideal], ["environment", 1920, 1080]);
    assert.equal(app.$("#food-name").value, "Clif Bar");
    assert.equal(stopped, 1);
  } finally {
    globalThis.fetch = real;
  }
});

test("one barcode is one food, and an edit keeps earlier names with it", () => {
  const eaten = [
    { name: "Clif Bar", at: "1", day: "d", code: "0722252160812", calories: 1 },
    { name: "My bar", at: "2", day: "d", code: "722252160812", calories: 2 },
    { name: "Toast", at: "1", day: "d", calories: 3 }
  ];
  assert.deepEqual(recentFoods(eaten).map((food) => food.name), ["My bar", "Toast"]);
  const edit = { id: "e", name: "Rye toast", at: "3", per: { calories: 80 }, aliases: ["toast"] };
  assert.deepEqual(recentFoods([...eaten, edit]).map((food) => food.name), ["Rye toast", "My bar"]);
});

test("a saved food can be edited and updated from a barcode, leaving logged days alone", async () => {
  const app = newPage();
  const real = globalThis.fetch;
  globalThis.fetch = async () => ({ ok: true, json: async () => ({ product: BAR }) });
  const store = memoryStore();
  const press = async (text) => {
    [...app.window.document.querySelectorAll("button")].find((b) => b.textContent === text).click();
    await tick();
  };
  try {
    createFrame(app.root, "Test").mount([today, foods], { user: {}, isAdmin: true, store });
    app.$("#food-name").value = "bar";
    app.$("#food-calories").value = "100";
    app.$("#food-fiber").value = "3";
    await app.submit("#food-form");

    await press("Edit");
    app.$("#edit-barcode-scan-number").value = "722252160812";
    [...app.$("#edit-form").querySelectorAll("button")].find((b) => b.textContent === "Look up").click();
    await tick();
    assert.equal(app.$("#edit-calories").value, "260");
    assert.equal(app.$("#edit-fiber").value, "3");
    await app.submit("#edit-form");

    assert.match(app.$("#foods-rows").textContent, /Clif Bar.*260 kcal/);
    assert.equal(app.$("#foods-rows").querySelectorAll("li").length, 1);
    assert.match(app.$("#today-totals").textContent, /100 \/ 2000 kcal/);
    app.$("#food-name").value = "clif";
    app.$("#food-name").dispatchEvent(new app.window.Event("input"));
    app.$("#food-suggestions button").click();
    assert.equal(app.$("#food-calories").value, "260");
  } finally {
    globalThis.fetch = real;
  }
});

test("two foods can be merged into the one to keep", async () => {
  const app = newPage();
  createFrame(app.root, "Test").mount([today, foods], { user: {}, isAdmin: true, store: memoryStore() });
  for (const [name, calories] of [["PB", "90"], ["Peanut Butter", "190"]]) {
    app.$("#food-name").value = name;
    app.$("#food-calories").value = calories;
    await app.submit("#food-form");
  }
  app.$('[aria-label="Edit PB"]').click();
  app.$("#edit-merge-into").value = "0";
  app.$("#edit-merge button").click();
  await tick();
  assert.equal(app.$("#foods-rows").querySelectorAll("li").length, 1);
  assert.match(app.$("#foods-rows").textContent, /Peanut Butter.*190 kcal/);
  assert.match(app.$("#today-totals").textContent, /280 \/ 2000 kcal/);
});

test("recent foods list each name once, newest first", () => {
  const foods = [{ name: "Oats", at: "1", calories: 1 }, { name: "Egg", at: "2" }, { name: "oats", at: "3", calories: 2 }];
  assert.deepEqual(recentFoods(foods).map((food) => [food.name, food.calories]), [["oats", 2], ["Egg", undefined]]);
});

test("a food can be added against a target, eaten again by servings and deleted", async () => {
  const app = newPage();
  createFrame(app.root, "Test").mount([today, targets], { user: {}, isAdmin: true, store: memoryStore() });
  app.$("#target-fiber").value = "30";
  await app.submit("#target-form");
  app.$("#food-name").value = "Beans";
  app.$("#food-calories").value = "200";
  app.$("#food-fiber").value = "12";
  await app.submit("#food-form");
  assert.match(app.$("#today-totals").textContent, /12 \/ 30 g18 g to go/);
  app.$("#food-name").value = "bea";
  app.$("#food-name").dispatchEvent(new app.window.Event("input"));
  app.$("#food-suggestions button").click();
  assert.equal(app.$("#food-calories").value, "200");
  app.$("#food-servings").value = "1,5";
  await app.submit("#food-form");
  assert.match(app.$("#today-totals").textContent, /30 \/ 30 g/);
  assert.equal(app.$("#food-servings").value, "1");
  app.$("#food-rows button").click();
  await tick();
  assert.match(app.$("#today-totals").textContent, /12 \/ 30 g/);
});

test("a food being typed in offers a web search for its nutrition facts", () => {
  const app = newPage();
  createFrame(app.root, "Test").mount([today], { user: {}, isAdmin: true, store: memoryStore() });
  const search = app.$("#food-search");
  assert.equal(search.hidden, true);
  app.$("#food-name").value = "Chick-fil-A sandwich";
  app.$("#food-name").dispatchEvent(new app.window.Event("input"));
  assert.equal(search.hidden, false);
  assert.equal(search.querySelector("a").href, "https://www.google.com/search?q=Chick-fil-A%20sandwich%20nutrition%20facts");
});

test("each tab in the bottom bar has an icon above its name", () => {
  const app = newPage();
  createFrame(app.root, "Test").mount([today, foods, targets], { user: {}, isAdmin: true, store: memoryStore() });
  const tabs = [...app.root.querySelectorAll(".tab-bar button")];
  assert.deepEqual(tabs.map((tab) => [tab.textContent, !!tab.querySelector("svg[aria-hidden] > *")]),
    [["Today", true], ["My foods", true], ["Targets", true]]);
});
