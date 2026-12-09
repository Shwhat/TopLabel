<p align="center">
  <img src="docs/assets/banner.svg" alt="ManaWorks Forge - Collect. Create. Organize. Build." width="100%">
</p>

<h1 align="center">ManaWorks Forge</h1>
<p align="center"><strong>Self-hosted design software for 3D-printable Magic: The Gathering card storage.</strong></p>

<p align="center">Part of <a href="https://github.com/Shwhat/ManaWorks">ManaWorks</a> &middot; Collect. Create. Organize. Build.</p>
<p align="center"><a href="https://shwhat.github.io/TopLabel/"><strong>Official project website</strong></a></p>

<p align="center">
  <a href="https://github.com/Shwhat/TopLabel/actions/workflows/pages/pages-build-deployment"><img alt="GitHub Pages deployment status" src="https://github.com/Shwhat/TopLabel/actions/workflows/pages/pages-build-deployment/badge.svg?branch=main"></a>
  <a href="https://github.com/Shwhat/TopLabel/pkgs/container/toplabel"><img alt="Docker container" src="https://img.shields.io/badge/Docker-amd64%20%7C%20arm64-2496ED?logo=docker&amp;logoColor=white"></a>
  <a href="ui/about/19-release-notes.md"><img alt="Application version" src="https://img.shields.io/github/package-json/v/Shwhat/TopLabel?label=version"></a>
  <a href="ui/about/01-overview.md"><img alt="User guide" src="https://img.shields.io/badge/Documentation-User%20Guide-2867C7?logo=gitbook&amp;logoColor=white"></a>
  <a href="https://github.com/Shwhat/TopLabel/stargazers"><img alt="GitHub stars" src="https://img.shields.io/github/stars/Shwhat/TopLabel?style=flat&amp;logo=github"></a>
</p>

<p align="center">
  <a href="#quick-start">Quick start</a> ·
  <a href="#features">Features</a> ·
  <a href="#drawer-systems">Drawers</a> ·
  <a href="#engineering-drawings">Drawings</a> ·
  <a href="#reliability-and-print-validation">Validation</a> ·
  <a href="#screenshots">Screenshots</a> ·
  <a href="#documentation">User guide</a> ·
  <a href="ui/about/19-release-notes.md">Release notes</a> ·
  <a href="https://github.com/Shwhat/TopLabel/issues">Report an issue</a>
</p>

## What is ManaWorks Forge?

ManaWorks Forge designs parametric card storage for Magic: The Gathering, including interchangeable drawers, patterned dividers and customizable labels. Pick a set, customize the design, preview it in 2D or 3D, then export printable parts for your slicer. No manual drawing of set symbols or text is required.

Design individual toploader replacements or build an entire card catalog with interchangeable drawers, coordinated labels, dividers and housings. Generate paper-sized engineering sheets, review model measurements and export multicolor printable parts. The browser-based workspace runs on your own server and keeps saved projects, profiles and preferences there.

<img src="docs/assets/feature-overview.svg" alt="Browse sets, design labels, customize dividers, build drawers, create engineering drawings and validate meshes before printable export" width="100%">

## Recent updates

**Highlights through v0.38.2 (December 7, 2026)**

