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

The opt-in suite refuses to overwrite the four captured 3MF files. It builds
the fixture NEO label, one default drawer and one drawer with two magnets,
prints individual mesh statistics, and also creates a test-only neutral
assembly candidate. It also captures the actual Bambu export for a
one-column drawer without a label. The candidate is not an application
export option. The drawer timing measurements omit the production packing
and thumbnail steps.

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
other configurations or slicer and physical behavior. It is not used in
production. The existing geometry report also describes overlapping
handle/body solids; neither issue has been resolved.

On the same baseline, the existing
`npm test -- 32-edge-collapse-experiment` passed its six handle styles.
It compared original and candidate Manifold solids and their Boolean
differences. The two sampled loop handles removed 236 and 274 triangles in
112.0 and 104.3 ms respectively, with no measurable volume difference above
the test's `1e-8` cubic mm threshold. Other handle configurations, housings,
exported files and physical fit were not established by that test. This is
an experiment, not a production cleanup or a print-time benchmark.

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
print-time savings. The candidate is not a validated replacement.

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
