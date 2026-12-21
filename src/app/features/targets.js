// The daily amounts to aim for.
import { element } from "../../core/dom.js";
import { amountProblem, readAmounts } from "../rules/food.js";
import { nutrientFields } from "./nutrient-fields.js";

export const targets = {
  id: "targets",
  title: "Targets",
  mount(container, context) {
    const saved = context.list("targets");
    const fields = nutrientFields("target", () => true);
    const message = element("p", { id: "target-message", role: "status" });
    const form = element("form", { id: "target-form", className: "stack", noValidate: true },
      ...fields.labels,
      element("button", { type: "submit", className: "primary" }, "Save targets"),
      message);
    // Typing is not overwritten by a change arriving from another device
    let editing = false;
    form.addEventListener("input", () => { editing = true; message.textContent = ""; });
    form.addEventListener("submit", (event) => {
      event.preventDefault();
      const amounts = readAmounts(fields.values());
      message.textContent = amountProblem(amounts);
      if (message.textContent) return;
      editing = false;
      message.textContent = "Saved.";
      saved.save({ ...amounts, id: "daily" })
        .catch(() => (message.textContent = "Could not save. Check your connection."));
    });

    container.append(element("h2", {}, "Daily targets"), form);
    saved.watch((list) => {
      if (editing) return;
      const daily = list.find((entry) => entry.id === "daily") ?? {};
      for (const [key, input] of Object.entries(fields.inputs)) input.value = daily[key] ?? "";
    });
  }
};
