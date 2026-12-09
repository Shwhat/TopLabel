# Agent entry point

For development tasks, resolve `Shwhat/Agents` main to a commit and read
`.github/copilot-instructions.md`, `skills/INDEX.md`, and only the relevant
skills and references at that same commit through authorized GitHub access.
Read them directly into context, not into this checkout. Report access failures;
do not invent guidance or automatically synchronize instructions back to Agents.
Respect the assigned worker role, scope and permitted operations. Local builds and relevant tests are allowed for authorized implementation. Return at the assignment boundary; integration and release are separate assignments.

## Forge-specific requirements

- Do not use em dashes; the static tests enforce this.
- At integration, for changes to app behavior, keep the About guide, Capabilities and release
  notes current. Update README features and shortcut lists when affected.
- For an authorized release, keep `ui/js/core.js`, `package.json` and
  `package-lock.json` versions aligned; use patch versions for fixes and minor
  versions for features.
- Preserve the project handoff's implementation history, decisions, blockers
  and next steps. Update it during integration when useful; do not mirror it.
