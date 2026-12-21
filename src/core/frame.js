// The frame around the features: header, screens and tabs. Used by local and cloud apps alike.
import { element } from "./dom.js";

export const PHONE = "(max-width: 700px), (pointer: coarse) and (max-height: 500px)";

export function createFrame(root, name) {
  const main = element("main");
  const nav = element("nav", { className: "tab-bar" });
  root.replaceChildren(element("header", {}, element("h1", {}, name)), main, nav);

  let stops = [];
  const panes = new Map();

  function show(id) {
    for (const [key, { section, tab }] of panes) {
      section.hidden = key !== id;
      if (key === id) tab.setAttribute("aria-current", "page");
      else tab.removeAttribute("aria-current");
    }
  }

  function pane(id, title) {
    const section = element("section", { id: `screen-${id}`, hidden: true });
    const tab = element("button", { type: "button", textContent: title, onclick: () => show(id) });
    main.append(section);
    nav.append(tab);
    panes.set(id, { section, tab });
    return section;
  }

  return {
    main,
    pane,
    show,
    onStop: (stop) => stops.push(stop),
    clear() {
      stops.forEach((stop) => stop());
      stops = [];
      panes.clear();
      main.replaceChildren();
      nav.replaceChildren();
    },
    report(text) {
      main.prepend(element("p", { role: "alert" }, text));
    },
    // Mounts each feature on its own screen. "store" is where its lists are kept. Returns the first screen's id.
    mount(features, { user, isAdmin, store, failed }) {
      const phone = window.matchMedia?.(PHONE).matches ?? false;
      const context = {
        user,
        isAdmin,
        list: (list) => ({
          watch: (callback) => stops.push(store.watch(list, callback, failed)),
          save: ({ id = crypto.randomUUID(), ...entry }) => store.save(list, id, { ...entry, id }),
          remove: (id) => store.remove(list, id)
        })
      };
      const screens = features.filter((feature) => (isAdmin || !feature.adminOnly) && !(phone && feature.phone === false));
      for (const feature of screens) {
        const stop = feature.mount(pane(feature.id, feature.title), context);
        if (typeof stop === "function") stops.push(stop);
      }
      return screens[0]?.id;
    }
  };
}
