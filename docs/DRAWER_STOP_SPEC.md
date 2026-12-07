# Drawer retention pegs and revised anti-tip guides

Date: 2026-12-07
Status: Implemented in app version 0.34.0; physical fit and load rating unverified.

## Purpose and scope

Prevent accidental complete withdrawal of a drawer using two removable,
press-fit pegs near its rear corners. Each peg projects below the drawer into a
closed-ended track recessed into the housing floor. The forward ends of the
tracks limit extension.

Revise the existing anti-tip guides to retain useful engagement at the selected
extension limit. The pegs limit withdrawal; the guides limit upward movement of
the drawer's rear. Neither feature is a substitute for securing the cabinet
against tipping.

This specification covers each drawer opening in both single and modular
housings, including floors between stacked rows. Dimensions are in millimetres.
This document records the prototype requirements and the implementation decisions
below. Software verification does not substitute for physical testing.

## Implementation decisions

- Stops are opt-in for both new and saved designs. Enable Removable retention
  pegs under Assembly > Drawer stops.
- Retained depth defaults to 15 mm and can be increased where usable travel and
  guide engagement permit. Bore diameter defaults to 4 mm and is adjustable from
  3.8 to 4.2 mm after coupon calibration.
- Required revised guide dimensions apply only while stops are enabled.
  Configurations without stops retain their existing guide geometry.
- Track width is the larger of 4.6 mm and `4 + 2 * clearance + 0.2` mm. This
  corrects the proposed fixed 4.6 mm width, which cannot accommodate the full
  lateral movement at the default 0.35 mm clearance. The default width is 4.9 mm.
- Tracks use flat forward contact faces with rounded 0.5 mm internal corners,
  keeping stop position consistent across permitted lateral movement.
- A separate fit-coupon STL includes three identified bores and a head-down test
  peg. Coupon labels use one, two or three notches for 3.9, 4.0 and 4.1 mm.
- Automatic splitting is refused for trays and housings with retention features.
- The built-in project's wide upper divider conflicts with the revised guides
  at its 3.1 mm tray wall thickness. A 4.1 mm tray wall gives sufficient clearance;
  the app reports the conflict instead of silently omitting required guides.
  Custom configurations can instead use a narrower divider or no divider.

## Required behaviour

- At maximum extension, the drawer's outside rear face remains 15 mm behind the
  housing's front opening plane.
- Use two matching pegs and two longitudinal tracks per drawer.
- Pegs project 2 mm below the drawer underside.
- Tracks are blind recesses, not through-slots. Pegs must not protrude outside
  the housing or into the opening below.
- Both track stops engage together, within printable tolerances, without
  requiring one peg to absorb the entire stop load.
- Removing both pegs allows complete drawer withdrawal.
- The user reports that the drawer is approximately half the opening height,
  providing access to install the pegs from inside the empty drawer. Confirm
  access in the actual configuration rather than assuming it for every design.

## Datums

- Housing front opening plane: the front of the housing opening, not the
  handle, drawer front plate, or recessed seating plane.
- Drawer rear face: the outside rear surface of the drawer body.
- Drawer underside: the outside lower surface of the drawer floor.
- Peg locations: measured from the outside drawer body faces, excluding front
  plate overhangs.
- Anti-tip guide setback: measured rearward from the seated drawer-front plane,
  as used by the existing guide geometry.

## Prototype dimensions

### Drawer pegs and corner mounts

| Feature | Proposed dimension |
| --- | --- |
| Peg count | 2 per drawer |
| Peg centre from outside side face | 8 |
| Peg centre forward of outside rear face | 8 |
| Peg shaft diameter | 4 nominal |
| Projection below drawer underside | 2 |
| Corner mounting thickness | 5 total, including the drawer floor |
| Peg head diameter | Approximately 7 |
| Peg head thickness | Approximately 1 |
| Initial fit-coupon hole diameters | 3.9, 4.0, 4.1 |

Use solid corner mounting pads blended into the rear and side walls. Omit
perforations around these pads and preserve continuous material around each
bore. Final pad outlines and fillets must clear existing wall rounding and
provide adequate material around the bore.

The head seats against the top of the mounting pad and controls insertion depth.
For a 5 mm mounting thickness, the shaft length below the head is 7 mm: 5 mm
through the mount plus 2 mm exposed below the drawer. The head remains inside
the drawer and must be accessible with pliers for removal.

Use a short insertion chamfer and a small shaft-to-head fillet. Provide mating
relief if needed so the fillet does not prevent the head from seating.

The press-fit bore diameter is a calibration result, not a fixed interference
guarantee. Print the fit coupon in the intended material and orientation, then
select a fit that holds during use but permits deliberate removal without
cracking the corner pad.

### Housing tracks

| Feature | Proposed dimension |
| --- | --- |
| Track count | 2 per opening |
| Track width | At least 4.6; calculated from lateral clearance, 4.9 by default |
| Track depth below housing support surface | 2 |
| Minimum remaining housing skin below track | 1 |
| Drawer retained depth at stop | 15 |

Align track centrelines with the installed peg axes, accounting for drawer
placement and lateral clearance within the opening. Use rounded internal ends
and avoid sharp stress-concentrating corners.

With the current default housing floor thickness of 3 mm, a 2 mm recess leaves
a 1 mm skin. Thinner floors must be rejected for this configuration or explicitly
redesigned; do not silently create a through-slot.

