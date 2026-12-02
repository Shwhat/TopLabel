# TopLabel bugs and upgrades

Status: item 1 implemented in 0.26.0. Items 2 through 4 implemented in 0.27.1. Items 5 through 7 implemented in 0.28.0. Items 8 and 9 implemented in 0.28.1. Audit items 10 through 18 are addressed in 0.28.2. Item 19 was completed in 0.29.0 with the Mountain mesh repair.

Base version: 0.25.0. Latest delivered version: 0.28.1.

The app is in development and has no existing user projects. Changes do not need migration or backward compatibility for saved designs.

## Items

| # | Type | Title | Status |
|---|---|---|---|
| 1 | Bug and feature | Overlap housing makes the housing walls thick; add a housing wall thickness setting | Done in 0.26.0 |
| 2 | Bug | Maintain tray-to-housing clearance as dimensions change | Done in 0.27.1 |
| 3 | Bug | Ridges remain in both recessed front positions | Done in 0.27.1 |
| 4 | Bug | Ridge at the start of the handle blend | Done in 0.27.1 |
| 5 | Feature | Expand and collapse the settings tree globally and by main section | Done in 0.28.0 |
| 6 | Usability | Review and simplify housing construction and drawer-front controls | Done in 0.28.0 |
| 7 | Bug | Selecting Recessed without frame fails with a frame-width error | Done in 0.28.0 |
| 8 | Bug | Raised lip at the inside front-to-floor join | Done in 0.28.1 |
| 9 | Bug | Unwanted side-wall setback in Recessed without frame | Done in 0.28.1 |
| 10 | Bug | Saved-data read failure can lead to overwriting an existing saved list | Done in 0.28.2 |
| 11 | Bug | Failed drawing generation can revive stale exportable pages | Done in 0.28.2 |
| 12 | Bug | Failed project import can partially replace the current project | Done in 0.28.2 |
| 13 | Bug | Failed label save leaves phantom saved state and an unhandled rejection | Done in 0.28.2 |
| 14 | Bug | Save completion clears the unsaved marker for later edits | Done in 0.28.2 |
| 15 | Bug | Small handle settings pass validation but fail geometry generation | Done in 0.28.2 |
| 16 | Documentation | Engineering drawing guide and release history are incomplete | Done in 0.28.2 |
| 17 | Validation | Pull requests lack automated browser regression checks | Done in 0.28.2 |
| 18 | Tooling | Playwright test dependency has an applicable security advisory | Done in 0.28.2 |
| 19 | Bug | Repair Mountain topology and NEO winding and block invalid exports | Done in 0.29.0 |
| 20 | Usability | Add both ManaWorks Forge symbols to Lands and watermarks by default | Implemented |

---

## 20. Add ManaWorks Forge symbols to Lands and watermarks

Include both built-in Forge symbols as default entries in **Sets → Lands and watermarks**, named **ManaWorks Forge — Arcane Core** and **ManaWorks Forge — Arcane Core Ring**. Make both entries selectable there for use on a label.

## 1. Overlap housing makes the housing walls thick; add a housing wall thickness setting

### Problem

Turning on **Overlap housing on three sides** (Housing construction) makes the housing's side, top and bottom walls much thicker. Nothing in the Properties panel explains or controls this.

There is also no separate setting for the housing wall thickness. The only related fields are:

| Field | Group | Affects |
|---|---|---|
| Wall thickness (mm) | Drawer construction | Tray walls, and the housing walls when overlap is off |
| Housing rear wall (mm) | Rear magnets | Only the housing back wall |

### Cause

`drawerDimensions` in `ui/js/drawers.js` (line 282), repeated in `applyDrawerObjectSizing` (line 304):

```js
const housingWall = d.frontOverlap ? Math.max(d.wall, 2*d.frontSurroundThickness + d.clearance) : d.wall;
```

With overlap on, the wall is at least twice `frontSurroundThickness` plus the clearance. `frontSurroundThickness` is a hidden setting with no field in the panel. With the new-project defaults (`wall: 3.1`, `frontSurroundThickness: 4.2`, `clearance: 0.35`, `ui/js/projects.js` line 70) the housing wall is 8.75 mm instead of 3.1 mm.

