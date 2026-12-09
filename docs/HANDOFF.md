# ManaWorks Forge handoff

## Grouped standard 3MF in 0.39.0

The new default for fresh preferences and batch projects writes core assemblies,
colors and model placement without slicer project profiles. Existing saved
format choices remain. The 3MF serializer now preserves available vertex
precision. Bambu Studio 2.9.1.70 and OrcaSlicer 2.5.3 CLI imported a tested
grouped label as one filament and lost names or assignments. PrusaSlicer 2.9.7
CLI split the assembly and, by default, moved raised parts to the bed. Verify
all imported part alignment, including height. Additional beds are model
coordinates, not slicer plates. Fresh project exports now identify Forge as
their creator and imported in Bambu and Orca CLI samples that previously
failed. GUI behavior is not verified. Drawer 3MF, OBJ and AMF exports use a guarded
exact-degeneracy repair. A 43-mesh experiment preserved sampled components
and solids; unsafe repairs raise an error. Standard 3MF, OBJ and AMF use higher-precision
placement after Float32 placement reintroduced degenerate triangles in a
magnet sample. STL remains unchanged. Existing mesh degeneracies
in other paths, overlaps, performance work and physical testing remain open
in the [export tracker](IMPLEMENTATION_PROGRESS.md).
An actual Bambu-compatible label export with project colors disabled kept
part slot metadata and no project settings file. Bambu CLI sliced it using
two explicitly supplied profiles and colors, but used one filament without
the explicit colors. CLI settings take priority; GUI profile preservation
and the source of the owner's reported override remain unverified.
The no-project-colors drawer failed to slice without arrangement on the P2S
plate; with arrangement and explicit synthetic two-color profiles it sliced
with slots 1 and 8 and reported 535 changes. This is not a validated intended
material or physical-print comparison.
OrcaSlicer CLI likewise sliced both fresh color-disabled files with explicitly
supplied profiles and colors, using the expected tool slots; the drawer
required arrangement. Neither CLI experiment establishes GUI behavior.
Separating that same drawer's unchanged meshes onto two test-only plates
eliminated the synthetic scenario's estimated filament changes, at the cost
of a second print cycle. This is not a physical-print result or an automatic
change to the exporter.
Actual binary STL downloads confirm 224 exact zero-area faces in the sampled
combined drawer and none in the sampled label. The drawer export dialog warns
when either STL format is selected; a safe STL repair remains open.
A test-only ASCII STL built from cleaned AMF coordinates contained no exact
zero faces, but PrusaSlicer CLI removed 14 degenerate faces and reported open
edges on import. Do not treat ASCII serialization alone as a verified repair.
An opt-in post-Float32 Manifold round-trip experiment covers 43 meshes.
Two 2 by 2 magnet handles still have one zero-area face each, and a
one-column loop handle has changed nonzero triangle sets. Two test-only STL
candidates imported as manifold in PrusaSlicer CLI, but this does not prove
feature preservation or repair the production STL. A second guarded cleanup
removed the two remaining zero faces and had zero Boolean difference from
the corresponding round-trip solids. A test-only 2 by 2 STL then imported
as manifold in PrusaSlicer CLI. Exact signed planar-area comparisons show
the candidate loop-handle surface differs from the quantized input, so
feature preservation remains unverified and this approach is not shipped.
Direct cleanup after quantization passed 43 synthetic meshes but rejected
the actual default pull-out handle, with one four-face edge and two invalid
vertex links after attempted cleanup. A zero pull-out sample passed, but
do not change pull-out automatically as a workaround. See the benchmark.
Reproduce with
`$env:FORGE_STL_EXPERIMENT = '1'; npm test -- 32-quantized-stl-experiment`.
See the benchmark for capture instructions and limitations.
Rectangular slabs with zero, one or three through-holes meet their tested
triangle budgets. Three aligned holes previously produced zero-area faces and
winding errors. A validated rotated-copy retry preserves original outline
coordinates; a failed retry warns in the preview and blocks printable export.
Four rounded-slab samples also meet a 0.02 mm radial deviation target and
segment-derived triangle budgets in serialized 3MF. This is not a general
curve-tolerance guarantee.
See the benchmark and tracker for remaining geometry limitations.

The opt-in check is `FORGE_MESH_EXPERIMENT=1 npm test -- 32-zero-face-experiment`
in a shell supporting that environment syntax; in PowerShell set
`$env:FORGE_MESH_EXPERIMENT = '1'` before running the npm command. Next,
validate further configurations and post-serialization meshes, investigate
the remaining formats and handle/body overlap without changing fit, and
reproduce native-profile preservation in slicer GUIs. PR #59 is a partial
delivery, not completion of the export specification; continue the open work
after integration.

## Export warning in 0.38.3

The Export dialog and About guide now disclose that project colors include
PLA filament types and require slicer profile, assignment and placement checks.
This does not fix the Bambu project import crash, neutralize the default
export, repair zero-area faces or verify physical prints. The current
[export tracker](IMPLEMENTATION_PROGRESS.md) and
[benchmark report](FORGE_3D_EXPORT_BENCHMARK.md) record the incomplete work.

## Centered dowels and adjustable rear walls in 0.38.2

Press and slip dowel axes now use the midpoint of the actual rear wall. The
minimum wall also protects the surrounding skin at rounded and chamfered
housing edges. Without magnets, the wall follows joint requirements above the
editable minimum; older designs preserve their previous wall as that minimum.
Screws and magnets may still prevent shrinking. Matching housings printed before
0.38.2 may need reprinting. Physical fit and joint strength remain unverified.

## Centered screw-pocket holes in 0.38.1

The screw bore is centered between the inner pocket edge and the rear opening;
insert pilots use the same axis. The minimum rear wall increases as needed to
preserve insert and pocket material. Existing depth-driver behavior is retained.
Screw or dowel holes may not align with jointed housings printed before 0.38.1;
test fit or reprint matching housings. Physical fit remains unverified.

## Housing dowels and pocket blends in 0.38.0

