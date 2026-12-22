// The app sees that an address is verified as soon as Firebase reloads the account, but the database
// reads it from the sign-in token, which can be up to an hour old and still say it is not. That refuses
// everything, so such a token is replaced first.
export async function freshenToken(user) {
  if (!user?.emailVerified) return;
  try {
    const { claims } = await user.getIdTokenResult();
    if (!claims.email_verified) await user.getIdToken(true);
  } catch (error) {
    // Offline, say: carry on with what is saved on the device
    console.warn(error);
  }
}
