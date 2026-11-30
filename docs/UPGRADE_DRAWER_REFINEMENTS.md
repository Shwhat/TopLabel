# TopLabel upgrade: drawer refinements

Status: planning. Nothing in this document is built yet. Build only after Devon says "build it".

Base version: 0.19.0. Target version: the next unclaimed minor version at build time (new features). Check `main`, open branches and the release notes before choosing it; 0.20.0 may already be taken.

The app is in development and has no existing user projects. Changes do not need migration or backward compatibility for saved designs.

## Items

| # | Type | Title | Status |
|---|---|---|---|
| 1 | Feature | Frameless recessed drawer fronts | Done in 0.21.0 |
| 2 | Bug | Drawer fronts are off-center and differ by slot | Done in 0.21.0 |
| 3 | Change | Remove card image uploads; card back is Generic or the bundled WUBRG | Done in 0.21.1 |
| 4 | Bug | Tray rear wall rim has a ledge instead of the edge blend | Done in 0.19.1 |
| 5 | Feature | Divider bottom offset from the drawer floor | Done in 0.22.0 |
| 6 | Feature | Rounded or chamfered drawer front face edges | Done in 0.23.0 |
| 7 | Feature | Handle blended into the front face | Done in 0.23.0 |
| 8 | Feature | Automatic edge blend and chamfer sizes | Done in 0.23.0 |
| 9 | Feature | Multiple project labels and dividers; labels selectable per drawer | Done in 0.25.0 |
| 10 | Feature | Model visibility: show all, hide all, right-click show only and color | Done in 0.24.0 |
| 11 | Bug, high priority | Entire assembly export fails: "Base 1-1 is not a closed mesh" | Done in 0.19.1 |

---

## 1. Frameless recessed drawer fronts

### Problem

With Overlap housing on three sides, Align fronts to housing and Recess fronts into housing all on, the housing keeps a frame (Frame width per edge, default 1.5 mm, 0.8 mm in new projects) around the top, left and right of each recessed drawer front. The front sits flush inside that frame, and the housing's bottom wall below the front is solid to the housing face.

Turning Recess fronts into housing off removes the frame, but it also removes the recess. The front then sits proud of the housing and grows down over the housing's bottom wall, so the bottom strip of housing disappears.

There is no way to remove the frame while keeping the recess and the bottom strip.

Reference screenshot: `assets/Screenshots/2026-11-29 16_53_45-_ Card drawer system (8) - BambuStudio.png`.

| Color in screenshot | Part |
|---|---|
| Red | Housing frame on the top, left and right of the front |
| Green | Drawer front plate face, with the label window |
| Blue, yellow | Side and bottom edges of the front (perspective) |
| Purple | Housing bottom wall below the front |

### Required behavior

Add a third front position, a hybrid between the two existing ones:

| Position | Recess | Frame (red) | Front (green) | Housing bottom strip (purple) |
|---|---|---|---|---|
| Surface (existing, recess off) | No | None | Proud of housing, covers housing face | Covered by the front |
| Recessed, framed (existing, recess on) | Yes | Frame width on top, left, right | Flush, inside the frame | Unchanged |
| Recessed, frameless (new) | Yes | None | Flush, grows into the frame area | Unchanged |

In the frameless position:

- The red frame is removed. The front layer of the housing's top and side walls (from the housing face back to the front thickness) is cut away, so the housing surface there is level with the green front's recess floor, and the green front extends out over it.
- The front grows by the frame width on the top, left and right. It keeps the existing offsets: the Front edge gap stays on every edge, so outer edges sit at housing edge minus the gap, and edges between neighboring drawers sit at the shared wall's center line minus the gap.
- The front's bottom edge, the recess bottom and the housing bottom wall (purple) are exactly the same as in the framed position.
- The front face stays flush with the housing face, the same as in the framed position.
- Housing outer width, height and depth, drawer openings, tray size, front thickness and drawer depth do not change between the framed and frameless positions.
- In multi-row housings, the frame strip between rows is also removed (it is frame, not bottom wall). Fronts in neighboring rows and columns are separated only by twice the front edge gap.
- The label holder, label and handle stay centered where they are now. The handle fit check uses the new, larger front.

### Settings and interface

- Replace the Recess fronts into housing checkbox in Housing construction with a three-way Front position choice: Surface, Recessed with frame, Recessed without frame. Show it only when Align fronts to housing is on, as now.
- Show Frame width per edge only for Recessed with frame.
- Storage: keep `recessFront` (boolean) and add `recessFrame` (boolean, default `true`). Surface = `recessFront:false`; framed = `recessFront:true, recessFrame:true`; frameless = `recessFront:true, recessFrame:false`. Keeping both booleans avoids touching every existing `recessFront` check.
- No migration of saved designs is needed: the app is in development and there are no existing projects to preserve. `normalizeDrawerSystem` only needs to fill in the default.
- New-project and standalone defaults use Recessed without frame (confirmed).
- Outer edges keep the front edge gap, the same as edges between neighboring drawers (confirmed). A gap-wide strip of the housing wall stays visible there, set back by the front thickness.
- Update the note under Housing construction to describe all three positions.

### Implementation notes

