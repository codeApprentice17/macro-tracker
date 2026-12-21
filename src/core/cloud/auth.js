// Signing in, creating an account, resetting a password and verifying an email address
import { element, button } from "../dom.js";
import { explain } from "./errors.js";

export function loginForm(backend, canSignUp) {
  const email = element("input", { id: "login-email", type: "email", autocomplete: "username", required: true });
  const password = element("input", { id: "login-password", type: "password", required: true });
  const repeat = element("input", { id: "login-repeat", type: "password", autocomplete: "new-password" });
  const repeatLabel = element("label", {}, "Repeat password", repeat);
  const heading = element("h2");
  const message = element("p", { id: "login-message", role: "alert" });
  const submit = element("button", { type: "submit", className: "primary" });
  const toggle = button("", () => setMode(!creating));
  const forgot = button("Forgot password?", async () => {
    const address = email.value.trim();
    if (!address) return (message.textContent = "Enter your email above, then choose Forgot password?");
    // Worded the same whether or not there is an account, so the form does not reveal who has one
    const sent = `If there is an account for ${address}, we have emailed it a link to set a new password. Check your spam folder too.`;
    try {
      await backend.resetPassword(address);
      message.textContent = sent;
    } catch (error) {
      message.textContent = error?.code === "auth/user-not-found" ? sent : explain("Could not send the email.", error);
    }
  });
  toggle.id = "login-toggle";
  forgot.id = "login-forgot";
  const form = element("form", { id: "login-form", className: "stack" },
    heading, element("label", {}, "Email", email), element("label", {}, "Password", password), repeatLabel,
    submit, message, forgot, toggle);

  let creating = false;
  function setMode(create) {
    creating = create;
    heading.textContent = create ? "Create account" : "Sign in";
    submit.textContent = heading.textContent;
    toggle.textContent = create ? "I already have an account" : "Create an account";
    password.autocomplete = create ? "new-password" : "current-password";
    repeatLabel.hidden = !create;
    repeat.required = create;
    forgot.hidden = create;
    repeat.value = message.textContent = "";
  }
  setMode(false);
  // Invited people get their account from the owner
  toggle.hidden = !canSignUp;

  form.addEventListener("submit", async (event) => {
    event.preventDefault();
    message.textContent = "";
    if (creating && password.value !== repeat.value) return (message.textContent = "The passwords do not match.");
    submit.disabled = true;
    try {
      if (creating) {
        await backend.signUp(email.value, password.value);
        await backend.sendVerification();
      } else {
        await backend.signIn(email.value, password.value);
      }
      form.reset();
      setMode(false);
    } catch (error) {
      message.textContent = explain(creating ? "Could not create the account." : "Could not sign in.", error);
    }
    submit.disabled = false;
  });
  return form;
}

// For someone signed in who has not yet proved the address is theirs
export function verifyPanel(backend, email, onVerified) {
  const message = element("p", { id: "verify-message", role: "status" });
  const attempt = async (what, work) => {
    message.textContent = "";
    try {
      await work();
    } catch (error) {
      message.textContent = explain(what, error);
    }
  };
  const check = button("I've verified, continue", () => attempt("Could not check.", async () => {
    const user = await backend.refresh();
    if (user?.emailVerified) onVerified(user);
    else message.textContent = "Not verified yet. Open the link in the email first.";
  }));
  const send = button("Send email again", () => attempt("Could not send the email.", async () => {
    await backend.sendVerification();
    message.textContent = "Email sent. Check your inbox and spam folder.";
  }));
  check.id = "verify-check";
  send.id = "verify-send";
  return element("section", { id: "verify-panel", className: "stack" },
    element("h2", {}, "Verify your email"),
    element("p", {}, `Open the link we emailed to ${email}, then continue.`),
    check, send, message, button("Use a different account", () => backend.signOut()));
}