`frontSurroundThickness` also sets, with overlap on:

- The front's sideways extension: `2*(frontSurroundThickness+clearance)` (line 277).
- The opening height: `h+clearance-frontSurroundThickness` (line 280).
- The front extra height in `applyDrawerObjectSizing` (lines 306 and 308).
- The frame width limit in `validateDrawerSystem` (line 155).

### Required behavior

- Add a **Housing wall thickness (mm)** field to Housing construction. It sets the housing's side, top and bottom walls, including the shared walls between openings in a single housing and the walls of each module in a modular housing. It is independent of the drawer (tray) Wall thickness.
- The housing wall is the same whether overlap is on or off. Turning overlap on or off no longer changes the housing's wall thickness.
- With overlap on, the fronts work out how far they reach over the housing from the housing wall, not from a hidden value. All other front rules stay the same: every front is the same size and centered on its tray, a one-column front reaches the housing's left and right edges less the front edge gap, and with several columns each front reaches the middle of the shared walls.
- Housing rear wall stays a separate field, as now.
- Remove `frontSurroundThickness` as a hidden driver of the housing wall. Decide at build time whether its other uses (opening height and front extra height with overlap on) are derived from the housing wall or replaced by an existing setting, so that no hidden setting is left driving visible geometry.

### Settings and interface

- Storage: add `housingWall` (number, mm) to the drawer settings. `normalizeDrawerSystem` fills in the default. No migration is needed.
- Default: 3 mm, confirmed by the user before building. It is independent of the tray Wall thickness.
- Hover limits in `ui/js/props.js`: a minimum that keeps the housing printable and leaves room for the frame width plus front edge gap in the Recessed with frame position. Set the maximum to match the other wall fields.
- Update the note under Housing construction and the About drawer page. The About page currently says "Wall and floor thickness ... are adjustable", which does not mention the housing.

### Implementation notes

All in `ui/js/drawers.js` unless noted.

- `drawerDimensions` (line 282) and `applyDrawerObjectSizing` (line 304): use `d.housingWall` for both overlap states.
- Lines 277, 280, 306, 308: replace `frontSurroundThickness` as decided above.
- `validateDrawerSystem` (lines 126 and 155): validate `housingWall` and base the frame width check on it.
- Housing construction panel (line 247): add the field.
- `drawerDefaults` (line 26) and new-project defaults (`ui/js/projects.js`, line 70): add `housingWall`, and drop `frontSurroundThickness` if it is no longer used.
- `ui/js/props.js` line 298 already reads `dims.housingWall`. Check that it still holds.
- Tests that reference `frontSurroundThickness`: `tests/suites/19-drawer-refinements.mjs` line 113.

### Acceptance checks

Add these to `tests/suites/19-drawers.mjs`:

- Housing outer dimensions equal `columns x openW + (columns+1) x housingWall` (and the same for rows), with overlap on and with overlap off.
- Changing the tray Wall thickness does not change the housing wall, and changing the housing wall does not change the tray.
- With the default new project, turning overlap on does not change the housing wall thickness.
- The fronts stay the same size in every slot, are centered on their trays, and reach the housing edges less the front edge gap (one column) or the shared wall centers (several columns), in all three front positions.
- Housing and front meshes are closed for 1 x 1 and 2 x 2 single housings and for modular housings, with magnets on and off.
- A housing wall too thin for the frame width plus front edge gap is refused in the Recessed with frame position.
- Save, reopen, undo and redo keep the value.

### Release bookkeeping

- Bump APP_VERSION in `ui/js/core.js`, `package.json` and `package-lock.json` to the target version chosen at build time.
- About guide: drawer page and Capabilities, plus a release-notes entry.
- README feature list (drawer systems bullet), if it lists the drawer settings.
- `docs/HANDOFF.md` and `docs/Program Bug and Wish List.txt`.
- No em dashes anywhere (static test).

