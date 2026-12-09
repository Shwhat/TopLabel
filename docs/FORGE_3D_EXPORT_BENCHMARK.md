# Forge 3D export baseline

This is an incomplete investigation, not a claim that exports are
manufacturing-ready. Source requirements are the
[3D export specification](https://github.com/Shwhat/Agents/blob/088e0cb283c28dfa384bb54f7b61b3f7da7606cc/specifications/ManaWorks/FORGE-3D-EXPORT-SPEC.md).
The application baseline is `f30ae63edc255156571ef8ae02458e6e6e6a0882`,
version 0.38.2. The existing
[geometry investigation](GEOMETRY_PERFORMANCE.md) contains additional
experiments and unresolved overlap findings.

## Reproduce the mesh baseline

Use the repository's normal Go, Node, Python and Playwright test dependencies.
On Windows, from the repository root, choose a **new, empty** directory for
captured test exports:

```powershell
$env:FORGE_EXPORT_CAPTURE = 'C:\path\to\new-empty-directory'
New-Item -ItemType Directory -Path $env:FORGE_EXPORT_CAPTURE
npm test -- 32-export-baseline
```

The opt-in suite refuses to overwrite captured files. It builds
the fixture NEO label, one default drawer and one drawer with two magnets,
prints individual mesh statistics, and also creates a test-only neutral
assembly candidate. It also captures actual grouped standard and Bambu exports
and OBJ, AMF and both STL variants for a one-column drawer without a label
and for the label. It additionally captures actual Bambu-compatible label
and drawer files with project colors disabled. The drawer timing measurements
omit the production packing and thumbnail steps.

One local run on Windows 10.0.26300, Intel Core i9-10900K, Node 24.18.0,
Go 1.24.0 and headless Chromium/SwiftShader produced:

| Sample | Generation | Export preparation | Serialization | Size | Meshes, triangles, vertices | Indexed edge / winding errors | Exact zero-area triangles |
| --- | ---: | ---: | ---: | ---: | --- | ---: | ---: |
| NEO label | 19.7 ms | Not separately timed | Standard 39.1 ms; Bambu 33.0 ms | 200,881; 201,793 bytes | 3, 21,496, 10,780 | 0 / 0 | Not measured in this run |
| One drawer, no magnets | 378.1 ms | 37.4 ms | Bambu 28.6 ms | 142,099 bytes | 3, 13,864, 6,568 | 0 / 0 | 214 |
| One drawer, two magnets | 93.9 ms | 28.0 ms | Bambu 23.6 ms | 142,670 bytes | 3, 13,912, 6,600 | 0 / 0 | 214 |

These are single observations, not stable performance estimates. The label
generation measurement excludes mesh construction. The magnet sample ran
after the no-magnet sample and may benefit from warm caches. Bambu serializer
sizes exclude thumbnails. A separate actual UI download with a thumbnail was
238,129 bytes. Repeated comparisons must control caches, placement, thumbnail
and operating conditions.

The default drawer housing had two and its separate handle had 212 exactly
zero-area triangles after conversion to printable Float32 positions. Indexed
edge checks alone therefore do not establish geometric validity. An
experiment welding equal coordinates and dropping zero-area triangles
retained the indexed edge and winding checks in these two samples, but that
does not establish vertex-manifoldness, connected-component preservation,
other configurations or slicer and physical behavior. The later guarded
cleanup below is broader, but does not resolve every format or design.
The existing geometry report also describes overlapping handle/body solids.

The feature-budget regression exports 60 by 40 by 2 mm slabs with zero or
one or three 5 by 5 mm rectangular through-holes. It checks bounds, volume,
indexed topology, hole position and budgets of 12, 32 and 72 triangles. A
three-aligned-hole prototype exposed a defect: the resulting 72-triangle
mesh had two exact zero-area faces and six winding errors. To reproduce it,
adapt the fixture in `tests/suites/30-export.mjs` for three holes centered
at `(-15, 0)`, `(0, 0)` and `(15, 0)` mm and inspect the serialized mesh.
A collinear-edge
repair passed that fixture and the patterned-divider tests, but a stricter
triangulation guard broke ordinary editing and three text experiments. The
prototype was withdrawn.
The replacement retries affected faces on rotated copies, validates boundary
and interior edge incidence, winding, area and exact nondegeneracy, and uses
the original coordinates. The three-hole slab retains all three hole centers,
has no exact zero faces or indexed edge, winding or vertex-link errors, and
has volume 4,650 cubic mm. A failed retry leaves the preview visible with a
warning and blocks printable export. These samples do not establish a
general multi-hole budget or guarantee every geometric defect is detected.

The export regression also tests rounded rectangular slabs with corner
radii of 0.5, 2, 10 and 50 mm. The target for these samples is at most
0.02 mm radial deviation, matching the existing offset arc-tolerance value,
not a global promise for every curve. It measures each top boundary arc
edge from the serialized 3MF independently, including Float32 vertices.
Maximum deviations were approximately 0.004345, 0.017281, 0.003938 and
0.002321 mm, respectively. All four samples retained their overall
dimensions, a single closed component, zero exact zero-area faces and
valid indexed edges, winding and vertex links. Their triangle budgets are
derived from the generated corner segment counts; observed triangle counts
were 108, 108, 492 and 2,380, respectively. This does not establish
accuracy for SVG and font curves, arbitrary transforms, other radii or
functional drawer features.

On the same baseline, the existing
`npm test -- 32-edge-collapse-experiment` passed its six handle styles.
It compared original and candidate Manifold solids and their Boolean
differences. The two sampled loop handles removed 236 and 274 triangles in
112.0 and 104.3 ms respectively, with no measurable volume difference above
the test's `1e-8` cubic mm threshold. Other handle configurations, housings,
exported files and physical fit were not established by that test. This is
an experiment, not a production cleanup or a print-time benchmark.

An opt-in post-placement STL experiment runs with
`$env:FORGE_STL_EXPERIMENT = '1'; npm test -- 32-quantized-stl-experiment`.
It applies the guarded source cleanup, packs and quantizes each mesh to
Float32, then constructs a Manifold solid and obtains its mesh. It reports
indexed topology, vertex links, exact zero faces, component counts, coordinate
sets, unique unoriented nonzero triangle differences, bounds and Boolean
comparisons to the translated source. Set `FORGE_STL_CAPTURE` to a new empty
directory to save test-only combined binary STL candidates from both
approaches; existing files are not overwritten.

On the environment above, 43 sampled meshes cover six handle styles and
additional magnet, 2 by 2, stop and holder fixtures. All returned NoError,
no indexed edge or winding errors, and closed vertex links, with no new
coordinate values or duplicate output coordinates. Nevertheless, two
handles in the 2 by 2 magnet fixture each retained one exact zero-area
triangle, despite starting with 53 and 33 respectively. Thus successful
conversion and indexed topology do not guarantee valid STL. Running the
existing guarded exact-degeneracy cleanup a second time on those two
candidate meshes removed their remaining zero faces and passed its topology,
vertex-link and component checks. This second cleanup has not been checked
for feature preservation. Boolean comparisons of each of those two
round-trip solids against its cleaned candidate returned zero in both
directions. The sample
loop handle in the one-column fixture changed from 7,366 triangles and 24
quantized zero faces to 7,340 and zero. Its unique nonzero triangle sets
differed by 187 original and 185 candidate faces, with respective summed
areas of 6.499255 and 6.499038 square mm. These face-set differences include
retriangulation and do not themselves measure changed surface area or
prove dimensional equivalence. Boolean comparisons to the translated
pre-quantization source were nonzero, including approximately 0.000476 and
0.001043 cubic mm for that loop handle. The reference also differs by
Float32 placement; neither the Boolean result nor reused coordinates prove
functional features are preserved.

For sampled loop handles the experiment also compares exact oriented planar
area signatures after quantization. It converts Float32 coordinates to
integers without rounding, groups triangles by their exact geometric plane,
and compares signed projected area totals per plane. A planar square with
the opposite diagonal is a matching control; moving one vertex out of its
plane is a nonmatching control. The one-column loop handle has 6,577 source
planes and 6,656 candidate planes, with different signed totals on 298
planes. Thus its oriented triangle surface is not exactly preserved, even
relative to the already quantized source. The four 2 by 2 loop handles have
304, 487, 460 and 420 differing planes, including the second cleanup where
needed. Equal signatures alone would not prove surface equivalence: signed
totals do not establish the coverage within each plane. These measurements
do not establish the magnitude or functional significance of the changes.

The same experiment also applies the guarded cleanup directly to the
quantized meshes, without the Manifold round trip. All 43 synthetic fixture
meshes passed that guard, had zero exact zero-area faces and no indexed
edge or winding errors. The eight sampled loop handles retained identical
exact oriented planar-area signatures; matching totals are necessary but
not sufficient to prove identical coverage. The three direct-cleanup binary
STLs had 13,482, 13,530 and 53,396 faces, respectively, and an independent
scan found no exact zero faces. PrusaSlicer 2.9.7 CLI reported those files as
manifold with three, seven and 25 parts and reported no removed facets.
This does not validate functional geometry or other slicers.

Those synthetic fixtures explicitly use zero pull-out. In the actual
one-column drawer UI, setting the internal pull-out value to zero also
passed direct cleanup in a no-magnet sample. With the default 8 mm pull-out,
direct cleanup rejected the loop handle in both no-magnet and two-magnet
samples. An instrumented run of the existing guard found one edge with
four incident triangles and two invalid vertex links after the attempted
cleanup. Eight test-only placement offsets of +/-0.01 or +/-0.1 mm on X or
Y also failed its guard. The source handle dimensions after pre-placement
cleanup differed by approximately 0.00000019 mm in the affected dimension
between the zero and default pull-out samples; this observation does not
establish functional equivalence. Pull-out should not be changed merely to
make export pass. These findings explain why direct cleanup is not a
general production solution.

Two experimental binary files, not production exports, contained 13,480
and 13,528 triangles and no exact zero faces on an independent binary scan.
PrusaSlicer 2.9.7 CLI `--info` reported manifold meshes with three and seven
parts respectively and did not report removing facets. These two imports
do not establish behavior for other configurations or slicers,
material assignments, physical fit or actual production STL. Do not deploy
this round trip as a repair without validating the combined approach across
configurations and proving feature preservation.

The 2 by 2 experiment exported a third test-only combined binary STL after
the second guarded cleanup. An independent binary scan found 53,394 facets
and no exact zero faces in 2,669,784 bytes. PrusaSlicer 2.9.7 CLI `--info`
reported 53,394 facets, manifold and 25 parts without reporting removed
facets. The file spans 676 mm across packed model coordinates, not one
printer plate. This is only an import diagnostic and does not establish
alignment, profile preservation, functional equivalence or printability.

An additional opt-in experiment runs with
`$env:FORGE_MESH_EXPERIMENT = '1'; npm test -- 32-zero-face-experiment`.
It builds drawers with automatic edge settings for six handle styles, plus
magnet, 2 by 2, retention-stop and label-holder fixtures. A plain
weld-and-drop candidate for the bar handle had three invalid
edges; two removed faces had coincident vertices and one had three distinct
collinear vertices. The guarded cleanup welds exactly equal Float32
coordinates, removes exact zero-area faces and splits surviving edges at
interior collinear vertices. Forty-three sampled meshes passed indexed-edge,
winding, vertex-link and component counts, plus Manifold solid conversion,
volume and Boolean differences below `1e-8` cubic mm.
The magnet fixture retained three indexed components each for housing and
body, including the two cavity shells. This loop handle has 7,602 triangles
and 236 zero-area faces; it differs from the actual UI capture below.
In one instrumented run, cleanup took 0.2 to 29.4 ms per mesh, including
checks; this is not an end-to-end export timing or a stable benchmark.

Set `FORGE_MESH_CAPTURE` to a new empty directory to save original and
candidate grouped 3MF for the bar and magnet fixtures. In one compacted
comparison, the magnet pair had 13,792/13,554 triangles, 6,540/6,421 vertices
and 171,727/165,056 bytes. With identical P2S profiles and `--arrange 1`,
Bambu Studio 2.9.1.70 CLI reported 3,685/3,612 ms slicing,
31,596.65/31,602.92 seconds estimated total and 397.00757 g in both, as
one filament. The bar pair had 7,122/7,118 triangles, 3,197/3,195 vertices,
69,734/69,731 bytes, 3,499/3,646 ms slicing, 31,462.26/31,451.49 seconds
estimated total and 398.44818 g in both.

Both compacted pairs imported in OrcaSlicer 2.5.3 CLI and PrusaSlicer 2.9.7
CLI; all four model XML documents passed the modified Core XSD check below.
Prusa's displayed volumes varied slightly despite identical source geometry,
so its `--info` results alone do not prove equivalence. The production 3MF
path now uses the guarded cleanup before placement. Standard per-part 3MF
uses Float64 placement because Float32 placement reintroduced ten exact
zero-area handle faces in a magnet fixture and a second repair could not
safely close that mesh. STL keeps its previous path and is not covered by the
cleanup. Grouped and Bambu format serialization, slicer
Float32 conversions, other configurations, GUI behavior and physical fit
still need further validation. Single-filament estimates are not verified
multicolor prints or physical print-time improvements.

The same cleanup now applies to drawer OBJ and AMF, using Float64 placement
and full-precision text vertices. Their former six-decimal serialization
collapsed a synthetic 0.0000001 mm edge; the same regression now passes for
both formats. On an uncleaned actual drawer, rounding full-precision
coordinates to six decimals increased the handle's exact zero-area faces
from 212 to 224; the housing remained at two. After cleanup, the actual
drawer OBJ and AMF each contained 13,570 triangles and 6,421 vertices.
The OBJ ZIP changed from 142,368 to 138,134 bytes and AMF from 1,497,724 to
1,473,986 bytes compared with the same uncleaned full-precision files.
Fresh label and repaired drawer OBJ and AMF imported in Bambu Studio 2.9.1.70,
OrcaSlicer 2.5.3 and PrusaSlicer 2.9.7 CLI. Imports do not prove GUI
assignments, profile preservation or physical fit.
Separate test-only tetrahedra with a vertex written in exponent notation
also round-tripped in all three CLIs for both formats. The re-saved positions
changed slightly after the slicers' numerical conversion and centering, so
this confirms the notation was accepted, not exact downstream precision.

For the same no-magnet drawer, a test-only Float32 conversion of the cleaned,
placed AMF vertices produced ten exact zero-area handle faces. Translating all
parts by `(-93.2, -193.325, 0)` before that conversion produced eight. This
simulates binary STL coordinate precision, not a downloaded STL; a different
origin alone did not establish a safe repair. The existing STL path is not
changed, and cannot be assumed free of degeneracies.
In that quantized handle, welding identical positions and removing the ten
zero faces left one edge shared by four triangles and two invalid vertex
links. No distinct collinear middle points remained to split. Dropping those
faces is therefore not a validated manifold repair.

In a separate test, 500 seeded random shared XY shifts within 0.05 mm of the
existing placement still left 8 to 22 zero faces in that handle. Centering
the handle at the XY origin instead, using the common translation
`(-139.400000333786, -79.59999990463257, 0)`, left no zero faces or
coincident positions in any of the three cleaned drawer parts after Float32
conversion. Their largest extent difference from the text coordinates was
0.00000763 mm. This changes absolute placement, was tested on only one
drawer, and does not establish a general solution or slicer behavior. It
was not applied to production exports.

Repeating that handle-centered Float32 simulation on the separate compacted
magnet and bar 3MF experiment fixtures gave a counterexample: the magnet
fixture's curved handle still had 12 zero-area faces and six coincident
positions, although its housing and body had none. The bar fixture had no
zero faces or coincident positions in its three parts. In 500 seeded shifts
within 0.05 mm of the magnet handle's center, that handle still had two to
12 zero faces. These were simulated
conversions of saved experiment meshes and their build transforms, not STL
downloads. Handle centering is not a generally validated fix.

The opt-in capture also downloads the actual binary STL and STL-per-color
files for the label and no-magnet drawer. Parsing their serialized Float32
triangles found no exact zero-area faces in the 21,496-triangle label.
The 13,784-triangle combined drawer contained 224 zero-area faces. Its
per-color files contained 222 in slot 1 (13,638 triangles) and two in slot 8
(146 triangles). This establishes the problem in actual downloads, not just
the Float32 simulation. The files retain the existing placement and
geometry; this count does not establish a safe repair or physical impact.

An ASCII STL experiment converted every triangle of the captured cleaned
drawer AMF using its full-precision text coordinates and computed normals.
The 3,137,750-byte file had 13,570 triangles and no exact zero-area faces
when checked using decimal arithmetic. For comparison, the actual uncleaned
binary drawer STL above was 689,284 bytes with 13,784 triangles, so this is
not a serializer-only size comparison. In isolated CLI `--info` imports,
OrcaSlicer 2.5.3 reported 13,556 facets, three parts and manifold geometry.
PrusaSlicer 2.9.7 reported 14 degenerate facets removed, four open edges and
two parts, and reported the result as non-manifold. Bambu Studio 2.9.1.70
exited zero but printed no mesh diagnostics. These imports indicate the
downstream conversion can still damage geometry even when the ASCII file has
no exact zero faces. ASCII STL is not shipped as a repair, and GUI and
physical behavior remain unverified.

Inspection of the serialized grouped files also found zero invalid indexed
edges, winding errors or invalid vertex links in the sampled NEO label and
no-magnet drawer. Their indexed component counts were 1, 2 and 22 for Base,
Symbol and Text, and one each for the drawer housing, body and handle.
These checks do not exclude intersections between distinct parts. The focused
export regression separately checks final grouped and Bambu magnet-drawer
parts against their source component counts.

An actual no-magnet drawer download after the guarded cleanup contained
74/144 housing vertices/triangles, 2,630/5,996 body and 3,717/7,430 handle,
with zero exact zero-area faces and zero invalid indexed edges in grouped
and Bambu 3MF. The grouped file was 165,486 bytes; the Bambu file, including
its thumbnail, was 218,309 bytes. Fresh files imported in the Bambu Studio
2.9.1.70 and OrcaSlicer 2.5.3 CLIs, and the grouped file passed PrusaSlicer
2.9.7 `--info`; the grouped model XML also passed the modified Core XSD.
The Bambu-compatible round trips retained the body and handle names and
slot 1 in both CLIs, while grouped-core part slot metadata was absent.
These are not tests of GUI profile retention, placement or physical fit.

For the same actual drawer before and after repair, grouped export changed
from 13,784 to 13,570 triangles, 6,528 to 6,421 vertices and 172,389 to
165,486 bytes. A single Bambu CLI comparison using the same P2S profiles and
`--arrange 1` reported 4,067/4,108 ms slicing, 31,437.30/31,435.73 seconds
estimated total and 396.79868 g in each. The model was arranged for the
smaller bed, used one filament, and the browser regression suite was running
concurrently. These observations do not establish an intended-multicolor
result, reliable slicing-speed change or physical print-time saving.

## Slicer observations

Bambu Studio 2.9.1.70 was run with isolated application and temporary
directories. The actual fresh standard and Bambu UI exports were produced
from the NEO label, not from either owner-supplied saved project. A previously
sliced native control and the standard export returned zero for `--info`;
the fresh Bambu export exited `-1073741819` (`0xc0000005`). The Bambu export
contains `filament_colour` and eight `filament_type` entries set to PLA, but
no explicitly exported printer or process settings. The standard file has
only the core model, package content types and relationships. This is not a
GUI import test or evidence of which application set the original owner's
profiles.

For the local slicing trial, the Bambu CLI used the full official example
profiles `Bambu Lab P2S 0.4 nozzle`, `0.20mm Standard @BBL P2S` and
`Bambu PLA Basic @BBL P2S`, with SHA-256 hashes respectively
`e7b2e9dab30cb053ef7e81f5bab9ed100c461a6217b82b4710e7f723ca964ab8`,
`3313337e9c87e599995f2bd4a3b55f04153111e9437a253e79e0e0542ceba2d1`
and `eac8cc4f2a5fa5676679ebd24f9956513818c97bf657917fea1f464702751626`.
The command syntax and full-profile examples are documented in
[Bambu's CLI guide](https://github.com/bambulab/BambuStudio/wiki/Command-Line-Usage).
With those explicitly supplied settings, `--arrange 1 --slice 0` on the
standard export returned zero in 5.98 seconds; the result reported 21,496
triangles, 5.075 seconds slicing time, 2,052.54 seconds estimated total
print time and 17.84 g of filament. This used one filament and rearranged
the three parts separately. It is **not** a valid assembled multi-color print
baseline. With `--arrange 0`, the same file returned `-101` and reported
G-code conflicts.

The test-only core 3MF assembly candidate, using the same single-filament
profiles and `--arrange 0`, sliced successfully in one 1.25-second process
run. The result reported 21,496 triangles, 0.554 seconds slicing time,
1,821.03 seconds estimated total print time and 17.22 g. Bambu's re-saved
project did not preserve the original part names or demonstrate the desired
two filament assignments. The two trials have different layouts, so their
times and material estimates are **not comparable** and do not establish
print-time savings.

## Grouped standard implementation

Version 0.39.0 adds a core-only grouped export for new preferences. A second
single run under the same local environment measured the following serializer
outputs, excluding thumbnails, production packing and download time. These
single observations do not establish a performance improvement:

| Sample | Generation / preparation | Grouped 3MF serialization / size | Existing Bambu serialization / size | Triangles / vertices | Exact zero-area triangles |
| --- | --- | --- | --- | --- | --- |
| NEO label | 28.8 ms / not separately timed | 31.8 ms / 200,957 bytes | 32.2 ms / 201,792 bytes | 21,496 / 10,780 | Not measured |
| One drawer, no magnets | 364.5 ms / 36.4 ms | 21.9 ms / 139,422 bytes | 27.9 ms / 142,098 bytes | 13,864 / 6,568 | 214 |
| One drawer, two magnets | 93.2 ms / 26.8 ms | 19.7 ms / 140,116 bytes | 22.9 ms / 142,669 bytes | 13,912 / 6,600 | 214 |

The actual 0.39.0 grouped label sliced in Bambu Studio 2.9.1.70 CLI with
explicit P2S profiles and `--arrange 0`: 21,496 triangles, 528 ms reported
slicing, 1,821.03 seconds estimated total time, and 17.22 g. The actual
one-column drawer without a label used `--arrange 1` because its original
placement did not fit the selected smaller P2S bed; it reported 13,784
triangles, 3,706 ms slicing, 31,478.28 seconds estimated total and 396.80 g.
Both used only one filament despite explicitly supplying two filament colors
and profiles. Names and assignments must be checked and corrected in the
slicer. These are not verified assembled multi-color print estimates or valid
before/after physical-print comparisons.

The fresh grouped label, grouped drawer and previous one-object-per-part
label model XML passed the published 3MF Core 1.4 XSD from
[3MF Consortium revision 997b385](https://github.com/3MFConsortium/spec_core/blob/997b385e06f3181cf9aae0c578e0b45ccd48ccb2/3MF%20Core%20Specification.md).
The downloaded specification blob was `8bd3d83575ba53b80aa0d83d16c0c7d37c5a3523`.
For local lxml validation, `maxOccurs="2147483647"` was replaced with
`unbounded` because libxml2 rejected that large occurrence limit, and the XML
namespace schema was loaded locally. This checks XSD structure, not the
package relationships, mesh validity or slicer interoperability.

A separate test-only core assembly with Bambu part and plate metadata but no
project settings, using the same two explicit CLI colors and profiles, sliced
with two filaments and three changes; its round trip retained the part names
and extruder numbers. This supports investigating explicit slicer-specific
output but does not demonstrate GUI profile preservation or other slicers.
The default production export does not contain that metadata.

The original fresh 0.39.0 Bambu-compatible label and drawer projects, after
the vertex-precision change but before the project-identity correction,
both exited `0xc0000005` in Bambu Studio 2.9.1.70 CLI and `-24` in
OrcaSlicer 2.5.3 CLI. Test-only copies changed the claimed `Application`
from Bambu Studio to Forge and removed `BambuStudio:3mfVersion` in both
model files; both slicers then returned zero for both files. Fresh production
exports with that correction also returned zero in both CLIs and retained
the label part names and slots 1/2/2. The drawer retained its object names,
housing slot 8 and body/handle slot 1; single-part housing assignment appeared
on the object rather than its part after round trip. This isolates the
combined marker change for these samples, not which individual marker caused
the failures. Project colors still include PLA types when selected. The CLI
results do not verify GUI imports or profile preservation.

With two distinct full PLA profiles, the same test-only Bambu-metadata
candidate retained the official example at 220 C and a synthetic profile
named `Test PLA 235 @BBL P2S` with 235 C nozzle settings through the CLI
round trip. This controlled result is not a GUI profile-preservation test.

The fresh actual Bambu-compatible NEO label export with project colors
disabled contains no `Metadata/project_settings.config`; its part metadata
still identifies Base, Symbol and Text on slots 1, 2 and 2. A matching
export with colors enabled contains that settings file. The two files were
262,758 and 263,010 bytes; their root model, mesh model and part/plate
settings files were byte-identical. With Bambu Studio 2.9.1.70 CLI, isolated
data, `--arrange 0`, the same explicit P2S machine and process profiles,
distinct 220 C and 235 C PLA profiles, and explicit `#161616;#FFFFFF`
filament colors, both sliced using slots 1 and 2 with three filament changes.
Both round trips retained the two profile names, temperatures and part
slots. The color-disabled and enabled samples reported 649 and 653 ms
slicing, 2,295.69 and 2,295.45 seconds estimated print time, and 17.0514 g
plus 2.6295 g for the two filaments in each. These are single CLI runs;
they do not establish a timing improvement.

Without explicit filament colors, the color-disabled file sliced using
only filament 1 even though both profile names and part slot metadata
survived. CLI-loaded settings have higher priority than project settings,
so neither comparison proves what a GUI import does to active native
profiles or attributes the owner's reported override to Forge.

The actual no-project-colors drawer file retained Housing on slot 8 and
drawer body and handle on slot 1. With the same P2S machine/process profiles,
seven copies of the 220 C profile followed by the synthetic 235 C profile,
and eight explicit colors, `--arrange 0` failed with Bambu error `-50`: no
object fully inside the plate. Retrying with `--arrange 1` succeeded and
used slots 1 and 8, retaining names, profile IDs and temperatures. The
arranged result reported 535 changes, 4,104 ms slicing, 88,857.46 seconds
estimated print time and 236.99/495.10 g total filament. This is a deliberately
supplied two-color CLI scenario, not evidence of the owner's intended
materials, a physical print, or unchanged placement. The result included
49,929.89 seconds of estimated flush time. No matched baseline establishes
whether any export change improved this time.

For a separate manufacturing scenario, test-only copies of that same drawer
project retained either the housing or the drawer assembly in the root build,
object settings, plate instances and assembly list. The shared mesh model was
byte-identical to the original, including the body and handle as separate
parts; its SHA-256 was
`b03480e5f9ef105577dd1e6008ddf74af717e4b1fabe0af322b58ed20051e739`.
To reproduce the test-only copies, retain object `4` for housing or object
`5` for the drawer in the root resources and build, and remove the other
object, its plate `model_instance`, and its `assemble_item` from
`Metadata/model_settings.config`. Keep the referenced object mesh file
unchanged. No dimensions or mesh coordinates were edited. Using the same eight
explicit profiles, colors and `--arrange 1`, Bambu CLI sliced each copy on
a separate plate. The housing used slot 8 and reported 18,975.31 seconds and
258.20 g; the drawer used slot 1 and reported 12,793.04 seconds and 138.60 g.
Both reported zero filament changes. Together these estimates are 31,768.35
seconds and 396.80 g, versus 88,857.46 seconds and 732.09 g for the
two-color, one-plate scenario above. Both scenarios retain the same part
orientations but use different arrangements; the separate plates require
two print cycles and operator intervention. This is a slicer estimate for
synthetic materials, not a measured physical saving, an export optimization,
or a same-layout before/after benchmark. Slicing ran while the browser suite
was active, so its processing timings are not compared.

The relevant CLI parameters for the label are:

```text
--load-settings "<machine.json>;<process.json>" --load-filaments "<220C.json>;<235C.json>" --filament-colour "#161616;#FFFFFF" --arrange 0 --slice 0 --outputdir <new-output> --export-3mf sliced.3mf <captured-3mf>
```

For the arranged drawer, supply the 220 C profile seven times and the 235 C
profile once, in slot order, supply the eight colors
`#161616;#FFFFFF;#FF0000;#00FF00;#0000FF;#FFFF00;#FF00FF;#00FFFF`,
and use `--arrange 1`. The P2S and synthetic profile setup and CLI context
are described below. Isolate application data and outputs when reproducing.
The synthetic profile differs from the official 220 C profile only in its
name, `nozzle_temperature` and `nozzle_temperature_initial_layer` fields,
each temperature array being `["235", "235"]`. Its SHA-256 was
`1f40a1b3fdf3e03fc13a3ff011375cb6fdbb1a5363b7daef517b8df240e8c99a`.

OrcaSlicer 2.5.3 CLI also sliced the actual color-disabled label with
`--arrange 0` and the actual drawer with `--arrange 1`, explicitly supplying
the same profile and color assignments using the isolated profile adaptations
described below. Both returned zero and retained names, slots and the supplied
profile IDs and temperatures. The generated G-code selected T0 and T1 for the
label and T0 and T7 for the drawer. It reported 40 minutes 5 seconds and
16.95/1.48 g for the label, and 21 hours 12 minutes 59 seconds and
196.36/334.80 g for the drawer. These single, synthetic CLI runs do not
establish GUI profile preservation, intended materials or comparable
before/after print performance.

Portable OrcaSlicer 2.5.3 CLI imported and round-tripped the grouped label
and drawer; with `--arrange 0`, label build placement was retained but part
names and extruder assignments were not. Its default imported project used
one filament; an explicitly supplied pair of distinct test profiles still
sliced the label with only filament 1, reporting 1,998 seconds and 17.09 g.
The Bambu example profiles initially failed because of inherited system
presets. Isolated test copies with `inherits` removed and `from: user`
succeeded. This is not a GUI test or an assembled multicolor benchmark.

PrusaSlicer 2.9.7 CLI imported the grouped label and drawer with
`--export-3mf --dont-arrange`, but separated the label's parts. Its default
`--ensure-on-bed` moved Symbol and Text from Z 1.5 to 3.0 mm down to Z 0 to
1.5 mm. With `--no-ensure-on-bed --dont-arrange`, their original Z placement
and part names survived the round trip. CLI `--info` reported manifold even
for the drawer with known exact zero-area triangles. GUI behavior is not
established by these tests.

## Vertex precision correction

The previous 3MF serializer rounded every shifted vertex to six decimal
places. A synthetic closed tetrahedron with a Float32 edge of approximately
0.0000001 mm collapsed to zero width; a regression now verifies its width
and nonzero volume in both grouped standard and Bambu 3MF. Version 0.39.0
serializes the shifted JavaScript number without decimal truncation. It does
not alter design parameters or remove source triangles.

For the same actual one-column drawer without a label, the opt-in benchmark
compared the exact source positions with the six-decimal and full-precision
shifted positions. The housing had 2 exact zero-area triangles in all three
representations, the body had 0, and the handle had 212, 224 and 212
respectively. Recasting the full-precision shifted handle to Float32 produced
220 zero-area triangles, so downstream numeric conversion can still lose
precision. Actual downloaded grouped XML independently had the same counts
before and after the change. The fix does not repair the 214 source
degeneracies or the handle/body overlap.

One before/after run on the environment above measured grouped label
serialization at 30.6/32.6 ms and 200,957/225,313 bytes, and the no-magnet
drawer at 21.4/22.8 ms and 139,422/173,257 bytes. These are single samples,
not stable speed estimates; more precise text increases file size. The
captured production grouped label grew from 201,018 to 225,361 bytes and
the captured drawer from 138,719 to 172,389 bytes. Counts were unchanged.
The exported triangle indices were identical. The largest coordinate change
was under 0.0000005 mm; signed-volume differences ranged from approximately
0.0000025 to 0.00043 cubic mm across the six sampled meshes. These differences
reflect removing rounding rather than a design change. Full-precision label,
drawer and separate-part core model XML passed
the same modified XSD check described above. Bambu Studio 2.9.1.70,
OrcaSlicer 2.5.3 and PrusaSlicer 2.9.7 CLI each round-tripped the
full-precision grouped label; this does not establish GUI behavior or
preservation of the assembly and assignments.

For a matched slicing comparison, the same actual pre- and post-precision
grouped files were sliced with Bambu Studio 2.9.1.70 and the same explicit
P2S machine, 0.20 mm process and PLA profile described above. With
`--arrange 0`, the label reported 21,496 triangles in both runs, 547/574 ms
of slicing, 1,821.03/1,821.03 seconds estimated total print time and
17.21965/17.21965 g. The drawer used `--arrange 1` for the smaller P2S
bed and reported 13,784 triangles, 3,957/3,857 ms slicing,
31,478.62/31,437.52 seconds estimated total and 396.79877/396.79868 g.
A second drawer run reported 4,181/3,993 ms and 31,478.47/31,435.33 seconds.
The trial ran while the browser suite was active, uses one filament rather
than verified intended multicolor assignments, and does not establish a
physical print-time improvement. Mesh count, computational slicing time and
estimated physical print time are separate measurements.

## Design-level manufacturing opportunities

These are investigation candidates, not approved geometry changes or
measured savings. The defaults in `ui/js/drawers.js` use 3.5 mm drawer walls,
3 mm housing walls, a 2 mm floor, a perforated floor, and a loop handle.
The P2S example uses a 0.4 mm nozzle, but nozzle diameter is not necessarily
the selected extrusion width, and adaptive walls change perimeter planning.
Compare actual wall paths, infill and strength under a fixed profile before
proposing thinner or width-aligned walls. Preserve all clearances, retention
and structural requirements.

The existing floor perforations already reduce solid floor material; their
small repeated boundaries may increase travel and retractions, so inspect
the drawer's actual toolpath before changing their size or spacing. Compare
alternative orientations using the same printer, plate and supports and
measure support volume, contact quality and print reliability. The exporter
already rotates housing, divider and label meshes for printing, so its
orientation is not simply the viewport orientation. Intersecting separate
handle and body solids are an export and toolpath concern, not justification
to remove structural material automatically. A representative assembled
drawer slice with the intended materials and physical fit/strength tests are
still required.

The matched repaired-drawer CLI slice above used a 0.4 mm nozzle, 0.42 mm
outer and 0.45 mm inner line widths, two wall loops, 15% sparse infill and
supports disabled. Its reported feature times include 8,288.84 seconds for
outer walls, 6,140.30 for inner walls, 10,179.21 for sparse infill and
2,555.84 for travel. The G-code contains 22,097 negative-E movement commands,
including partial wipes, so this is not a count of complete retraction events.
This identifies candidates for toolpath review, not excessive settings or a
proven opportunity to remove material. The single-filament, arranged CLI
slice does not demonstrate intended multicolor behavior or strength.

A second test-only experiment copied the fresh Bambu export, replaced its
`Application` value `BambuStudio-02.09.01.70` with `ManaWorks Forge`,
removed `BambuStudio:3mfVersion` metadata from both model files, and removed
`Metadata/project_settings.config` while retaining `model_settings.config`.
With the same explicitly loaded P2S settings and two PLA profile arguments,
the Bambu CLI round trip returned zero and retained the names Base, Symbol
and Text and their part extruder values 1, 2 and 2. A `--arrange 0` slice
also returned zero and reported a 76 x 100 x 3 mm object, but reported only
one filament, not two. The two supplied filament profiles were identical;
this does not establish that the exported assignments will work for
distinct materials, nor that GUI imports preserve selected profiles. A
variant that also removed `model_settings.config` lost the part names and
extruder metadata. These observations are not a portable export fix.

The captured 0.38.3 one-column, no-label drawer project also crashed on
`--info`; an experimental copy with the same marker changes and project
settings removal returned zero. With the same explicit P2S profiles and
`--arrange 1`, the modified copy sliced in 5.50 seconds elapsed, reporting
3.765 seconds of slicing, 13,784 triangles, 31,410.71 seconds estimated total
print time and 396.80 g filament. The result contains a housing and a drawer
assembly, but reports only one filament even though two identical PLA
profiles were supplied. The housing and body occupy separate arranged
positions. The input is a modified project, not the original Forge export,
and does not establish correct multi-material handling, physical print time,
overlap behavior or fit. Its model and conditions also differ from the
manual serializer sample above; do not compare their counts or timing as an
optimization result.

To repeat the CLI trial, use fresh isolated `APPDATA`, `LOCALAPPDATA`,
`TEMP`, `TMP` and `--datadir` directories, supply the same three full profile
files and choose a new output directory. With paths appropriate to the
machine, the essential arguments are:

```text
bambu-studio.exe --datadir <isolated-data> --load-settings "<machine.json>;<process.json>" --load-filaments "<filament.json>" --arrange 1 --slice 0 --outputdir <new-output> --export-3mf sliced.3mf <captured-3mf>
```

Replace `--arrange 1` with `--arrange 0` for the no-arrange case. On Windows,
wait for the GUI executable's process and inspect its exit code and the
output `result.json`; invoking it directly may not print CLI output.

## Remaining evidence

Native-profile preservation must still be checked in Bambu Studio and
OrcaSlicer and PrusaSlicer using fresh exports and explicitly documented
import modes. The original owner saves, actual GUI profile choices and
physical prints were unavailable. Reimport compatibility, complete
component/material mapping, all representative meshes, geometry equivalence,
before/after export and slicing benchmarks and substantive design-level
manufacturing opportunities remain open. No print-time improvement is claimed.