Optional press/slip dowels support identical stacked or side-by-side housings,
alone or alongside screw joints. Screw pockets can use rounded or chamfered
pointed blends sized with conservative clearance envelopes. The rear wall and
collision-aware offsets adapt while preserving the chosen depth driver. Dowels
align but do not positively retain the housings. Physical pin fit, driver access
and joint strength remain unverified and require test prints.

## Optional peg flange in 0.37.0

The Peg flange switch defaults on for new and existing designs. Turning it off
produces straight round or square pins, straight bores without head recesses or
removal notches, and a matching fit coupon. Peg tops remain flush inside the
drawer with 2 mm projection underneath. Physical fit and access for removal
without a notch must be tested before relying on the stops.

## Adjustable stop pegs in 0.36.0

Drawer stops offer round or square shafts and matching bores from 3.8 to 8 mm.
Peg fit adjustment changes the shaft relative to the selected hole, while the
coupon uses the selected shape and three adjacent hole sizes. Track width,
head recesses and corner locations follow the peg. Legacy projects preserve
their 4 mm round shafts. The three reported recurring advisory warnings are
removed; absent guides still produce a specific warning. Physical peg fit,
removal, retention and loaded anti-tip capture remain unverified.

## Independent anti-tip and flush pegs in 0.35.0

Stops and anti-tip guides have independent switches. Guide projection, gap,
setback and lead-in are adjustable under Assembly > Anti-tip guides; legacy
stop-enabled documents retain their previous guide geometry. Conflicts omit the
guides with warnings instead of blocking stops. Peg heads now recess flush with
the inside floor, with a tool notch and 2 mm projection underneath. The peg and
fit coupon follow the selected floor thickness; old raised-head pegs are not
interchangeable. Physical fit, peg removal, retention and loaded anti-lift
capture remain unverified. See [implementation progress](IMPLEMENTATION_PROGRESS.md)
for current validation and integration status.

## Drawer-stop settings access in 0.34.2

Retained depth and peg bore diameter were hidden until stops were enabled, but
validation could refuse enabling until retained depth was changed. Both fields
now remain visible and editable while stops are off. Geometry and safety checks
are unchanged. The end-to-end regression recreates the reported requirement of
more than 15.4 mm, refuses the 15 mm enable, edits the visible fields to 16 mm
and 4.1 mm while disabled, and then enables and builds the pegs successfully.
It failed against 0.34.1 specifically because the retained-depth field was hidden.
Local verification passes all 11 stop tests, 6 static checks, Go vet/tests,
dependency audit and 4 screenshot-tool tests. The standalone HTML assembles.

## Drawer-stop diagnostics in 0.34.1

A reported combined anti-tip/peg warning did not identify which safety check
failed. The shared browser was not the failing project and its settings were
unavailable, so that exact configuration has not been reproduced. Validation now
reports the specific dimension, current value, required limit and corrective
setting for all six capture/clearance checks. Physical limits are unchanged;
inclusive wall and peg-tip minima use the existing 0.000001 mm numeric tolerance
convention so exact boundary values are not rejected by floating-point rounding.
Focused tests cover each error and a successful correction, plus inclusive
boundaries and values 0.001 mm below them. Fit and load testing remain required.
Local verification passed 10 retention tests, 6 static checks, Go vet/tests,
dependency audit and 4 screenshot-tool tests. The standalone HTML assembles.

## Drawer retention stops in 0.34.0

Optional removable retention pegs are under Assembly > Drawer stops. The default
15 mm retained depth is measured from the housing opening plane to the drawer's
outside rear face. Stops remain off in new and saved designs until selected.
Two solid rear-corner pads and calibrated bores accept separate head-down pegs;
blind 2 mm housing tracks retain at least 1 mm of skin. Track width follows the
full lateral play, giving 4.9 mm at the default clearance instead of the original
fixed 4.6 mm proposal. Flat contact faces keep stop travel consistent across
lateral movement. The enabled mechanism requires the revised 3 mm anti-tip
projection, 0.3 mm gap, 1 mm setback and 2 mm lead-in; disabled designs retain
their original guide geometry.
The built-in project's wide divider needs tray wall thickness increased from
3.1 to 4.1 mm to clear the revised guides. The focused test reproduces the error,
applies that correction and checks actual divider/housing intersection volumes.

The shared calculations and worker operations live in `ui/js/drawer-stops.js`.
Stop fields are included in tray-cache dependencies; changed bore sizes rebuild
the template, and appearance-only edits recolor the separate pegs without
rebuilding. Pads suppress only nearby perforations. Track cutting runs in a
cancellable worker after housing blends and screw joints. Oversized stop-bearing
parts cannot be automatically split. Preview opening stops at the calculated
limit and the peg objects follow their drawer. A separate STL fit coupon uses
one, two and three notches for 3.9, 4.0 and 4.1 mm bores.

See [the specification](DRAWER_STOP_SPEC.md) and the drawer-stop section of
[implementation progress](IMPLEMENTATION_PROGRESS.md) for validation evidence.
Version 0.34.0 passed all 328 browser regressions, including 8 focused stop tests,
Go vet/tests, the dependency audit and 4 screenshot-tool tests. The assembled
standalone HTML built the paired pegs and passed fused printable-mesh validation.
Screenshot inventory is current; the new documentation capture remains needed.
Physical installation access, press fit, repeated wear and loaded strength still
require test prints. The previous guide load test does not rate this revised
15 mm-retention mechanism.

The separate geometry performance specification, in progress through 0.33.22, is
not complete. See [the performance investigation](GEOMETRY_PERFORMANCE.md)
and [implementation progress](IMPLEMENTATION_PROGRESS.md) for measurements,
remaining requirements and the next action.

Optional rear housing screw joints replace bridge connectors. Pilot fit,
right-angle driver access and joint strength still need physical test prints.

