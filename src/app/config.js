// What makes this project itself. "npm run setup" writes this file.
export const APP = {
  // Names the data saved in the browser, so changing it later would hide that data
  id: "macro-tracker",
  name: "Macro Tracker",
  // "local": no sign-in, data stays in this browser.
  // "open": anyone can create an account, data is private and can be shared with a household.
  // "invite": one team shares the data, and only people the owner invites get in.
  access: "open",
  // Keep a copy on the device so the app works offline. Leave off for shared computers.
  offline: true,
  color: "#1c5cab"
};
