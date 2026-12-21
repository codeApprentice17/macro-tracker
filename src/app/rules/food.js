// What the app tracks, and the sums. No page or database code here.

import { sameBarcode } from "./food-database.js";

// "goal" marks the ones to reach; the others are amounts to stay within. Carbs are total carbs: nothing
// is taken off for fiber or sugar.
export const NUTRIENTS = [
  { key: "calories", label: "Calories", unit: "kcal" },
  { key: "protein", label: "Protein", unit: "g", goal: true },
  { key: "carbs", label: "Total carbs", unit: "g" },
  { key: "fat", label: "Fat", unit: "g" },
  { key: "fiber", label: "Fiber", unit: "g", goal: true }
];

// Where everyone starts: the US FDA's Daily Values, the general figures on food labels, for a
// 2,000 kcal day. They are not worked out for any one person.
export const DEFAULT_TARGETS = { calories: 2000, protein: 50, carbs: 275, fat: 78, fiber: 28 };

// A person's own amounts, with the recommended one wherever they have not set one
export const targetsFrom = (saved) =>
  Object.fromEntries(NUTRIENTS.map(({ key }) => [key, saved?.[key] ?? DEFAULT_TARGETS[key]]));

// The calendar day where the person is, as YYYY-MM-DD
export const dayOf = (date) =>
  [date.getFullYear(), date.getMonth() + 1, date.getDate()].map((part) => String(part).padStart(2, "0")).join("-");

// A typed number, with a decimal comma accepted
export const readNumber = (typed) => Number(String(typed ?? "").trim().replace(",", ".") || NaN);

export const servingsProblem = (servings) =>
  (Number.isFinite(servings) && servings > 0 ? "" : "Servings eaten: enter a number above 0.");

// What one serving holds. Foods logged before servings existed were one serving.
export const perServing = (food) => food.per ??
  Object.fromEntries(NUTRIENTS.filter(({ key }) => key in food).map(({ key }) => [key, food[key]]));

// "serving (40 g)", or just "serving" where the size was not given
export const servingName = (food, word = "serving") => (food.serving ? `${word} (${food.serving})` : word);

// A logged food keeps what was eaten under each nutrient, so totals (and older copies of the app) read it
// as before, with what one serving holds beside it
export const eatenFood = (name, per, servings, serving, code) => ({
  name,
  // The barcode, if it was scanned, so the next scan finds these values again
  ...(code && { code }),
  // How much one serving is, in the person's words, such as "40 g". Left out when blank.
  ...(serving && { serving }),
  ...Object.fromEntries(Object.entries(per).map(([key, amount]) => [key, Math.round(amount * servings * 10) / 10])),
  per,
  servings
});

// Typed text to numbers. Blank fields are left out, and a decimal comma is accepted.
export function readAmounts(typed) {
  const amounts = {};
  for (const { key } of NUTRIENTS) {
    if (String(typed[key] ?? "").trim()) amounts[key] = readNumber(typed[key]);
  }
  return amounts;
}

export function amountProblem(amounts) {
  const bad = NUTRIENTS.find(({ key }) => key in amounts && !(Number.isFinite(amounts[key]) && amounts[key] >= 0));
  return bad ? `${bad.label}: enter a number, 0 or more.` : "";
}

export function foodProblem(food) {
  if (!food.name) return "Enter the food's name.";
  return amountProblem(food) || ("calories" in food ? "" : "Enter the calories.");
}

// Newest first
export const foodsOn = (foods, day) => foods.filter((food) => food.day === day).sort((a, b) => b.at.localeCompare(a.at));

// Added in tenths, so that 0.1 and 0.2 make 0.3
export const totals = (foods) => Object.fromEntries(NUTRIENTS.map(({ key }) =>
  [key, foods.reduce((sum, food) => sum + Math.round((food[key] ?? 0) * 10), 0) / 10]));

// How much of the bar to fill, from 0 to 100. Nothing to show without a target.
export const fill = (total, target) => (target === undefined ? 0 : Math.min(100, target ? (total / target) * 100 : total ? 100 : 0));

export function progress({ unit, goal }, total, target) {
  if (target === undefined) return "No target set";
  const left = (Math.round(target * 10) - Math.round(total * 10)) / 10;
  if (goal) return left > 0 ? `${left} ${unit} to go` : "Target reached";
  return left >= 0 ? `${left} ${unit} left` : `${-left} ${unit} over`;
}

// Foods eaten before whose name holds what has been typed, those starting with it first
export function matchingFoods(foods, typed, limit = 5) {
  const text = typed.trim().toLowerCase();
  if (!text) return [];
  const starts = (food) => (food.name.toLowerCase().startsWith(text) ? 0 : 1);
  return recentFoods(foods).filter((food) => food.name.toLowerCase().includes(text))
    .sort((a, b) => starts(a) - starts(b)).slice(0, limit);
}

// Each food a person has, newest first, from what was eaten and what was edited. A barcode says which food
// it is, whatever it was called; without one, the name does. An edit also lists the names and barcodes the
// food had before ("aliases" and "codes"), so that earlier entries still belong to it.
export function myFoods(entries) {
  const kept = [];
  for (const entry of [...entries].sort((a, b) => b.at.localeCompare(a.at))) {
    const names = [entry.name, ...(entry.aliases ?? [])].map((name) => name.toLowerCase());
    const codes = [entry.code, ...(entry.codes ?? [])].filter(Boolean);
    let match = kept.find((other) => codes.some((code) => other.codes.some((had) => sameBarcode(had, code)))
      || (names.some((name) => other.names.has(name)) && !(codes.length && other.codes.length)));
    if (!match) kept.push((match = { food: { ...entry }, names: new Set(), codes: [], saved: undefined }));
    for (const name of names) match.names.add(name);
    match.codes.push(...codes);
    if (entry.code) match.food.code ??= entry.code;
    // Only an edit has no day. Editing again changes the same record.
    if (!entry.day && entry.id) match.saved ??= entry.id;
  }
  return kept;
}

export const recentFoods = (entries) => myFoods(entries).map(({ food }) => food);

// Where to read up on a food that has to be typed in, such as a restaurant's sandwich
export const nutritionSearchUrl = (name) => `https://www.google.com/search?q=${encodeURIComponent(`${name.trim()} nutrition facts`)}`;
