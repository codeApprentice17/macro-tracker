// A stand-in for Firebase, so that features can be built before a project exists. Data stays in this
// browser, and you are signed in as the owner.
export function demoBackend(storage = localStorage) {
  const user = { uid: "demo", email: "demo@example.test", emailVerified: true, displayName: "Demo" };
  const watchers = new Map();
  const read = (key) => JSON.parse(storage.getItem(key) ?? "{}");
  const key = (space, list) => `demo/${space}/${list}`;
  const change = async (space, list, edit) => {
    const entries = read(key(space, list));
    edit(entries);
    storage.setItem(key(space, list), JSON.stringify(entries));
    for (const callback of watchers.get(key(space, list)) ?? []) callback(Object.values(entries));
  };
  const unavailable = async () => {
    throw Object.assign(new Error("Demo mode"), { code: "demo/unavailable" });
  };
  let onUser = () => {};

  return {
    // Screens use this to leave out what needs a real project
    demo: true,
    onUser: (callback) => (onUser = callback)(user),
    signIn: async () => onUser(user),
    signOut: async () => onUser(null),
    signUp: unavailable,
    resetPassword: unavailable,
    sendVerification: unavailable,
    refresh: async () => user,
    updateName: async (name) => void (user.displayName = name),
    changePassword: unavailable,
    getHousehold: async () => ({ joined: null, invitations: [], members: [] }),
    setMembers: unavailable,
    join: unavailable,
    leave: unavailable,
    staffRole: async () => "owner",
    watchStaff(callback) {
      callback([{ id: user.uid, name: user.displayName, email: user.email, role: "owner" }]);
      return () => {};
    },
    createStaff: unavailable,
    setRole: unavailable,
    transferOwner: unavailable,
    watch(space, list, callback) {
      const at = key(space, list);
      if (!watchers.has(at)) watchers.set(at, new Set());
      watchers.get(at).add(callback);
      callback(Object.values(read(at)));
      return () => watchers.get(at).delete(callback);
    },
    save: (space, list, id, entry) => change(space, list, (entries) => (entries[id] = entry)),
    remove: (space, list, id) => change(space, list, (entries) => delete entries[id])
  };
}
