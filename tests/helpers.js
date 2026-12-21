import { JSDOM } from "jsdom";

export const tick = () => new Promise((resolve) => setTimeout(resolve));

// A fresh page, put in the global scope where the app looks for it
export function newPage({ phone = false } = {}) {
  const { window } = new JSDOM('<body><div id="root"></div></body>', { url: "http://localhost/" });
  window.matchMedia = () => ({ matches: phone });
  for (const [key, value] of Object.entries({ window, document: window.document, localStorage: window.localStorage, confirm: () => true })) {
    Object.defineProperty(globalThis, key, { value, configurable: true, writable: true });
  }
  const $ = (selector) => window.document.querySelector(selector);
  const submit = async (selector) => {
    $(selector).dispatchEvent(new window.Event("submit", { cancelable: true }));
    await tick();
  };
  const tabs = () => [...window.document.querySelectorAll(".tab-bar button")].map((tab) => tab.textContent);
  return { window, root: $("#root"), $, submit, tabs };
}
