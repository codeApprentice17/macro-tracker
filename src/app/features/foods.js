// The foods a person has added before, to correct or to update from a barcode.
import { element, button } from "../../core/dom.js";
import { NUTRIENTS, foodProblem, myFoods, perServing, readAmounts, servingName } from "../rules/food.js";
import { cleanBarcode, sameBarcode } from "../rules/food-database.js";
import { barcodeScanner } from "./barcode-scanner.js";
import { nutrientFields } from "./nutrient-fields.js";
import { lookUpProduct, sourceNote } from "./product-lookup.js";

const amounts = (food) => NUTRIENTS.filter(({ key }) => key in food)
  .map(({ key, label, unit }) => (key === "calories" ? `${food[key]} ${unit}` : `${label.toLowerCase()} ${food[key]} ${unit}`))
  .join(", ");

export const foods = {
  id: "foods",
  title: "My foods",
  icon: '<path d="M6 3v6a2 2 0 0 0 4 0V3M8 11v10M17 21v-7h-2V9c0-3 1-5 3-6v18"/>',
  mount(container, context) {
    const logged = context.list("food");
    const saved = context.list("saved_foods");
    let entries = [];
    let edits = [];
    const mine = () => myFoods([...entries, ...edits]);

    const search = element("input", { id: "foods-search", type: "search", autocomplete: "off" });
    const rows = element("ul", { id: "foods-rows", className: "rows" });
    const list = element("div", {}, element("label", { className: "stack" }, "Find a food", search), rows);
    const notice = element("p", { id: "foods-notice", role: "status" });

    const name = element("input", { id: "edit-name", autocomplete: "off" });
    const size = element("input", { id: "edit-serving", autocomplete: "off" });
    const fields = nutrientFields("edit", ({ key }) => key !== "calories", " per serving");
    const barcodeText = element("p", { id: "edit-barcode" });
    const source = sourceNote();
    const message = element("p", { id: "edit-message", role: "status" });
    const scanner = barcodeScanner({ prefix: "edit-barcode-scan", label: "Update by scanning barcode",
      found: (text) => update(cleanBarcode(text)) });
    const into = element("select", { id: "edit-merge-into" });
    const merging = element("div", { id: "edit-merge", className: "fields" },
      element("h3", {}, "Same as another food?"),
      element("label", {}, "Keep this one instead", into),
      button("Merge into it", () => merge()));
    const form = element("form", { id: "edit-form", className: "stack", noValidate: true, hidden: true },
      element("h3", {}, "Edit food"), scanner.node, barcodeText, source,
      element("label", {}, "Food", name),
      element("label", {}, "Serving size, optional", size), ...fields.labels,
      element("button", { type: "submit", className: "primary" }, "Save food"),
      button("Cancel", () => close()),
      message, merging);

    // The food being edited, the barcode it will have, and a count so that a slow answer is dropped
    let editing;
    let choices = [];
    let code = "";
    let lookups = 0;

    const fill = (food) => {
      name.value = food.name;
      size.value = food.serving ?? "";
      const per = perServing(food);
      for (const [key, input] of Object.entries(fields.inputs)) input.value = per[key] ?? "";
    };
    const showCode = () => (barcodeText.textContent = code ? `Barcode: ${code}` : "No barcode yet.");

    function open(one) {
      editing = one;
      code = one.food.code ?? "";
      fill(one.food);
      showCode();
      source.hidden = true;
      message.textContent = notice.textContent = "";
      const others = mine().filter(({ food }) => food.name !== one.food.name || food.code !== one.food.code)
        .sort((a, b) => a.food.name.localeCompare(b.food.name));
      into.replaceChildren(element("option", { value: "" }, "Choose a food"),
        ...others.map(({ food }, index) => element("option", { value: String(index) },
          `${food.name}, ${perServing(food).calories} kcal per ${servingName(food)}`)));
      choices = others;
      merging.hidden = !others.length;
      list.hidden = true;
      form.hidden = false;
      name.focus();
    }

    function close() {
      lookups += 1;
      scanner.stop();
      editing = undefined;
      form.hidden = true;
      list.hidden = false;
    }

    const otherWith = (scanned) => mine().find((one) =>
      !one.codes.some((had) => editing.codes.some((own) => sameBarcode(had, own)))
      && !one.names.has(editing.food.name.toLowerCase()) && one.codes.some((had) => sameBarcode(had, scanned)));

    // Fills the boxes from the scanned product. Nothing changes until "Save food".
    async function update(scanned) {
      const asked = ++lookups;
      if (!scanned) return (message.textContent = "A barcode has 8 to 14 digits.");
      const other = otherWith(scanned);
      if (other) return (message.textContent = `That barcode already belongs to ${other.food.name}.`);
      message.textContent = "Looking up the barcode…";
      let product;
      try {
        product = await lookUpProduct(scanned);
      } catch {
        if (asked === lookups) message.textContent = "Open Food Facts did not answer. Try again.";
        return;
      }
      if (asked !== lookups) return;
      code = scanned;
      showCode();
      if (!product) return (message.textContent = "Product not found. Save to keep the barcode with your values.");
      // Amounts the database lacks keep what was there
      fill({ name: product.name, serving: product.serving, per: { ...readAmounts(fields.values()), ...product.per } });
      source.hidden = false;
      const missing = NUTRIENTS.filter(({ key }) => !(key in product.per));
      message.textContent = missing.length
        ? `Check ${missing.map(({ label }) => label.toLowerCase()).join(" and ")}: the database lists none.`
        : "Filled in. Check it, then save.";
    }

    // One record for a food's name, values and past names, newer than everything it covers
    function keep(one, food, names, codes) {
      saved.save({
        ...(one.saved && { id: one.saved }),
        ...food,
        at: new Date().toISOString(),
        aliases: [...new Set(names)],
        codes: [...new Set(codes)]
      }).catch(() => (notice.textContent = "Could not save. Check your connection."));
      notice.textContent = `Saved ${food.name}.`;
      close();
      draw();
    }

    // The chosen food keeps its name and values, and takes over this one's earlier names and barcodes
    function merge() {
      const target = choices[Number(into.value || -1)];
      if (!target) return (message.textContent = "Choose the food to keep.");
      const { name: kept, serving, code: targetCode } = target.food;
      if (!confirm(`Merge ${editing.food.name} into ${kept}? ${kept} keeps its values. This cannot be undone.`)) return;
      const merged = targetCode ?? editing.food.code;
      keep(target, {
        name: kept,
        ...(serving && { serving }),
        ...(merged && { code: merged }),
        per: perServing(target.food)
      }, [...target.names, ...editing.names], [...target.codes, ...editing.codes]);
    }

    form.addEventListener("submit", (event) => {
      event.preventDefault();
      const per = readAmounts(fields.values());
      const food = name.value.trim();
      message.textContent = foodProblem({ name: food, ...per });
      if (message.textContent) return;
      const serving = size.value.trim();
      // What it was called and coded before goes along, so earlier entries stay part of this food
      keep(editing, { name: food, ...(serving && { serving }), ...(code && { code }), per },
        editing.names, editing.codes);
    });

    function draw() {
      const text = search.value.trim().toLowerCase();
      const shown = mine().filter(({ food }) => food.name.toLowerCase().includes(text))
        .sort((a, b) => a.food.name.localeCompare(b.food.name));
      rows.replaceChildren(...(shown.length ? shown.map((one) => element("li", {},
        element("span", {}, element("strong", {}, one.food.name),
          element("small", {}, `Per ${servingName(one.food)}: ${amounts(perServing(one.food))}`)),
        button("Edit", () => open(one), `Edit ${one.food.name}`)))
        : [element("li", {}, text ? "No food with that name." : "Foods you add on Today appear here.")]));
    }
    search.addEventListener("input", draw);

    container.append(element("h2", {}, "My foods"),
      element("p", {}, "Changes apply from now on. Days already logged stay as they were."), notice, list, form);
    logged.watch((all) => { entries = all; draw(); });
    saved.watch((all) => { edits = all; draw(); });
    return () => scanner.stop();
  }
};
