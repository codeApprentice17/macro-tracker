# Setup

Do these once, in order. Steps marked **By hand** happen on a website; the rest are commands run in this folder.

[AI-SETUP.md](AI-SETUP.md) explains how to set up your AI tool. Your AI assistant can run the commands and talk you through the **By hand** steps: ask it to follow this file with you. Sign in, and enter passwords and keys, yourself.

## 1. Your computer and repository

1. Install [Git](https://git-scm.com), [Node.js 24](https://nodejs.org) and the [GitHub CLI](https://cli.github.com), then sign in:

   ```bash
   gh auth login
   ```
2. To run the database rule tests locally, install Java 25 or newer.
3. Install the packages:

   ```bash
   npm install
   ```
4. Commit what setup made and push it:

   ```bash
   git add -A && git commit -m "Set up the project" && git push
   ```

   This and any other commit made while following this list goes straight to `main`, which is not protected yet. After that, changes arrive by pull request.

## 2. Firebase

The free Spark plan is enough.

1. **By hand:** in the [Firebase console](https://console.firebase.google.com), create a project. Google Analytics is not needed.
2. **By hand:** add a web app (the `</>` button). Copy the `firebaseConfig` object it shows into `src/core/cloud/firebase-config.js`, as `export const firebaseConfig = { ... };`.
3. **By hand:** under **Authentication > Sign-in method**, enable **Email/Password**.
4. **By hand:** under **Authentication > Settings > User actions**, turn on **Enable create (sign-up)**.
5. **By hand:** under **Firestore Database**, create a database in production mode.
6. Sign in to Firebase from this folder and choose the project:

   ```bash
   npx -y firebase-tools@16.0.1 login
   ```

   ```bash
   npx -y firebase-tools@16.0.1 use --add
   ```
7. Publish the database rules and the app, which is then at `https://YOUR_PROJECT_ID.web.app`. This first time is by hand; later merges publish for you. The address is public at once:

   ```bash
   npx -y firebase-tools@16.0.1 deploy --only firestore:rules,hosting
   ```
8. Commit and push `.firebaserc` and `src/core/cloud/firebase-config.js`. Neither is secret:

   ```bash
   git add -A && git commit -m "Connect Firebase" && git push
   ```

## 3. Protect main and develop

This creates `develop` and protects `main` and `develop`, so changes arrive by pull request with passing tests. A private repository needs a paid GitHub plan for protection.

```bash
npm run setup:github
```

If it says the branches are not protected, they are not: run it again or add the rule by hand.

Then start working from `develop`:

```bash
git fetch && git switch develop
```

To do it by hand instead: create a `develop` branch from `main`, then open the repository's **Settings > Rules > Rulesets > New branch ruleset**. Set it to **Active**, add `main` and `develop` as targets, and tick **Restrict deletions**, **Block force pushes**, **Require a pull request before merging** and **Require status checks to pass**, adding the check `Tests`. The check can be picked once the workflow has run once.

## 4. Automatic deployment

Merging into `develop` publishes a test link that lasts 7 days; merging into `main` publishes the live app and database rules.

1. **By hand:** in the [Google Cloud console](https://console.cloud.google.com/iam-admin/serviceaccounts), choose the Firebase project and create a service account, for example `github-deploy`.
2. **By hand:** give it **Firebase Hosting Admin**, **Firebase Rules Admin**, **Service Usage Consumer** and **API Keys Viewer**.
3. **By hand:** under **Keys**, choose **Add key > Create new key > JSON**.
4. **By hand:** in GitHub, open **Settings > Secrets and variables > Actions > New repository secret**. Name it `FIREBASE_SERVICE_ACCOUNT` and paste the whole file.
5. **By hand:** delete the downloaded file. It can publish to your project, so never commit or send it.
6. Turn deployment on:

   ```bash
   npm run setup:github
   ```
7. **By hand, only if the API key is restricted** in Google Cloud: add each new web address, such as a test link, or sign-in fails there.

## On a phone

Open the app's address and choose **Add to Home Screen** (Safari) or **Install app** (Chrome).

## Changing your mind later

Setup removed the parts this project did not choose. To add another app type, make a second project from the template with the choices you want and copy your `src/app/` folder and any changes to `firestore.rules` into it.