All in `ui/js/drawers.js` unless noted.

- `drawerFrontBounds` (about line 504): use `inset = d.recessFront && d.recessFrame ? d.frameWidth : 0`. The z0 line already has no inset, which keeps the bottom unchanged.
- `drawerRecessedHousing` (about line 514): no change expected. The recess is the front bounds plus the gap, so with zero inset it reaches the housing edge on the top and sides and removes the frame, while the bottom wall stays solid. Confirm the mesh stays closed where the recess meets the outer faces.
- `applyDrawerObjectSizing` (about line 292): use the same inset rule for older designs that do not use clearance sizing. New designs use clearance sizing and are not affected.
- `validateDrawerSystem` (about line 150): check that `recessFrame` is a boolean. Apply the frame width check (about line 151) only to the framed position.
- Housing construction panel (about line 234): the three-way choice and conditional frame width field.
- `ui/js/props.js`: keep the frame width hover limit, and add one for Front position if needed.
- Defaults: `recessFrame:false` in `drawerDefaults` (`ui/js/drawers.js`, line 26) and in new-project defaults (`ui/js/projects.js`, line 33).

### Acceptance checks

Add these to `tests/suites/19-drawers.mjs`:

- Framed and frameless give identical housing outer dimensions, openings, tray dimensions and drawer depth.
- In a single-column housing, the frameless front is wider by 2 x frame width and taller by 1 x frame width. Its bottom edge and front face position are unchanged.
- A ray at the old frame position hits the front plate, not the housing (adapt the existing ray test near line 463).
- The housing bottom wall's front face is still at the housing face (y = 0) below every front.
- Housing and front meshes are closed (every edge shared by two triangles) for 1 x 1, 2 x 2 single housings and modular housings, with magnets on and off.
- The handle fit and build-volume checks pass on the default new project in the frameless position.
- Save, reopen, undo and redo keep the position.

### Release bookkeeping

- Bump APP_VERSION in `ui/js/core.js`, `package.json` and `package-lock.json` to the target version chosen at build time.
- About guide: drawer page and Capabilities, plus a release-notes entry.
- README feature list (drawer systems bullet).
- `docs/HANDOFF.md` and `docs/Program Bug and Wish List.txt`.
- No em dashes anywhere (static test).

---

## 2. Drawer fronts are off-center and differ by slot

### Problem

In a single housing with more than one column, each drawer's front is offset sideways from its tray, and drawers from different slots are not the same part. Overlaying two drawers in the slicer, centered on their trays, shows the fronts do not line up.

Reference screenshot: two drawers from different slots overlaid in the slicer, with the red strips marking the walls of one drawer. Not saved in the repository yet.

Cause, in `drawerFrontBounds` (`ui/js/drawers.js`, about line 504):

- The tray is centered in its opening (`ox`, about line 676).
- A front in an outer column reaches the housing's outer edge (`x0 = gap + inset` or `x1 = width - gap - inset`), which is a full wall thickness past the opening.
- On a side next to another drawer, the front reaches only the center line of the shared wall, which is half a wall past the opening.
- So an outer-column front extends half a wall further on its outer side, about 1.75 mm with the 3.5 mm default wall. A middle column (3 or more columns) is symmetric but narrower than the outer ones.
- The same applies vertically: the top row's front ends at `height - gap - inset`, while lower rows end at the next row's boundary `- 2 x gap - inset`. Top-row fronts differ in height by (gap - clearance).
- The front is fused into the printed drawer body, so the printed drawers differ by slot.

Modular housings are not affected, because each module holds one drawer. The standalone default (2 columns, single housing) shows the problem.

### Required behavior

- Every drawer in a system is the same printed part: tray, front, label holder, handle and dividers, regardless of row or column.
- Each front is centered horizontally on its own tray. The label holder and handle, which are placed from the front's center, are centered on the tray as a result.
- Every front has the same width and height. Size a front from the slot pitch: width = opening width + one housing wall - 2 x front edge gap - 2 x frame inset, and the same rule for height. This matches the current size of fronts between two neighboring drawers.
- Each drawer's front sits in the same place relative to its opening, in every slot.
- Any drawer fits and looks the same in any slot of the housing.
- Housing outer dimensions, openings and tray placement do not change.

### Effect on the housing face

At the outer edges, fronts no longer reach toward the housing edge, so the housing shows about half a wall more border on the outer left, right and top. In the recessed positions, the housing recess for each slot follows the new front bounds plus the gap (`drawerRecessedHousing` already derives the recess from `drawerFrontBounds`), so the outer frame grows by half a wall.

This interacts with item 1 (frameless position) and its first open question. With identical fronts, a frameless housing still has a border of about half a wall plus the gap at its outer edges.

### Implementation notes

- `drawerFrontBounds`: compute bounds from the slot's opening and the pitch, the same for every column and row, instead of special-casing the first and last column and the top row.
- Check every caller of `drawerFrontBounds` (front plate, recessed housing, the ray test near line 463 of `tests/suites/19-drawers.mjs`) uses the new bounds.
- `drawerDepthMetrics`, handle fit and build-volume checks: confirm they use the per-drawer front size.
- Export: if all drawers are identical, the parts list can report one drawer body with a quantity. Leave that for later unless it is simple.

