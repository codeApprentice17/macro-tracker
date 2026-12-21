// Sets up the GitHub repository: branch protection, a develop branch for full projects, and whatever turns
// publishing on. Needs the GitHub CLI, signed in: "npm run setup:github". A project that was migrated
// rather than set up from the template gets its main branch protected, and nothing else.
import { execFileSync } from "node:child_process";
import { existsSync, readFileSync } from "node:fs";

const run = (command, args, input) => execFileSync(command, args, { encoding: "utf8", input, stdio: "pipe" }).trim();
const gh = (...args) => run("gh", args);
const manifest = existsSync("package.json") ? JSON.parse(readFileSync("package.json", "utf8")) : {};
const { type, level } = manifest.template ?? {};
const full = level === "full";
const repo = gh("repo", "view", "--json", "nameWithOwner", "--jq", ".nameWithOwner");

if (full && !run("git", ["ls-remote", "--heads", "origin", "develop"])) {
  run("git", ["fetch", "origin", "main"]);
  run("git", ["push", "origin", "origin/main:refs/heads/develop"]);
  console.log("Created the develop branch.");
}

// GitHub now and then answers with a server error that a second try gets past
function api(args, input) {
  for (let attempt = 1; ; attempt += 1) {
    try {
      return run("gh", ["api", ...args], input);
    } catch (error) {
      if (attempt === 3 || !/HTTP 5\d\d/.test(error.stderr ?? "")) throw error;
    }
  }
}

function protect() {
  const NAME = "Protect branches";
  if (api([`repos/${repo}/rulesets`, "--jq", ".[].name"]).split("\n").includes(NAME)) {
    return console.log("Branch protection is already there.");
  }
  // "~DEFAULT_BRANCH" covers a migrated project whose main branch has another name
  const include = level ? ["refs/heads/main", ...(full ? ["refs/heads/develop"] : [])] : ["~DEFAULT_BRANCH"];
  const ruleset = {
    name: NAME,
    target: "branch",
    enforcement: "active",
    conditions: { ref_name: { include, exclude: [] } },
    rules: [
      { type: "deletion" },
      { type: "non_fast_forward" },
      { type: "pull_request", parameters: {
        required_approving_review_count: 0, dismiss_stale_reviews_on_push: false, require_code_owner_review: false,
        require_last_push_approval: false, required_review_thread_resolution: false
      } },
      { type: "required_status_checks", parameters: {
        strict_required_status_checks_policy: false, required_status_checks: [{ context: "Tests" }]
      } }
    ]
  };
  api([`repos/${repo}/rulesets`, "--method", "POST", "--input", "-"], JSON.stringify(ruleset));
  console.log("Protected the branches.");
}

try {
  protect();
} catch (error) {
  const said = `${error.stderr ?? error.message}`.trim();
  console.error(`\nTHE BRANCHES ARE NOT PROTECTED. GitHub said: ${said}`);
  console.error(/Upgrade to|make this repository public/i.test(said)
    ? "A private repository needs a paid GitHub plan for this. Upgrade, make the repository public, or go without."
    : 'Run "npm run setup:github" again. If it keeps failing, add the rule by hand as SETUP.md describes.');
  process.exitCode = 1;
}

if (full && type === "local" && process.argv.includes("--pages")) {
  try {
    gh("api", `repos/${repo}/pages`, "--method", "POST", "-f", "build_type=workflow");
  } catch {
    console.log("Could not turn on Pages; check Settings > Pages (it may be on already).");
  }
  gh("variable", "set", "PUBLISH_PAGES", "--body", "true");
  console.log("The next merge into main publishes the app.");
}

const project = full && existsSync(".firebaserc") && JSON.parse(readFileSync(".firebaserc", "utf8")).projects?.default;
if (project) {
  gh("variable", "set", "FIREBASE_PROJECT", "--body", project);
  console.log(`Deployment is on for ${project}. It needs the FIREBASE_SERVICE_ACCOUNT secret; see SETUP.md.`);
}
