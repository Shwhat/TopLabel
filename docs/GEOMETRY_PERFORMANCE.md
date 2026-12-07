# Geometry performance investigation

This is an interim report. The complete requirements and open work are tracked in
[implementation progress](IMPLEMENTATION_PROGRESS.md). Specification:
[Forge geometry performance](https://github.com/Shwhat/Agents/blob/09818859522960046ffda697988025de738ebfdc/specifications/ManaWorks/FORGE-GEOMETRY-PERFORMANCE-SPEC.md).

## Measured baseline

On Windows 10 Pro, Intel i9-10900K, 32 GB RAM, Node 24.18.0 and headless
Chromium using SwiftShader, the benchmark suite uses a 1500 x 900 viewport,
the fixture library and baseline revision `fb607137321849af2b989b87ae2f7f0c6a9a24f4`.
Times are single samples and are not statistically robust. They include the
specified generation work but do not measure display FPS, GPU memory, frame
passes, input responsiveness or end-to-end export.

| Scenario | Printable triangles | Indexed vertices | Generation |
| --- | ---: | ---: | ---: |
| Rectangular solid | 12 | 8 | 0.2 ms |
| Blank label | 12 | 8 | 0.5 ms |
| Text label, "Example label" | 10,116 | 5,072 | 36.6 ms |
| Arcane Core SVG label | 164 | 80 | 1.9 ms |
| One default drawer | 13,852 | 6,576 | 294.2 ms |
| One default drawer, two magnet pairs | 13,900 | 6,608 | 242.0 ms |
| Default 2 x 2 drawer system | 54,876 | 26,032 | 771.4 ms |
| 2 x 2 with four identical text labels | 95,340 | 46,320 | 892.1 ms |

Standalone labels do not offer magnet cavities; the magnet scenario measures
the supported drawer and housing cavities instead.

On the continuation branch after the perforation worker changes, the same
benchmark explicitly clears the tray, shaping, drawer label, divider, text
outline and SVG outline caches before each of three measurements. Fonts,
assets, browser and geometry engine may already be warm; these are not
process-start or input-to-paint measurements. Triangle and vertex counts
matched the baseline table in every scenario.

| Scenario | Three cache-cleared generation samples (ms) |
| --- | --- |
| Blank label | 0.4, 0.3, 0.2 |
| Text label | 36.9, 36.5, 33.1 |
| Arcane Core SVG label | 2.2, 1.1, 0.8 |
| One default drawer | 364.1, 328.2, 289.1 |
| Drawer with magnets | 289.2, 296.3, 305.5 |
| 2 x 2 drawer system | 804.2, 812.1, 809.5 |
| 2 x 2 with repeated labels | 847.4, 844.2, 836.4 |

An immediately repeated build of the last scenario took 9.6 ms and generated
no label templates, while retaining 95,340 printable triangles. This warm
sample and the original single-sample baseline are not a controlled latency
distribution. The earlier benchmark allowed the preceding 2 x 2 scenario to
warm the repeated-label shape cache; its timing should not be read as an
initial build.

For three sample text edits on a label with a NEO symbol, a test-only comparison
of serialized per-part solid and slab inputs found the symbol unchanged in all
three. Two edits changed both base and text inputs; the middle edit returned
to the original inputs. Comparison took 1.1 to 1.3 ms per sample, while
meshing the unchanged 592-triangle symbol alone took 0.8 to 1.0 ms. Meshing
the whole label took 22.7 to 27.7 ms. The comparison was against the first
model, not necessarily the immediately previous edit. This does not justify
adding that comparison-based cache for this case; more complex symbols and
GPU-buffer savings need separate measurement.

A subsequent production-cache benchmark alternated fresh and cached part
meshing order on seven text edits of the same symbol-and-text label. The first
edit filled the cache; the next introduced another text; the next two returned
to previous texts; the final three introduced unique texts. Label construction
is excluded. Times are headless CPU samples, in milliseconds:

| Edit | Fresh meshing | Cached meshing | Matching parts |
| --- | ---: | ---: | --- |
| Initial | 24.1 | 26.3 | None |
| New text | 23.4 | 23.3 | Symbol |
| Return to first text | 21.1 | 1.4 | Base, symbol, text |
| Return to second text | 21.9 | 1.6 | Base, symbol, text |
| Three other new texts | 18.1, 18.7, 15.6 | 17.9, 20.6, 16.6 | Symbol |

All seven cached meshes and warnings matched fresh output. The cache retains at
most 12 entries and estimates 8 MiB for serialized keys and typed arrays;
JavaScript object overhead and GPU resources are not included. It helps
repeated edits but can add overhead on first-time inputs. These samples do not
establish representative hardware or end-to-end interaction targets.

With a set selected and its name used for text, three document-title edits
previously rebuilt the label preview in 18.7, 18.5 and 19.0 ms. After excluding
that unrelated title from the preview key, the corresponding cached calls took
0.3, 0.0 and 0.1 ms and reused the model. These are isolated headless function
timings, not user input-to-display latency. The title remains a dependency
without a selected set, when name and short-name sources can print it.

For three unique text edits, an instrumented audit found two ring-construction
inputs reused by object identity between label generation and meshing. The
larger repeated construction took 1.5 to 2.6 ms, excluding input
serialization. A per-model cache with coordinate snapshots avoids those
two repeated constructions during meshing. In three samples, fresh generation
and meshing took 43.8, 54.1 and 37.8 ms versus 37.6, 36.7 and 34.0 ms with
reuse; meshes and warnings matched. Order alternated and outline caches were
cleared for each comparison. The fresh benchmark disables reuse with a
test-only global override across the asynchronous build; the production cache
is instead scoped to each model. A subsequent full-suite run measured 42.0,
38.5 and 27.6 ms fresh versus 38.1, 35.8 and 26.0 ms with reuse, with the
same two avoided constructions and identical meshes and warnings. These
headless samples do not establish
end-to-end interaction or representative-hardware performance.

In a single-drawer, two-magnet fixture, changing magnet diameter regenerated
the cavity hosts and unnecessarily reran front and handle shaping because the
housing was always part of the shaping cache input. One headless pre-change
sample took 319.4 ms for the update. After restricting that input to housing
that actually needs shaping, three samples took 101.8, 108.2 and 100.0 ms and did not
start a shaping worker; a forced fresh shape took 223.1, 225.5 and 220.4 ms after
the tray was already warm. These are isolated samples, not input-to-display
latency. Updated printable meshes and warnings matched the forced-fresh build.
A framed recessed housing with shaped corners still invalidated and matched a
fresh build after the same magnet adjustment.

With magnet count zero, four successive diameter, thickness, clearance and
skin edits previously rebuilt a single-drawer assembly in 101.2, 89.9, 89.3
and 91.0 ms. After excluding inactive magnet dimensions from the preview key,
the same headless calls reused the model in 0.5, 0.3, 0.2 and 0.2 ms.
This excludes UI input and display presentation. The printable tray template
also remains cached. Invalid settings are still rejected, and enabling magnets
or changing active dimensions rebuilds the affected geometry.

For the default 2 x 2 drawer preview, the four tray position and index buffers
totaled 412,896 bytes. Sharing one template geometry uses 103,224 bytes for
those preview attributes, a 75 percent reduction. Printable mesh arrays remain
independent and are not included in this saving; GPU allocation is not directly
measured. Each tray keeps its own transform, material and visibility. A preview
is eligible only when its source arrays are unchanged and the transformed
model-space coordinates match within 0.0001 mm after float32 transform-offset
rounding; preview placement rechecks this bound. This is not a bound on
subsequent view and projection arithmetic.
Modified trays, such as a purchased knob mount cut into the tray, fall back
to independent geometry. The renderer disposes shared geometry after its last
visible user and preserves the non-indexed fallback.

On the baseline environment above, a 320 x 192 offscreen comparison of that
sample found no differing pixels or picked part keys across 273 raycasts.
The greatest sampled hit-distance difference was 0.000012 mm. Draw calls
remained 84; this is buffer sharing, not instancing. Six alternating full
scene reconstruction samples took 31.9, 39.6, 39.6, 39.1, 39.2 and 38.6 ms
with separate tray geometry, versus 40.4, 40.1, 39.3, 39.6, 39.6 and 40.5 ms
with sharing. These are headless CPU timings including scene reconstruction
and rendering, not input-to-display latency or representative GPU measurements.
They show no speed improvement in this sample.

The same fidelity and placement tests also passed with headless Chromium using
an RTX 3080 through Direct3D 11. Pixel and picking results and buffer estimates
matched the SwiftShader sample. Six alternating scene-reconstruction samples
took 21.4, 19.9, 20.4, 19.1, 20.1 and 19.6 ms with separate geometry versus
22.0, 19.9, 18.4, 18.0, 18.2 and 18.1 ms with sharing. These samples include
the whole scene and do not measure display presentation or GPU memory.

For a 2 x 2 assembly with four identical text labels, sharing each of the
two repeated label-part preview geometries reduced their position and index
attribute totals from 729,024 to 182,256 bytes. Printable arrays remain
independent. In the 320 x 192 comparison, mean absolute channel difference
was 0.000016 on a 0 to 255 scale, all 273 sampled picked part keys matched,
and the largest sampled hit-distance difference was 0.000004 mm. Draw calls
remained 89. Six alternating full-scene reconstruction samples took 32.0,
39.7, 39.4, 39.0, 39.3 and 39.0 ms with independent label preview geometry,
versus 39.9, 39.0, 40.1, 39.2, 38.8 and 39.1 ms with sharing. These are
SwiftShader headless samples, not input-to-display or GPU-memory measurements;
they show no consistent reconstruction speedup.

On the RTX 3080 through Direct3D 11, the repeated-label sample retained the
same attribute totals and picked part keys. Mean pixel-channel difference was
0.011 on a 0 to 255 scale, and the maximum sampled hit-distance difference was
0.000004 mm. Six reconstruction samples took 18.7 to 20.9 ms with independent
label geometry and 18.3 to 20.3 ms with sharing. These are headless samples,
not display-presentation or GPU-memory measurements.

For a row-based assembly label with no text and a divider whose text has an
explicit slot, changing their unused default text slots caused no assembly
rebuild in the regression test. Adding text without an explicit slot rebuilt
the assembly and used the new default. Changing the row-based layout name and
preset identity also retained the assembly. Legacy layouts retain these fields
and the default in the cache key because normalization uses them.

These are sums of indexed printable mesh triangles, not unique geometry,
instanced triangles or GPU submissions. The four-label example includes
30,136 handle triangles, 23,920 tray triangles, and 40,464 label triangles.
The label's text and its matching inlay pocket both have detailed outlines.
Text flattening samples every quadratic curve eight times and every cubic
curve ten times, regardless of curve size or curvature; the resulting outline
is used for both printable text and its pocket. This explains part of the
text's complexity but is not yet a validated tessellation-error bound.
The one-drawer example has 132 additional preview-only triangles; the 2 x 2
example has 528. Default features include slots and shaped handles, so these
are not simple boxes. Generation stages, overlap, degenerate geometry and
per-pass submissions still require profiling.

An additional instrumented 2 x 2 build, run concurrently with other tests,
took 830.6 ms: detailed tray construction 20.5 ms, front-wall trim 16.2 ms,
and the shaped-front/handle worker 784.6 ms including startup and messaging.
These stages do not include every operation, and worker time includes more
than Boolean computation. The worker's handle fillet uses 16 sampled layers
and 48-segment round offsets, followed by hulls and Boolean unions.

On the same headless host, five isolated worker starts took 7.7 to 9.2 ms
without engine initialization and 12.6 to 14.0 ms including initialization.
This is not process-cold startup and excludes real geometry and message payloads.
A local main-thread profile of one square-front drawer with a 2 mm loop
fillet took 203.8 ms in shaping: 35 hull calls took 16.4 ms in total and
the single `getMesh` call took 174.2 ms. Manifold evaluates operations lazily,
so `getMesh` includes evaluation and mesh extraction; it is not a pure
Boolean duration. The profile does not time the production worker itself.

An alternating test-only comparison grouped the two loop feet's 34 fillet
layers before the final union. Three original shaping samples took 202.5,
175.2 and 175.6 ms versus 179.4, 176.8 and 178.1 ms with grouping. The
sampled handle arrays were byte-identical, indexed topology was valid and
the measured Boolean differences were zero. There is no consistent speedup
in these samples, so production keeps the original union. Other handles and
dimensions were not tested by this experiment.

A separate test-only shortcut replaced the individual layer hulls with one
convex hull per handle foot. In one loop sample it cut shaping from 201.9 to
19.0 ms and triangles from 7,642 to 2,638, but the result added 45.022 cubic
mm and removed 0.0000015 cubic mm relative to the original. Both indexed
meshes and the Manifold difference operations reported valid status. The
large extra volume changes the intended fillet, so this shortcut is rejected
and is not used in production.

An indexed-face scan of that build found no duplicate faces with identical
vertex indices. It counted eight housing faces and 880 handle faces with
cross-product magnitude below `1e-10` square mm, a near-zero-area test on
Float32 positions, not proof that deleting those faces is safe. That indexed
scan did not check coincident faces with different indices or overlapping volumes.
Inspected near-zero examples contain distinct vertex indices with identical
Float32 positions, including on the housing and worker-shaped handles. A
stage probe found zero such handle faces before shaping and 880 afterward.
The eight housing faces appeared during the anti-tip guide operation. The
separately displayed default drawer preview reported 44 draw calls, 42,064
triangles in the last renderer frame and 44 active renderer geometries. That
viewport is not the 2 x 2 model used for the stage profile.

A later exact-coordinate scan of the 95,340-triangle 2 x 2 repeated-label
sample found 443 repeated vertex positions and 886 exactly zero-area faces
within individual meshes. It found 222 repeated geometric faces regardless of
winding; all 222 were themselves zero-area faces. Eight of the zero-area faces
were in the housing and 878 were in handles. The sampled box and text label
had none of these exact duplicates or zero-area faces. This scan does not
detect partially overlapping coplanar faces, faces shared between components,
or overlapping volumes. It is repeatable with `32-geometry-benchmark` and
does not establish that removing these faces preserves indexed topology.

A separate Manifold intersection audit of the same 2 x 2 repeated-label
configuration found 44 component pairs with overlapping bounding boxes; all
45 source solids and all intersections reported `NoError`. Thirty-six pairs
had positive intersection volume above 1e-7 cubic mm: 12 front/holder,
20 holder/holder and four handle/holder pairs. Each handle/holder intersection
was about 6.70 cubic mm. The four label base/text intersections were within
1.2e-14 cubic mm of zero, and four housing/tray intersections had zero volume.
The control boxes overlapped by exactly 500 cubic mm. Bounding-box filtering
does not detect coincident faces with no volume, and pair volumes cannot be
summed as a total because intersections can overlap each other. The drawer
export unions tray, front and holder solids, while handles remain separate;
with the handle assigned to slot 2 and the body to slot 1, the fused export
body and separate handle still intersected by 6.703 cubic mm. Both solids and
the intersection reported `NoError`. The consequences in slicers and physical
multi-color prints are unverified and need investigation before changing or
removing geometry.

For a label with the NEO symbol and a text row, an experimental alternating
comparison of six text edits rebuilt all printable meshes, then compared
matching mesh metadata and vertex and index bytes. Each edit retained the
592-triangle symbol and its 10,704 bytes of source arrays. Comparisons took
0.0 to 0.3 ms. CPU time for the direct preview redraw was 2.1 to 13.3 ms with
fresh meshes and 0.4 to 0.5 ms with the matching symbol retained. Test order
alternated between the two paths. This local headless Chromium/SwiftShader
experiment includes rendering and is sensitive to scheduling; it is not an
input-to-paint or physical presentation measurement. It does not show avoided
symbol generation. The production preview now reuses only meshes whose keys,
names, slots, vertex bytes and index bytes match; exports remain unchanged.

In a separate interleaved comparison using the custom text control's change
event, three edits reached a second post-render animation-frame opportunity
in 114.5, 89.8 and 92.5 ms with symbol buffer reuse, versus 124.3, 144.4 and
126.5 ms with reuse forced off. Other caches remained enabled in both paths.
One reuse sample exceeded the preliminary 100 ms input-response target. This
measures change-to-frame opportunity in headless Chromium, not physical
presentation or the start of typing, and is not representative-hardware
validation.

With additional timing wrappers in a later interleaved run, the same reuse
path took 112.6, 89.5 and 94.5 ms to the second frame opportunity. Time from
the change event until `buildPreviewLabel` began was 44.3 to 55.3 ms,
including the existing 40 ms build debounce and UI work. Label generation
took 8.8 to 13.9 ms, meshing took 21.3 to 25.0 ms, and the final `draw3D`
call took 0.5 to 0.8 ms. The forced-fresh redraws took 2.4 to 2.6 ms and
reached the second frame opportunity in 125.9 to 139.6 ms. These timings are
instrumented and do not separately measure browser presentation or explain
all time between the measured stages.

In an isolated Bambu Studio 2.9.1.70 CLI test, a control STL sliced with
official P2S profiles and a Forge standard 3MF passed `--info`. Forge Bambu
projects for a label and for the original and test-subtracted drawer crashed
on `--info` with Windows exception `0xc0000005`. Removing either or both
settings files did not prevent the label import crash. Replacing only the
label's project settings with the complete settings from the native control
allowed `--info` to return zero, including when retaining the Forge filament
colors and types. Selected subsets of native printer, filament or preset
fields did not. Changing the application marker and removing the Bambu 3MF
version marker also allowed `--info` to return zero, but is not evidence that
the project or its filament assignments are imported correctly. The precise
missing requirement and GUI behavior remain unknown; production exports were
not changed.

Further isolated omission tests found that adding seven native-control fields
to the label's two Forge project settings made `--info` return zero:
`filament_settings_id`, `flush_volumes_matrix`, `nozzle_diameter`,
`print_settings_id`, `printable_height`, `printer_settings_id` and
`printer_variant`. Removing any of the first six separately from a larger
native-profile subset reproduced the access violation; removing
`printer_variant` caused a stalled import that was terminated. These are
observations for one profile and CLI version, not a validated portable
project schema. In particular, the native values encode a specific printer
and process, and successful `--info` does not verify filament mapping,
slicing, GUI import or compatibility with other machines.

Using the seven-field label sample itself as the control, omitting any one of
the first six fields again caused `0xc0000005`; omitting `printer_variant`
returned zero. In separate one-field replacements, empty values for
`filament_settings_id`, `flush_volumes_matrix`, `print_settings_id` or
`printer_settings_id` returned zero, an empty `nozzle_diameter` returned
`-18`, and an empty `printable_height` caused `0xc0000005`. Each other
native value was retained during these replacements. A combined sample with
those four empty values and no `printer_variant` also returned zero, while
still retaining the P2S nozzle diameter and height. These results identify
CLI behavior for this sample, not valid printer-independent project settings.
A centered copy of that label was also run with the official P2S machine and
process profiles and two PLA profiles; it produced no sliced 3MF within 60
seconds and was terminated. This does not establish whether the sample would
eventually slice or whether its filament mappings are correct. A centered
standard 3MF of the same label completed with those profiles and produced a
sliced project. Its slice metadata lists one filament, so this control does
not verify the Bambu project's multi-filament assignments.
Separately, a CLI project round trip of the neutral-profile copy completed but
changed the symbol and text extruders from 2 to 1. Thus its successful
`--info` and round trip are not evidence of preserved filament mapping.

Another test-only copy retained the seven native P2S fields, supplied eight
matching native filament profile identifiers and an 8 x 8 flushing matrix,
and centered the label. Its CLI round trip preserved part names and extruder
assignments 1, 2 and 2, all indexed triangles, and corresponding vertex
positions within 0.000002 mm after component transforms. With eight explicit
PLA profiles, the centered copy sliced successfully; the output contains
G-code and reports both filament 1 (black) and filament 2 (white). This is
one machine, profile and label, not a portable export solution or a physical
print. Production export metadata remains unchanged.

A second copy used eight empty filament profile identifiers and empty printer
and process identifiers, with an 8 x 8 flushing matrix and the same P2S
nozzle and height values. Its round trip also retained the 1, 2 and 2
extruder assignments, and slicing with eight explicitly supplied P2S PLA
profiles produced G-code listing both colors. This still relies on specific
nozzle, height, flush and CLI profile values; GUI behavior and other
printers remain unverified.

For an attempted slicer comparison, the original and test-subtracted drawer
copies were given the same native project profile and recentered on the P2S
bed. A run with two identical PLA profiles stopped making CPU progress and
was terminated without producing a sliced output. This does not establish
whether either model slices correctly, whether the test setup is valid, or
how the slicer resolves the overlap. No physical print was performed.
The original and test-subtracted centered drawer copies, each with eight
profile identifiers, an 8 x 8 flush matrix and eight PLA profiles, also
produced no sliced output within 180 seconds each and were terminated.
A separate original-drawer probe showed a window titled `Bambu Studio - Out
of Memory`; its CPU time remained at 0.25 seconds over a 20-second interval
and its working set was about 79 MB. After terminating that process, Windows
reported about 22.4 GiB free physical memory. The window title does not
establish why Bambu reported the error or prove actual system memory
exhaustion; no dialog content or GUI import behavior was inspected.
The timed-out drawer copies had hundreds of native settings in addition to
the eight-profile changes. Replacing their project settings with the same
minimal nine-field settings used by the successful label allowed the original
drawer to round-trip, and both original and test-subtracted drawers to slice
with the same eight explicit P2S PLA profiles. Both outputs contain G-code and
report black filament 1 and white filament 2. The original reported 133.86 g
and 7.83 g for those filaments; the subtracted copy reported 133.50 g and
7.47 g. Their G-code differs. These observations do not establish which
additional setting triggered the earlier dialog, how overlapping regions
were assigned, physical print quality or portable project compatibility.
The original drawer round trip retained its two part names and filament
assignments, all indexed triangles and corresponding transformed vertices
within 0.000008 mm.

A test-only subtraction of the fused body from the handle was evaluated for
six handle styles in one single-drawer configuration, plus a loop without a
holder and a loop with a rounded front. In those eight samples the candidate
handles remained single connected solids with zero indexed topology errors,
the remaining intersection volume was zero, and Manifold reported zero
volume in both directions when comparing the original and candidate unions.
For the default loop, the 6.703 cubic mm intersection was with the label
holder lower stop; without the holder the same volume intersected the front
plate. The loop candidate had 6,972 triangles versus 7,602 originally.
One local run of the experiment, including several validation Booleans, took
about 240 to 500 ms per case on the main thread. This is not a production
change: other sizes, exports, slicer interpretation and physical fit have not
been validated, and assigning intersecting material to the body changes the
individual handle solid even when the combined union is unchanged.

A test-only repeated-handle probe translated the first drawer's handle meshes
to the other three positions in a 2 x 2 layout for all six handle styles.
The recessed style contains three separately compared handle meshes per drawer.
All candidates had valid indexed topology and all solid and difference
operations reported `NoError`; the largest measured removed volume was
0.000985 cubic mm and the largest added volume was 0.000428 cubic mm.
Some independently generated handles also had different triangle counts.
These differences do not establish a geometric error bound or manufacturing
equivalence. The probe does not alter production generation or exports.

An experimental exact-Float32-position weld on that 2 x 2 output collapsed
878 handle faces and eight housing faces. The four welded handles and housing
had zero invalid indexed edges and zero winding errors in `meshTopology`.
Two other handle faces still met the near-zero-area threshold. This probe
does not modify exported geometry and is not proof of watertightness in a
slicer, Boolean equivalence, or manufacturing validity.

The same experimental weld was then applied to six handle styles in the
default two-drawer layout. The manifold engine reported identical volumes and
near-zero Boolean differences, but the second knob had one invalid indexed
edge after welding. Exact-position welding alone is therefore not safe as a
general export optimization. The probe does not exercise slicers or prove
manufacturing validity.

A second experiment collapses only zero-length edges that meet a local
topological link check and leave valid indexed topology. In the sampled two
loop and two knob handles it removed 236, 274, 14 and 66 triangles respectively.
The results retained their original volume and had no measurable Boolean
difference in the manifold engine. On the local browser run, collapse took
1,173 and 1,351 ms for the loop handles and 30 and 115 ms for the knobs.
Batching independent edge collapses reduced the same local experiment to
107 and 99 ms for the loop handles and 9 and 15 ms for the knobs, with the
same respective triangle reductions. One subsequent run covered all six
handle styles in the default two-drawer layout; the indexed topology and
Manifold solid status remained valid, volumes matched, and Boolean differences
were below 1e-8 cubic mm. These are individual local samples, not a statistical
benchmark. This remains experimental: other dimensions, housing, slicers and
manufacturing exports were not validated, and the algorithm is not used in
production. Even the batched timings can block the main thread.

An experimental adaptive text flattener recursively subdivides Bezier curves
until their control points lie within 0.01 mm of the segment, before polygon
quantization and later layout transforms. For "Example label 2026" in one
font, the 7 mm sample fell from 15,332 to 11,164 printable triangles and the
20 mm sample from 21,428 to 17,044. Their resulting text regions differed
from the current fixed-sampling output by 0.229 and 0.438 square mm
respectively. Two more samples used Patrick Hand with synthetic italic and
250% item scale, and Cinzel Decorative at 0.5 mm with 1000% item scale. Their
region differences were 2.375 and 1.506 square mm respectively; all four
candidate meshes had no indexed topology or winding errors. The pre-transform
0.01 mm deviation can grow to 0.1 mm at 1000% scale even before rounding and
other effects. This does not establish a final manufacturing error bound:
bold offsets, rounding, fitting, item scale, other fonts, narrow details and
exported solids need separate validation. The experiment is test-only and does
not change preview or export tessellation.

The experiment also reduces the subdivision tolerance according to item
scale and a conservative italic-shear factor, allowing for the first polygon
rounding. The resulting scaled curve-and-first-rounding bound is below
0.01 mm for all four samples, but it does not include subsequent offsets,
unions, fitting or further rounding. The 1000% Cinzel sample then used
10,484 triangles versus 11,820 baseline, while the 250% Patrick Hand sample
grew from 21,392 to 23,552. Its final region still differed from baseline
by 1.039 square mm. A valid final error bound and export safety remain open,
and adaptive generation can increase rather than decrease mesh size.

The experiment now also compares final text-part outlines with a finer
adaptive reference using a pre-transform tolerance of `0.0001 / scaleFactor`
mm. It samples every fourth boundary vertex and the midpoint of its next edge,
in both directions, against all reference segments. This is a sampled distance
between two rounded polygon results, not a proven Hausdorff or true-curve error
bound. In two identical headless runs, the 1000% Cinzel sample's largest
sampled distance was 0.01099 mm. A Patrick Hand sample with synthetic bold and
italic, 250% scale and 23-degree rotation reached 0.02196 mm. The pre-transform
and first-rounding budget alone therefore cannot establish a 0.01 mm final
bound. The latter sample also produced three invalid indexed base edges with
the original flattener and both candidates; existing printable-mesh validation
rejects it. This pre-existing manufacturing case requires separate
investigation. Neither the sampled distances nor those invalid edges justify
shipping adaptive tessellation.

For that original rotated-text case, 0.157919 square mm of pocket lies outside
the base mesher's 0.05 mm safe inset. The optimized base path declines it and
the fallback independently caps two adjacent slabs whose shared area is
11,186.129711 square mm. Three outer edges then each have four incident
faces. A test-only interface-difference construction instead produced 1,676
invalid edges, so it is not a safe repair. A second test-only probe relaxed the
inset guard: its mesh passed indexed topology and Manifold status, but a
Boolean comparison with the union of the independently extruded slabs measured
0.05263 cubic mm missing and 0.05066 cubic mm added. These volume differences
do not establish an acceptable dimensional bound. Neither prototype is used
in production; preserve the export rejection until a general, validated repair
handles boundary matching and manufacturing accuracy.

A test-only Manifold union of individually closed slab meshes retained the
sum of their volumes and produced valid indexed topology in five samples:
three clipped labels, a backed divider and a chamfered label. Local union
and mesh-extraction times were 63.2, 27.6, 25.6, 236.0 and 1,277.9 ms,
respectively, excluding slab construction and engine startup. The chamfered
sample's existing direct path already worked, so it should not be routed
through this expensive fallback. These are isolated samples, not proof for
arbitrary designs, exports or slicers. A viable implementation would need
to avoid blocking the main thread, validate each input and result, preserve
warnings and cancellation, and establish manufacturing equivalence.
In a separate chamfered ten-slab experiment, a cancellable worker produced
STL bytes identical to the local union. A 10 ms timer fired after 10.9 ms
while the worker was still running; the worker call took 1,300.9 ms, and an
immediately aborted call returned `AbortError`. This is a single headless
sample, not physical input latency. The existing direct chamfer path remains
preferable. This worker prototype is test-only and does not yet cover the
production cache, stale builds, all export paths or slicers.
An isolated Bambu Studio 2.9.1.70 CLI run arranged and sliced an STL of only
the experimental rotated-text base with explicit P2S and PLA profiles. The
resulting 3MF contains 781,219 bytes of G-code, reports one PLA filament and
a 200 x 60 mm object bounding box. Its reported first-layer time is an
implausible negative value, so that metadata is not reliable. This does not
validate the separate text part, color alignment, other profiles, GUI import
or physical printing; the production export is still rejected.
In a second isolated CLI probe, a standard 3MF containing the experimental
base and text in distinct material slots was centered for the same P2S
profile. The sliced archive contains both objects and 1,486,989 bytes of
G-code, but reports only one filament despite two supplied PLA profiles.
The standard 3MF workflow therefore does not establish correct multi-color
assignment or fit. Its first-layer timing field was also anomalous.

A third isolated CLI probe used the experimental base and text in a Bambu
project with the minimal P2S project settings from a previously sliced
control, eight explicit PLA profiles and part extruder assignments 1 and 2.
The output contains 1,287,069 bytes of G-code and reports both filaments as
used for the object. Its part metadata retains Base and Text on extruders 1
and 2, respectively, and reports no fixed edges or removed facets. The object
is reported inside the plate, but the first-layer timing is again an
implausible negative value. The project settings were substituted for this
test, so this is not validation of Forge's unmodified Bambu export. It does
not verify physical fit or other slicers and profiles.

Further Boolean comparisons show why the test-only slab union alone is not
an acceptable repair. For the rotated-text sample, the input base and text
slab outlines have zero intersection area at their shared height, but their
independently cleaned ring trees intersect by 0.1033115 square mm. The union
of cleaned base slabs intersects the text solid by 0.0526336 cubic mm.
Disabling only `CleanPolygons` in a test-only probe reduced the intersection
to 0.0007802 cubic mm; also disabling `dropCollinear` reduced it to
0.000000875 cubic mm. All these probe inputs passed indexed topology and the
Manifold operations reported `NoError`. These are one case and do not prove
the residual overlap is harmless, that removing either cleanup is safe for
other shapes, or that the remaining discrepancy is solely numerical. The
production cleanup and export rejection remain unchanged. A repair must
address shared boundary fidelity as well as closed topology.
The same test-only no-cleanup construction produced valid indexed slab and
union meshes in five samples, with reported base/text intersections between
approximately zero and 0.0000023 cubic mm. Manifold reported a tiny negative
intersection volume in one sample, so these numbers include numerical noise.
The rotated base rose from 10,608 to 16,730 triangles, and the chamfered
sample from 31,872 to 50,162. The latter union and extraction plus text
intersection took 2,294.8 ms in one headless run. These figures do not
establish acceptable error bounds, justify a global cleanup change or cover
arbitrary designs and export paths.
In an additional temporary whole-application probe, disabling both ring
cleanup operations passed all 15 existing label tests but failed the existing
two-tone inlay export because the base had invalid topology. Disabling only
`CleanPolygons` produced the same failure; disabling only `dropCollinear`
passed all five export tests. Restoring both operations also passed all five
export tests. These runs demonstrate that globally removing `CleanPolygons`
would regress an existing manufacturing export; they do not establish that
disabling `dropCollinear` alone is safe elsewhere.
Using `CleanPolygons` with a zero-distance threshold also failed the same
two-tone export in a temporary run, so merely removing exact duplicate
vertices did not reproduce the existing behavior. A repeatable test-only
probe found one four-face vertical base edge in both variants, at
approximately (7.438, 27.201) mm between z=1.5 and z=2 mm. All three
variants used the direct base mesher, not the slab fallback; restoring the
original cleanup produced a valid indexed mesh. This is a separate constraint
on any attempt to preserve shared boundaries.
Another test-only variant cleaned each element before building its pocket
and disabled later ring cleaning. The two-tone sample then had valid indexed
topology for all four parts, but Boolean intersections of the base with the
two symbol parts were approximately 0.0000949 and 0.0000738 cubic mm; the
original measured approximately zero. Disabling collinear removal as well
did not eliminate those intersections. The pre-clean variant is not used in
production: its changed fit, other designs and accuracy are unverified.
In the rotated-text sample, a related pre-cleaned construction with later
ring cleaning and collinear removal disabled reduced the measured
base/text intersection from 0.0526336 cubic mm to approximately zero after
the test-only slab union. Its text volume matched the original sample, but
volume alone does not establish dimensional equivalence or justify applying
the variant to other shapes.

A separate instrumented label build sampled repeated polygon operations while
changing text three times. The three builds took 19.4, 16.9 and 12.1 ms, with
19, 8 and 8 `clip` calls. Exact repeated inputs accounted for 0.3, 0.1 and
0.1 ms of measured Boolean time; serializing all operation arguments took
1.3, 1.0 and 0.8 ms. The first build also includes asset and shape work. These
single instrumented samples do not warrant a general value-keyed polygon
cache, whose keying alone could cost more than the saved work. They do not
rule out reuse in other designs or stages.

A separate 2 x 2 drawer sample with a repeated project divider produced
12 printable divider parts and 12 distinct preview geometries using
1,845,024 bytes of preview attributes and indices. The initial `draw3D` call
took 32.6 ms in one headless sample. Reusing translated divider preview
buffers is a candidate for further investigation, not an implemented
optimization; preserve independent printable meshes and verify placement,
precision, visibility, disposal and fallback rendering before changing it.

The test runner executes `npm test -- 32-geometry-benchmark`. The benchmark
uses `performance.now()` around generation and triangulation; it measures a
real Properties-panel color interaction with a wall clock. It does not impose
timing assertions. Stage and indexed-face probes are also reported. Local
dependencies, concurrent work and browser selection affect results.

## Confirmed update path

Originally, a property commit renders the interface and schedules a build.
The whole drawer document and dependent label and divider documents form the
preview cache key. Changing a filament slot therefore misses the cache and
rebuilds the drawer system, including unchanged geometry. The renderer is
event-driven, but `draw3D` reconstructs scene meshes and materials and turns
new indexed meshes into non-indexed geometry with flat normals. Orbit controls
request a redraw without rebuilding the model. Drawer shaping already uses a
cancellable worker; other generation remained on the main thread. Simple and
detailed perforated-tray preparation and construction, detailed-tray
construction and front-wall Boolean trim now also run in a cancellable worker.
Solid simple trays retain the direct path.

```mermaid
flowchart LR
    A[Property commit] --> B[Render controls]
    B --> C[Schedule build]
    C --> D[Whole document cache]
    D -->|changed color| E[Build drawer system]
    E --> F[Recreate scene meshes and materials]
    F --> G[Render]
```

The current partial change excludes only verified appearance fields from the
drawer geometry key, updates filament metadata on cached parts and meshes,
and reuses scene objects, materials and cached preview geometry. Repeated
identical label documents are
generated once within a single drawer build and independently copied for
placement. One template is retained across builds, keyed by its document and
short names and invalidated when the library, uploads or asset-failure count
changes. Failed or aborted builds do not populate it. A separate bounded,
single-entry shaping cache compares the shaping-specific drawer settings,
dimensions, shape descriptors and input mesh data. It reuses the worker's
exact results when those inputs match, including after a project-label or
display edit. When no housing shaping is needed, the previous build also
retains each drawer group's exact input and output meshes and warnings.
Matching descriptors, handle settings and input arrays reuse that group;
the worker receives only unmatched groups. Shaped housings still use the
whole-set path, and storage remains bounded to the previous shaping result.
One separately cached tray template skips tray
generation and front-wall trimming when tray dimensions, front trimming and
the settings used by tray construction match. Handle, display, label,
quantity and placement changes do not invalidate the template.
Placed trays still have independent arrays. One unchanged project-divider
template is also retained across drawer builds; document, short-name and
asset changes invalidate it, while placed meshes remain independent. Other
components are still rebuilt. Standalone label and divider previews retain
one model and mesh set each. An unchanged document, a base, symbol or grid
filament change, or a text or mana color change that preserves its grouping
reuses that geometry. Changes that split or merge text or mana filament groups
still trigger a rebuild, as do color changes when existing warnings name an
old text or mana slot.
In one local two-drawer sample, changing handle depth and magnet display
took 5 ms with tray reuse versus 84 ms after explicitly clearing the tray
cache. This compares total build calls, not physical presentation times, and
is a single sample rather than a statistical benchmark.
In a separate direct two-drawer build, a magnet-display change took 7 ms
with shaping reuse versus 405 ms after explicitly clearing the shaping
cache. This also compares total build calls, not physical presentation times.
For a loop-handle, no-label quantity sequence in headless Chromium on the same
machine, the pre-change 1 x 1, 2 x 1, 2 x 2 and 1 x 1 builds took 370.5,
410.6, 722.1 and 201.4 ms respectively. One post-change run took 363.5,
200.5, 381.4 and 2.4 ms, submitting 1, 1, 2 and 0 groups to the worker.
Forced fresh post-change builds took 236.0, 374.7, 740.4 and 202.5 ms.
All updated printable arrays and warnings matched those fresh builds.
In a second post-change sequence the same builds took 362.5, 202.8, 380.9
and 2.3 ms; forced fresh builds took 228.7, 375.9, 713.3 and 199.0 ms.
These are total-build samples, not paint latency or statistically
representative results. A separate 2 x 2 regression also compared a changed
handle group's result with the original whole-set algorithm.
When diagnostics are enabled, tray and shaping cache misses identify changed
settings or input categories; other caches still report broader causes.
The preview now keeps indexed positions and indices and uses fragment-based
flat shading on WebGL2 or WebGL1 with both standard-derivative and 32-bit-index
extensions. Otherwise it retains the earlier non-indexed geometry and normal
buffers. Printable geometry and triangle counts are unchanged. In a headless
Chromium/SwiftShader sample, summed preview attribute and index bytes fell from
1,025,280 to 256,608 for the initial label and from 3,028,608 to 749,544 for
the default drawer preview. These are buffer-array sizes, not measured GPU
memory. A 320 x 192 render comparison against the former path had mean absolute
channel differences of 0.00002 and 0.00004 out of 255 respectively; sampled
raycasts matched. A textured card sample also matched, but other devices and
scenes still need validation.

A repeatable 30-callback camera-rotation probe took three sequential samples
per representation in headless Chromium/SwiftShader, indexed first and then
the former non-indexed path. The label canvas was 840 x 644 pixels, with
14,240 submitted triangles and three draw calls; both paths received about
60 animation-frame callbacks per second. The default drawer canvas was
840 x 670, with 42,064 submitted triangles and 44 draw calls. Indexed samples
received 40.5 to 41.4 callbacks per second and non-indexed samples about 41.4;
the largest callback gaps were about 33.5 ms. Measured mean CPU time inside
`paint3D` was 0.27 to 0.38 ms for those drawer samples. These callback rates
are not physical presentation FPS, and CPU timing does not measure asynchronous
GPU completion. On this software-rendered setup the callback cadence did not
reach the preliminary 60 FPS target for the drawer; representative hardware
and actual presentation still need measurement.

The same probe was subsequently run on the same host and branch with headless
Chromium explicitly using ANGLE Direct3D 11 on an NVIDIA GeForce RTX 3080,
driver 32.0.16.1088. The WebGL renderer was checked before the suite. All
three label samples in both paths and all three non-indexed drawer samples
were approximately 60 callbacks per second. Indexed drawer samples were
48.3, 60.0 and 60.0 callbacks per second; the first had a 133.4 ms maximum
gap, while the other two had 16.8 ms gaps. CPU paint times ranged from 0.30 to
0.35 ms for indexed drawer samples. These small headless samples do not
establish physical presentation FPS or sustained performance.

On the same hardware-backed run, three interleaved text input samples with
buffer reuse took 263.3, 73.7 and 74.2 ms to a second frame opportunity;
forced fresh buffers took 74.0, 73.7 and 73.6 ms. The first reuse sample
included a cache miss and exceeded the preliminary 100 ms response target.
These are frame-opportunity proxies, not physical input-to-display times.
The benchmark suite passed all 21 cases with the hardware renderer.
Two further complete hardware-backed runs each passed 21 cases. Their
indexed drawer rotation samples were all approximately 60 callbacks per
second, and text input reuse samples were 88.5, 72.5 and 74.3 ms, then
91.3, 74.8 and 74.1 ms. The earlier 263.3 ms outlier remains unexplained;
these few samples do not establish a worst-case bound.
The 66 focused preview, worker and cache tests also passed on this renderer.
Indexed versus non-indexed label, drawer and textured-card comparisons had
mean absolute channel differences below 0.00003 out of 255 and matching
sampled raycasts; this is not a comprehensive device compatibility test.

A test-only batching experiment combined opaque holder meshes with the same
drawer key in a 2 x 2 preview. It reduced draw calls from 84 to 64 while
retaining 69,644 submitted triangles; a 320 x 192 render had zero mean pixel
difference. In one 30-callback sample before and after, both runs received
about 26 callbacks per second on SwiftShader. This does not demonstrate a
frame-rate improvement and does not validate picking, transparency, independent
visibility or animated placement. It is not used in production.
An eight-entry least-recently-used text-outline cache also retains unchanged
font and text layout work when other geometry changes. Subsequent layout and
extrusion still run; the printable outlines and tessellation are unchanged.
An independent eight-entry SVG-outline cache retains parsed symbol and mana
shapes by asset contents and style. Both caches preserve the existing geometry
quality.

```mermaid
flowchart LR
    A[Property commit] --> B[Schedule build]
    B --> C[Drawer geometry key]
    C -->|appearance only| D[Update slots and reuse meshes]
    C -->|geometry change| E[Build drawer system]
    E --> F[Reuse matching label template]
    E --> I[Reuse matching worker output]
    E --> J[Reuse matching tray template]
    D --> G[Update scene materials and render]
    F --> G
    I --> G
    J --> G
```

For the same 2 x 2 repeated-label setup, a single local sample changed from
four label generations and 892.1 ms to one generation and 795.0 ms, without
changing the 95,340 printable triangles. A handle-color interaction in the
default drawer UI changed from one system rebuild, zero retained mesh objects
and 1,043 ms to zero system rebuilds, 22 retained mesh objects and 466 ms.
This wall-clock interaction includes automation and UI work, and does not
establish a latency distribution. After the subsequent scene object reuse
change, a further sample was 368 ms with zero system rebuilds and all 22
mesh objects retained. The under-100-ms target is not established.

For a 1 x 2 assembly after editing an assigned project label, a local
single-sample comparison measured 87 ms with the shaping cache and 445 ms
with a forced cache miss. This measures a direct model build, not a complete
UI interaction. The fresh comparison changed only magnet visibility, which
is part of the conservative cache key but not the shaping operation; the
regression test compares resulting shaped meshes byte for byte.
After adding the tray cache, another single sample measured 56 ms for reuse
and 463 ms for the conservative cache misses. Both tray generation and worker
shaping are reused in the first measurement, so this does not isolate the
tray cache's contribution.
For an embedded-label edit on the same 1 x 2 setup, a single local direct
build measured 90 ms with reuse and 479 ms with conservative cache misses.
The regression compares every printable mesh against the fresh build; these
timings do not measure end-to-end UI responsiveness.

For three project-label base color actions in an assembly, the interval to a
second post-render animation-frame opportunity was 79.3, 89.9 and 72.4 ms
with assembly reuse, versus 214.8, 212.5 and 208.6 ms with the assembly cache
forcibly cleared. Reuse caused zero drawer-system rebuilds; the comparison
caused three. This is a local headless-browser frame-opportunity proxy, not
physical presentation or a general latency guarantee.

After extending assembly reuse to independent symbol and grid colors, three
two-tone symbol color actions reached a second post-render frame opportunity
in 75.5, 76.7 and 93.0 ms with reuse versus 212.1, 216.9 and 213.9 ms with
forced assembly cache misses. No assembly builds occurred on the reused path;
three occurred on the forced path. The same presentation and sample limits
apply.

For three assigned label text color actions on a single text group, the same
local frame-opportunity proxy measured 91.8, 93.8 and 77.9 ms with assembly
reuse, versus 258.9, 256.4 and 260.9 ms with forced cache misses. The reused
path made no assembly builds; the comparison made three. These are not
physical presentation measurements or general latency guarantees.

For three assigned label mana color actions on a single group, the same proxy
measured 79.8, 93.8 and 93.3 ms with assembly reuse versus 241.0, 255.7 and
247.4 ms with forced cache misses. The reused path made no assembly builds;
the comparison made three. These are local frame opportunities, not physical
presentation or general latency guarantees.

With two independent text and mana groups, three actions on the second text
group reached a second post-render frame opportunity in 78.9, 77.8 and 78.8 ms
with reuse versus 257.9, 266.6 and 272.3 ms with forced misses. Three actions
on the second mana group took 94.5, 76.6 and 79.9 ms versus 261.2, 254.3 and
258.1 ms. Neither reused path rebuilt the assembly; each forced path rebuilt
three times. These headless proxies are not physical presentation measurements.

For a 4 x 4 drawer system with 27 slots and square floor perforations, a
10 ms repeating timer recorded a maximum 135 ms callback gap before moving
the tray trim to a worker and 69 ms afterward in single local samples. The
trim stage took approximately 101 ms before the change, including engine
initialization, and 107 ms including worker startup and messaging afterward. Total build time was
2,982 ms before and 2,948 ms afterward. This is a timer-gap proxy, not a
measurement of actual input-to-paint latency, and it does not establish that
the under-100-ms target is met in general. Detailed tray construction blocked
the main thread for approximately 64 ms in the latter sample. After moving
that construction into the worker, one subsequent run recorded a 37 ms
maximum timer gap and 20 ms zero-delay input timer; the combined construction
and trim worker took 181 ms including startup and messaging, and the total
build took 2,981 ms. These are individual samples, not statistical guarantees.
In a later run of the same scenario, detailed perforation outline preparation
took 11.8 ms on the main thread, the construction and trim worker took
179.5 ms including startup and messaging, and the maximum 10 ms timer gap was
36 ms. This single sample does not cover denser patterns or establish a
worst-case input latency.
For a valid dense square pattern on the default-size drawer, with 901 floor
and 795 side holes, three direct main-thread preparation samples took 92.0,
72.5 and 69.8 ms. This measures only the outline preparation, not the full
build or presentation, and is not a worst-case bound. After moving the same
Clipper operations and helpers into the detailed-tray worker, a comparable
dense no-front build let a zero-delay timer fire after 7.1 ms while still
building; the complete build took 1,247 ms. The timer is a responsiveness
proxy, not input-to-paint or physical presentation latency. One subsequent
4 x 4 sample recorded an 8 ms zero-delay timer, a 33 ms maximum 10 ms timer
gap and a 2,997 ms total build. After also moving simple perforated trays to
the worker, a dense simple-tray build let the zero-delay timer fire after
5.2 ms and completed in 1,186 ms. These are individual samples, not guarantees.

For the default label's base-filament selector, three automated interaction
samples were 66, 68 and 83 ms with geometry reuse, versus 118, 168 and 155 ms
with the cache deliberately cleared before each build. These wall-clock
measurements include browser automation and UI work; they are not a formal
input-to-paint benchmark. The reused path performed zero label or mesh builds,
while the forced path performed three of each.

## Optional diagnostics

Open the application with `?geometryDiagnostics=1`, then call
`window.forgeGeometryDiagnostics.snapshot()` in the browser console.
`reset()` clears the counters. The snapshot reports printable triangle and
vertex totals and per-mesh counts, cache hits and misses with causes,
generation and worker elapsed times, 2D polygon union, difference and
intersection timings through `clip`, last-frame submissions and draw calls,
renderer resources, and render CPU time. Buffer byte counts are estimates;
the browser does not expose actual GPU memory, and JavaScript heap size is
available only in browsers that expose it. The recent paint-rate estimate is
based on consecutive application paints, not display FPS, and is unavailable
when the event-driven renderer is idle. Worker times include startup and
messaging rather than isolating 3D Boolean operations. Polygon timing excludes
direct Clipper calls, offsets and stroke operations. The
`manifoldEvaluationAndExtraction` timing measures `getMesh` locally and in
workers, including lazy solid evaluation and extraction together; it is not a
Boolean-only measurement. Diagnostics are disabled
unless explicitly requested. Label and assembly preview misses report up to
eight changed dependency paths and changed asset references; this comparison
is performed only when diagnostics are enabled. Other cache causes may be
broader.

On the baseline machine and viewport described above, the warmed "Example
label" benchmark at revision `ed0b805` produced 10,116 triangles in 35.2,
35.3 and 32.9 ms with diagnostics enabled. Five measured unions took 7.5, 8.6
and 7.8 ms total; two differences took 2.8, 3.1 and 3.3 ms total. These
instrumented local samples are not a before/after comparison and exclude
other geometry work. Run `npm test -- 32-geometry-benchmark` to repeat them.

For the default open label, a local Chromium run measured from each base-slot
change event to the second animation-frame callback after its updated 3D draw:
68.0, 76.5 and 78.8 ms with reuse, versus 157.7, 176.1 and 159.4 ms with the
preview cache deliberately cleared. These include the debounce and a frame
opportunity, but do not prove physical display presentation or generalize to
other hardware. The comparison is part of `32-geometry-benchmark`.

In the same local setup, a label with two separate text groups measured from a
programmatic part-color action to the second post-draw animation-frame
callback. Three changes took 68.2, 68.7 and 65.5 ms with reuse, versus 194.5,
181.5 and 174.9 ms with forced cache misses. The reused path generated no
label geometry; the forced path generated it three times. This is a frame
opportunity rather than verified physical presentation, and three samples do
not establish a general latency guarantee.

For three equivalent "Example label" width edits, a local run with cached
text outlines took 31.4, 32.3 and 28.0 ms versus 32.1, 31.8 and 30.1 ms with
the outline cache cleared. Both paths produced 10,116 triangles. The small
timing difference is inconclusive; the cached path avoided all three text
block generations, but fitting, Boolean work and meshing still run.

For three equivalent NEO two-tone SVG label width edits, a local run took 9.0,
8.1 and 8.1 ms with cached symbol outlines versus 13.5, 10.4 and 10.2 ms
with the cache cleared. Corresponding triangle counts matched at 2,380, 2,416
and 2,436. These are three direct-build samples, not end-to-end UI latency.

Remaining work includes the rest of the dependency graph, distinct preview
and manufacturing quality with a defensible accuracy bound, geometry-stage
profiling and optimization, more detailed diagnostics, comprehensive repeatable benchmarks,
memory lifecycle checks, export validation and the full acceptance audit.