### Acceptance checks

- For 2 x 1, 3 x 1 and 2 x 2 single housings, every front has the same width and height, and the same offset from its own tray, to 0.001 mm.
- Every printed drawer body (tray, front and holder) has the same bounding box, and the same vertices after translating by its tray origin.
- Each front's horizontal center equals its tray's horizontal center.
- Housing outer dimensions are unchanged from 0.19.0.
- Housing and drawer meshes stay closed in the surface, framed and frameless positions.
- Modular housings give the same result as 0.19.0.

- No compatibility path for saved designs: the app is in development and there are no existing projects.

---

## 3. Remove card image uploads; card back is Generic or the bundled WUBRG

### Change

Users can no longer upload card images. The drawer preview's sleeved cards show either the plain Generic card or the card back supplied with the program (`assets/Back-WUBRG.png`).

Card images are used only for the drawer card preview. Removing them does not affect SVG symbol or font uploads.

### Required behavior

- Card preview settings keep Sleeved width, height and thickness, and the Card back selector with exactly two choices: Generic and WUBRG. WUBRG stays the default for new drawers.
- The Upload card back button and the "Upload images you have permission to use" note are removed.
- Showing or hiding the cards stays in Model visibility, as now.
- The server rejects `kind=image` uploads with a clear error, the same as any other unknown kind.
- The Uploads dialog handles only SVG symbols and fonts.
- The bundled image is still served at `/card-back.png` and embedded in the standalone HTML build.

### Implementation notes

Client:

- `ui/js/drawers.js`: keep `cardImage` with only two values, `''` (Generic) and `'__builtin_wubrg'` (default, line 31). Normalization (line 62) and validation (line 171) accept only those two values. In the Card preview group (lines 248 to 249), the Card back select lists only Generic and WUBRG (drop the `UPLOADS` image entries), and the upload button and note are removed. Remove the unavailable-image warning (line 668).
- `ui/js/props.js`: remove the `data-card-upload` handler (about lines 325 to 335).
- `ui/js/views.js`: the card-preview texture (about lines 173 to 175) loads `BUILTIN_CARD_BACK_URL` for WUBRG and uses the plain card for Generic, with no upload lookup.
- `ui/js/dialogs.js`: remove the Card image kind label from the uploads list (line 347).

Server:

- `uploads.go`: remove the `image` case (about line 121), `maxImageUpload`, the larger body limit for `kind=image` (about line 182), and the `image` package imports if they are no longer used.
- `main.go`: keep the `GET /card-back.png` route.
- Card images uploaded during development: still listed as Card image in the Uploads dialog so they can be deleted (as built). No migration code.

Tests:

- `server_test.go`: replace `TestCardImageUpload` with a test that `kind=image` uploads are rejected.
- `tests/suites/19-drawers.mjs`: replace "uploaded card backs and sleeve dimensions are preview only" (line 111) with a test that sleeve dimensions are preview only and both Generic and WUBRG previews build.
- `tests/suites/19-drawer-refinements.mjs`: the default `cardImage` assertion (line 28) stays `'__builtin_wubrg'`. Keep the `/card-back.png` served check (line 145).

Docs:

- README: the Uploads bullet (line 17) drops card-preview images. The 2D layout and 3D preview bullet (line 27) keeps "a built-in card back" and drops any mention of uploaded card backs.
- About guide: `02-capabilities.md`, `09-dividers.md` (card preview paragraph, line 47), and a release-notes entry.
- `docs/HANDOFF.md`: update line 86 and the 0.18.0 note (line 156) that mentions user uploads, and remove `kind=image` from the `uploads.go` row in the code map.

### Acceptance checks

- The Card preview group shows the three sleeve fields and a Card back selector with only Generic and WUBRG, and no upload button.
- A new drawer system's preview cards show the WUBRG back, in the server app and in the standalone HTML. Choosing Generic shows the plain card.
- A drawer document with any other `cardImage` value fails validation.
- `POST /api/uploads?kind=image` returns 400.
- SVG and font uploads still work.

---

## 4. Tray rear wall rim has a ledge instead of the edge blend

### Problem

The inside top edge of the tray's rear wall has a flat ledge (lip) instead of the rounded or chamfered blend that the side walls have. The blend along the rest of the rim looks correct.

Reference screenshot: tray interior in the slicer, with the rear wall and its ledge painted red and the side rim blend painted blue. Not saved in the repository yet.

### Cause

In `drawerDetailedTray` (`ui/js/drawers.js`):

- The inner ring's rear edge is placed at the rear wall thickness: `drawerCornerRing(wall, wall, w-wall, dep-d.drawerRearWall, ...)` (line 438).
- Each rim blend step rebuilds the inner ring with the side wall thickness for the rear edge: `dep-wall+ri` (line 493).
- When `drawerRearWall` is thicker than `wall` (for example, when magnets drive the rear wall thickness), the first blend step jumps backwards by `drawerRearWall - wall`. That step is an almost flat ledge across the top of the rear wall, and the blend continues from the wrong position.

When the two wall thicknesses are equal, the bug does not show.

### Required behavior