| Version | Highlights |
| --- | --- |
| **0.38.2** | Center dowel holes in the rear wall and resize the wall with joint requirements. Previously printed housings may require reprinting. |
| **0.38.1** | Center screw-pocket holes and align insert pilots. Previously printed jointed housings may require reprinting. |
| **0.38.0** | Optional press/slip housing dowels and conservative rounded or chamfered pointed screw pockets. Physical fit testing required. |
| **0.37.0** | Optional peg flanges for straight round or square drawer-stop pins and matching bores. |
| **0.36.0** | Adjustable round or square drawer-stop pegs with holes up to 8 mm and a matching fit coupon. |
| **0.35.0** | Independent adjustable anti-tip guides and flush recessed drawer-stop pegs. Physical fit and retention testing required. |
| **0.34.2** | Edit drawer-stop retention and peg fit before enabling, including after a validation refusal. |
| **0.34.1** | Drawer-stop clearance errors identify the failing dimension and correction; exact inclusive minima handle floating-point rounding. |
| **0.34.0** | Optional removable drawer-stop pegs, blind housing tracks, revised anti-tip capture and a peg-fit coupon. Physical fit and load testing required. |
| **0.32.0** | Linked Toploader settings, exact label sizing, floor-aligned knob recesses, rounded angled grips, and collapsible drawer part groups. |
| **0.31.0** | Blended drawer and housing edges, adjustable screw mounts, layered card preview presets and opacity, bundled card backs, and divider-slot controls under Dividers. |
| **0.30.0** | Assembly settings, divider group controls, example card snapping, transparent 3D PNGs, angled pull blending and anti-tip guides. |
| **0.29.0** | Project download fallback, Mountain mesh repair, settings import with label assignments, slot-snapped preview positioning, automatic divider height, and a 3D orientation cube. |
| **0.28.2** | Protect saved data after read failures; preserve newer unsaved edits and the active project after rejected imports; invalidate stale drawings; improve handle clearance and fillet validation; repair inconsistent mesh winding and block invalid printable exports. |
| **0.28.1** | Narrower frameless fronts preserve housing wall thickness; aligned front, holder and tray bottoms; fitted project labels and holders. |
| **0.28.0** | Global and per-section settings-tree expansion controls; unified front-style selector; independent housing construction settings and frame validation. |
| **0.27.0–0.27.1** | Adjustable per-drawer preview opening, divider/card depth and lift in percent or millimeters; level opening floors and improved handle blends. |
| **0.25.0–0.26.0** | Multiple labels and dividers per project; set-based drawer filling; independently configurable housing wall thickness. |
| **0.19.0–0.24.0** | Independent work-area views, interchangeable drawers, improved printable meshes, divider offsets, front edge profiles, handle fillets and per-part visibility/color controls. |
| **0.6.0–0.18.0** | Configurable drawer systems, coordinated projects, dockable workspaces, modular housings, magnet pockets, label holders and printer-volume splitting. |

