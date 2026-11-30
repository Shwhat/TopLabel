<p align="center">
  <img src="docs/assets/banner.svg" alt="TopLabel  -  Design it. Print it. Organize it." width="100%">
</p>

<h1 align="center">TopLabel</h1>
<p align="center"><strong>Self-hosted design software for 3D-printable Magic: The Gathering card storage.</strong></p>

<p align="center">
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
  <a href="#screenshots">Screenshots</a> ·
  <a href="#documentation">User guide</a> ·
  <a href="ui/about/19-release-notes.md">Release notes</a> ·
  <a href="https://github.com/Shwhat/TopLabel/issues">Report an issue</a>
</p>

## What is TopLabel?

TopLabel turns Magic: The Gathering set symbols into customizable, 3D-printable labels, patterned card dividers and complete modular drawer systems. Pick a set, customize the design, preview it in 2D or 3D, then export printable parts for your slicer. No manual drawing of set symbols or text is required.

Design individual toploader replacements or build an entire card catalog with interchangeable drawers, coordinated labels, dividers and housings. The browser-based workspace runs on your own server and keeps saved projects, profiles and preferences there.

<img src="docs/assets/feature-overview.svg" alt="Browse sets, design labels, customize dividers, build drawers, create engineering drawings and export for printing" width="100%">

## Recent updates

**Highlights through v0.28.2 (November 30, 2026)**

| Version | Highlights |
| --- | --- |
| **0.28.2** | Saved-data and drawing recovery safeguards; safer label saves and imports; handle validation; mesh checks; restored drawing documentation and PR tests. |
| **0.28.1** | Narrower frameless fronts preserve housing wall thickness; aligned front, holder and tray bottoms; fitted project labels and holders. |
| **0.28.0** | Global and per-section settings-tree expansion controls; unified front-style selector; independent housing construction settings and frame validation. |
| **0.27.0–0.27.1** | Adjustable per-drawer preview opening, divider/card depth and lift in percent or millimeters; level opening floors and improved handle blends. |
| **0.25.0–0.26.0** | Multiple labels and dividers per project; set-based drawer filling; independently configurable housing wall thickness. |
| **0.19.0–0.24.0** | Independent work-area views, interchangeable drawers, improved printable meshes, divider offsets, front edge profiles, handle fillets and per-part visibility/color controls. |
| **0.6.0–0.18.0** | Configurable drawer systems, coordinated projects, dockable workspaces, modular housings, magnet pockets, label holders and printer-volume splitting. |

