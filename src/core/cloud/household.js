// For open sign-up apps. A household is named after the account that invited the others: its members
// read and write that account's lists, and their own lists are left as they are.
import { element, button } from "../dom.js";
import { explain } from "./errors.js";

const MAX_MEMBERS = 20;

// "info" is { joined, invitations, members }; "reload" looks it up again after a change
export function householdPanel(backend, user, info, reload) {
  const message = element("p", { id: "household-message", role: "status" });
  const run = async (work) => {
    try {
      await work();
      await reload();
    } catch (error) {
      message.textContent = explain("That did not work.", error);
    }
  };
  const panel = element("section", { id: "household" }, element("h2", {}, "Household"));
  if (backend.demo) {
    panel.append(element("p", {}, "Sharing needs a Firebase project, so it is off in demo mode."));
    return panel;
  }

  if (info.joined) {
    panel.append(
      element("p", {}, `You are sharing ${info.joined.owner}'s household.`),
      button("Leave household", () => {
        if (confirm("Leave this household? You will see your own data again.")) run(() => backend.leave(user, info.joined.id));
      }),
      message);
    return panel;
  }

  // Someone who has invited people keeps to their own household
  for (const invitation of info.members.length ? [] : info.invitations) {
    panel.append(element("p", {}, `${invitation.owner} invited you. `, button("Join", () => {
      if (confirm(`Join ${invitation.owner}'s household? Your own data is hidden until you leave.`)) {
        run(() => backend.join(user, invitation.id));
      }
    }, `Join ${invitation.owner}'s household`)));
  }

  const email = element("input", { id: "household-email", type: "email", required: true });
  const form = element("form", { id: "household-invite", className: "stack" },
    element("label", {}, "Invite by email", email), element("button", { type: "submit" }, "Invite"));
  form.addEventListener("submit", (event) => {
    event.preventDefault();
    const invited = email.value.trim().toLowerCase();
    if (invited === user.email || info.members.includes(invited)) return (message.textContent = "That person is already in your household.");
    if (info.members.length >= MAX_MEMBERS) return (message.textContent = `A household can have up to ${MAX_MEMBERS} invited people.`);
    run(() => backend.setMembers(user, [...info.members, invited]));
  });

  panel.append(
    element("p", {}, "People you invite can see and change your data. No email is sent: ask them to sign in with that address, open Account and choose Join."),
    element("ul", { className: "rows" }, ...info.members.map((member) => element("li", {}, element("span", {}, member),
      button("Remove", () => run(() => backend.setMembers(user, info.members.filter((other) => other !== member))), `Remove ${member}`)))),
    form, message);
  return panel;
}
