import assert from "node:assert/strict";
import { test } from "node:test";
import { FEATURES } from "../src/app/features/index.js";
import { access } from "../src/core/cloud/open.js";
import { startApp } from "./cloud-helpers.js";

const start = (changes) => startApp({ access, features: FEATURES, changes });

test("every feature mounts and gets a tab, beside Account", async () => {
  const app = await start();
  assert.deepEqual(app.tabs(), [...FEATURES.map((feature) => feature.title), "Account"]);
});

test("signed out, anyone can create an account", async () => {
  const app = await start({ onUser: (callback) => callback(null) });
  assert.equal(app.$("#login-toggle").hidden, false);
  assert.deepEqual(app.tabs(), []);
});

test("an unverified address sees nothing until verified", async () => {
  const user = { uid: "u", email: "a@example.test", emailVerified: false };
  const app = await start({ onUser: (callback) => callback(user) });
  assert.ok(app.$("#verify-panel"));
  assert.deepEqual(app.tabs(), []);
});

test("a household member sees the household's data", async () => {
  const watched = new Set();
  const joined = { id: "owner-9", owner: "owner@example.test" };
  await start({
    getHousehold: async () => ({ joined, invitations: [joined], members: [] }),
    watch: (space) => {
      watched.add(space);
      return () => {};
    }
  });
  assert.deepEqual([...watched], ["owner-9"]);
});

test("demo mode says sharing is off instead of offering an invite that fails", async () => {
  const { root } = await start({ demo: true });
  assert.match(root.querySelector("#household").textContent, /off in demo mode/);
  assert.equal(root.querySelector("#household-invite"), null);
});