See the [complete release notes](ui/about/19-release-notes.md). Container images are published through [GitHub Container Registry](https://github.com/Shwhat/TopLabel/pkgs/container/toplabel). The drawing workspace is now documented in the [Engineering drawings guide](ui/about/10-engineering-drawings.md), including the previously omitted drawing development history in the release notes. No retrospective version numbers were assigned.

## Features

| Feature | What you can do |
| --- | --- |
| **Set and symbol library** | Choose built-in Arcane Core symbols or search and filter Magic sets from Scryfall; use mtg-vectors symbols, rarity variants, basic lands, watermarks and mana symbols. Refresh the cached library on demand. |
| **Automatic label design** | Generate set-name and code labels, including toploader replacements (76 x 100 mm), card sizes, tiles and custom dimensions. Text wraps and scales automatically. |
| **Custom layouts** | Arrange text, symbols, set codes, mana pips and symbol grids in rows; drag, rotate, scale and nudge individual items. Save named layouts. |
| **Custom artwork and fonts** | Upload SVG symbols or TTF, OTF and WOFF fonts; choose from 33 bundled font families and detailed, silhouette or two-tone symbols. |
| **Multicolor printing** | Assign base, symbol and text to up to 16 filament slots; choose raised, inlaid, engraved and custom depth profiles. |
| **Card dividers** | Design adjustable tabbed or patterned dividers with front or double-sided content, including hexagon, circle, square, diamond, slot or solid patterns. |
| **Drawer systems** | Configure trays, housings, front styles, handles, holders, grooves, clearances, magnets and optional screw joints; build a complete storage assembly. |
| **Projects and profiles** | Manage several labels and dividers in a project; assign labels to drawers, reuse saved designs and shared defaults, and save projects locally or on the server. |
| **Design workspace** | Use dimensioned 2D layouts, orbitable 3D previews, independent Assembly/Drawers/Labels/Dividers views, dockable panels, part visibility and saved workspaces. |
| **Engineering drawings** | Separate paper-sized workspace with component selection, front/side/top/isometric/section views, overall dimensions, parameter schedules and PDF/SVG/DXF/PNG exports. |
| **Print and batch export** | Export 3MF, STL, OBJ, AMF, SVG, DXF and PNG; generate labels across sets, lands and watermarks in one multi-plate project or ZIP. |
| **Model validation and recovery** | Check printable mesh topology and winding, prevent stale drawing exports, and protect saved designs after failed reads, saves or imports. |
| **Self-hosting** | Docker deployment for amd64 and arm64, accounts, saved preferences, undo/redo and a locally cached symbol library. |

## Design workflow

1. **Choose a set or symbol.** Search the library by name, code, type or year, or upload your own SVG.
2. **Customize the label.** Select dimensions, layout, text, fonts, symbol styles, depths and filament colors.
3. **Create dividers.** Match a drawer's usable space or design a standalone divider with a tab and patterned body.
4. **Build a drawer system.** Configure the housing and trays, assign labels, fit dividers and preview the assembled model.
5. **Review engineering drawings.** Select the project or individual components, generate views and section sheets, and inspect overall dimensions and schedules.
6. **Validate and export.** Check mesh warnings and printer build volume, select printable pieces, and open the exported files in your slicer.

## Drawer systems

- Enable removable round or square rear-corner retention pegs with optional flanges, adjustable hole size and fit, flush inside tops and blind housing tracks, with 15 mm retained depth by default, independent adjustable anti-tip guides, separate peg exports and a matching calibrated-fit STL coupon. This prototype feature requires physical fit and load testing.

- Configure rows and columns, one-piece or modular housings, vertical or horizontal card orientation, independent housing/tray wall thickness, clearances and depth.
- Choose surface, framed recessed or frameless recessed fronts, top-loading label holders, handles, chamfers, rounded edges and divider grooves.
- Assign project labels to individual interchangeable drawers; automatically fit labels and dividers where enabled.
- Preview each drawer opening and the position of its example card and divider independently of the printable geometry.
- Add optional rear magnet pockets, housing screw joints and perforated tray floors or side walls.
- Export the whole system or selected assemblies. Tray, face and holder form a printable body; handles remain separately colorable and labels remain separate inserts.

**Printability:** all-axis build-volume checks report oversized parts. Automatic splitting supports certain tray and housing cuts with closed flat faces for adhesive assembly; unsupported cuts stop with an error. Verify tolerances, magnet pause layers, mesh quality and joint strength in a slicer and with physical test prints. Adhesive joint strength has not been physically validated.

## Engineering drawings

Open **Drawings** in the Properties tree to switch to a dedicated paper-based workspace without replacing the 2D or 3D design views.

| Drawing option | Capabilities |
| --- | --- |
| **Views** | Front, side, top, isometric and configurable X/Y/Z sections. |
| **Scope** | Complete project, drawer system, label, divider or selected printable components. |
| **Paper** | Letter, Legal, Tabloid, A4 and A3; portrait/landscape; configurable margins and automatic fit or fixed scale. |
| **Dimensions** | Overall projected dimensions in millimeters, adjustable decimal precision and a paginated schedule of component bounds, origins and design parameters, including available pocket and groove data. |
| **Export** | Current page or all pages as PDF, SVG, DXF or PNG; multiple non-PDF sheets are packaged in a ZIP. |

Drawing settings and selected pages save with projects. Cached geometry and deferred view rendering improve navigation; a failed model rebuild invalidates previous drawings and blocks stale exports.

**Current limits:** these sheets are not fully dimensioned manufacturing drawings. Individual feature leaders, tolerances, hidden-line removal and section hatching are not yet provided. Verify geometry and dimensions before manufacturing. See the [Engineering drawings guide](ui/about/10-engineering-drawings.md) and [drawing browser tests](tests/suites/31-drawings.mjs).

## Reliability and print validation

Version 0.28.2 improves safeguards in everyday workflows:

- A failed saved-data read protects the affected store from replacement writes until a successful reload.
- Failed label saves leave the saved list unchanged, and newer edits retain their unsaved marker.
- Rejected project imports preserve the current project and its undo history.
- Curved-pull grip clearance and handle fillets are validated against their geometry.
- Printable exports check mesh topology and winding; designs with invalid meshes display warnings and cannot be exported as printable meshes. Vector outlines and preview images remain available.

The NEO winding and Mountain topology examples now pass printable mesh validation. See the [release notes](ui/about/19-release-notes.md) and [project handoff](docs/HANDOFF.md).

## Export formats

| Format | Best use |
| --- | --- |
| **Bambu Studio / OrcaSlicer 3MF** | Multi-part filament assignments, plate placement and multi-plate batch exports. |
| **Standard 3MF** | Grouped assemblies or separate colored parts without slicer profiles; check imported names, assignments and alignment, including height. Slicers may split or move parts. |
| **STL / per-color STL ZIP** | Single combined mesh or aligned meshes by filament slot. |
| **OBJ / AMF** | Geometry with color/material information. |
| **SVG / DXF** | Label top views and outlines; drawer view exports are wireframe projections and perspective views are not to scale. |
| **PNG** | Share the current preview. |
| **Drawing PDF / SVG / DXF / PNG** | Paper-sized engineering sheets from the dedicated Drawings workspace. |

See the [export guide](ui/about/13-export.md) for format details, printer settings and batch exports.

## Screenshots

Actual application screenshots will be added here in workflow order: **Set library → Labels → Dividers → Drawer systems → Engineering drawings → Export → Workspace**.

The [live screenshot checklist](docs/SCREENSHOT-CHECKLIST.md) tracks the views still needed. No mockups are presented as application screenshots.

## Quick start

### Docker Compose

**Requirements:** Docker Engine with the Compose plugin, persistent storage and internet access for the initial library download. Default host port: `8431`.

```bash
sudo mkdir -p /opt/toplabel/data
cd /opt/toplabel
sudo curl -fsSLo docker-compose.yml https://raw.githubusercontent.com/Shwhat/TopLabel/main/docker-compose.yml
sudo curl -fsSLo .env.example https://raw.githubusercontent.com/Shwhat/TopLabel/main/.env.example
sudo cp .env.example .env
sudo nano .env
sudo chmod 600 .env
sudo chown -R 65532:65532 /opt/toplabel/data
sudo docker compose config -q
sudo docker compose pull
sudo docker compose up -d
```

Open `http://SERVER_IP:8431` and create the first account. The first startup downloads the symbol library; look for "library refresh finished" in the logs.

```bash
sudo docker compose ps
sudo docker compose logs --tail=100
curl -I http://127.0.0.1:8431
```

A `303 See Other` redirect to `/login` is expected. If the port is occupied, set a different `TOPLABEL_PORT` before deployment. If you change the data directory, create it with the same ownership.

### Dockhand

Create the data folder with ownership `65532:65532` as shown above. Add a Git stack:

| Setting | Value |
| --- | --- |
| Repository | `https://github.com/Shwhat/TopLabel` |
| Branch | `main` |
| Compose path | `docker-compose.yml` |
| Container image | `ghcr.io/shwhat/toplabel:latest` |
| Host port | `8431` (configurable) |

Enter settings from [`.env.example`](.env.example), deploy and check the logs. For remote access, use an HTTPS reverse proxy or tunnel (for example Cloudflare Tunnel pointing to `http://SERVER_IP:8431`); keep public signup disabled unless needed.

### Configuration

| Variable | Default | Meaning |
|---|---|---|
| `TOPLABEL_PORT` | `8431` | Host port |
| `TOPLABEL_DATA_DIR` | `/opt/toplabel/data` | Host data folder |
| `TOPLABEL_SIGNUP` | `false` | Allow new accounts to sign up; the first account can always be created |
| `TOPLABEL_SECURE_COOKIE` | `auto` | Secure sign-in cookie: `auto`, `always` or `never` |
| `TOPLABEL_VECTORS_REPO` | `Investigamer/mtg-vectors` | Repository the symbols are downloaded from |
| `TOPLABEL_AUTO_REFRESH` | `true` | Download the library when the server starts with none |

## Updates and backups

Back up your data before updating. In Dockhand, pull and redeploy the stack or configure automatic image updates and optional Git auto-sync. For CLI installations:

```bash
cd /opt/toplabel
sudo docker compose pull
sudo docker compose up -d
sudo docker compose logs --tail=100
```

Preserve the data directory and configuration; never run `docker compose down -v` as part of an update. Copy the data folder, environment values or `.env`, and Compose file; keep an off-host copy. The downloadable library cache may be excluded and refreshed later. Stop the app or use a consistent snapshot when backing up active data.

```bash
sudo tar czf toplabel-backup-$(date +%Y%m%d).tar.gz -C /opt/toplabel data .env docker-compose.yml
```

The example assumes a CLI installation with the default directory and an existing `.env`; Dockhand users should separately preserve their stack configuration.

## Documentation

The complete user guide is available inside ManaWorks Forge under **Help → About ManaWorks Forge**. The source pages are available below.

| Resource | Description |
| --- | --- |
| [Overview](ui/about/01-overview.md) | Introduction and design principles |
| [Getting started](ui/about/03-getting-started.md) | First sign-in and first label |
| [Capabilities](ui/about/02-capabilities.md) | Current functionality and planned features |
| [Screen layout](ui/about/04-screen-layout.md) | Views, panels and settings |
| [Sets and library](ui/about/05-sets-and-library.md) | Symbol library, sets and uploads |
| [Label elements](ui/about/06-labels-and-elements.md) / [Layouts](ui/about/07-layout.md) | Custom label design |
| [Sizes and depth](ui/about/08-sizes-and-depth.md) / [Dividers](ui/about/09-dividers.md) | Geometry and patterns |
| [Engineering drawings](ui/about/10-engineering-drawings.md) | Paper, sections, dimensions and drawing exports |
| [Colors](ui/about/11-colors.md) / [Fonts](ui/about/12-fonts.md) | Filament palettes and typography |
| [Export guide](ui/about/13-export.md) | Print and batch export options |
| [Keyboard shortcuts](ui/about/14-keyboard-shortcuts.md) | Workspace controls |
| [Accounts and storage](ui/about/15-accounts-and-storage.md) | Persistence, recovery and backups |
| [Messages](ui/about/16-messages.md) | Warnings and troubleshooting |
| [Technical guide](ui/about/18-technical.md) | Architecture and deployment |
| [Release notes](ui/about/19-release-notes.md) | Full version history |
| [Screenshot checklist](docs/SCREENSHOT-CHECKLIST.md) | Live missing screenshot backlog |
| [Screenshot maintenance](docs/SCREENSHOT-MAINTENANCE.md) | Capture and release-review workflow |
| [Project handoff](docs/HANDOFF.md) | Code map and development history |
| [GitHub Issues](https://github.com/Shwhat/TopLabel/issues) | Feedback and bug reports |

## Keyboard shortcuts

| Keys | Action |
|---|---|
| Ctrl+N, Ctrl+O, Ctrl+S, Ctrl+Shift+S | New label, open, save, save as |
| Ctrl+Shift+N | New divider |
| Ctrl+E | Export |
| Ctrl+Shift+E | Export many |
| Ctrl+Z, Ctrl+Y | Undo, redo |
| Ctrl+L | Add a text row |
| 2, 3, B | 2D layout, 3D preview, both |
| F | Fit the label in the view |
| G | Layout guides on or off |
| / | Search the set list (Up, Down and Enter to pick) |
| Arrows, Shift+arrows | Move the item picked in the 2D layout by 0.1 mm or 1 mm |
| Delete | Remove the item picked in the 2D layout |
| Esc | Close a menu, dialog or the About screen |
| F1 | Keyboard shortcuts |

## Development

- `go test ./...` runs the server tests.
- `npm install` then `npm test` builds the server, starts it with the test library in `tests/fixtures` and a fake GitHub and Scryfall, and runs the browser tests in headless Chromium. `npm test -- export` runs suites whose name contains "export".
- `python3 tools/about.py` rebundles the About guide after editing `ui/about/*.md`.
- `node tools/fonts.mjs` downloads the built-in fonts again into `assets/fonts`.
- `python3 tools/assemble.py` writes the assembled page to `build/toplabel.html`.

The interface follows the OpenSchem structure: `ui/index.html`, one `ui/style.css`, and the scripts in `ui/js` loaded in the order of `ui/manifest.txt`. See [the handoff](docs/HANDOFF.md) for the code map and [the agent entry point](AGENTS.md) for project instructions.

For README screenshot maintenance, run:

```bash
node tools/screenshot-checklist.mjs
node --test tools/screenshot-checklist.test.mjs
node tools/screenshot-checklist.mjs --check
```

## Support and feedback

Star the repository if ManaWorks Forge is useful. Report bugs or suggest improvements through [GitHub Issues](https://github.com/Shwhat/TopLabel/issues). Include the application version, design type, steps to reproduce and relevant logs or screenshots; remove private details and credentials.

## Licenses and acknowledgments

ManaWorks Forge bundles three.js (MIT), opentype.js (MIT), Clipper (Boost Software License), Manifold (Apache 2.0) and 33 font families from Fontsource (SIL Open Font License); license files are in `ui/vendor` and `assets/fonts`. Set symbols are downloaded from mtg-vectors (Mozilla Public License 2.0) and set data from Scryfall. Magic: The Gathering symbols are property of Wizards of the Coast. ManaWorks Forge is not affiliated with Wizards of the Coast, Scryfall or mtg-vectors.
