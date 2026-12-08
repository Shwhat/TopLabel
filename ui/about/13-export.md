# Export

Export turns the open design into a file for the slicer, a drawing program or a picture. Export, Export (Ctrl+E) opens the common Export dialog. Export many (Ctrl+Shift+E) makes one design for many sets, basic lands and watermarks at once.

## Formats

| Format | File | Contents |
|---|---|---|
| Bambu Studio and OrcaSlicer project | .3mf | One object with one part per element (Base, Symbol or Symbol outline and Symbol fill, Text), slot metadata, bed placement and a preview image. Check imported assignments and profiles before printing. |
| Standard 3MF, one object per part | .3mf | One object per part, each with its palette color and placement. Slicers may import, arrange or color these parts differently; check their alignment and filament assignments before printing. |
| STL, one combined mesh | .stl | Every part in one binary STL. For single-color printing or for slicers without 3MF. |
| STL, one file per color | .zip | One binary STL per filament slot, named with the slot number and color name. All files share the same origin, so they line up when loaded together. |
| OBJ with colors | .zip | An .obj file with one object per part and an .mtl file with one material per filament slot in its palette color. For modelling programs and slicers that read OBJ. |
| AMF with colors | .amf | One object per part, each with the material of its filament slot (name and color). For PrusaSlicer and other slicers that read AMF. |
| SVG top view | .svg | The label from above at its real size in millimetres: the base, then each part on the front as a filled shape in its color, engraved parts as outlines. For cutting machines, laser cutters and drawings. |
| DXF outlines | .dxf | Every outline as a closed polyline in millimetres (AutoCAD R12 format), the base on the layer BASE and each part on a layer named after it. For CAD and laser cutting. |
| PNG picture of the 3D preview | .png | A picture 1600 pixels wide of the 3D preview as it is turned and zoomed. Without WebGL, a picture of the top view. |

Sizes are in millimetres. The label lies flat with its base on the bed and its top facing up. The SVG and DXF show the front only.

## Export dialog

| Option | Default | Notes |
|---|---|---|
| Format | Bambu Studio and OrcaSlicer project | Remembered for the Export dialog |
| Printer bed | Bambu Lab H2D (350 x 320) | Where the 3MF places the label: Bambu Lab H2D, Bambu Lab X1, P1, P2, Bambu Lab A1, Bambu Lab A1 mini, Prusa MK4 |
| Include filament colors in the Bambu 3MF | On | Writes palette colors and PLA filament types into the project. Turn off to omit this project-settings file; still check the slicer's active printer, process and filament profiles. |
| File name | {code} - {name} | {code} is the set code, {name} the set name (or the label name), {rarity} the symbol rarity. Characters that cannot be in a file name are removed. |

The options are kept per user.

Bambu Studio 2.9.1.70's command-line importer crashed on a tested project
export. GUI behavior and other versions were not established by that test.
Confirm the file opens correctly and review the imported geometry, profiles
and filament assignments before slicing. The standard 3MF avoids project
settings but can import as separately arranged objects.

## Drawer system export

For a drawer system, choose **Entire system**, **Separate files for all pieces**, or one named assembly in the Export dialog. Printable exports include trays, housings, handles, labels and one project divider per drawer when grooves are enabled. Each drawer's label is a separate object, laid face up for printing, with its base, symbol and text as separate parts on their own filament slots. The Bambu 3MF groups connected pieces and places objects on printer plates using the configured width, depth and plate margin; other 3D formats lay out the parts in print orientation. Build height is used for printability checks, not plate placement.

Drawer SVG and DXF are wireframe projections of the current view, not dimensioned cutting outlines; a 3D perspective projection is not to scale. PNG captures the current 2D or 3D view. Hide parts in the preview to exclude them from these view exports; printable exports always include the selected assemblies.

Warning-only mode still exports oversized parts but lists each object and its measured dimensions in Properties; it does not claim that they fit. Automatic splitting caps supported oversized tray and housing pieces with flat faces and checks every exported object against width, depth and height. Housings with screw joints or enclosed magnets cannot be split automatically. Tray cuts run across width or depth only; if height is the limiting axis, splitting stops rather than blocking the usable cavity. Glue the matching faces. There is no designed gap for adhesive, and physical joint strength has not been tested. If a label, handle or holder cannot fit without cutting a functional feature, export stops with an error.

## Export many

Export many makes a copy of one design for every chosen set, basic land and watermark. A set gets its symbol and text; a land or watermark gets its symbol and its name as the text, and a land also its filament color, as when it is picked in the Sets panel. The size, layout, depth, colors and positions stay the same. The rarity stays when the set has it, otherwise the set's common symbol is used.

| Option | Default | Notes |
|---|---|---|
| Build | The open label (or The open divider) | What each copy is made from: the open label or divider, any saved label (Saved label: name), or any divider shape, built in or saved (Divider: name). A divider shape used while a divider is open keeps that divider's layout and takes the shape's size, band, tab and pattern. A divider shape used while a label is open gives a divider with the Divider band layout and the label's colors, depth and text settings. |
| Output | One Bambu Studio project (.3mf) | Or One file per item (.zip) |
| Plates in the project | Packed onto the printer bed | Packed: the labels are placed in rows from the top left of the bed, 4 mm apart and 5 mm from the edges, and a new plate starts when a plate is full. One plate per item: each label in the middle of its own plate. |
| Format of the files | STL, one combined mesh | For One file per item: every format except the Bambu project and PNG |
| Printer bed | As in the Export dialog | Bed size used for the plates |
| Choose | Sets | Three tabs: **Sets** (the sets of the Sets panel filter that have a symbol), **Basic lands** (Plains, Island, Swamp, Mountain, Forest and Wastes, when the library has them) and **Watermarks** (every other watermark). Each tab shows how many of its items are chosen. Ticks on every tab are kept and exported together. |
| Filter | Empty | Narrows the tab shown by name or code |
| Choose all shown, Choose none | | Tick or clear the items shown on the tab shown |
| Items chosen at the start | The open label's set, land or watermark | The count beside the buttons is the total over all three tabs |

In the project, each label is one object named with its set code and name, or with the land or watermark name, with its parts on their filament slots, and the plates are laid out the way Bambu Studio lays them out. In the zip, each file is named with the File name pattern of the Export dialog. The status bar shows which item is being built. The open label is not changed. The choices, including Build and the tab shown, are kept per user; a saved label that was deleted falls back to the open label.

## What the export contains

Drawer systems with **Removable retention pegs** include two separate stop-peg
objects per drawer. Choose an individual Stop peg in the export scope, Entire
system, or Separate parts. Pegs are oriented top-down and are never fused to the
drawer body. **Export peg fit coupon (STL)** under Assembly > Drawer stops
downloads a separate three-bore coupon and test peg; the coupon is not included
in the assembly export. See [Dividers](/about/dividers) for fit and installation.

The export uses the label as currently built, including parts hidden in the views. A label is rebuilt before export if a change is still being processed. Engraved elements are cut into the base and are not separate parts.

## Engineering drawing exports

Use the Drawings tree export controls for PDF, SVG, DXF or PNG engineering sheets, independently of this model export dialog. Choose the current page or all pages. See [Engineering drawings](/about/engineering-drawings). Printable mesh exports check indexed edge topology and winding; these checks do not detect every geometric defect. Designs that fail those checks are blocked. Vector outlines and preview pictures remain available.

For a PNG of the current 3D preview, choose **Transparent background** in the export dialog to include alpha. It retains the current camera, part visibility, colors, and opacity.
