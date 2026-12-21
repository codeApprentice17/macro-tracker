// What was eaten today, against the daily targets.
import { element, button } from "../../core/dom.js";
import { NUTRIENTS, dayOf, fill, foodProblem, foodsOn, progress, readAmounts, recentFoods, targetsFrom, totals } from "../rules/food.js";
import { nutrientFields } from "./nutrient-fields.js";

const amounts = (food) => NUTRIENTS.filter(({ key }) => key in food)
  .map(({ key, label, unit }) => (key === "calories" ? `${food[key]} ${unit}` : `${label.toLowerCase()} ${food[key]} ${unit}`))
  .join(", ");

export const today = {
  id: "today",
  title: "Today",
  mount(container, context) {
    const savedFoods = context.list("food");
    const savedTargets = context.list("targets");
    let foods = [];
    let targets = targetsFrom();

    const summary = element("dl", { id: "today-totals", className: "totals" });
    const name = element("input", { id: "food-name", autocomplete: "off" });
    const fields = nutrientFields("food", ({ key }) => key !== "calories");
    const message = element("p", { id: "food-message", role: "status" });
    const form = element("form", { id: "food-form", className: "stack", noValidate: true },
      element("label", {}, "Food", name), ...fields.labels,
      element("button", { type: "submit", className: "primary" }, "Add food"),
      message);
    const rows = element("ul", { id: "food-rows", className: "rows" });
    const recent = element("ul", { id: "recent-rows", className: "rows" });

    // Not awaited: offline, it finishes only once the server has it, but the list updates at once
    function add(food) {
      const now = new Date();
      message.textContent = "";
      savedFoods.save({ ...food, day: dayOf(now), at: now.toISOString() })
        .catch(() => (message.textContent = "Could not save. Check your connection."));
    }

    function draw() {
      const eaten = foodsOn(foods, dayOf(new Date()));
      const sums = totals(eaten);
      summary.replaceChildren(...NUTRIENTS.map((nutrient) => {
        const { key, label, unit } = nutrient;
        const target = targets[key];
        // The bar only repeats the numbers beside it, so screen readers skip it
        const bar = element("span", { className: "bar", ariaHidden: "true" }, element("span"));
        bar.firstChild.style.width = `${fill(sums[key], target)}%`;
        return element("div", { className: key },
          element("dt", {}, label),
          element("dd", {}, element("strong", {}, `${sums[key]}${target === undefined ? "" : ` / ${target}`} ${unit}`)),
          element("dd", {}, progress(nutrient, sums[key], target)),
          element("dd", {}, bar));
      }));
      rows.replaceChildren(...(eaten.length ? eaten.map((food) => element("li", {},
        element("span", {}, element("strong", {}, food.name), element("small", {}, amounts(food))),
        button("Delete", () => confirm(`Delete ${food.name}?`) && savedFoods.remove(food.id), `Delete ${food.name}`)))
        : [element("li", {}, "Nothing added yet today.")]));
      recent.replaceChildren(...recentFoods(foods, 5).map((food) => element("li", {},
        element("span", {}, element("strong", {}, food.name), element("small", {}, amounts(food))),
        button("Add", () => {
          const copy = { ...food };
          delete copy.id;
          add(copy);
        }, `Add ${food.name} again`))));
      again.hidden = foods.length === 0;
    }

    form.addEventListener("submit", (event) => {
      event.preventDefault();
      const food = { name: name.value.trim(), ...readAmounts(fields.values()) };
      message.textContent = foodProblem(food);
      if (message.textContent) return;
      add(food);
      form.reset();
    });

    const again = element("section", {}, element("h3", {}, "Add again"), recent);
    // Repeating a food comes before typing one, so that it takes little scrolling on a phone
    container.append(element("h2", {}, "Today"), summary, again,
      element("h3", {}, "Add food"), form,
      element("h3", {}, "Eaten today"), rows);

    savedFoods.watch((list) => { foods = list; draw(); });
    savedTargets.watch((list) => { targets = targetsFrom(list.find((entry) => entry.id === "daily")); draw(); });

    // An app left open overnight starts the new day when it is looked at again
    const page = document;
    page.addEventListener("visibilitychange", draw);
    return () => page.removeEventListener("visibilitychange", draw);
  }
};
