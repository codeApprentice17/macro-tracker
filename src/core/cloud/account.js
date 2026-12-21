// The Account screen: display name, password and sign-out
import { element, button } from "../dom.js";
import { explain } from "./errors.js";

export function accountPanel(backend, user, signOut, ...more) {
  const name = element("input", { id: "profile-name", autocomplete: "name", maxLength: 80, value: user.name });
  const current = element("input", { id: "password-current", type: "password", autocomplete: "current-password" });
  const next = element("input", { id: "password-new", type: "password", autocomplete: "new-password" });
  const nameMessage = element("p", { id: "profile-message", role: "status" });
  const passwordMessage = element("p", { id: "password-message", role: "status" });

  const form = (id, message, submitText, work, ...fields) => {
    const node = element("form", { id, className: "stack" }, ...fields, element("button", { type: "submit" }, submitText), message);
    node.addEventListener("submit", async (event) => {
      event.preventDefault();
      message.textContent = "";
      try {
        message.textContent = await work(node);
      } catch (error) {
        message.textContent = explain("That did not work.", error);
      }
    });
    return node;
  };

  return element("div", { id: "account" },
    element("h2", {}, "Account"),
    element("p", {}, `Signed in as ${user.email}`),
    form("profile-form", nameMessage, "Save name", async () => {
      await backend.updateName(name.value.trim());
      return "Saved.";
    }, element("label", {}, "Display name", name)),
    form("password-form", passwordMessage, "Change password", async (node) => {
      if (!current.value || !next.value) return "Enter your current password and a new one.";
      await backend.changePassword(current.value, next.value);
      node.reset();
      return "Password changed.";
    }, element("label", {}, "Current password", current), element("label", {}, "New password", next)),
    ...more,
    button("Sign out", signOut));
}