## Implementation decisions in 0.26.0

- Front extension and the opening-height allowance derive from half the housing wall. Object sizing uses the same allowance so above-card clearance keeps its meaning.
- Housing wall limits are 0.8 to 10 mm. Recessed frame width plus front edge gap must be less than half the housing wall.
- The new-drawer frame width is 1 mm, which fits the 3 mm housing with its 0.2 mm edge gap. Projects with larger gaps require a thicker housing or a smaller frame before enabling the framed position.
- The obsolete front surround field is discarded when normalizing a document.

- Wall, layout and front-position edits use the actual front dimensions when fitting the label holder. A holder that exceeds the available area is reduced and automatic project fitting follows it.

## 2. Maintain tray-to-housing clearance as dimensions change

### Report

Reported after 0.27.0 using the screenshot in the planning conversation. The user identified the tray-to-housing gap as the issue. The apparent taper in the image is excluded from this report.

The housing wall became independently adjustable in 0.26.0. Its opening and the tray still need coordinated dimensions and placement so the configured clearance remains between their facing surfaces as the assembly scales.

### Intended behavior

- Keep housing wall thickness independently adjustable.
- Size and position the housing opening from the tray's actual outside dimensions and the configured Drawer clearance per side.
- Maintain the clearance at the tray sides and underneath it when tray dimensions, tray walls, housing walls, rows, columns or overlap settings change.
- Preserve above-card clearance, front edge gap and rear-wall settings as their separately defined dimensions.
- Apply the same fit rules to every opening in single and modular housings.

### Investigation and acceptance checks for the eventual build

The current code already has a Drawer clearance per side setting, defaulting to 0.35 mm. Its nominal opening-width calculation includes that clearance. Check the generated surfaces and assembly placement to locate the reported fit error.

- Measure the actual left, right and bottom gaps between generated tray and housing surfaces with drawers closed.
- Verify those gaps follow the configured clearance across independent tray-wall and housing-wall changes, resized trays, single and modular layouts, and overlap states.
- Check recessed front and frame geometry for intrusions into the tray's sliding path.
- Verify the preview and printable assembly geometry agree on the tray-to-housing fit.

Implemented in 0.27.1. See the implementation decisions below.

## 3. Ridges remain in both recessed front positions

### Report

The user's second planning screenshot shows a narrow ridge or step along the lower housing opening with **Recessed without frame** selected.

A follow-up screenshot shows ridges with **Recessed with frame** selected as well. Investigate both positions together; a shared cause is still unconfirmed.

Visible settings in the screenshot:

- Housing wall thickness: 3 mm.
- Overlap housing on three sides: enabled.
- Align fronts to housing: enabled.
- Front edge gap: 0.5 mm.
- Front position: Recessed without frame.
- Drawer clearance per side: 0.35 mm.

The framed screenshot uses the same listed values, with **Recessed with frame** and **Frame width per edge: 0.8 mm**.

### Intended behavior and investigation

- Provide a continuous lower opening surface in both recessed positions, without the reported extra ridges.
- Identify which generated surface creates the ridge and check whether it affects tray clearance or the sliding path.
- Preserve the intended solid housing below the front and the configured front edge gap and tray clearance.
- Preserve the selected frame in the framed position while removing unintended steps.
- Check the same area in single and modular housings and with multiple rows and columns.
- Verify whether the ridge exists in the mesh and printable export or arises in preview rendering before choosing a fix.

Implemented in 0.27.1. See the implementation decisions below.

## 4. Ridge at the start of the handle blend

### Report

The user's handle close-up shows a ridge at the start of the blend. The red-marked band identifies the transition to investigate. The screenshot also shows small steps along the adjoining faceted boundary.

### Intended behavior and investigation

- Make the handle surface meet the blend continuously, without the reported ridge or extra step.
- Inspect the blend's starting profile, its connection to the handle mesh, and the adjoining segment boundaries.
- Check whether the discontinuity is present in the geometry and printable export or appears only in preview rendering.
- Verify the transition across supported handle styles and adjustable blend sizes, including automatic edge sizing.
- Preserve the configured handle dimensions, attachment and separate handle coloring.
- Verify the resulting meshes stay closed.

