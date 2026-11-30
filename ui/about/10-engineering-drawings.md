# Engineering drawings

Open **Drawings** in the Properties tree to switch the workspace to a paper drawing view. The current project and model settings remain open. Use the page selector in the workspace or the Pages group in the tree to choose a sheet. Fit page fits the selected sheet; Zoom (%) changes its display size.

## Paper and layout

Choose Letter (8.5 x 11 in), Legal (8.5 x 14 in), Tabloid (11 x 17 in), A4 or A3 in Page setup. Set landscape or portrait orientation and margins from 5 to 40 mm. Drawing scale offers Automatic fit, 1:1, 1:2, 1:4 and 1:10. A fixed scale that exceeds the available paper area reports an error; choose a smaller scale, larger paper or Automatic fit.

Each selected view has its own page. The dimension schedule creates additional pages as needed. Changing paper or display zoom reuses geometry when the design is unchanged. Views are prepared as needed to keep navigation responsive.

## Contents and dimensions

Choose Complete project, Drawer system, Label, Divider or Selected components. For Selected components, expand Components and choose which printable pieces to include. Preview opening positions, cards and cavity indicators do not change printable drawing geometry.

Choose Front, Side, Top, Isometric and Section views independently. For a section, choose X, Y or Z and its position in millimeters. A plane that misses the model reports that there are no intersections.

Show dimensions adds overall projected width and height to the front, side and top views. Set zero to four decimal places. Dimension schedule lists component bounds and origins, design parameters, available pocket information and divider-slot positions and spacing.

These sheets provide overall measurements and a parameter schedule. They do not yet provide a fully verified feature-by-feature manufacturing drawing with individual hole leaders, tolerances, hidden-line removal or section hatching. Inspect dimensions and printable geometry before manufacturing.

## Export

Choose PDF, SVG, DXF or PNG and Current page or All pages in the drawing Export group. PDF combines all selected pages in one file. All pages in SVG, DXF or PNG exports a ZIP with a separate file for each page. SVG and PDF retain vector linework; DXF uses millimeters; PNG is a raster picture of the sheet.

A failed model rebuild invalidates the previous drawings. Changing paper cannot restore obsolete geometry, and exporting is blocked until drawings match the current design. Correct the reported model settings and reopen Drawings to regenerate.

Drawing settings and the selected page save with the project and project profiles. These exports are separate from printable STL/3MF files and from the ordinary label SVG/DXF top-view exports described in [Export](/about/export).
