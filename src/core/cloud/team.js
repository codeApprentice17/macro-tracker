// For invite-only apps: the owner's screen for inviting people and setting roles
import { element, button } from "../dom.js";
import { explain } from "./errors.js";
import { findByEmail, inviteProblem, roleOf } from "./roles.js";

const ROLES = { owner: "Owner", admin: "Admin", staff: "Staff", removed: "Removed" };

export function teamPanel(backend, me, onHandedOver) {
  let team = [];
  const message = element("p", { id: "team-message", role: "status" });
  const rows = element("ul", { id: "team-rows", className: "rows" });
  const name = element("input", { id: "invite-name", autocomplete: "off" });
  const email = element("input", { id: "invite-email", type: "email", autocomplete: "off" });
  const form = element("form", { id: "invite-form", className: "stack", noValidate: true },
    element("h3", {}, "Invite someone"), element("label", {}, "Name", name), element("label", {}, "Email", email),
    element("button", { type: "submit", className: "primary" }, "Send invite"));

  async function act(done, work) {
    message.textContent = "Saving…";
    try {
      await work();
      message.textContent = done;
      return true;
    } catch (error) {
      message.textContent = explain("That did not work.", error);
      return false;
    }
  }

  function actions(person) {
    const who = person.name || person.email || person.id;
    const role = roleOf(person);
    if (person.id === me) return [];
    if (role === "removed") return [button("Restore", () => act(`${who} can sign in again.`, () => backend.setRole(person.id, "staff")))];
    const other = role === "admin" ? "staff" : "admin";
    return [
      button("Send password email", () => act(`Sent to ${person.email}.`, () => backend.resetPassword(person.email))),
      button(`Make ${other}`, () => {
        if (confirm(`Change ${who} to ${ROLES[other]}?`)) act("Saved.", () => backend.setRole(person.id, other));
      }),
      button("Make owner", async () => {
        if (!confirm(`Make ${who} the owner? You will become an admin, and only they can undo it.`)) return;
        if (await act("Done.", () => backend.transferOwner(person.id))) onHandedOver();
      }),
      button("Remove", () => {
        if (confirm(`Remove ${who}? They lose all access at once.`)) act(`${who} has been removed.`, () => backend.setRole(person.id, "removed"));
      })
    ];
  }

  form.addEventListener("submit", async (event) => {
    event.preventDefault();
    const person = { name: name.value.trim(), email: email.value.trim().toLowerCase() };
    const wrong = inviteProblem(person, team);
    if (wrong) return (message.textContent = wrong);
    const removed = findByEmail(team, person.email);
    const done = await act(`Invited ${person.email}. They have an email to set their password.`, async () => {
      if (removed) await backend.setRole(removed.id, "staff");
      else await backend.createStaff(person);
      await backend.resetPassword(person.email);
    });
    if (done) form.reset();
  });

  const node = element("section", { id: "team" }, element("h2", {}, "Team"), message, rows,
    backend.demo ? element("p", {}, "Inviting people needs a Firebase project, so it is off in demo mode.") : form);
  const stop = backend.watchStaff((list) => {
    team = list;
    rows.replaceChildren(...[...team].sort((a, b) => (a.name ?? "").localeCompare(b.name ?? "")).map((person) =>
      element("li", {},
        element("span", {}, `${person.name ?? ""}${person.id === me ? " (you)" : ""} · ${ROLES[roleOf(person)]} · ${person.email ?? ""}`),
        element("span", { className: "actions" }, ...actions(person)))));
  }, (error) => (message.textContent = explain("Could not load the team.", error)));
  return { node, stop };
}
