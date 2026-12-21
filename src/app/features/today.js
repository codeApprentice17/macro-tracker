// What was eaten today, against the daily targets.
import { element, button } from "../../core/dom.js";
import { NUTRIENTS, dayOf, eatenFood, fill, foodProblem, foodsOn, matchingFoods, nutritionSearchUrl, perServing, progress, readAmounts, readNumber,
  recentFoods, servingName, servingsProblem, targetsFrom, totals } from "../rules/food.js";
import { cleanBarcode, sameBarcode } from "../rules/food-database.js";
import { barcodeScanner } from "./barcode-scanner.js";
import { nutrientFields } from "./nutrient-fields.js";
import { lookUpProduct, sourceNote } from "./product-lookup.js";

const amounts = (food) => NUTRIENTS.filter(({ key }) => key in food)
  .map(({ key, label, unit }) => (key === "calories" ? `${food[key]} ${unit}` : `${label.toLowerCase()} ${food[key]} ${unit}`))
  .join(", ");

export const today = {
  id: "today",
  title: "Today",
  icon: '<path d="M4 6h16v14H4zM4 10h16M8 3v5M16 3v5"/>',
  mount(container, context) {
    const savedFoods = context.list("food");
    const savedTargets = context.list("targets");
    // Changes made on the My foods screen
    const savedEdits = context.list("saved_foods");
    let foods = [];
    let edits = [];
    let targets = targetsFrom();

    const summary = element("dl", { id: "today-totals", className: "totals" });
    const name = element("input", { id: "food-name", autocomplete: "off" });
    const fields = nutrientFields("food", ({ key }) => key !== "calories", " per serving");
    const known = () => [...foods, ...edits];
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
    // For a food that has to be typed in: offered while the value boxes are open
    const searchLink = element("a", { target: "_blank", rel: "noopener noreferrer" }, "Search the web for nutrition facts");
    const search = element("p", { id: "food-search", hidden: true }, searchLink);
    function offerSearch() {
      search.hidden = values.hidden || !name.value.trim();
      searchLink.href = nutritionSearchUrl(name.value);
    }
    function showValues() {
      chosen.hidden = true;
      values.hidden = false;
      offerSearch();
    }
    // The barcode of the food in the form, and a count so that a slow answer to an old scan is dropped
    let code = "";
    let lookups = 0;
    const scanner = barcodeScanner({ found: (text) => lookUp(cleanBarcode(text)) });
    const source = sourceNote();
    source.id = "food-source";
    const form = element("form", { id: "food-form", className: "stack", noValidate: true },
      scanner.node,
      element("label", {}, "Food", name), suggestions, chosen, source, search, values,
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
      code = food.code ?? "";
      source.hidden = true;
      chosenValues.textContent = `Per ${servingName(food)}: ${amounts(per)}`;
      chosen.hidden = false;
      values.hidden = true;
      offerSearch();
      servings.focus();
      servings.select();
    }

    // A barcode scanned before uses the values saved then, with any edits made to them
    async function lookUp(scanned) {
      const mine = ++lookups;
      if (!scanned) return (message.textContent = "A barcode has 8 to 14 digits.");
      const had = recentFoods(known()).find((food) => sameBarcode(food.code, scanned));
      if (had) return choose(had);
      clearForm();
      message.textContent = "Looking up the barcode…";
      let product;
      try {
        product = await lookUpProduct(scanned);
      } catch {
        if (mine === lookups) message.textContent = "Open Food Facts did not answer. Try again, or enter the food yourself.";
        return;
      }
      if (mine !== lookups) return;
      if (!product) {
        code = scanned;
        message.textContent = "Product not found. Enter it from the label, and the next scan will remember it.";
        return;
      }
      choose({ ...product, code: scanned });
      source.hidden = false;
      // Missing amounts would otherwise count as zero without being noticed
      const missing = NUTRIENTS.filter(({ key }) => !(key in product.per));
      if (missing.length) {
        showValues();
        message.textContent = `No ${missing.map(({ label }) => label.toLowerCase()).join(" or ")} listed. Fill in from the label.`;
      }
    }

    function clearForm() {
      form.reset();
      code = "";
      chosenName = "";
      source.hidden = true;
      suggestions.replaceChildren();
      showValues();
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
      // Clearing the name starts a different food
      if (!name.value) {
        code = "";
        source.hidden = true;
      }
      offerSearch();
      suggestions.replaceChildren(...matchingFoods(known(), name.value).map((food) => element("li", {},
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
      lookups += 1;
      scanner.stop();
      add(eatenFood(name.value.trim(), per, eaten, size.value.trim(), code));
      clearForm();
    });

    container.append(element("h2", {}, "Today"), summary,
      element("h3", {}, "Add food"), form,
      element("h3", {}, "Eaten today"), rows);

    savedFoods.watch((list) => { foods = list; draw(); });
    savedEdits.watch((list) => { edits = list; });
    savedTargets.watch((list) => { targets = targetsFrom(list.find((entry) => entry.id === "daily")); draw(); });

    // An app left open overnight starts the new day when it is looked at again
    const page = document;
    page.addEventListener("visibilitychange", draw);
    return () => {
      scanner.stop();
      page.removeEventListener("visibilitychange", draw);
    };
  }
};
