# Screen layout

TopLabel has a menu bar, the Sets panel on the left, the work area in the middle with the Saved labels panel under it, the Properties panel on the right and the status bar at the bottom. Panels can be moved or floated.

## Menu bar

| Menu | Items |
|---|---|
| File | New label, New divider, New drawer system, Open saved design or project, Open project file, Save, Save as, Save project, Rename label, Delete saved label |
| Edit | Undo, Redo, Add a set symbol row, Add a text row, Add a set code row, Add a mana symbols row, Add a symbol grid row, Reset label to defaults |
| Label | Size, Layout, Save layout, Make layout the default, Manage layouts, Depth, Save depth profile, Save size preset, Save divider shape, Manage presets, Filament colors, Two-tone symbol on or off |
| Library | Refresh library, Library information, Fonts, Upload SVG symbol, Upload font, Uploads, Show sets, Show lands and watermarks |
| Export | Export (the dialog), Export drawer 3MF, Export many, and one item per format |
| View | 2D layout, 3D preview, Both views, Fit the label in the view, Front of the divider (2D), Back of the divider (2D), Layout guides on or off, Dark theme on or off, Preview background colors, show or hide each panel |
| Workspace | Manage workspaces, Save workspace, Reset panel layout |
| Help | Keyboard shortcuts, Open demo labels, About TopLabel |

The name of the open label is shown to the right of the menus, with "(not saved)" for a label that has never been saved and "(changed)" for a saved label with changes. On the server, your user name at the far right opens the account menu: About TopLabel, Change password and Sign out.

Commands for the open design are also available where they are used, such as the Properties panel and the work-area view controls.

## Sets panel

The Sets panel has two views, chosen at its top: **Sets** and **Lands and watermarks**. See [Sets and the symbol library](/about/sets-and-library).

## Work area

The Drawers, Labels and Dividers headings in the Properties tree switch between the project's designs for editing. The header shows the previewed design and, for a label or divider, its set and layout. The **Assembly**, **Drawers**, **Labels** and **Dividers** buttons choose what to preview independently of the settings tree. Drawers shows the drawer bodies and housing without labels, dividers or preview cards. The view switch chooses **2D layout**, **3D preview** or **Both**, **Front** and **Back** (divider preview only) choose which face the 2D layout shows, and **Fit** brings the preview back into view. Editing items in the 2D layout and exporting a label or divider PNG require the preview and active design to match.

| View | Shows |
|---|---|
| 2D layout | The label from above in its filament colors, with its width and height. Layout guides show the margin (white), the symbol area (blue), the text area (orange) and, on dividers, the pattern area (green). Engraved parts are shown darker. Items can be picked, moved, scaled and turned here (see [Layout rows and auto-fit](/about/layout)). For a divider, Back shows the back face as seen from behind. |
| 3D preview | The label as it will print. Drag to turn it, right drag or Shift drag to move it, and use the wheel to zoom. Model visibility and opacity in Properties controls the preview. |

## Properties panel

The Properties panel groups each project's designs in a hierarchical tree under Assembly, Drawers, Labels and Dividers. The active design has collapsible groups for its settings; drawer construction, housing construction and label holder are separate groups. Hover over numeric settings to see their limits. Automatically driven values are labeled read-only while their driver is active. The shared Model visibility and opacity group changes the preview, not printable exports. Every design change applies at once and can be undone. In number fields, the Up and Down arrow keys and the small arrow buttons change millimetre values by 0.1, percentages by 1 and line spacing by 0.05. The fields are described in [Labels and elements](/about/labels-and-elements).

## Saved labels panel

Lists the labels saved under your account with their set, size, layout and when they were saved. Click a row to open that label; Delete removes it after asking.

## Panels

The three panels (Sets, Properties, Saved labels) sit in three docks: left, right and bottom, or float over the work area. Each panel has a tab with its name.

| Action | Does |
|---|---|
| Drag a panel's tab to another dock or the work area | Moves it to the dock or floats it; the dock under the pointer is highlighted |
| Drag a floating panel's tab | Moves it or docks it over a dock |
| Drag a floating panel's lower-right corner | Resizes the floating panel |
| The arrows button on a tab | Menu: Move to the left, right or bottom, Float panel, or Hide this panel |
| Click a tab | Shows that panel when a dock holds more than one; they share the dock as tabs |
| Drag the inner edge of a dock | Resizes it |
| View, Hide or Show each panel | Hides and shows the panels |
| Workspace, Reset panel layout | Restores the selected built-in panel layout, or Design when using a saved workspace |

Where each panel is, which tab is in front, sizes and visibility are remembered per user.

## Workspaces

The Workspace menu lists Design, Focused, Library and saved workspaces for quick switching. **Manage workspaces** can use or delete saved workspaces; built-in names are reserved. **Save workspace** stores the current panel arrangement, sizes, visibility, active design tab and 2D/3D view under a name. These preferences belong to the user and do not save or replace the project designs. Use File, **Save project** for the designs.

## Status bar

| Item | Shows |
|---|---|
| Size | Width, height and base thickness of the label |
| Parts | Number of parts and triangles, or "Building..." while the label is being rebuilt |
| Warnings | Number of warnings; click to show them in the Properties panel |
| Library | When the library was downloaded and how many sets it has |
| Message | Short confirmation of the last action, at the right |

## About screen

Help, About TopLabel opens this guide in the work area. Close it with Escape or Close.
