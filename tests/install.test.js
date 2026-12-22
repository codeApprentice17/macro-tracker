import assert from "node:assert/strict";
import { test } from "node:test";
import { inPhoneBrowser, installCard } from "../src/core/install.js";
import { newPage, tick } from "./helpers.js";

const IPHONE = { userAgent: "Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X)" };
const ANDROID = { userAgent: "Mozilla/5.0 (Linux; Android 15) Chrome/130 Mobile" };
const MAC = { userAgent: "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7)", platform: "MacIntel", maxTouchPoints: 0 };

// A page on the given device, opened in the browser unless "installed"
function device(navigator, { installed = false } = {}) {
  const { window, root } = newPage();
  const win = {
    navigator,
    localStorage: window.localStorage,
    matchMedia: () => ({ matches: installed }),
    addEventListener: window.addEventListener.bind(window)
  };
  // Android's offer to install
  const offer = (outcome) => {
    const event = new window.Event("beforeinstallprompt", { cancelable: true });
    Object.assign(event, { prompt: () => (event.prompted = true), userChoice: Promise.resolve({ outcome }) });
    window.dispatchEvent(event);
    return event;
  };
  const show = () => {
    const card = installCard("My App", { win });
    if (card) root.append(card);
    return card;
  };
  const press = async (text) => {
    [...root.querySelectorAll("button")].find((one) => one.textContent === text).click();
    await tick();
  };
  return { win, root, offer, show, press };
}

test("only a phone or tablet in its browser is told how to install", () => {
  assert.equal(inPhoneBrowser(device(IPHONE).win), "ios");
  assert.equal(inPhoneBrowser(device({ ...MAC, maxTouchPoints: 5 }).win), "ios", "an iPad");
  assert.equal(inPhoneBrowser(device(ANDROID).win), "android");
  assert.equal(inPhoneBrowser(device({ ...ANDROID, platform: "MacIntel", maxTouchPoints: 5 }).win), "android", "a browser imitating a phone");
  assert.equal(inPhoneBrowser(device(MAC).win), null);
  assert.equal(inPhoneBrowser(device(IPHONE, { installed: true }).win), null);
  assert.equal(inPhoneBrowser(device({ ...IPHONE, standalone: true }).win), null);
});

test("an iPhone gets the steps, and Not now hides them for good", async () => {
  const { root, show, press } = device(IPHONE);
  show();
  assert.match(root.textContent, /Add My App to your home screen.*Tap Share/);
  await press("Not now");
  assert.equal(root.querySelector("#install-card"), null);
  assert.equal(show(), null);
});

test("Android's Install button replaces the steps, and the card goes once installed", async () => {
  const { root, offer, show, press } = device(ANDROID);
  show();
  assert.match(root.textContent, /browser menu/);
  const event = offer("accepted");
  assert.ok(event.defaultPrevented);
  assert.ok(root.querySelector("p").hidden);
  await press("Install");
  assert.ok(event.prompted);
  assert.equal(root.querySelector("#install-card"), null);
});

test("turning down Android's prompt brings the steps back", async () => {
  const { root, offer, show, press } = device(ANDROID);
  show();
  offer("dismissed");
  await press("Install");
  assert.equal(root.querySelector("p").hidden, false);
  assert.equal(root.querySelector(".primary"), null);
});

test("an app without accounts does not mention signing in", () => {
  const { win } = device(IPHONE);
  const card = installCard("My App", { signIn: false, win });
  assert.match(card.textContent, /may not move over/);
  assert.doesNotMatch(card.textContent, /sign in/);
});