- The rear wall's inside top edge has the same blend (style and size from the inside edge settings) as the side walls, starting from the rear wall's actual inside face.
- No ledge or step at any wall thickness combination.
- The rim's flat top on the rear wall is `drawerRearWall - inside size - outside size` wide, the same rule as the side walls.

### Implementation notes

- Line 493: change the rear edge of `nextInner` from `dep-wall+ri` to `dep-d.drawerRearWall+ri`.
- Check the front edge for the same mistake when the front is not square (`squareFront` false), where the inner ring's front edge uses `wall-ri` and the front wall thickness is `wall`. That one is consistent today.
- Validation (line 155) checks the inside and outside sizes against `wall` only. That is the thinner wall, so it also covers the rear wall. No change needed.

### Acceptance checks

- With magnets on (rear wall thicker than the side walls) and rounded and chamfered inside edges, every inner rim ring step moves the rear edge by the same amount as the side edges.
- No horizontal face on the rear wall between the rim base and the rim top, other than the rim's top surface.
- Tray meshes stay closed, with magnets on and off, with and without divider slots.
- The trimmed export body (tray, front and holder) is still a closed mesh.

---

## 5. Divider bottom offset from the drawer floor

### Problem

A fitted divider always reaches down to the drawer floor, minus the drawer clearance. There is no way to raise its bottom edge, for example to leave room under the divider or to save material.

### How fitted dividers work now

- The divider's bottom sits at floor + drawer clearance (`ui/js/drawers.js`, divider placement, about line 697).
- The lower part is the narrow tab. It fits between the side walls below the grooves, and its height is `tabH = height - slotHeight - clearance` (`ui/js/projects.js`, line 283). Its top is level with the bottom of the grooves.
- The upper part is full width and rides in the grooves (`slotDepth` into each wall). Its top stands `dividerExposedHeight` above the drawer.
- The total divider height is `height - clearance + dividerExposedHeight` (`ui/js/projects.js`, line 260).

### Required behavior

- Add Divider bottom offset (mm) to the Divider slots group: the distance from the drawer floor to the divider's bottom edge.
- Raising the offset moves only the divider's bottom edge up. The narrow tab gets shorter, and the divider's top (and the exposed height above the drawer) stays where it is.
- Minimum: the drawer clearance (the current position). Default: the minimum.
- Maximum: the bottom of the grooves (notches), `height - slotHeight` above the floor. At the maximum the narrow tab height is 0, and the divider is only the full-width part held in the grooves. The offset cannot go past the grooves.
- The hover limit shows the current minimum and maximum. Values outside the range are refused, like other limited fields.
- When a change to drawer wall height, groove height or clearance moves the maximum or minimum past the current offset, the offset is clamped to the new limit, with a short message.
- Shown only when the drawer has divider slots (Quantity above 0). Without grooves, nothing holds a raised divider, so the offset is fixed at the minimum.
- Automatic divider fitting (project dividers and Size to drawer) uses the offset. The 3D preview places the divider at the new height.

### Implementation notes

- New drawer field `dividerBottomOffset` in the defaults (line 29 of `ui/js/drawers.js`) and in new-project defaults (`ui/js/projects.js`, line 35), defaulting to the clearance.
- Validation (`validateDrawerSystem`, near line 121): finite, between `clearance` and `height - slotHeight` when `slotCount > 0`.
- Clamping on driving changes: in the property change handling in `ui/js/props.js` (near line 246, where `dividerExposedHeight` changes are already handled), or in `normalizeDrawerSystem`.
- Hover limit text in `ui/js/props.js` (near lines 29 to 30).
- Field in the Divider slots group (`ui/js/drawers.js`, line 241), after Divider height above drawer.
- Fitting (`ui/js/projects.js`): total height `h = height - dividerBottomOffset + dividerExposedHeight` (replacing `- clearance`), and `tabH = max(0, height - slotHeight - dividerBottomOffset)`. Keep the `h >= 5` check.
- Placement (`ui/js/drawers.js`, about line 697): divider bottom at `oz + floor + dividerBottomOffset` instead of `oz + floor + clearance`.
- Fit warning (`ui/js/drawers.js`, lines 694 to 695): use the offset in the tab height comparison.
- The `dividerEdgeFit` switch exists only for older designs. With no saved projects to keep, the build can remove it.

### Acceptance checks

- At the default offset, the divider geometry and position match 0.19.0.
- Raising the offset by N mm raises the divider's bottom by N mm, reduces the tab height by N mm, and leaves its top edge and exposed height unchanged.
- At the maximum, the tab height is 0 and the divider's bottom is level with the groove bottoms.
- Values below the clearance or above the groove bottom are refused, and the hover shows the limits.
- Increasing groove height until the maximum is below the current offset clamps the offset.
- The field is hidden with no divider slots.
- Divider meshes stay closed at the minimum, a middle value and the maximum.

---

## 6. Rounded or chamfered drawer front face edges

### Problem

The drawer front is a square-edged block. The tray's corners and rim can be rounded or chamfered (Drawer corners group), but the edges around the front face cannot.

### How the front is built now

