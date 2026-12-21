// Anyone can create an account. Data is private to it, or shared with a household.
import { verifyPanel } from "./auth.js";
import { householdPanel } from "./household.js";

export const access = {
  signUp: true,
  async gate(backend, user, { enter }) {
    if (!user.emailVerified) return { screen: verifyPanel(backend, user.email, enter) };
    const household = await backend.getHousehold(user);
    return {
      space: household.joined?.id ?? user.uid,
      admin: true,
      retry: true,
      extend: ({ account, person, reload }) => account.append(householdPanel(backend, person, household, reload))
    };
  }
};
