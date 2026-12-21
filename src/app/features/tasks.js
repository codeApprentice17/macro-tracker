// An example screen. Copy it for your first feature, then delete it and rules/tasks.js.
//
// A feature is { id, title, mount(container, context), phone?, adminOnly? }.
// context.list(name) gives { watch(callback), save(entry), remove(id) } for a saved list.
// context.user is { id, name, email } and context.isAdmin says whether admin controls apply.
import { element, button } from "../../core/dom.js";
import { sortTasks, taskProblem } from "../rules/tasks.js";

export const tasks = {
  id: "tasks",
  title: "Tasks",
  mount(container, context) {
    const saved = context.list("tasks");
    const title = element("input", { id: "task-title", autocomplete: "off" });
    const due = element("input", { id: "task-due", type: "date" });
    const message = element("p", { id: "task-message", role: "status" });
    const rows = element("ul", { id: "task-rows", className: "rows" });
    const form = element("form", { id: "task-form", className: "stack", noValidate: true },
      element("label", {}, "Task", title),
      element("label", {}, "Due (optional)", due),
      element("button", { type: "submit", className: "primary" }, "Add task"),
      message);

    form.addEventListener("submit", (event) => {
      event.preventDefault();
      const task = { title: title.value.trim(), ...(due.value && { due: due.value }) };
      message.textContent = taskProblem(task);
      if (message.textContent) return;
      // Not awaited: offline, it finishes only once the server has it, but the list updates at once
      saved.save(task).catch(() => (message.textContent = "Could not save. Check your connection."));
      form.reset();
    });

    container.append(element("h2", {}, "Tasks"), form, rows);
    saved.watch((list) => {
      rows.replaceChildren(...sortTasks(list).map((task) => element("li", {},
        element("span", {}, task.due ? `${task.title}, due ${task.due}` : task.title),
        button("Done", () => saved.remove(task.id), `Done: ${task.title}`))));
    });
  }
};