Opt-in diagnostics now include time spent in Manifold `getMesh`, both locally
and in drawer workers. Manifold evaluates lazy operations there, so this is a
combined evaluation and extraction measurement, not an isolated Boolean time.
The assembled 0.33.21 standalone HTML built a one-drawer loop-handle model
with valid indexed topology and reported the new worker timing.
An earlier Bambu CLI probe overwrote a pre-existing untracked `result.json` in
the original checkout; no exact backup was found. Preserve its current state.
Run future slicer probes in a dedicated session-local working directory.
The next candidate is repeated divider preview geometry: the current 2 x 2
sample uses 12 separate geometries and 1,845,024 attribute and index bytes.
No divider-sharing implementation has been made or validated.

Assembly preview keys omit assigned label and divider base, symbol and grid
slots, and text or mana slots when all groups have valid slots and their membership is unchanged. Cache hits update the
matching printable mesh and part slots per drawer, including two-tone and
divider back parts, while retaining the model and preview geometry. Grouped text
and mana part identities and transformed preview identities follow current slots.
Other label and divider inputs remain part of the key; splitting or merging
groups rebuilds the assembly.
The default text slot is also excluded when a row-based design does not use it;
legacy layouts retain it because normalization may create text rows from it.
Row-based layout names and preset identities are excluded as well; legacy
layouts retain them because normalization uses those fields.

## Drawer preview performance in 0.33.1

Drawer filament and card appearance changes reuse the existing preview model.
Identical assigned label designs reuse label mesh generation within one drawer
build; each placed label has independent arrays. Manufacturing resolution is
unchanged. Shaped-front and handle worker results are reused only when their
relevant settings, descriptors and input meshes match. This is a partial optimization,
not a complete dependency graph. A single tray template is also reused when
its dimensions, front trimming and tray-construction settings match, with independent
placed mesh arrays. Update the tray dependency list if construction starts using
additional drawer settings. Shaping also excludes label assignments from its settings key
and keys only the settings used by its worker, but still checks dimensions,
actual input meshes and shape descriptors. Update the shaping dependency list
if the worker or front-bounds function starts using additional drawer settings.
Housing meshes are included only when the worker shapes framed recessed
housing corners; the same predicate is used by the worker and its cache.
Without housing shaping, the previous build's per-drawer groups also retain
results only for matching descriptors, handle settings and exact input meshes.
Update those dependencies if per-drawer shaping starts using other settings.
Assembly preview and tray keys exclude inactive magnet dimensions when the
magnet count is zero. Validation still runs on preview hits; enabling magnets
and changing active magnet inputs invalidate the relevant caches.

Version 0.33.2 retains one label template across builds, invalidating it for
document, short-name, library, upload or asset-load-failure changes. Failed or
aborted builds do not populate it. Drawer preview caching also includes short
names so updated text cannot leave a stale assembly.
Detailed tray construction and front-wall trimming run in a cancellable worker;
since 0.33.3, simple and detailed perforated trays also run there using the same
Clipper operations. Solid simple trays still use the direct path. Clipper,
Three.js and Manifold sources are separately assembled for both server and
standalone HTML so the worker can reuse them. The same triangulation and
Manifold operation are used for printable output.
The preview retains indexed mesh buffers and uses flat shading when WebGL2
or both required WebGL1 extensions are available. The previous non-indexed
normal-buffer path remains the fallback; manufacturing meshes are unchanged.
One project-divider template is retained across drawer builds and invalidated
by document, short-name or asset changes. Placed meshes remain independent.
Template-derived tray previews can share one geometry while retaining separate
materials and transforms. Before sharing, preview coordinates are checked
against the placed mesh within 0.0001 mm after float32 offset rounding;
preview placement checks again.
Replacing a tray's position or index arrays, as when cutting a purchased knob
mount, prevents sharing. Printable arrays remain independent. Geometry
disposal follows the last visible user; the fallback renderer also shares its
non-indexed geometry. This reduces preview buffer duplication, not draw calls
or printable triangle counts.
Repeated labels derived from the same label-part template use the same
preview-sharing checks. Each placed label keeps its own printable arrays and
material; differing templates or placements outside the coordinate bound
retain independent preview geometry.
Label and divider previews retain separate model and mesh caches. Unchanged
designs and base, symbol and grid filament changes, and text or mana filament
changes that preserve grouping, reuse those meshes. Changes to grouping and
other slot changes still rebuild. Text and mana color changes also rebuild if
existing warnings name an old slot.
After a geometry edit, byte-identical label and divider meshes with matching
identity and filament retain their preview buffers. A separate preview-only
part cache avoids meshing when the part key, solid and slabs match exactly.
It retains up to 12 entries and an estimated 8 MiB of keys and mesh arrays;
failed meshing and superseded builds do not add entries. Export uses the resulting
printable meshes and still validates their topology.
Each label or divider model also retains its own weak ring-tree cache between
contact checking and meshing. Path lengths and coordinates are checked before
reuse, and the cache becomes collectible with the model.
Label and divider preview keys omit the document title when a set is selected;
without a set, name and short-name text sources can use that title.
Text blocks additionally use an eight-entry bounded outline cache keyed by font,
text, layout and style. A separate bounded SVG cache checks symbol and mana
contents and style. Transformed geometry and exports still regenerate.
For opt-in diagnostic snapshots, add `?geometryDiagnostics=1` to the URL and
call `window.forgeGeometryDiagnostics.snapshot()` in the browser console.
Label and assembly preview misses report changed dependency paths and asset
references. See the investigation for metric limitations.

## Guidance migration (2026-12-04)