Implemented in 0.27.1. See the implementation decisions below.

## Implementation decisions in 0.27.1

- The recessed floor was offset by `clearance - frontGap`, creating the reported ridge. It now matches the opening floor. Actual tray side and bottom clearance remains independent of housing wall thickness.
- The user confirmed keeping the two gaps independent: an aligned recessed front starts `frontGap` above the opening floor, while the tray starts `clearance` above it. The holder and handle bottom follow the front. Surface fronts retain their tray alignment.
- Frameless stacked openings retain the open face between rows. No unsupported face strip is introduced. The interior floor remains level.
- The handle blend formerly used a single face section at every depth, creating a discontinuity against curved handle profiles. It now samples the actual handle section at every blend depth and connects adjacent sections, keeping separate feet, colors and closed meshes.
- Regression coverage measures tray gaps and housing floors across single and modular housings, 1 x 1 and 2 x 2 layouts, different wall sizes and gaps, all front positions, and printable housing STL roundtrips. Handle coverage compares source and blended sections for all six styles at 0.5, 2 and 5 mm fillets.

## 5. Expand and collapse the settings tree

### Requested behavior

- Add Expand all and Collapse all for the complete Properties settings tree.
- Provide the same two actions for each main section, including Assembly, Drawers, Labels, Dividers, Drawings and Model visibility where present.
- A section action affects only that section and its nested groups. Expanding a section opens its root and descendants; collapsing it closes its descendants and root, with its heading still available.
- Tree actions only change which settings are open. They do not switch the workspace view, select another design, change settings or rebuild geometry.
- Keep these actions available when a section is collapsed, and distinguish them from model Show all and Hide all.
- Preserve the chosen expansion state through normal panel updates, following the existing tree-state behavior.

Implemented in 0.28.0. See the implementation decisions below.

## 6. Review and simplify housing construction and drawer-front controls

### Report

The Housing construction screenshot shows overlapping choices for Overlap housing on three sides, Align fronts to housing and Front position, followed by a long explanatory note. The user requests fewer redundant controls and a clearer interface.

### Findings

The checkboxes currently select different geometry paths, so simply hiding them without settling their behavior would leave hidden choices driving the model. Front position is effective only when overlap and alignment are both enabled. Housing wall thickness, front edge gap and tray clearance control distinct physical dimensions and must remain independent.

The follow-up report in item 7 expands this review beyond wording and control grouping. Review the complete housing/front path together: settings state, normalization, style changes, validation, derived opening dimensions, recess generation and error recovery. Rewrite the shared logic where needed so the interface and geometry use the same style rules.

### Proposed interface for review before building

- Keep Housing construction focused on housing wall thickness, housing color and tray fit clearance. Keep the existing rear-wall and magnet relationships coordinated with their relevant controls.
- Group drawer-front settings separately, with one Front style choice: Surface, Recessed with frame, or Recessed without frame.
- Derive standard front overlap and alignment automatically from the chosen style, removing the two checkboxes from the normal interface.
- Show Front edge gap with the front settings. Show Frame width only for Recessed with frame.
- Use clearer labels and short field-specific help instead of the long paragraph. Describe tray clearance as the space at the tray sides and underneath, and front gap as the space around the front.
- Retain independent housing wall thickness, tray clearance and front edge gap, including the 0.27.1 flat recessed opening floors.
- Decision still open: whether to retain manually sized or unaligned fronts in an Advanced section, or remove those alternatives completely. Recommendation: keep the normal three styles automatic; expose custom geometry only if the user wants that capability.

### Acceptance checks for the eventual build

- Each displayed choice has a direct visible effect, with no inactive front-position selector or conflicting hidden checkbox state.
- All three standard styles retain the intended geometry, independent gaps, interchangeable fronts, holder fit and closed printable meshes.
- Unrelated housing, tray and magnet dimensions stay independent of front style except for their explicitly defined fit relationships.
- Update the guide and settings descriptions together with the interface.

