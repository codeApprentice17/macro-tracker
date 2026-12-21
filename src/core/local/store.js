// Lists kept in this browser
export function localStore(id, storage = localStorage) {
  const prefix = `${id}:`;
  const watchers = new Map();
  const read = (list) => JSON.parse(storage.getItem(prefix + list) ?? "{}");
  const tell = (list) => {
    for (const callback of watchers.get(list) ?? []) callback(Object.values(read(list)));
  };
  const change = async (list, edit) => {
    const entries = read(list);
    edit(entries);
    storage.setItem(prefix + list, JSON.stringify(entries));
    tell(list);
  };
  // A change made in another tab
  globalThis.window?.addEventListener("storage", (event) => event.key?.startsWith(prefix) && tell(event.key.slice(prefix.length)));

  return {
    watch(list, callback) {
      if (!watchers.has(list)) watchers.set(list, new Set());
      watchers.get(list).add(callback);
      callback(Object.values(read(list)));
      return () => watchers.get(list).delete(callback);
    },
    save: (list, entryId, entry) => change(list, (entries) => (entries[entryId] = entry)),
    remove: (list, entryId) => change(list, (entries) => delete entries[entryId]),
    all: () => Object.fromEntries(Object.keys(storage)
      .filter((key) => key.startsWith(prefix))
      .map((key) => [key.slice(prefix.length), Object.values(read(key.slice(prefix.length)))]))
  };
}