- The front plate is a plain box (`drawerBox`, `ui/js/drawers.js`, about line 717).
- With a removable label holder, the holder's left wall, right wall and lower stop extend to the front's left, right and bottom edges and form part of the front face (`addDrawerLabelHolder`, lines 834 to 838).
- For export, the tray, front plate and holder are fused into one body with Manifold (`drawerFuseGroup`, line 1012). The handle stays a separate part.

### Required behavior

- Add a Front edges setting with three styles: Square (default), Rounded and Chamfered, plus Size (mm). Put it in the Drawer corners group, next to the Outside and Inside settings, or in the front settings if that reads better in the panel.
- The style applies to three edges where the front face meets the front's top, left and right sides.
- The same three edges on the back of the front (where the back face meets the top, left and right sides) get the same style and size. There is one setting for both; front and back always match.
- On the back, the shaped edges show only where the front extends past the tray. Where the tray joins the back of the front, the fused body fills in, as now.
- The bottom edge always stays square, front and back. The shaped left and right edges run straight down to the bottom, ending square at the bottom face.
- The front face itself, the label window, the holder lips and the slot are unchanged. Only the top, left and right edges are shaped.
- The shape is applied to the fused front: front plate, holder left and right walls together, so there are no square-edged holder pieces sticking out of the rounded edge. The holder's lower stop is on the square bottom edge and is not affected.
- Handle placement is unchanged. Align to bottom still aligns the handle to the front's square bottom edge.
- Works in all three front positions (Surface, Recessed with frame, Recessed without frame, see item 1). In the recessed positions the housing recess does not change, so the shaped edge leaves a visible reveal between the front and the housing.
- Every drawer gets the same front (see item 2).
- The 3D preview and all exports show the shaped edges.

#### Face corners

- Add Front corner radius (mm): rounds the front's top-left and top-right corners as seen looking straight at the drawer (the corners of the outline in the face plane). 0 leaves them square.
- The bottom corners stay square, matching the square bottom edge (confirmed).
- The edge shaping above follows the rounded outline, so the shaped top, left and right edges run continuously around the rounded corners.
- In the Recessed with frame position, the housing recess's top corners get the same radius plus the front edge gap, so the gap stays even all the way around. In the other positions the housing does not change.
- The label holder's walls are clipped to the rounded outline with the rest of the front.
- Limits: no more than half the front's width, no more than the front's height, and the rounded corner must not reach the label window or holder lip. The hover limit shows the maximum.

### Limits

- Size is at least 0.2 mm when not Square.
- Front and back shaping must leave a flat side between them: 2 x size no more than the front thickness minus 0.4 mm.
- Where the label slot opens through the top edge, the shaping must leave at least 0.4 mm of the front lip and of the holder back around the slot opening.
- Size must not reach the label window: no more than the distance from the top, left and right front edges to the label opening or holder lip on that side.
- Size must not exceed half the front's width, or the front's height.
- The hover limit shows the current maximum. Values outside the range are refused.

### Implementation notes

- Build a front envelope: the front's outline (with its rounded top corners) extruded through its thickness, with the top, left and right edges stepped inward at both the face and the back, like the tray rim (`drawerDetailedTray`, rim loop near line 489, eight steps, same `round` and `chamfer` inset formula). The bottom edge of each step stays at the front's bottom. Union the tray after the intersection so the tray is not cut by the back shaping.
- Intersect the front plate and the holder parts with the envelope before fusing. Doing it with Manifold in `drawerFuseGroup` keeps the export closed. The preview needs the same shape, either by running the intersection for the preview too or by building the front plate as the shaped solid and clipping the holder boxes to it.
- Handle fit check (about line 721): the handle must fit within the flat part of the face across its width and at its top. The bottom is unchanged.
- Validation in `validateDrawerSystem`, defaults (`ui/js/drawers.js`, line 28; `ui/js/projects.js`, line 33), hover limit in `ui/js/props.js`.

### Acceptance checks

- Square gives the same front as 0.19.0 (after item 2).
- Rounded and Chamfered fronts at the minimum, a middle value and the maximum size give closed fused bodies, with and without a label holder, in all three front positions.
- The face's flat area shrinks by the size on the top, left and right edges. The bottom edge is square and the face reaches the bottom unchanged.
- The back of the front has the same shaped edges as the face where it extends past the tray, and the tray walls are not cut.
- The label window, lips and slot measure the same as with Square.
- A handle with Align to bottom is in the same place as with Square.
- Sizes over the limits are refused with the limit shown on hover.
- With a front corner radius, the top corners are rounded in the face plane, the bottom corners are square, and the edge shaping runs continuously around the rounded corners. Fused bodies stay closed.
- In the Recessed with frame position, the gap between the front and the housing recess is even around the rounded corners.

---

## 7. Handle blended into the front face

### Problem

Every handle meets the drawer front at a sharp inside corner. The handle is a separate solid that touches the face (`ui/js/drawers.js`, handle parts about lines 725 to 737), so nothing blends one into the other.

Reference screenshot: close-up of the end of a curved pull in the slicer. Not saved in the repository yet.

### Required behavior

