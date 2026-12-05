# Agent entry point

For development tasks, resolve `Shwhat/Agents` main to a commit and read
`.github/copilot-instructions.md`, `skills/INDEX.md`, and only the relevant
skills and references at that same commit through authorized GitHub access.
Read them directly into context, not into this checkout. Report access failures;
do not invent guidance or automatically synchronize instructions back to Agents.
Respect the user's scope and required approvals.

## Forge-specific requirements

- Do not use em dashes; the static tests enforce this.
- For changes to app behavior, keep the About guide, Capabilities and release
  notes current. Update README features and shortcut lists when affected.
- For delivered app changes, keep `ui/js/core.js`, `package.json` and
  `package-lock.json` versions aligned; use patch versions for fixes and minor
  versions for features.
- Preserve the project handoff's implementation history, decisions, blockers
  and next steps. Update it when delivering a build.
