// Saving the app's data to a file and bringing it back. A file from a local app can be imported into a cloud one.
import { element, button } from "./dom.js";

// The lists in a backup file, as [name, entry] pairs
export function readBackup(text) {
  const lists = JSON.parse(text)?.lists;
  const entries = Object.entries(lists ?? {}).flatMap(([name, list]) => list.map((entry) => [name, entry]));
  if (!lists || !entries.every(([, entry]) => entry?.id)) throw new Error("Not a backup");
  return entries;
}

// "exportLists" returns { name: [entries] }, and may be left out. "save" stores one entry.
export function backupPanel({ exportLists, save }) {
  const message = element("p", { id: "backup-message", role: "status" });
  const file = element("input", { id: "backup-file", type: "file", accept: ".json,application/json" });
  file.addEventListener("change", async () => {
    const chosen = file.files[0];
    if (!chosen) return;
    try {
      const entries = readBackup(await chosen.text());
      if (confirm(`Import ${entries.length} ${entries.length === 1 ? "entry" : "entries"}? Entries you already have are replaced by the file's copy.`)) {
        await Promise.all(entries.map(([name, entry]) => save(name, entry.id, entry)));
        message.textContent = `Imported ${entries.length} ${entries.length === 1 ? "entry" : "entries"}.`;
      }
    } catch {
      message.textContent = "Could not import that file. Choose a backup made by this app.";
    }
    file.value = "";
  });

  const download = () => {
    const url = URL.createObjectURL(new Blob([JSON.stringify({ lists: exportLists() }, null, 2)], { type: "application/json" }));
    element("a", { href: url, download: `backup-${new Date().toISOString().slice(0, 10)}.json` }).click();
    URL.revokeObjectURL(url);
  };

  return element("section", { id: "backup", className: "stack" },
    element("h2", {}, "Backup"),
    ...(exportLists ? [button("Download a backup", download)] : []),
    element("label", {}, "Import a backup", file),
    message);
}