- Where a handle meets the front face, add an automatic fillet (a concave blend) that flares the handle into the face all around its footprint.
- Applies to every projecting handle style: Curved pull, Square pull, Angled pull, Bar, Knob and the Recessed grip frame. No handle: nothing to blend.
- The fillet is part of the handle, so it takes the handle's color and the handle remains a separate colorable part, as now.
- Size is automatic, from the handle: half the handle's grip thickness, at most 2 mm (see item 8 for the automatic rule; this is the default until then). No separate setting unless item 8's manual mode is used.
- The fillet stays on the flat part of the face. When the front's edges are shaped (item 6), a fillet that would run onto the shaped edge is reduced, or the handle fit check reports it.
- With Align to bottom, the handle's bottom stays flush with the front's square bottom edge. The fillet stops at that edge and does not hang below the front.
- The handle's grip, height, projection and position are unchanged; the fillet is added at the base.

### Implementation notes

- For each handle, build the fillet as a solid: the handle's footprint on the face, offset outward step by step, with each step closer to the face (same eight-step quarter-circle inset as the tray rim). Union it with the handle mesh in Manifold, as `drawerFuseGroup` does for the tray, front and holder.
- The fillet must not overlap the front body, or the two colored parts would share volume. Keep its back face on the front face plane (`frontY`).
- Handle fit check (about line 721): include the fillet in the footprint.
- The curved pull's cross-section uses a 12-sided profile (`drawerCurvedPull`, line 609), which shows as visible facets. Raise it to about 24 sides while doing this.

### Acceptance checks

- Every handle style gives a closed handle mesh with the fillet, which touches the front face along its whole footprint without overlapping the front body.
- The fillet does not go below the front's bottom edge with Align to bottom.
- The handle is still a separate colorable part in the Bambu 3MF.
- A handle near a shaped front edge (item 6) either fits with a reduced fillet or reports the fit error.

---

## 8. Automatic edge blend and chamfer sizes

### Problem

Each edge blend and chamfer size is set by hand: tray outside, tray inside and rim (Drawer corners group), front edges (item 6) and the handle fillet (item 7). When the drawer's wall or front thickness changes, the sizes are not updated, and they can fail the limits.

### Required behavior

- Add Automatic edge sizes to the Drawer corners group, on by default.
- When on, every blend and chamfer size on the drawer is driven from the drawer's dimensions and shown read-only (as other driven values are). Styles (Rounded or Chamfered, Square for the front edges) stay the user's choice.
- When off, every size is editable as it is now.
- Driven sizes always stay inside their limits, so changing the drawer never makes the automatic sizes invalid.
- Applies to the drawer only: tray, front and handle. The housing has no blends today and is not affected.

### Automatic rule (confirmed)

| Size | Driven from | Value |
|---|---|---|
| Tray outside edge | Side wall thickness | 25% of wall |
| Tray inside edge | Side wall thickness | 25% of wall |
| Front face and back edges (item 6) | Front thickness | 25% of front thickness, also within the label window limit |
| Handle fillet (item 7) | Handle grip thickness | 50% of grip, at most 2 mm |
| Front corner radius (item 6) | Front thickness | Same as the front edge size (25% of front thickness) |

With the default 3.5 mm wall and 4 mm front: tray edges 0.88 mm, front edges 1.0 mm. Every value is then reduced, if needed, to its item's limits (for example, tray outside plus inside must leave 0.4 mm of wall, and divider slots must stay deeper than the inside edge and taller than both edge sizes).

### Implementation notes

- New drawer field `autoEdges` (default `true`) in `ui/js/drawers.js` defaults and new-project defaults in `ui/js/projects.js`.
- Compute the driven sizes in one function (for example `drawerAutoEdges(d)`), applied before validation and geometry, similar to `applyDrawerObjectSizing`.
- Properties panel: the size fields display read-only when `autoEdges` is on.
- When divider slots or the label window make a driven size too small to be useful (under 0.2 mm), use Square for that edge and show a note.

### Acceptance checks

- With Automatic edge sizes on, changing wall thickness, front thickness or handle grip updates every driven size, and the drawer always builds without a limit error.
- The default new project's driven sizes match the table.
- Turning it off keeps the last driven values as editable starting values.
- All meshes stay closed at small (2 mm) and large (6 mm) wall and front thicknesses.

---

## 9. Multiple project labels and dividers; labels selectable per drawer

### Problem

A project holds exactly one label design (the Labels tab, `DESIGN_KINDS` in `ui/js/projects.js`). Each drawer slot can choose None, Project label, or a saved label from the library (`labelSelects`, `ui/js/drawers.js`, lines 216 to 224). A saved label is copied into the drawer document as a snapshot and no longer follows edits.

So the only way to give drawers different labels is to save each one to the library first, and those copies go stale when the original changes.

### Required behavior