See the [complete release notes](ui/about/19-release-notes.md). Container images are published through [GitHub Container Registry](https://github.com/Shwhat/TopLabel/pkgs/container/toplabel). The engineering drawing workspace is also present in the current main-branch source; see its separate section below.

## Features

| Feature | What you can do |
| --- | --- |
| **Set and symbol library** | Search and filter Magic sets from Scryfall; use mtg-vectors symbols, rarity variants, basic lands, watermarks and mana symbols. Refresh the cached library on demand. |
| **Automatic label design** | Generate set-name and code labels, including toploader replacements (76 � -  100 mm), card sizes, tiles and custom dimensions. Text wraps and scales automatically. |
| **Custom layouts** | Arrange text, symbols, set codes, mana pips and symbol grids in rows; drag, rotate, scale and nudge individual items. Save named layouts. |
| **Custom artwork and fonts** | Upload SVG symbols or TTF, OTF and WOFF fonts; choose from 33 bundled font families and detailed, silhouette or two-tone symbols. |
| **Multicolor printing** | Assign base, symbol and text to up to 16 filament slots; choose raised, inlaid, engraved and custom depth profiles. |
| **Card dividers** | Design adjustable tabbed or patterned dividers with front or double-sided content, including hexagon, circle, square, diamond, slot or solid patterns. |
| **Drawer systems** | Configure trays, housings, front styles, handles, holders, grooves, clearances, magnets and connectors; build a complete storage assembly. |
| **Projects and profiles** | Manage several labels and dividers in a project; assign labels to drawers, reuse saved designs and shared defaults, and save projects locally or on the server. |
| **Design workspace** | Use dimensioned 2D layouts, orbitable 3D previews, independent Assembly/Drawers/Labels/Dividers views, dockable panels, part visibility and saved workspaces. |
| **Engineering drawings (main branch)** | Separate drawing workspace with paper-sized views, component selection, dimensions, section views and drawing exports. |
| **Print and batch export** | Export 3MF, STL, OBJ, AMF, SVG, DXF and PNG; generate labels across sets, lands and watermarks in one multi-plate project or ZIP. |
| **Self-hosting** | Docker deployment for amd64 and arm64, accounts, saved preferences, undo/redo and a locally cached symbol library. |

## Design workflow

1. **Choose a set or symbol.** Search the library by name, code, type or year, or upload your own SVG.
2. **Customize the label.** Select dimensions, layout, text, fonts, symbol styles, depths and filament colors.
3. **Create dividers.** Match a drawer's usable space or design a standalone divider with a tab and patterned body.
4. **Build a drawer system.** Configure the housing and trays, assign labels, fit dividers and preview the assembled model.
5. **Review and export.** Check dimensions, select printable pieces, choose a printer build volume and open the exported files in your slicer.

## Drawer systems

- Configure rows and columns, one-piece or modular housings, vertical or horizontal card orientation, independent housing/tray wall thickness, clearances and depth.
- Choose surface, framed recessed or frameless recessed fronts, top-loading label holders, handles, chamfers, rounded edges and divider grooves.
- Assign project labels to individual interchangeable drawers; automatically fit labels and dividers where enabled.
- Preview each drawer opening and the position of its example card and divider independently of the printable geometry.
- Add optional rear magnet pockets, module connectors and perforated tray floors or side walls.
- Export the whole system or selected assemblies. Tray, face and holder form a printable body; handles remain separately colorable and labels remain separate inserts.

**Printability:** all-axis build-volume checks report oversized parts. Automatic splitting supports certain tray and housing cuts with closed flat faces for adhesive assembly; unsupported cuts stop with an error. Verify tolerances, magnet pause layers, mesh quality and joint strength in a slicer and with physical test prints. Adhesive joint strength has not been physically validated.

## Engineering drawings

The current main branch contains a dedicated Drawings view, separate from existing 2D and 3D design views. It supports front, side, top, isometric and configurable section views, millimeter dimensions, feature schedules, paper size, orientation, scale, margins and selected component scopes. Export a current sheet or all sheets as PDF, SVG, DXF or PNG (multiple non-PDF sheets are packaged in a ZIP).

The [drawing browser tests](tests/suites/31-drawings.mjs) cover page navigation, project settings and export formats. The [Engineering drawings guide](ui/about/10-engineering-drawings.md) describes the workflow and its dimensioning limits; the release notes now recover the previously omitted drawing history.

## Export formats

| Format | Best use |
| --- | --- |
| **Bambu Studio / OrcaSlicer 3MF** | Multi-part filament assignments, plate placement and multi-plate batch exports. |
| **Standard 3MF** | Color-capable exchange with other slicers. |
| **STL / per-color STL ZIP** | Single combined mesh or aligned meshes by filament slot. |
| **OBJ / AMF** | Geometry with color/material information. |
| **SVG / DXF** | Label top views and outlines; drawer view exports are wireframe projections and perspective views are not to scale. |
| **PNG** | Share the current preview. |
| **Drawing PDF / SVG / DXF / PNG** | Paper-sized engineering sheets from the separate Drawings workspace on main. |

See the [export guide](ui/about/12-export.md) for format details, printer settings and batch exports.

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

The complete user guide is available inside TopLabel under **Help → About TopLabel**. The source pages are available below.

| Resource | Description |
| --- | --- |
| [Overview](ui/about/01-overview.md) | Introduction and design principles |
| [Getting started](ui/about/03-getting-started.md) | First sign-in and first label |
| [Capabilities](ui/about/02-capabilities.md) | Current functionality and planned features |
| [Screen layout](ui/about/04-screen-layout.md) | Views, panels and settings |
| [Sets and library](ui/about/05-sets-and-library.md) | Symbol library, sets and uploads |
| [Label elements](ui/about/06-labels-and-elements.md) / [Layouts](ui/about/07-layout.md) | Custom label design |
| [Sizes and depth](ui/about/08-sizes-and-depth.md) / [Dividers](ui/about/09-dividers.md) | Geometry and patterns |
| [Export guide](ui/about/12-export.md) | Print and batch export options |
| [Keyboard shortcuts](ui/about/13-keyboard-shortcuts.md) | Workspace controls |
| [Accounts and storage](ui/about/14-accounts-and-storage.md) | Persistence and backups |
| [Technical guide](ui/about/17-technical.md) | Architecture and deployment |
| [Release notes](ui/about/19-release-notes.md) | Full version history |
| [Screenshot checklist](docs/SCREENSHOT-CHECKLIST.md) | Live missing screenshot backlog |
| [Project handoff](docs/HANDOFF.md) | Code map and development history |
| [GitHub Issues](https://github.com/Shwhat/TopLabel/issues) | Feedback and bug reports |

- Engineering drawings: a dedicated workspace with selectable Letter, Legal, Tabloid, A4 and A3 pages, orthographic/isometric/section views, overall dimensions and parameter schedules, plus PDF/SVG/DXF/PNG page exports. See the in-app Engineering drawings guide for dimensioning limits.
- Storage recovery protects unread saved data from overwrite, rejected imports retain the current project, and label saves preserve newer unsaved edits. Printable exports validate mesh topology and winding.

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

The interface follows the OpenSchem structure: `ui/index.html`, one `ui/style.css`, and the scripts in `ui/js` loaded in the order of `ui/manifest.txt`. See `docs/HANDOFF.md` for the code map and working rules.

For README screenshot maintenance, run:

```bash
node tools/screenshot-checklist.mjs
node --test tools/screenshot-checklist.test.mjs
node tools/screenshot-checklist.mjs --check
```

## Support and feedback

Star the repository if TopLabel is useful. Report bugs or suggest improvements through [GitHub Issues](https://github.com/Shwhat/TopLabel/issues). Include the application version, design type, steps to reproduce and relevant logs or screenshots; remove private details and credentials.

## Licenses and acknowledgments

TopLabel bundles three.js (MIT), opentype.js (MIT), Clipper (Boost Software License), Manifold (Apache 2.0) and 33 font families from Fontsource (SIL Open Font License); license files are in `ui/vendor` and `assets/fonts`. Set symbols are downloaded from mtg-vectors (Mozilla Public License 2.0) and set data from Scryfall. Magic: The Gathering symbols are property of Wizards of the Coast. TopLabel is not affiliated with Wizards of the Coast, Scryfall or mtg-vectors.
