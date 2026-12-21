// An app with no sign-in, whose data stays in this browser
import { backupPanel } from "../backup.js";
import { createFrame } from "../frame.js";
import { localStore } from "./store.js";

export function start({ app, features, root }) {
  const frame = createFrame(root, app.name);
  const store = localStore(app.id);
  const first = frame.mount(features, { user: { id: "local", name: "", email: "" }, isAdmin: true, store });
  frame.pane("data", "Data").append(backupPanel({ exportLists: store.all, save: store.save }));
  frame.show(first ?? "data");
  // Asks the browser not to clear the data when it is short of space
  globalThis.navigator?.storage?.persist?.();
}
