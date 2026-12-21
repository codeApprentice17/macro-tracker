// The daily amounts to aim for.
import { element, button } from "../../core/dom.js";
import { DEFAULT_TARGETS, amountProblem, readAmounts, targetsFrom } from "../rules/food.js";
import { nutrientFields } from "./nutrient-fields.js";

export const targets = {
  id: "targets",
  title: "Targets",
  icon: '<circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="5"/><circle cx="12" cy="12" r="1"/>',
  mount(container, context) {
    const saved = context.list("targets");
    const fields = nutrientFields("target");
    const message = element("p", { id: "target-message", role: "status" });
    const form = element("form", { id: "target-form", className: "stack", noValidate: true },
      ...fields.labels,
      element("button", { type: "submit", className: "primary" }, "Save targets"),
      message);
    // Typing is not overwritten by a change arriving from another device
    let editing = false;
    const fill = (amounts) => {
      for (const [key, input] of Object.entries(fields.inputs)) input.value = amounts[key];
    };
    function save(amounts) {
      editing = false;
      fill(targetsFrom(amounts));
      message.textContent = "Saved.";
      saved.save({ ...amounts, id: "daily" })
        .catch(() => (message.textContent = "Could not save. Check your connection."));
    }
    form.addEventListener("input", () => { editing = true; message.textContent = ""; });
    form.addEventListener("submit", (event) => {
      event.preventDefault();
      const amounts = readAmounts(fields.values());
      message.textContent = amountProblem(amounts);
      if (!message.textContent) save(amounts);
    });
    form.append(button("Use recommended targets", () => save({ ...DEFAULT_TARGETS })));

    container.append(element("h2", {}, "Daily targets"),
      element("p", {}, "These start at general food label values for a 2,000 kcal day (US FDA). "
        + "Your needs may differ, so change any of them. A blank box goes back to the recommended amount."),
      form);
    saved.watch((list) => {
      if (!editing) fill(targetsFrom(list.find((entry) => entry.id === "daily")));
    });
  }
};