Implemented in 0.28.0 with the decisions below.

## 7. Selecting Recessed without frame fails with a frame-width error

### Report

The user selects Recessed without frame, the model does not update, and the status bar reports: "Housing frame width must be at least 0.4 mm and fit within half the housing wall." The screenshot shows the frameless selection and 0.35 mm tray clearance. The full saved configuration and hidden frame width are not supplied.

### Source inspection

- `ui/js/props.js` maps the frameless selection to `recessFront = true` and `recessFrame = false` before validation.
- `validateDrawerSystem` in `ui/js/drawers.js` checks whether `frameWidth` is finite and at least 0.4 mm even when a frame is not active. Only the upper fit limit is conditional on the framed style.
- This can block frameless or surface choices because of an unused frame width. It is a confirmed validation weakness; reproducing the exact screenshot still requires the hidden setting values or a matching fixture.
- The property handler refuses the edit when validation throws. Review failed-selection feedback and state consistency so the dropdown, saved style and displayed model cannot misleadingly disagree.

### Intended behavior and acceptance checks

- Frame-width restrictions apply when a frame is actually used. An inactive frame setting must not block switching to frameless or surface fronts.
- Selecting any valid style commits that style and updates the model. Invalid active dimensions identify the relevant visible field and explain the needed correction.
- Switching back to framed fronts validates or explicitly resolves the frame width before building, without silently changing unrelated gaps or wall dimensions.
- Add regression coverage for switching among all three styles with inactive frame widths below the minimum, above the framed fit limit, and missing or invalid values where settings normalization permits them.
- Verify the control selection, stored style, geometry and status feedback agree after both accepted and rejected edits.
- Include single and modular housings, multiple rows, and front gaps such as the previously shown 1 mm with a 3 mm housing wall.

Coordinate this fix with the housing construction review in item 6. Implemented in 0.28.0. See the implementation decisions below.

## Implementation decisions in 0.28.0

- Add global Expand all and Collapse all buttons and compact + / - buttons with tooltips and accessible names on each main section heading. Bulk actions preserve the active design, workspace view, document and model. Scope defaults also apply when a section is populated later.
- Remember nested expansion through panel refreshes, including drawing and preview controls. Give layout-item position controls their own stable keys.
- Separate Housing construction from Drawer front. Keep housing walls, color and tray clearance together. One Front style selector coordinates standard overlap, alignment and recess rules.
- Retain custom front width under Advanced, opening those controls when Custom (Advanced) is selected. Existing custom documents retain their geometry until a standard style is chosen.
- Frame validation applies only to active frames. When switching to framed, an unusable inactive width is adjusted to fit and the status message states the new width. If a 0.4 mm frame cannot fit, the edit is rejected and the prior selected style is restored. Front gap, tray clearance and wall thickness are not silently changed.
- Add browser regressions for global and section tree actions, deferred section expansion, nested state persistence, invalid inactive frame widths, the reported 1 mm gap with 3 mm walls, accepted and refused style transitions, modular geometry, and undo/redo.
- No keyboard shortcuts changed.

## 8. Raised lip at the inside front-to-floor join

### Report

Reported after 0.28.0. The screenshot shows a continuous raised strip along the inside bottom edge of the front next to the perforated tray floor. A narrow red band is visible below the dark blue strip. The screenshot alone does not identify the responsible part or establish whether this was introduced in 0.28.0 or was already present.

### Investigation and intended behavior

- Identify the specific meshes making the strip before changing dimensions: trimmed tray front, front plate, holder lower bridge or stop, and any coincident faces.
- Inspect a cross-section through the assembled front-to-floor join. Distinguish the tray floor top from the housing opening floor; prior flat housing-floor checks do not establish a flat interior tray join.
- Check the preview and fused printable drawer body to distinguish a physical ledge from overlapping preview surfaces.
- Remove any unintended extra lip at the tray join while retaining the intended label insertion stop, handle attachment and solid front-to-tray connection.
- Keep the user-confirmed front edge gap and tray fit clearance independent. Do not resolve the lip by forcing those settings equal.
- Cover framed, frameless and surface fronts; label holder and no-label configurations; different floor and front thicknesses; and front gaps both above and below tray clearance.
- Verify the usable interior, perforations and closed printable meshes remain correct.