With a 4 mm shaft and the default 4.9 mm track, nominal lateral clearance is
0.45 mm per side. This allows 0.35 mm lateral drawer movement plus a 0.1 mm margin
on each side. Check the entire lateral play of the drawer, not just its centred
position, so the paired tracks do not introduce binding.

Track endpoints must be derived from actual assembly placement:

1. Establish the fully closed drawer position, including the front seating
   offset and any rear clearance or magnets.
2. Locate both peg axes at that position.
3. Position the forward track contact surfaces so peg contact occurs with the
   outside rear drawer face 15 mm behind the housing front opening plane.
4. Account for shaft radius, track end shape, and contact clearance when locating
   the cutting geometry. A track endpoint is not the same as a peg-centre limit.
5. Extend the rear of each track far enough to permit full closure without
   contacting the peg or entering the housing rear wall.

Do not calculate track length by simply subtracting 15 mm from drawer depth.
Maintain a solid front stop ligament and check it against the actual end shape.

### Vertical clearance

For the current default 0.35 mm gap between drawer underside and housing floor:

- Peg engagement into track: 2 - 0.35 = 1.65 mm.
- Clearance between peg tip and track bottom: 2 - 1.65 = 0.35 mm.

Recalculate these values if floor clearance or peg projection changes. Pegs must
engage the tracks without rubbing their bottoms. Validate worst-case lift and
tilt so the pegs cannot escape over the forward stops before the anti-tip guides
restrain the drawer.

## Revised anti-tip guides

The existing implementation in
[`addDrawerAntiTipGuides`](../ui/js/drawers.js) creates continuous ledges above
both drawer sidewalls. It does not provide a withdrawal stop.

| Dimension | Existing | Proposed prototype |
| --- | --- | --- |
| Inward projection from housing sidewall | 2 | 3 |
| Vertical gap above drawer rim | 0.4 | 0.3 |
| Setback behind seated drawer-front plane | 5 | 1 |
| Entry ramp length | 3 | 2 |

The earlier start and shorter ramp increase available guide engagement near the
front. The increased projection improves capture over the drawer rims.

These are starting dimensions, not verified clearances or a load rating:

- Check actual overlap after side clearance, wall rounding, and lateral play.
- Check front plate, recess/frame, divider, and stored-object clearance.
- Confirm sufficient guide engagement at the 15 mm retained position using the
  actual seating offsets; do not assume all 15 mm is covered by the guides.
- Confirm the 0.3 mm gap prints and slides freely in the intended orientation.
- Recheck available guide height and ensure guide unions remain closed solids.
- If the requested combination cannot fit, report it explicitly rather than
  silently omitting a required retention feature.

Only 15 mm of retained drawer depth produces a short support lever arm and
potentially high forces at the guides, housing mouth, pegs, and stop ends.
Loaded physical testing is required before approving this extension for use.

## Assembly and removal

1. Print and check the fit coupon before committing to the full assembly.
2. Print the drawer, housing, and two separate pegs.
3. Clean the tracks, bores, peg tips, and any first-layer expansion.
4. Insert the empty drawer without pegs.
5. Position the rear corner holes above their tracks.
6. Press each peg down from inside the drawer until its head seats.
7. Check full closure and gently verify both forward stops.
8. For removal, empty the drawer, extract both pegs from inside, and withdraw it.

Do not glue the pegs in place. Validate installation and extraction access in
each supported housing arrangement.

## Implementation requirements

- Keep stop-related dimensions separate from divider-slot settings.
- Generate matched drawer holes, solid pads, housing tracks, and separate
  printable peg parts from shared assembly dimensions.
- Preserve outside housing dimensions, drawer capacity, front alignment,
  magnets, and connectors except for the explicitly described local features.
- Handle both housing construction modes and every row and column.
- Exclude conflicting perforations locally instead of leaving unsupported
  bores or detached mounting pads.
- Validate minimum skins, material around bores and stops, guide clearance, and
  usable travel before producing an export.
- Keep saved designs without this feature compatible; stops remain off until
  explicitly enabled in Assembly > Drawer stops.
- If implemented, update assembly guidance and any diagnostics that currently
  refer to the old anti-tip guide dimensions.

## Acceptance and prototype validation

### Geometry and application checks

- Verify stop contact at 15 mm retained depth using the actual mating surfaces.
- Verify equal stop positions and unobstructed full travel, including closure.
- Verify positive track-bottom clearance and anti-lift capture across the
  allowed drawer movement.
- Verify at least 1 mm housing skin beneath every track.
- Verify no interference with front geometry, dividers, magnets, connectors,
  adjacent drawers, or stored objects.
- Verify printable, closed manifold drawer, housing, and peg meshes.
- Verify both single and modular housings, including multiple rows and columns.
- Verify old designs still load and configurations without stops retain their
  intended behaviour.

### Physical checks

- Confirm removable press fit using the coupon.
- Confirm peg installation and extraction with the drawer in the housing.
- Confirm free movement without peg-tip scraping or paired-track binding.
- Measure retained depth at the stop and record the as-printed deviation from
  the 15 mm target.
- Test progressively with the intended contents and load, supporting and
  securing the housing during testing.
- Check repeated opening and controlled stop contact for cracked pegs, damaged
  pads, worn stop faces, guide flex, and housing separation.
- Check that normal upward handle movement cannot release the pegs over the
  stops.

The physical test load, cycle count, allowable dimensional deviation, and
allowable deformation must be agreed before claiming production readiness.
If the 15 mm retention fails these checks, revise the geometry or increase
retained depth explicitly rather than treating the prototype as approved.
