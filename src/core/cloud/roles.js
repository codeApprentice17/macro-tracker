// For invite-only apps. There is one owner, who manages accounts and can do all an admin can.
// The security rules enforce this; the app only decides what to show.
export const roleOf = (entry) => (entry ? entry.role ?? "staff" : null);
export const isAdmin = (role) => role === "admin" || role === "owner";
export const canSignIn = (role) => isAdmin(role) || role === "staff";

export const findByEmail = (team, email) =>
  team.find((person) => person.email?.toLowerCase() === email.trim().toLowerCase());

export function inviteProblem({ name, email }, team) {
  if (!name) return "Enter their name.";
  if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)) return "Enter their email address.";
  const found = findByEmail(team, email);
  return found && canSignIn(roleOf(found)) ? "That email address is already on the team." : "";
}
