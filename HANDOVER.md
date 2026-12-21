# Handing the app to someone else

Do these in order. Nothing here moves or deletes data.

1. **Firebase project.** In the Firebase console, **Project settings > Users and permissions**, add their Google account as **Owner**. After they accept, they remove you.
2. **Code.** In the repository's GitHub Settings, choose **Transfer ownership**. Check the branch ruleset, the `FIREBASE_SERVICE_ACCOUNT` secret and the `FIREBASE_PROJECT` variable are still there.
3. **Check.** The new owner makes a small change through a pull request.
