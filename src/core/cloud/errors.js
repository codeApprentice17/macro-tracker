const MESSAGES = {
  "auth/network-request-failed": "No connection. Connect to the internet and try again.",
  "auth/email-already-in-use": "There is already an account for that email. Sign in instead.",
  "auth/invalid-email": "That does not look like an email address.",
  "auth/weak-password": "Choose a longer password, at least 6 characters.",
  "auth/password-does-not-meet-requirements": "That password does not meet the requirements. Try a longer one.",
  "auth/operation-not-allowed": "This needs account sign-up turned on in the Firebase console.",
  "auth/admin-restricted-operation": "This needs account sign-up turned on in the Firebase console.",
  "auth/too-many-requests": "Too many attempts. Wait a few minutes and try again.",
  "auth/invalid-credential": "Check the email and password.",
  "auth/wrong-password": "Check the email and password.",
  "auth/user-not-found": "Check the email and password."
};

// Anything unexpected is named by its code, so it can be looked into rather than blamed on typing
export const explain = (what, error) =>
  `${what} ${MESSAGES[error?.code] ?? `Try again shortly.${error?.code ? ` (${error.code})` : ""}`}`;