Implemented in 0.28.1 after the user identified the red strip and confirmed bottom alignment. See the confirmed decisions below.

## 9. Unwanted side-wall setback in Recessed without frame

### Report

The user reports that Recessed without frame produces a recess along the housing sides. The screenshot shows a stepped edge near the front and side-wall junction. Track this separately from the interior bottom lip in item 8, while reviewing the shared front and housing geometry together.

### Source inspection before 0.28.1

- `drawerRecessedHousing` cuts a front-depth region using the front bounds plus the edge gap. The depth is `frontThickness`.
- With no frame, the bounds extend across the side walls to the outer edges for one column, or shared-wall centers for multiple columns. The resulting wall setback is consistent with the reported step; the precise screenshot configuration still needs reproduction.
- The existing design intentionally cuts room for a flush front that extends over the walls. Review that construction against the user's intended frameless appearance before deciding the replacement geometry.
- Identify which visible surfaces belong to the housing, front and tray. Check whether the setback is intentional seating space, an excessive cut, or an additional unintended step.
- Agree on the intended side-wall/front boundary, retaining a recessed closed front without an unwanted side ledge, intersecting solids or an unintended frame.
- Verify single and modular housings, outer and shared walls, multiple columns and rows, and both preview and printable exports.
- Preserve independent housing wall thickness, front edge gap and tray clearance. Review the top edge and bottom join at the same time so fixing one junction does not create another ridge.

Implemented in 0.28.1 after the user confirmed narrowing the front to preserve the housing walls. See the confirmed decisions below.

## Confirmed decisions and implementation in 0.28.1

- The user confirmed narrowing the frameless front because housing thickness is a selected dimension. Frameless fronts now fit inside the normal opening, and the housing retains full side, top and shared wall thickness at the face.
- The user identified the red strip as the unwanted lip and asked that the blue lower border align and join with the yellow tray bottom. Front and holder bottom bounds now match the tray bottom. The connected export body has no offset bottom strip.
- This clarification supersedes the previous bottom-front-gap placement: front edge gap controls the sides and top; the bottom follows tray clearance. The settings remain independently adjustable and are not forced equal.
- Share front-attachment fitting across defaults, property edits and reopened frameless designs. Reduce oversized holders and automatically fitted labels to the narrower front.
- Verify full housing walls, gap measurements, aligned bottoms, closed connected bodies and STL bounds across layouts, frame styles, floor thicknesses and gap values.

## Full program audit, 2026-11-30

Items 10 through 19 are documented with reproduction steps, severity, source locations and recommended fixes in `PROGRAM_AUDIT_2026-11-30.txt`. This audit does not implement those fixes. The application remains at 0.28.1.

## Audit implementation in 0.28.2

- Items 10-14: protect failed-read stores, stage and serialize label saves, preserve newer dirty state, roll back rejected project imports, and require current design/label snapshots for drawing refresh and export. Drawing failures invalidate both pages and source data.
- Item 15: use curvature checks for automatic curved-pull profiles and constrain fillets to the available projection. Invalid edits are rejected before committing; short knobs get a smaller automatic fillet.
- Item 16: add the engineering drawing guide and reconcile capabilities, export/storage instructions, handoff and omitted drawing history. Historical source versions are recorded without invented retrospective release numbers.
- Items 17-18: add a read-only PR validation workflow with browser tests, Go checks and dependency audit; upgrade Playwright to 1.65.1. Publishing remains separate.
- Item 19 is partially addressed: consistently orient closed meshes to repair NEO, warn about invalid topology, and block invalid printable exports. Mountain's degenerate topology still needs a geometry repair and remains open. SVG/DXF/PNG outputs are still available.
- Add failure/recovery regressions for the audited error paths. No keyboard shortcuts changed.
