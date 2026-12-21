// What the app tracks, and the sums. No page or database code here.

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

// Typed text to numbers. Blank fields are left out, and a decimal comma is accepted.
export function readAmounts(typed) {
  const amounts = {};
  for (const { key } of NUTRIENTS) {
    const text = String(typed[key] ?? "").trim().replace(",", ".");
    if (text) amounts[key] = Number(text);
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

// The latest version of each food eaten, by name, for adding again
export function recentFoods(foods, limit = 8) {
  const seen = new Map();
  for (const food of [...foods].sort((a, b) => b.at.localeCompare(a.at))) {
    const name = food.name.toLowerCase();
    if (!seen.has(name)) seen.set(name, food);
  }
  return [...seen.values()].slice(0, limit);
}