- A project holds a list of labels. Each label has a name and is a full label design (set, layout rows, text, depth, colors).
- In the Properties tree, Labels lists the project's labels. Add label, Duplicate, Rename and Delete act on the list. Selecting a label in the tree opens it for editing, and the Sets panel, layout and depth settings apply to it.
- New labels start from the project's label defaults (size and depth fitted to the drawer holder), so every label fits the same holder.
- Each drawer slot's label selector lists None and every project label by name. Several drawers can use the same label.
- Drawers choose only project labels. The current options to pick a saved library label directly, or keep a snapshot of the open label, are removed (confirmed), so every label on a drawer stays editable.
- Add from saved labels: an action under Labels that copies one or more saved library labels into the project's list. The copies are independent of the library from then on.
- A drawer shows the current version of its chosen label: editing a label updates every drawer that uses it.
- Automatic fitting to the holder (`autoFit`) applies to every project label.
- Deleting a label that drawers use asks for confirmation and sets those drawers to None.
- New project: one label, used by every drawer slot, as now.
- Adding drawer slots (more columns or rows) gives the new slots the first project label.
- Export: the export dialog's label pieces list each project label with its quantity (the number of drawers using it). The Bambu 3MF places each drawer's label on its own filament slots, as now.
- Project save, reopen, undo and redo keep the labels and their assignments.

### Create labels from sets (quick fill)

- An action under Labels, Create labels from sets, opens a checklist with the same Sets, Basic lands and Watermarks tabs as Export many (`batchItem`, `ui/js/export.js`; the dialog in `ui/js/dialogs.js`).
- Each checked item becomes a new project label built from the active label as the template (its layout, text, depth and colors), with that set, land or watermark applied, the same way Export many builds from the open label. Each label is named after its set (or land or watermark).
- The new labels are assigned to drawers in order: top row first, left to right, then each row below. A choice in the dialog picks Fill empty drawers only (default) or Replace all drawer labels.
- If there are more items than drawers to fill, the extra labels are still created and left unassigned, and a message says how many. If there are fewer, the remaining drawers keep their labels.
- The whole action is one undo step. As built: undo reverts the drawer assignments in one step; the created labels stay in the list (the label list is not part of the undo history) and can be deleted.

### Multiple dividers

- A project also holds a list of dividers, with the same Add, Duplicate, Rename, Delete and Add from saved actions under Dividers in the Properties tree. Selecting one opens it for editing.
- New dividers start from the project's divider defaults, fitted to the drawer grooves, and automatic fitting applies to every project divider.
- Dividers are not assigned to drawers and are not shown in the assembly preview for now (confirmed). The assembly keeps showing one divider in the groove nearest quarter depth, as now, using the active divider (confirmed).
- Export: the export dialog's pieces list includes each project divider. Export many can still build dividers from a divider shape. As built: each divider is exported from its own design, since drawers show only the selected divider.

### Implementation notes

- Project model (`ui/js/projects.js`): the label and divider tabs each become a list of documents, each with a stable id and name, plus the active id. `projectDesign('label')` and `projectDesign('divider')` return the active one. `PROJECT.tabs` and the saved project schema change; no migration is needed for older projects.
- Drawer selection (`d.labels[i]`): store `{labelId: <project label id>}` or `null`. Remove the `'__project'` value, the snapshot form (`label` inside the selection) and the saved-label and `__current` options in `labelSelects`.
- Quick fill: reuse the Export many checklist and `batchItem` to build each label from the template. `buildDrawerSystem` (line 658) receives the project label list instead of one `projectLabel`, and looks each drawer's label up by id (around line 770).
- Undo and redo: each label keeps its own undo history, as tabs do now.
- Labels work-area view: shows the active label.
- Export many and saved-label library: unchanged, apart from the import path in the open questions.

### Acceptance checks

- Add three labels with different sets, assign them to drawers in a 3 x 1 housing, and each drawer shows its label in the 3D preview and in exports.
- Editing one label updates only the drawers that use it.
- Deleting a used label sets its drawers to None after confirmation.
- Save, reopen, undo and redo keep the labels, names and assignments.
- Automatic fitting resizes every project label and divider when the holder or groove size changes.
- Add from saved labels copies the chosen labels into the project. Editing a copy does not change the library, and the other way round.
- Drawer label selectors list only None and project labels.
- Create labels from sets with five sets on a 2 x 2 housing (all empty) creates five labels, fills the four drawers top row first, left to right, and reports one unassigned label. Undo removes all five and restores the assignments.
- With Fill empty drawers only, drawers that already have a label keep it.
- Several project dividers can be created, edited, saved and exported. The assembly preview shows only the active divider.

---

## 10. Model visibility: show all, hide all, right-click show only and color

### Problem

The Model visibility and opacity list (`renderPartToggles`, `ui/js/views.js`, lines 230 to 241) has one checkbox and one opacity slider per part. Showing or hiding many parts means clicking each one. Changing a part's color means finding the setting that drives it (for example Drawer color or Housing color). The 3D view cannot pick objects at all.

### Required behavior

Bulk visibility:

- Show all and Hide all buttons at the top of the Model visibility list. They act on every entry in the list, including preview magnets, magnet cavities and preview cards.
- Hide all leaves the 3D view empty but does not change opacity settings.

Right-click menu, in the visibility list and in the 3D view:

- Right-clicking a part's row in the visibility list, or the part itself in the 3D view, opens a menu with:
  - Show only: hides every other entry and shows this one (confirmed meaning of "select only").
  - Show all: shows every entry (the same as the button).
  - Hide: hides this part.
  - Color: a palette of the filament slots (colored swatches with slot numbers). Picking one sets the part's filament slot.
- Right-clicking empty space in the 3D view opens the menu with only Show all.
- Esc or clicking elsewhere closes the menu.
- The browser's own right-click menu does not open over the list or the 3D view.

