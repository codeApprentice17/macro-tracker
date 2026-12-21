// The security rules, run against the Firestore emulator: "npm run test:rules" (needs Java).
import { readFileSync } from "node:fs";
import { after, describe, test } from "node:test";
import { assertFails, assertSucceeds, initializeTestEnvironment } from "@firebase/rules-unit-testing";
import { deleteDoc, doc, getDoc, setDoc, updateDoc, writeBatch } from "firebase/firestore";

const environments = [];
after(() => Promise.all(environments.map((environment) => environment.cleanup())));

const rulesFile = (access) => new URL(`../rules/${access}.rules`, import.meta.url);

// Loads one rules file, and seeds it with records the rules themselves would not let us write
async function start(access, records) {
  const environment = await initializeTestEnvironment({
    projectId: `demo-${access}`,
    firestore: { rules: readFileSync(rulesFile(access), "utf8") }
  });
  environments.push(environment);
  await environment.clearFirestore();
  await environment.withSecurityRulesDisabled(async (context) => {
    for (const [path, data] of Object.entries(records)) await setDoc(doc(context.firestore(), path), data);
  });
  return (uid, verified = true) => uid
    ? environment.authenticatedContext(uid, { email: `${uid}@example.test`, email_verified: verified }).firestore()
    : environment.unauthenticatedContext().firestore();
}

describe("open", async () => {
  const as = await start("open", {
    "households/ann": { owner: "ann@example.test", members: ["bob@example.test"] },
    "spaces/ann/tasks/1": { id: "1" }
  });

  test("data is private to its owner and their household", async () => {
    await assertSucceeds(getDoc(doc(as("ann"), "spaces/ann/tasks/1")));
    await assertSucceeds(setDoc(doc(as("bob"), "spaces/ann/anything/2"), { id: "2" }));
    await assertSucceeds(setDoc(doc(as("cat"), "spaces/cat/tasks/1"), { id: "1" }));
    await assertFails(getDoc(doc(as("cat"), "spaces/ann/tasks/1")));
    await assertFails(getDoc(doc(as("ann", false), "spaces/ann/tasks/1")));
    await assertFails(getDoc(doc(as(null), "spaces/ann/tasks/1")));
  });

  test("only the owner invites, and a member can only leave", async () => {
    await assertFails(updateDoc(doc(as("bob"), "households/ann"), { members: ["bob@example.test", "cat@example.test"] }));
    await assertFails(setDoc(doc(as("cat"), "households/ann"), { owner: "cat@example.test", members: [] }));
    await assertSucceeds(updateDoc(doc(as("bob"), "households/ann"), { members: [] }));
    await assertFails(getDoc(doc(as("bob"), "spaces/ann/tasks/1")));
  });
});

describe("invite", async () => {
  const as = await start("invite", {
    "staff/ann": { role: "owner" },
    "staff/bob": { role: "staff" },
    "staff/old": { role: "removed" },
    "invites/new@example.test": { name: "New" },
    "spaces/shared/tasks/1": { id: "1" }
  });

  test("only the team reaches the data, and only admins change admin_ lists", async () => {
    await assertSucceeds(setDoc(doc(as("bob"), "spaces/shared/tasks/2"), { id: "2" }));
    await assertFails(setDoc(doc(as("bob"), "spaces/shared/admin_settings/1"), { id: "1" }));
    await assertSucceeds(setDoc(doc(as("ann"), "spaces/shared/admin_settings/1"), { id: "1" }));
    await assertSucceeds(getDoc(doc(as("bob"), "spaces/shared/admin_settings/1")));
    await assertFails(getDoc(doc(as("old"), "spaces/shared/tasks/1")));
    await assertFails(getDoc(doc(as("stranger"), "spaces/shared/tasks/1")));
    await assertFails(setDoc(doc(as("bob"), "spaces/bob/tasks/1"), { id: "1" }));
  });

  test("nobody promotes themselves, and ownership moves in one write", async () => {
    await assertFails(updateDoc(doc(as("bob"), "staff/bob"), { role: "admin" }));
    await assertFails(setDoc(doc(as("stranger"), "staff/stranger"), { role: "staff" }));
    await assertFails(updateDoc(doc(as("ann"), "staff/ann"), { role: "admin" }));
    const database = as("ann");
    const batch = writeBatch(database);
    batch.update(doc(database, "staff/bob"), { role: "owner" });
    batch.update(doc(database, "staff/ann"), { role: "admin", handedTo: "bob" });
    await assertSucceeds(batch.commit());
  });

  test("an invited, verified address joins once", async () => {
    const entry = { name: "New", email: "new@example.test", role: "staff" };
    await assertFails(setDoc(doc(as("new", false), "staff/new"), entry));
    await assertFails(setDoc(doc(as("new"), "staff/new"), entry));
    const database = as("new");
    const batch = writeBatch(database);
    batch.set(doc(database, "staff/new"), entry);
    batch.delete(doc(database, "invites/new@example.test"));
    await assertSucceeds(batch.commit());
    await assertFails(deleteDoc(doc(database, "staff/new")));
  });
});
