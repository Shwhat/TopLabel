# TopLabel bugs and upgrades

Status: item 1 implemented in 0.26.0. Items 2 through 4 implemented in 0.27.1.

Base version: 0.25.0. Latest delivered version: 0.27.1.

The app is in development and has no existing user projects. Changes do not need migration or backward compatibility for saved designs.

## Items

| # | Type | Title | Status |
|---|---|---|---|
| 1 | Bug and feature | Overlap housing makes the housing walls thick; add a housing wall thickness setting | Done in 0.26.0 |
| 2 | Bug | Maintain tray-to-housing clearance as dimensions change | Done in 0.27.1 |
| 3 | Bug | Ridges remain in both recessed front positions | Done in 0.27.1 |
| 4 | Bug | Ridge at the start of the handle blend | Done in 0.27.1 |

---

## 1. Overlap housing makes the housing walls thick; add a housing wall thickness setting

### Problem

Turning on **Overlap housing on three sides** (Housing construction) makes the housing's side, top and bottom walls much thicker. Nothing in the Properties panel explains or controls this.

Reference screenshots:

| Screenshot | Overlap | Housing wall |
|---|---|---|
| `assets/Screenshots/2026-11-30 07_51_00-.png` | Off | Thin (equals the drawer Wall thickness) |
| `assets/Screenshots/2026-11-30 07_51_07-.png` | On, aligned, recessed | About 2.8 times thicker |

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