Color changes:

- Color changes the setting that drives the part, so it shows in the Properties panel, the preview and every color export, and can be undone.
- The menu says what will change when the setting covers more than the clicked part, for example "Drawer color (all drawers)" or "Housing color". Changing one drawer's color changes all drawers (confirmed); drawers do not get individual colors.
- Parts that come from a label or divider (base, symbol, text) change that element's slot in that label or divider document.
- Preview-only entries (preview magnets, magnet cavities, preview cards) have no Color item, because they are not printed.

3D picking:

- Picking uses the visible meshes only, so hidden parts and parts at 0 opacity are skipped. The nearest visible part under the pointer is chosen.
- Left-click and drag in the 3D view keep working as now (orbit, pan, zoom).

### Implementation notes

- Visibility state: `LAYERS_OFF` and `layerVisible` in `ui/js/views.js` (line 52). Show all clears `LAYERS_OFF` and sets `MAGNET_VISIBILITY` to true; Hide all adds every key from the list. Preview magnets use `MAGNET_VISIBILITY`, handled separately as now (`ui/js/props.js`, line 208).
- 3D picking: a `THREE.Raycaster` on the `contextmenu` event of the 3D canvas, against the meshes built in `draw3D` (about line 169), keeping a map from three.js mesh back to the part key.
- Part to setting map: one function that returns, for a part key and role, the setting path and a label for the menu (for example `drawers.drawerSlot` "Drawer color (all drawers)", `drawers.housingSlot` "Housing color", the handle's slot setting, or a label element's slot). As built, handles had no slot setting, so a Handle color setting (`handleSlot`) was added. Commit through the same path as a Properties change so undo and redo work.
- Menu: reuse the app's menu styling (`ui/js/menus.js`).
- Update the keyboard shortcut and About guide pages if any shortcut is added (none is planned).

### Acceptance checks

- Show all and Hide all toggle every checkbox in the list, including magnets, cavities and cards.
- Show only on one row leaves exactly that entry visible.
- Right-clicking a drawer front in the 3D view opens the menu for that part. Hidden and fully transparent parts are not picked.
- Color on the housing changes the housing slot in Properties, the preview and the Bambu 3MF, and undo restores it.
- Color on a label symbol changes only that symbol's slot in that label.
- Preview-only entries have no Color item.
- The browser's context menu does not appear over the list or the 3D view.

---

## 11. Entire assembly export fails: "Base 1-1 is not a closed mesh"

High priority: this blocks exporting the whole drawer system.

### Problem

Exporting the entire assembly stops with "Export failed: Base 1-1 is not a closed mesh." Base 1-1 is the base of the removable label in drawer 1-1.

### Cause

- Label pieces placed in a drawer are added with the label mode as their role: `drawerAddPart(model, m, 1, d.labelMode)` (`ui/js/drawers.js`, about line 813). For a removable label, `d.labelMode` is `'holder'`, the same role as the label holder that belongs to the drawer body.
- On export, `drawerFuseGroup` (line 1012) fuses every `tray`, `front` and `holder` mesh in an export group into one solid (line 1013). The removable label is its own export group ("Removable label 1-1", `assemblyKey` `label-1`), so its Base, Symbol and Text are treated as holder pieces and sent to the union.
- Before the union, each piece must pass `drawerMeshIsClosed` (every edge shared by exactly two triangles). Label meshes are not built to that strict check (for example, the stacked-slab base fallback in `ui/js/mesh.js`), and the base fails it.
- Even if the check passed, fusing would be wrong: it would merge the label's separately colored parts into one body.
- The same role mix-up is already worked around in `drawerAddPart` (line 651), which skips keys starting with `label-` when giving holder parts the drawer color.

### Required behavior

- Entire assembly export works with removable labels in the drawers, in every format.
- Label pieces are exported as separate parts on their own filament slots, as with a label exported on its own. They are never fused with each other or with the drawer.
- The drawer body (tray, front and label holder) is still fused into one solid.

### Implementation notes

- Give label pieces their own role, for example `'label'`, in the call near line 813, instead of `d.labelMode`.
- Remove the `label-` key workaround in `drawerAddPart` (line 651), which is no longer needed.
- Check every other use of the `holder` role and of `d.labelMode` as a role: print orientation, build-volume and split checks (lines 865 to 895), work-area view filters (Drawers excludes labels), the visibility list and engineering drawings (`ui/js/drawings.js`).
- Separately, check that label meshes pass the export checks in `tests/` (every edge shared by exactly two triangles). If the base fails in some layouts, record it as its own bug.

### Acceptance checks

- On a default new project, exporting Entire system as Bambu 3MF, standard 3MF, STL, STL per color, OBJ and AMF succeeds.
- In the exported 3MF, each drawer body is one object, and each label's base, symbol and text are separate parts with their own filament slots.
- A test in `tests/suites/19-drawers.mjs` exports the entire system with a removable label, so this cannot come back unnoticed.

---

## Carried over

- Engineering drawings (open in the wish list): not scheduled in this upgrade unless added.
- Two-tone symbol winding (HANDOFF open bugs): not scheduled.
