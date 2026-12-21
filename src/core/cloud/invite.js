// One team shares the data, and only people the owner invites get in
import { button, element } from "../dom.js";
import { canSignIn, isAdmin } from "./roles.js";
import { teamPanel } from "./team.js";

export const access = {
  signUp: false,
  async gate(backend, user, { enter, signOut }) {
    const role = await backend.staffRole(user.uid);
    if (!canSignIn(role)) {
      return { screen: element("section", { id: "unapproved", className: "stack" },
        element("h2", {}, "This account is not approved yet"),
        element("p", {}, `Ask the owner to invite ${user.email}. Your user ID is ${user.uid}.`),
        button("Sign out", signOut)) };
    }
    return {
      // The security rules use the same name
      space: "shared",
      admin: isAdmin(role),
      extend({ frame }) {
        if (role !== "owner") return;
        const team = teamPanel(backend, user.uid, () => enter(user));
        frame.pane("team", "Team").append(team.node);
        frame.onStop(team.stop);
      }
    };
  }
};
