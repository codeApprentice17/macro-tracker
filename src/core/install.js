// On a phone's browser, how to put the app on the home screen. Nothing on a computer, or once it is
// opened from the home screen.
import { button, element } from "./dom.js";

const HIDDEN = "install-card-hidden";

// "ios" or "android" for a phone or tablet showing the app in its browser, otherwise null
export function inPhoneBrowser(win) {
  const { userAgent, platform, maxTouchPoints, standalone } = win.navigator;
  if (standalone || win.matchMedia("(display-mode: standalone), (display-mode: fullscreen)").matches) return null;
  if (/Android/.test(userAgent)) return "android";
  // An iPad says it is a Mac, but no Mac has a touch screen
  return /iPhone|iPad|iPod/.test(userAgent) || (platform === "MacIntel" && maxTouchPoints > 1) ? "ios" : null;
}

const STEPS = {
  ios: "Tap Share (in newer Safari it is under •••), then Add to Home Screen. If you do not see that, open this page in Safari.",
  android: "Open the browser menu (⋮), then tap Add to Home screen or Install app."
};

// The card, or null when there is no need for one. Call before anything slow: Android offers its
// install button early, and only once. "signIn" is false for an app without accounts.
export function installCard(name, { signIn = true, win = window } = {}) {
  const system = inPhoneBrowser(win);
  if (!system || win.localStorage.getItem(HIDDEN)) return null;

  const steps = element("p", {}, STEPS[system]);
  const next = signIn ? "After adding it, open it from the new icon and sign in there."
    : "Add it before saving anything: what you save in the browser may not move over.";
  const after = element("p", { className: "hint" }, `${next} Already added it? Open it from your home screen.`);
  const actions = element("div", { className: "actions" });
  const card = element("section", { id: "install-card", className: "install" },
    element("h2", {}, `Add ${name} to your home screen`), steps, after, actions);
  actions.append(button("Not now", () => {
    win.localStorage.setItem(HIDDEN, "yes");
    card.remove();
  }));

  win.addEventListener("beforeinstallprompt", (event) => {
    if (win.localStorage.getItem(HIDDEN)) return;
    // Our button takes the place of the browser's own banner
    event.preventDefault();
    const install = button("Install", async () => {
      // The browser lets each offer be used once
      install.remove();
      event.prompt();
      const { outcome } = await event.userChoice;
      if (outcome === "accepted") card.remove();
      else steps.hidden = false;
    });
    install.className = "primary";
    actions.querySelector(".primary")?.remove();
    actions.prepend(install);
    steps.hidden = true;
  });
  win.addEventListener("appinstalled", () => card.remove());
  return card;
}
