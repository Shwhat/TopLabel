# ManaWorks Forge implementation progress

The pinned source is [Shwhat/Agents at 23fa66b20d3cc20b1913d4e87d0d120148db4017](https://github.com/Shwhat/Agents/tree/23fa66b20d3cc20b1913d4e87d0d120148db4017). This implementation follows `REBRAND-SPEC.md`, `BRAND.md`, `PLATFORM-DIRECTION.md`, the rebrand prompt, and the ManaWorks branding, 3D-printable SVG, and engineering drawings skills at that revision. The baseline is TopLabel main at `967699e`, which includes the custom drawing package changes.

| ID | Scope and acceptance | Status | Implementation and evidence |
| --- | --- | --- | --- |
| MW-01 | Source provenance and canonical assets | VERIFIED | The canonical icon, banner, tokens, black Arcane Core and black ring are vendored. `python tools/brand.py` builds the app config and manifest from the tokens. The browser regression test compares the bundled SVGs and icon with the source files. PNGs are derivatives of the canonical icon and banner. |
| MW-02 | Workspace chrome, navigation, About, authentication, icons, favicon, browser title, install manifest, themes, and messages | VERIFIED | Checked workspace in light and dark themes, narrow sign-in in both themes, manifest name and icon sizes, About and Help labels, and mobile Pages preview in Chromium. The auth form is shared by sign-in and account creation. The workspace uses a static shell while loading. |
| MW-03 | Both first-party symbols available alongside existing sources, with stable IDs and project persistence | VERIFIED | Layout > Symbol > Source includes `brand-arcane-core` and `brand-arcane-core-ring`. They are bundled separately from uploads and cached libraries. The Chromium suite selects both, undoes changes, reloads autosave, saves and reopens project JSON, and completes a library refresh. Position, rotation, scale, style and filament controls use the same layout item path as existing symbols. |
| MW-04 | Correct vector geometry, raised, inlaid and engraved output, engineering sheets and export identity | VERIFIED | Checked one filled region and three transparent cutouts for the core, two regions and four cutouts for the ring, and closed, consistently wound meshes at 72% scale, rotated 23 degrees and offset 2 mm. The focused tests check STL, standard 3MF, AMF, SVG and DXF generation, and Forge branding on PDF, SVG and DXF engineering sheets. A local drawing preview shows the ring and original title with the Forge footer. Physical printing and slicer-specific import were not performed. |
| MW-05 | In-place compatibility, existing data, stable provider IDs and independent deployment | VERIFIED | Started baseline, Forge and baseline again against the same directory. The same account session, saved label with custom legacy product text and cached Scryfall set were readable on each build with byte-equivalent JSON data. The rebrand adds static resources and a new symbol source, with no data migration or Vault integration. A baseline binary predates the two new symbol sources. |
| MW-06 | Accurate README, user docs, Pages source, release notes, screenshot inventory and Wiki audit | VERIFIED | Updated the bundled guide, README, unreleased notes, production Pages source and social image. The screenshot checklist registers workspace, sign-in, and drawing captures. The base branch no longer contains public application screenshots. Captures with fixture data were reviewed locally. Wiki is enabled in GitHub settings but its Git repository is uninitialized or inaccessible from the authenticated checkout. The checked-in guide is the maintained user documentation. |
| MW-07 | Review and publication gate | BLOCKED | GitHub Pages publishes `main:/docs`, and `.github/workflows/docker.yml` publishes container images on pushes to main. Merging would trigger those public outputs. Pending separate rollout authorization and resolution of the documented naming concern. |
| MW-08 | Final audit, regression tests and repository integration | TESTING | Go vet and tests, Go builds for Windows and Linux amd64/arm64, standalone HTML assembly, npm audit, screenshot checklist check and the focused Forge suite passed. Full browser regression and pull request checks are tracked separately. |

## Legacy compatibility identifiers

- Repository and Pages URLs retain `Shwhat/TopLabel` and `/TopLabel/`. The installed container image and tags, Compose project and service setup, container name and command, ports, volumes and mounts, Go module and npm package name, and `TOPLABEL_*` environment variables retain their current identities.
- Account and session storage, `toplabel_session`, `X-TopLabel`, `toplabel:` browser storage, API paths and existing file and provider identifiers are unchanged. Project JSON still uses `TopLabel project` and `TopLabel settings` format markers, and the project download extension remains `.toplabel.json`.
- Historical engineering and bug records retain references to the earlier product name. Saved text, artwork and titles remain user content.

## Review evidence

Local screenshots are under `build/` with names beginning `forge-`. They cover desktop light and dark, narrow sign-in light and dark, a generated drawing, and the mobile Pages preview. The upgrade and rollback smoke check used a locally built pre-rebrand binary and the checked-in library fixture.

## Current state and next action

Finish the full browser regression and confirm the GitHub pull request checks. Keep the review branch separate from `main` until the rollout gate clears.
