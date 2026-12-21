import assert from "node:assert/strict";
import { test } from "node:test";
import { FEATURES } from "../src/app/features/index.js";
import { access } from "../src/core/cloud/invite.js";
import { startApp } from "./cloud-helpers.js";

const screen = (id, extra) => ({ id, title: id, mount() {}, ...extra });

test("signed out, there is no way to create an account", async () => {
  const app = await startApp({ access, features: FEATURES, changes: { onUser: (callback) => callback(null) } });
  assert.equal(app.$("#login-toggle").hidden, true);
});

test("anyone not on the team is kept out", async () => {
  const app = await startApp({ access, features: FEATURES, changes: { staffRole: async () => null } });
  assert.ok(app.$("#unapproved"));
  assert.deepEqual(app.tabs(), []);
});

test("staff do not see admin screens or the team, and phones skip desktop screens", async () => {
  const features = [screen("Log"), screen("Setup", { adminOnly: true }), screen("Report", { phone: false })];
  const staff = await startApp({ access, features, changes: { staffRole: async () => "staff" } });
  assert.deepEqual(staff.tabs(), ["Log", "Report", "Account"]);
  const owner = await startApp({ access, features, phone: true });
  assert.deepEqual(owner.tabs(), ["Log", "Setup", "Account", "Team"]);
});

test("demo mode says inviting is off instead of offering a form that fails", async () => {
  const { root } = await startApp({ access, features: FEATURES, changes: { demo: true } });
  assert.match(root.querySelector("#team").textContent, /off in demo mode/);
  assert.equal(root.querySelector("#invite-form"), null);
});
