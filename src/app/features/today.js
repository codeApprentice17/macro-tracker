// What was eaten today, against the daily targets.
import { element, button } from "../../core/dom.js";
import { NUTRIENTS, dayOf, eatenFood, fill, foodProblem, foodsOn, matchingFoods, perServing, progress, readAmounts, readNumber,
  servingName, servingsProblem, targetsFrom, totals } from "../rules/food.js";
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
    const fields = nutrientFields("food", ({ key }) => key !== "calories", " per serving");
    const suggestions = element("ul", { id: "food-suggestions", className: "rows suggestions", ariaLabel: "Foods you have eaten" });
    const size = element("input", { id: "food-serving", autocomplete: "off", placeholder: "Such as 40 g or 1 cup" });
    const servings = element("input", { id: "food-servings", inputMode: "decimal", autocomplete: "off", defaultValue: "1" });
    const message = element("p", { id: "food-message", role: "status" });
    // A food eaten before shows its values on one line; the boxes open for a new food or to edit
    const values = element("div", { id: "food-values", className: "fields" },
      element("label", {}, "Serving size, optional", size), ...fields.labels);
    const chosenValues = element("span");
    const chosen = element("p", { id: "food-chosen", hidden: true }, chosenValues,
      button("Edit values", () => { showValues(); size.focus(); }));
    let chosenName = "";
    function showValues() {
      chosen.hidden = true;
      values.hidden = false;
    }
    const form = element("form", { id: "food-form", className: "stack", noValidate: true },
      element("label", {}, "Food", name), suggestions, chosen, values,
      element("label", {}, "Servings eaten", servings),
      element("button", { type: "submit", className: "primary" }, "Add food"),
      message);
    const rows = element("ul", { id: "food-rows", className: "rows" });

    // Not awaited: offline, it finishes only once the server has it, but the list updates at once
    function add(food) {
      const now = new Date();
      message.textContent = "";
      savedFoods.save({ ...food, day: dayOf(now), at: now.toISOString() })
        .catch(() => (message.textContent = "Could not save. Check your connection."));
    }

    // A food eaten before fills the form, ready for how much of it this time
    function choose(food) {
      suggestions.replaceChildren();
      name.value = food.name;
      const per = perServing(food);
      for (const [key, input] of Object.entries(fields.inputs)) input.value = per[key] ?? "";
      size.value = food.serving ?? "";
      servings.value = "1";
      message.textContent = "";
      chosenName = food.name;
      chosenValues.textContent = `Per ${servingName(food)}: ${amounts(per)}`;
      chosen.hidden = false;
      values.hidden = true;
      servings.focus();
      servings.select();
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
        element("span", {}, element("strong", {}, food.name),
          element("small", {}, `${food.servings ?? 1} × ${servingName(food)}: ${amounts(food)}`)),
        button("Delete", () => confirm(`Delete ${food.name}?`) && savedFoods.remove(food.id), `Delete ${food.name}`)))
        : [element("li", {}, "Nothing added yet today.")]));
    }

    name.addEventListener("input", () => {
      // A different name is a different food, so its values need to be seen
      if (name.value !== chosenName) showValues();
      suggestions.replaceChildren(...matchingFoods(foods, name.value).map((food) => element("li", {},
        button(`${food.name}, per ${servingName(food)}`, () => choose(food)))));
    });

    form.addEventListener("submit", (event) => {
      event.preventDefault();
      const per = readAmounts(fields.values());
      const eaten = readNumber(servings.value);
      message.textContent = foodProblem({ name: name.value.trim(), ...per }) || servingsProblem(eaten);
      if (message.textContent) {
        if (foodProblem({ name: name.value.trim(), ...per })) showValues();
        return;
      }
      add(eatenFood(name.value.trim(), per, eaten, size.value.trim()));
      form.reset();
      suggestions.replaceChildren();
      showValues();
    });

    container.append(element("h2", {}, "Today"), summary,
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
