import assert from "node:assert/strict";
import { test } from "node:test";
import { canSignIn, inviteProblem, isAdmin, roleOf } from "../src/core/cloud/roles.js";

test("roles decide who gets in and who manages", () => {
  assert.equal(roleOf({ name: "Sam" }), "staff");
  assert.equal(roleOf(undefined), null);
  assert.ok(isAdmin("owner") && isAdmin("admin") && !isAdmin("staff"));
  assert.ok(canSignIn("staff") && !canSignIn("removed") && !canSignIn(null));
});

test("invites need a name and a new email address, and can bring back someone removed", () => {
  const team = [{ email: "a@example.test", role: "staff" }, { email: "b@example.test", role: "removed" }];
  assert.match(inviteProblem({ name: "", email: "c@example.test" }, team), /name/);
  assert.match(inviteProblem({ name: "C", email: "nope" }, team), /email/);
  assert.match(inviteProblem({ name: "A", email: "A@example.test" }, team), /already/);
  assert.equal(inviteProblem({ name: "B", email: "b@example.test" }, team), "");
});
