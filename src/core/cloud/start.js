// An app with accounts: the sign-in gate, and whose data is shown. "access" is open.js or invite.js.
import { element } from "../dom.js";
import { createFrame } from "../frame.js";
import { accountPanel } from "./account.js";
import { loginForm } from "./auth.js";
import { demoBackend } from "./demo.js";
import { explain } from "./errors.js";
import { firebaseBackend } from "./firebase.js";
import { firebaseConfig } from "./firebase-config.js";

export async function start({ app, features, access, root }) {
  try {
    const local = ["localhost", "127.0.0.1"].includes(location.hostname);
    if (!firebaseConfig && !local) throw new Error("No Firebase project is set up");
    const backend = firebaseConfig ? await firebaseBackend(firebaseConfig, app) : demoBackend();
    startShell({ app, features, access, backend, root });
    if (!firebaseConfig) root.prepend(element("p", { className: "demo" }, "Demo mode: data stays in this browser."));
  } catch (error) {
    console.warn(error);
    root.textContent = "Could not start. Check your connection and reload the page.";
  }
}

export function startShell({ app, features, access, backend, root }) {
  const frame = createFrame(root, app.name);
  // Counts sign-in changes, so that a slow answer about an earlier account is ignored
  let turn = 0;
  const signOut = () => backend.signOut();

  async function enter(user, startAt) {
    const asked = ++turn;
    let entry;
    try {
      // Either { screen } to show instead of the app, or whose data this account works with
      entry = user && await access.gate(backend, user, { enter, signOut });
    } catch (error) {
      if (asked === turn) {
        frame.clear();
        frame.report(explain("Could not load your account.", error));
      }
      return;
    }
    if (asked !== turn) return;
    frame.clear();
    if (!user) return frame.main.append(loginForm(backend, access.signUp));
    if (entry.screen) return frame.main.append(entry.screen);

    const person = { id: user.uid, email: user.email, name: user.displayName ?? "" };
    const { space } = entry;
    const store = {
      watch: (list, callback, failed) => backend.watch(space, list, callback, failed),
      save: (list, id, data) => backend.save(space, list, id, data),
      remove: (list, id) => backend.remove(space, list, id)
    };
    const failed = (error) => {
      console.warn(error);
      // Losing access to someone else's data shows up as a refusal to read
      if (space !== user.uid && entry.retry) enter(user);
      else frame.report(explain("Could not load the data.", error));
    };
    const first = frame.mount(features, { user: person, isAdmin: entry.admin, store, failed });
    const account = frame.pane("account", "Account",
      '<path d="M12 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8zM4 20c1.5-4 4.5-5 8-5s6.5 1 8 5"/>');
    account.append(accountPanel(backend, person, signOut));
    entry.extend?.({ account, frame, person, reload: () => enter(user, "account") });
    frame.show(startAt ?? first ?? "account");
  }

  backend.onUser((user) => enter(user));
}
