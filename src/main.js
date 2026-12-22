import { APP } from "./app/config.js";
import { FEATURES } from "./app/features/index.js";
import { start } from "./core/cloud/start.js";
import { access } from "./core/cloud/open.js";
import { installCard } from "./core/install.js";

const root = document.getElementById("root");
document.title = APP.name;
document.documentElement.style.setProperty("--accent", APP.color);

// Offline support
if ("serviceWorker" in navigator) {
  navigator.serviceWorker.register("sw.js").catch((error) => console.warn("Offline support is unavailable:", error));
}

const install = installCard(APP.name);
await start({ app: APP, features: FEATURES, access, root });
if (install) root.prepend(install);
