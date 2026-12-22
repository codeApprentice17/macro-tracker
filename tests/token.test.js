import assert from "node:assert/strict";
import { test } from "node:test";
import { freshenToken } from "../src/core/cloud/token.js";

const account = (emailVerified, claim) => {
  const user = {
    emailVerified,
    renewed: 0,
    getIdTokenResult: async () => ({ claims: { email_verified: claim } }),
    getIdToken: async (force) => force && user.renewed++
  };
  return user;
};

test("a token from before the address was verified is replaced, and others are left", async () => {
  for (const [verified, claim, renewed] of [[true, false, 1], [true, true, 0], [false, false, 0]]) {
    const user = account(verified, claim);
    await freshenToken(user);
    assert.equal(user.renewed, renewed);
  }
  await freshenToken(null);
});