Reusable screenshot procedures are consolidated in the private [Agents screenshot-management skill](https://github.com/Shwhat/Agents/blob/main/skills/screenshot-management/SKILL.md). The [local adapter](SCREENSHOT-MAINTENANCE.md) retains Forge's paths and commands. App-specific guides, rules, tooling and data remain here. The owner approved this documentation-only migration without an application version bump or release build. Four screenshot tests, regenerated checklist freshness, unchanged generated content, link checks and diff checks passed locally. Integrate Agents before the consumer changes; the migration PR records publication status. No external handoff mirror was updated.

## ManaWorks Forge identity and symbols in 0.33.0

Run `python tools/brand.py` after synchronizing the pinned tokens and SVGs in `assets/brand`. The two built-in sources live in the app bundle, so replacing the downloaded library cannot remove them. The project format, cookie, browser storage prefix and deployment identifiers retain their existing values. See the [implementation tracker](IMPLEMENTATION_PROGRESS.md) for evidence and the rollout gate.

## Top loader locking and hardware in 0.32.0

Applying the Assembly Toploader preset enables the matching holder, preview and project label lock. The lock uses an exact 76 x 100 x 1.6 mm label envelope in vertical orientation, including flush artwork. The holder applies the configured clearance and follows rotation. Holder width now depends on the front face. Purchased-knob recesses sit above the inside floor and under the holder opening. Angled grip blending rounds the top and bottom grip edges before the attachment fillet. Legacy printed handles retain their geometry after their removal from the Style picker.

## Drawer finishing and card previews in 0.31.0

Housing guides extend from the 0.4 mm gap above the tray to the housing ceiling. The housing follows the front edge style and retains square lower inside opening corners. Front rear-side blends stop at the tray walls. Purchased knob mounts cut the screw hole and adjustable inside countersink through a solid drawer front. The inside rim style is independent of the vertical corners.

The Cardbacks folder supplies bundled raster images to both the server and standalone HTML. Legacy WUBRG and Alpha image IDs still resolve. Top loader, sleeve and card previews use fixed dimensions and independent opacities. The Divider slots section sits under Dividers and writes dimensions to the drawer's history while refitting auto-sized dividers.

## Assembly and preview changes in 0.30.0

Assembly owns the starting preset, front style and front edge settings. Saved custom and framed fronts retain their geometry. Divider parent opacity multiplies child opacity, and parent visibility masks individual child choices. The example card can track the divider's front face as its slot changes. Anti-tip guides are joined to the housing as printable geometry. New designs enable the guides when there is room. Existing projects can enable them in Assembly. The anti-tip guides were load-tested in a physical print at 75% extension.

The custom drawing package workflow is complete, including saved page settings, reordering, deletion, duplication, selected-page export and all-pages export.

## Project workflow and mesh fixes in 0.29.0

The [November 30 bug list](BUG_LIST_2026-11-30.md) is implemented. Mountain's base and inlay now derive from an outline with the point contact cleared, so both pass the existing printable mesh validator. Drawer settings JSON restores the dependency designs by project id, with opacity and filament colors saved to user preferences. Automatic divider height is used when fitting a divider to drawers. Saved legacy divider depth settings migrate to slot numbers on project open.

## Audit fixes in 0.28.2

Audit items 10-18 are addressed. `SAVED_READ_ERRORS` blocks writes to stores that failed to load until a successful reload. Label saves stage snapshots, serialize their writes, commit saved ids/lists after success, and clear dirty only for unchanged active documents. `initProject` rolls back project/document/id/dirty/history references after late rejection. Drawings retain design and label snapshots; page refresh and export require a matching snapshot, and generation errors clear cached drawing data.

Curved pulls now validate automatic grips with the existing curvature constraint. Fillet limits follow projection and automatic edges reduce them. `meshTopology` repairs winding on closed label meshes and validates triangle use counts. Invalid meshes warn in the model and are blocked from printable exports. NEO is repaired; the Mountain topology defect in item 19 remains open and protected, not marked repaired.

The engineering drawing guide documents actual capabilities and limits. Release notes recover omitted merged drawing changes without assigning invented historical versions. PR validation runs browser tests, Go checks and npm audit with read-only permissions; publishing stays in the separate main-branch workflow. Playwright is pinned to 1.65.1. No keyboard shortcuts changed.

## Front junction fixes in 0.28.1

Implemented items 8 and 9 after the user confirmed narrowing frameless fronts and aligning the blue lower border with the tray bottom to cover the red strip. Frameless bounds now use the original opening minus the side/top gap, and `drawerHousing` only cuts front seating recesses for framed fronts. Full side, top and shared walls remain intact for frameless fronts.

All front and holder bottoms use the tray bottom (`clearance` above the housing floor). This supersedes the 0.27.1 bottom-front-gap rule: `frontGap` now controls sides and top, independently of tray fit clearance. The floor stays level. `fitDrawerFrontAttachments` shares the holder and handle fit rules between property edits, defaults and normalization of frameless designs. Reopening a project whose holder was reduced refits its automatically sized project designs. Automatically fitted project labels also shrink when necessary rather than extending beyond a newly narrowed holder. `36-front-junctions.mjs` measures intact walls, front fit, aligned bottoms, STL bounds and a single connected printable body, and checks reopening oversized holders.

## Settings tree and housing review in 0.28.0

Implemented items 5-7 of the [archived upgrade plan](https://github.com/Shwhat/TopLabel/blob/3b6745d5bb0d1bbb4cfc0cf0d5f68eb34ecd3669/docs/UPGRADE_BUGS_AND_UPGRADES.md). Properties has global and per-main-section expansion controls. `PROPERTY_DETAIL_OPEN` tracks nested details and `PROPERTY_SCOPE_OPEN` retains bulk choices for sections populated later. Drawing and preview control replacement restores their expansion state. Only newly created details restore cached state, so a refresh cannot close an existing section before its native toggle event is delivered. Tree buttons prevent summary navigation and never select a design, change the workspace view or rebuild geometry.

Housing construction now contains housing walls, color and tray clearance. Drawer front uses `drawerFrontStyle` and `setDrawerFrontStyle` to coordinate standard overlap, alignment and recess choices. Custom width remains under Advanced; old documents retain their underlying geometry. `drawerFrameActive` gates all frame validation. `fitDrawerFrame` explicitly repairs an inactive stored width when switching to framed fronts and reports the new width. If the wall and front gap leave no room for a 0.4 mm frame, the edit is refused and the prior style is restored. Independent gaps and 0.27.1 floor geometry remain intact. No keyboard shortcuts changed.

## Housing and blend ridges in 0.27.1

Implemented items 2-4 of the archived upgrade plan. Recess floors start at the actual opening floor. Aligned recessed front bottoms use `frontGap`, independently of tray `clearance`, as confirmed by the user. Front bounds, holders and handle placement use that front bottom. Recessed multi-row top bounds also use the front gap independently. Frameless shared openings retain their intentionally open face between rows. Surface and unaligned front placement retain their prior behavior.

Handle fillets sample the original handle section at each depth (16 intervals), offset each convex attachment profile with 48-segment round joins and hull adjacent sections. This removes the old jump from a constant face section to a curved handle. Disconnected feet remain separate. Regression tests measure actual side and bottom clearances, flat floors after a printable STL roundtrip, and blend continuity, closure and separate coloring across all six handle styles.

## Adjustable preview positions in 0.27.0

`PROJECT.preview` stores per-row-column preview positions independently of design documents. `preview.js` normalizes the settings, measures travel and object bounds, renders controls in Model visibility and opacity, and translates copies of assembled meshes. Full drawer opening uses tray length, front-to-back positioning uses usable interior depth, and lift uses the displayed object's height. Percent/mm switching preserves physical distance. The bottom-right drawer defaults to 50% and others to closed. Divider and card defaults retain their previous automatic placement. Position changes update existing Three.js object transforms, preserve the camera and skip solid rebuilds. Model/export meshes stay untouched. Current-view image exports continue to depict the preview. Project saves, files, profiles and autosaves include preview settings.

## Housing wall upgrade in 0.26.0

Implemented item 1 of the archived upgrade plan. Housing side, top, bottom and shared walls now use `drawers.housingWall`, default 3 mm, independently of tray walls and overlap. Front sideways reach and opening-height allowance derive from half the housing wall. The hidden front surround setting is removed. Recessed frame width plus edge gap must be less than half the housing wall, so the default 3 mm housing may require a smaller gap or a thicker wall for a framed front. New drawer frame width defaults to 1 mm. Housing walls accept 0.8 to 10 mm, subject to the frame limit.

## Project

ManaWorks Forge is the self-hosted [ManaWorks](https://github.com/Shwhat/ManaWorks) workspace for designing printable labels, dividers and parametric card drawers. It generates engineering drawings from current geometry and exports printable parts for slicers. The set library uses Scryfall and mtg-vectors. Source control remains in [Shwhat/TopLabel](https://github.com/Shwhat/TopLabel). The original specification remains `TopLabel-spec.md`.

The design follows the program-design-guide skill (OpenSchem structure and theme), the About section follows program-about-guide, and deployment follows docker-server-setup.

## Code map

| Path | Contents |
|---|---|
| `main.go` | Config from environment, page assembly, routes, accounts, data files, health check |
| `auth.go` | Password hashing (PBKDF2), session token hashing, rate limiter (copied from OpenSchem) |
| `store.go` | Users, sessions and the allow-listed data files (`labels.json`, `prefs.json` per user; `arrangements.json`, `presets.json` shared) |
| `uploads.go` | Uploaded SVG symbols and fonts in `shared/uploads` with `uploads.json`; routes `/api/uploads` (list, POST with `?kind=svg|font&name=`, GET file, DELETE). Card images (`kind` image) from earlier versions are still listed, served and deletable, but new ones are refused |
| `library.go` | Symbol library: refresh (GitHub tarball, Scryfall sets, Scryfall mana symbols to `mana/` and `mana.json`, Scryfall icons), atomic swap, set index with alias and route matching |
| `server_test.go` | Go tests with a fake GitHub and Scryfall |
| `assets/fonts/` | 33 Fontsource font families (WOFF, latin) and `fonts.json`; rebuilt by `tools/fonts.mjs` |
| `web/login.html`, `web/logo.svg` | Sign-in page and logo |
| `ui/index.html`, `ui/style.css`, `ui/manifest.txt` | Page skeleton, the whole stylesheet, script order |
| `ui/vendor/` | three.js 0.147 (classic build) with OrbitControls and SVGLoader, opentype.js 1.3.4, Clipper 6.4.2, bundled Manifold geometry engine, licenses |
| `ui/js/core.js` | APP_VERSION, helpers, PREFS defaults, the open label `L`, `commit()`, undo and redo, `flash()`, `render()` |
| `ui/js/presets.js` | Size presets, depth profiles, item types, layout presets (`ARRANGEMENTS` with row functions), `rowsFromKind()` migration, mana colors and presets, palette, rarities, lands, line sources, `newLabel()`, `applySet()`, divider patterns and shapes, `newDivider()` |
| `ui/js/host.js` | API calls, data load and save (server or local storage), library index, uploads (`UPLOADS`, uploaded fonts join `LIB.fonts` as `u-<id>`), symbol URLs per item, symbol and font loading |
| `ui/js/geom.js` | Clipper wrappers, SVG to outlines, symbol styles (detailed, silhouette, two-tone), mana shapes (pip, icon), text to outlines |
| `ui/js/layout.js` | Text lines (short names), wrapping, content area (`contentArea`: label or divider top band), row heights and item widths, symbol item sources, symbol grids, `itemXform` (move, scale, turn), top edge steps (`edgeSteps`), divider outline and pattern holes, auto-fit, depth, front and back pockets: `buildLabel()` |
| `ui/js/mesh.js` | Closed meshes: base solid with holes, pockets on both faces and a stepped top edge from shared rings, slab solids, vertex welding |
| `ui/js/drawers.js` | Versioned drawer-system documents, dimension validation, tray and housing geometry, labels and handles, build-volume checks, drawer 3MF export |
| `ui/js/projects.js` | Independent design tabs, lists of project labels and dividers (`PROJECT.lists`, active entries in `PROJECT.tabs`), project save and restore, sizing labels and dividers to the drawer, list actions and Create from sets |
| `ui/js/views.js` | Build scheduling, 2D layout (SVG) with picking, dragging, scale and turn handles, arrow keys and the divider back, 3D preview (three.js), part toggles, view switching |
| `ui/js/export.js` | Zip writer, binary STL, Bambu project with many objects and plates (`bambuProject`), standard 3MF, OBJ, AMF, SVG, DXF, PNG, `exportFile()`, `exportLabel()`, batch export with plate packing (`packPlates`, `batchTemplate` for the Build choice, `batchItem` for sets, lands and watermarks, `batchExport`) |
| `ui/js/menus.js` | Menus, the ACTIONS map, keyboard shortcuts |
| `ui/js/dialogs.js` | `dialog()` helper and every dialog (size, layout, depth, presets, palette, refresh, library, fonts, export, save, account, uploads, Export many with its Build choice and Sets, Basic lands and Watermarks tabs) |
| `ui/js/about.js`, `ui/js/about-pages.js`, `ui/about/*.md` | About screen, generated page bundle (`python3 tools/about.py`), guide pages |
| `ui/js/sets.js` | Sets panel: sets table, filters, sorting, keyboard, lands and watermarks |
| `ui/js/props.js` | Properties panel and its change handling |
| `ui/js/rows.js` | Layout rows editor in the Properties panel: rows, items, text lines, short names, symbol sources, grids, Position fields, mana symbols and presets |
| `ui/js/labels.js` | Saved labels panel |
| `ui/js/theme.js` | Light, dark and system theme; dark work surface |
| `ui/js/demo.js` | Demo labels (one per feature) |
| `ui/js/app.js` | Startup (last in the manifest), docked and floating panels, named workspaces, status bar |
| `tests/run.mjs` | Builds the server, starts it with the fixture library and a fake GitHub and Scryfall, runs the Playwright suites |
| `tests/suites/` | 00-static, 10-label, 15-divider, 17-design (0.4.0 features), 18-batch (Export many: Build, tabs), 19-drawers, 20-sets, 30-export, 40-save, 50-library, 54-about, 60-ui, 91-server |
| `tests/fixtures/library/current/` | A small real library (9 symbol folders, watermarks, code lists in `vectors/data`, 13 sets) |
| `Dockerfile`, `docker-compose.yml`, `.env.example`, `.github/workflows/docker.yml` | Image (scratch, CA certificates, UID 65532), Dockhand-ready stack, CI publishing to GHCR |

## How it works

- The server only stores data and keeps the library. All geometry is built in the browser: SVG paths and font glyphs are flattened to polygons, combined with Clipper (integer units of 1/1000 mm), placed by the layout rows, then extruded into closed meshes.
- Symbol styles use painter's order: later SVG elements cover earlier ones. Detailed = visible colored parts if any, otherwise visible black parts; silhouette = everything; two-tone = everything minus detailed as the outline.
- Pockets: elements with Sunk > 0 cut the base from the top; a divider's back elements (mirrored copies) cut it from the bottom. The base is one solid when pockets are inside the outline, apart on each side and do not meet across the plate (pockets at the same depth are merged); otherwise stacked slabs.
- Depth: `L.depth.sync` (Same depth for symbol and text) links the symbol and text values in the Properties panel and the Depth dialog. Labels saved before 0.2.0 get `sync` only when their two depths are equal.
- Layout: `L.arr = {id, name, margin, gap, symPct, rows:[{h, items:[...]}]}`. Item types: `symbol`, `text` (`lines`, `slot`), `code`, `mana` (`syms:[{c, slot, style:'pip'|'icon'}]`, `size`). Rows without a fixed height share the space; rows with a symbol flex and keep at least 30%. Labels and layouts saved before 0.3.0 are converted in `normalizeLabel()` with `rowsFromKind()`.
- Items: every item may carry `x`, `y` (mm), `scale` (%) and `rot` (degrees, clockwise), applied about the centre of its space. Symbol items have `src` ('label' or missing = the label's symbol and Symbol group; 'set' with `set` code and `rarity`; 'wm' with `wm`; 'upload' with `up`) plus `style`, `slot`, `slot2`. Grid items: `{t:'grid', codes, cols, rarity, style, slot, slot2}`. Other symbols are parts `sym_<row>_<item>`, grids `grid_<row>_<item>`.
- Top edge: `L.size.edge` ('none', 'round', 'chamfer') and `L.size.edgeR`; the base steps in ring by ring (about 0.1 mm per step) in `baseSolid`, or by slabs in the fallback.
- Short names: line source 'short'; saved names in `presets.json` under `shortNames`.
- Mana: SVGs come from the library (`/api/library/mana/<code>.svg`). Pip = circle minus the dark glyph; icon = the glyph. Default colors W yellow, U blue, B purple, R red, G green, others grey.
- Dividers: `L.kind = 'divider'` with `L.div` (shape id, band, tabH, tabInset, pattern, back). Rows are placed inside the top band (Divider band layout by default). Saved divider shapes are in `presets.json` under `dividers`.
- Export many: `PREFS.batchBuild` is 'open', 'l:<saved label id>' or 'd:<divider shape id>' (falls back to 'open' when gone); checklist values are 'set:<code>', 'land:<id>', 'wm:<name>'. A divider shape on an open label makes a new divider (Divider band layout) carrying the label's depth, base, symbol and text settings. `PREFS.batchTab` remembers the tab.
- The open label autosaves into `prefs.json` (`autosave`) 1.5 s after each change.
- A versioned project stores label, divider and drawer documents together in server storage or a chosen local JSON file. Individual saves remain separate. Autosave restores all designs.
- Curved-pull shape and grip width and holder lip width and thickness are stored in the drawer document; 0 selects the original automatic grip or lip width. Each drawer has a front-on label view. Drawer label selections are `{labelId: <project label pid>}`; a drawer design saved on its own carries `{label, labelName}` copies.
- New drawers have thickness-driven three-sided housing overlap and configurable rounded or chamfered tray corners and rim. Adjustable divider grooves cut the side walls; conflicting side perforations are omitted with a warning. Square and angled pulls and bottom-flattened handles are supported. Drawer controls can resize both project designs to their slots.
- New project creates all three designs; named project profiles are stored in shared presets. Automatic sizing updates project designs, and settings export captures all three documents and filament information.
- Housing-aligned fronts use per-edge gaps and optional recessed frames; older documents keep their original alignment and unrecessed fronts. Project dividers appear in the groove nearest quarter depth and are separate print objects. Rear magnet pockets use inward-wound void shells and preview-only magnet meshes; validate the sliced cavities and physical pause layers before use.
- Drawer previews show one half-open drawer, adjustable sleeved cards with optional uploaded backs, and independently controlled visibility and opacity. These preview changes do not alter printed geometry.
- Drawer object sizing uses a toploader minimum, orientation, independent side and above-card clearance and automatic 65% or manual wall height. Saved older automatic heights retain their 75% ratio. The housing or closed assembly drives depth. With magnets enabled, rear wall thickness follows magnet dimensions and skin; otherwise each wall is editable. Holder front and back thicknesses can be linked without changing front or holder width and height.
- New projects use coordinated label, divider and drawer settings with a 295 mm housing, 27 equal-gap slots, two magnet pairs and automatic design fitting. Shared filament and export preferences, set selection and uploaded images are not replaced. Existing default project profiles still take precedence.
- Label holder depth fitting and the reported label size count the base but exclude raised text and symbols. Fitting preserves raised height when it shrinks the base; raised details do not produce a holder-depth warning.
- The Properties tree selects the active project design and groups settings hierarchically under Assembly, Drawers, Labels and Dividers, with a shared visibility section. Driven values are displayed as read-only text. Work-area views are selected independently of the active design; Drawers excludes labels, dividers and preview cards. Preview background colors follow the theme; drawer and housing filament slots are separately selectable and used for exports.
- Drawer card previews use the bundled `assets/Back-WUBRG.png` (`cardImage` `'__builtin_wubrg'`, the default) or the Generic card (`''`); no other value is valid and card images cannot be uploaded since 0.21.1. The server serves the image and the standalone HTML embeds it. The user confirmed they own it or have permission to redistribute it.
- Equal divider gaps include both ends; legacy evenly spaced positions migrate to individual positions. Fitted divider height above the drawer and bottom-aligned handles are adjustable, while older designs retain their former divider and handle placement.
- The front replaces the tray front wall; the offline Manifold bundle trims the tray and unions its front and holder into one closed export body. Handles remain separately colorable. Rebuild the bundled engine with `npm run build:manifold` after dependency changes.
- Library refresh downloads into `library/new-<time>`, swaps it with `library/current` only when every step worked, and removes leftovers on start.

## Tests

- `go test ./...` and `npm test` are the full validation commands. Drawer tests cover geometry, repeated layouts, handles, validation and explicit oversized-split failures.
- The browser tests use one account (`tester`) and reset its data per test, because sign-ups are rate limited per address.
- Exports are checked with Python: XML well formed, every mesh edge shared by exactly two triangles, filament slots, placement.

## Open bugs

- Engineering drawings are implemented: workspace pages, paper sizes, projections, sections, overall dimensions, parameter schedules and PDF/SVG/DXF/PNG exports. Fully verified feature callouts, hidden-line removal, tolerances and section hatching remain outside the implemented drawing scope.
- Closed label meshes repair inconsistent winding by propagating face orientation across shared edges. The NEO rare case is covered by a regression.
- The Mountain basic land label's base and symbol each have one edge not shared by exactly two triangles (the engraved Foundations demo was fixed in 0.22.0 by the triangulation fallback). They export and slice as labels; since 0.19.1 drawer labels have their own `label` role and are never sent to the drawer body union, so this no longer blocks drawer exports.

## Resolved reports in 0.25.0

- Projects hold lists of labels and dividers (`PROJECT.lists`; each entry has `pid`, `name`, `doc` and its own undo history, and `PROJECT.tabs.label` and `.divider` are the active entries, kept as the same objects). `rememberDesign` updates the active entry in place. Saved projects carry `lists`; `designList`, `designDoc`, `designById`, `projectLabelDocs`, `selectDesign`, `addDesign`, list actions and `createLabelsFromSets` are in `projects.js`. `applyProjectFits` accepts a `tab` for a specific entry.
- `buildDrawerSystem(doc, projectLabels, projectDivider)` takes copies of the project labels by pid; a missing label gives a warning. The drawer label selector lists None and project labels only (plus a saved copy when present).
- Create from sets uses `batchChecklist` (shared checklist builder in `dialogs.js`) and `batchItem`. Undo covers the drawer assignments only; the list itself is not part of undo.

## Resolved reports in 0.24.0

- Model visibility: `partToggleItems`, `showLayers(mode,key)` (show, hide, only, hideone), Show all and Hide all buttons (`data-layers`).
- Part menu in `#dropdown` (`openPartMenu`), opened by right-clicking a `.part-control` row or the 3D view (`pickPart3D`, a raycast against shown meshes; right-drags that pan are ignored). `partColorTarget` maps a part to its setting: housing, drawer, the new `handleSlot`, or a label or divider element (`labelPartColorTarget`: base, symbol, symbol2, sym_ and grid_ items, text by slot, mana by slot). `setPartColor` commits on the active design or uses `applyProjectFits` for another project design.

## Resolved reports in 0.23.0

- Front edges (`frontEdge` square, round or chamfer; `frontEdgeSize`), front corner radius (`frontCornerRadius`), handle fillet (`handleFillet`) and `autoEdges`. Limits come from `drawerEdgeLimits`; `applyDrawerAutoEdges` drives the sizes when `autoEdges` is on (called from the Properties change handler, new drawers and new projects).
- `drawerShapeEdges` runs after every drawer is built. It intersects each front plate and holder piece with a convex envelope (`drawerFrontEnvelope`, the hull of inset rings at the face and back), adds each handle's fillet (slices of the handle at the face, hulled per convex piece, offset in eight concave steps, clipped to the flat face), and in the framed position adds rounded corner fillers to the housing recesses. The shaped meshes keep their keys and roles, so the fused export body and separate handle stay as before.
- The curved pull profile has 24 sides instead of 12.

## Resolved reports in 0.22.0

- Divider bottom offset (`dividerBottomOffset`, default the clearance): `drawerDividerOffset`, `drawerDividerOffsetLimits` and `clampDrawerDividerOffset` in `drawers.js`; used by divider fitting in `projects.js` (height and tab height) and placement. Out-of-range input is refused by validation; other edits clamp it with a message.
- `triangulate` in `mesh.js` checks that every ring edge is in the earcut result. When holes share a straight horizontal edge (pattern holes clipped by the same border), earcut's horizontal hole bridge can drop an edge and leave the solid open; the face is then triangulated on a copy turned by 0.0137 rad and that result is used if it keeps every edge.

## Resolved reports in 0.21.1

- Card image uploads are removed (client button, upload handler, server `image` kind and its 24 MB body limit). Card back is Generic or WUBRG.

## Resolved reports in 0.21.0

- Fronts in multi-column and multi-row single housings were sized to the walls next to them, so they were off center and drawers differed by slot. `drawerFrontBounds` now gives every front the same size and offset from its opening (one column: housing edges; several: mid-wall; several rows: the lower of the housing-top and next-row limits).
- Front position (`recessFront` plus new `recessFrame`): Surface, Recessed with frame, Recessed without frame (default). Without a frame, `drawerRecessedHousing` also cuts the face strip between rows when no frame is left, which would otherwise touch the wall only along an edge.
- 0.20.0 was left for the engineering drawing work in progress on another branch.

## Resolved reports in 0.19.1

- Entire drawer system export failed with "Base 1-1 is not a closed mesh": label pieces used the label mode (`holder`) as their role, so `drawerFuseGroup` tried to union the label's base, symbol and text. Labels now use the `label` role, keep separate colored parts and are laid face up by `drawerPrintMesh`.
- The inside rim blend of a rear wall thicker than the side walls started from the side wall thickness, leaving a ledge. The blend now starts from `drawerRearWall`.

## Resolved reports in 0.18.0

- Raised label text no longer drives holder depth fitting; physical-depth warnings include raised text and symbols.
- Magnet walls, component colors, theme-matched backgrounds, card backs and project saving now follow the requested settings.
- Project design selection is in the Properties tree; driven fields are read-only and numeric limits are shown on hover.
- The divider front faces the open drawer front, and the supplied vertical toploader settings update new-project defaults.

## Resolved reports in 0.17.1

- Label holder sizing counted raised symbols as part of the insert thickness and reduced them to fit the slot.

## Resolved reports in 0.17.0

- Divider grooves now use equal end and intermediate gaps, and fitted dividers can project an adjustable height above the drawer.
- Above-card clearance and bottom handle alignment are adjustable. Changing holder thickness changes front and recess depth without changing front or holder width and height.
- Coordinated new-project defaults use the supplied settings where applicable, with a 65% automatic wall height.

## Resolved reports in 0.16.0

- Drawer object dimensions, orientation, wall height and housing or assembly depth now drive the usable geometry.
- A redundant front wall and separately exported tray, face and holder were replaced with a single fused drawer body. Handles, removable labels and dividers remain separate.
- Magnet wall thicknesses, automatic divider fitting and linked or independent holder slot thicknesses are configurable. Physical fit and magnet pause layers still require print verification.

## Resolved reports in 0.15.0

- Housing faces were not recessed flush inside a frame, and the drawer preview did not initially show the full system with one half-open drawer.
- Divider positioning, card previews, compact Properties groups, independent visibility and opacity, and per-item symbol variants needed improvement.

## Resolved reports in 0.14.0

- Project creation previously retained unrelated tab contents; automatic holder and drawer fitting and adjustable label tolerances were missing.
- Drawer views reset after edits, front edges did not align to housing edges, and divider positions were limited to a fixed count and spacing.
- Divider previews, unified system and individual-part exports, shared project defaults, settings exports and enclosed magnet previews were missing.

## Resolved reports in 0.7.0

- Labels, dividers and drawers now have independent project tabs and can be saved together.
- The holder keeps its configured dimensions while a selected label is scaled to fit; dividers can be sized to the drawer interior.
- Tray mesh measurements confirm the sleeved and toploader presets use the requested interior dimensions. Custom no longer replaces the current measurements.

## Open ideas

- Keep the housing's rear outside edges square to reduce the risk of peeling when printed with the rear face on the print bed.
- Add an option for partial drawer perforations where a full pattern repeat will not fit, clipping the pattern to the available area inside the configured border.
- Several styles (bold, italic) of one uploaded font; WOFF2 support.
- A picker for a symbol item's set instead of typing the code.

## Known limits

- Floating panels are individual windows; panels share tabs in the left, right and bottom docks.
- Uploads need the server (not available when the page is opened from disk).
- The Bambu 3MF writes a minimal project settings file (filament colors and types only). It has not yet been opened in Bambu Studio by Devon; if the slicer complains, export with "Include filament colors" off.
- GitHub limits anonymous downloads to 60 per hour per address, which only matters for repeated refreshes.

## Where work stopped

0.19.1 fixes items 11 and 4, 0.21.0 builds items 2 and 1, 0.21.1 builds item 3, 0.22.0 builds item 5, 0.23.0 builds items 6, 7 and 8, 0.24.0 builds item 10 and 0.25.0 builds item 9 of the [archived drawer refinement plan](https://github.com/Shwhat/TopLabel/blob/3b6745d5bb0d1bbb4cfc0cf0d5f68eb34ecd3669/docs/UPGRADE_DRAWER_REFINEMENTS.md).

0.18.0 updates the project settings tree, previews and coordinated defaults. The bundled WUBRG card back is distributed with the application; since 0.21.1 card backs cannot be uploaded.

The test runner requires Go on PATH to build the embedded server. Physical test prints, slicer validation, magnet pause layers, fit and strength remain unverified.
