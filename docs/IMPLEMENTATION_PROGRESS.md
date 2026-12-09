# ManaWorks Forge implementation progress

## 3D export investigation (2026-12-08)

Assigned specification: [Forge 3D export](https://github.com/Shwhat/Agents/blob/088e0cb283c28dfa384bb54f7b61b3f7da7606cc/specifications/ManaWorks/FORGE-3D-EXPORT-SPEC.md), specification commit `088e0cb283c28dfa384bb54f7b61b3f7da7606cc`, blob `9e28b1a5660109345701af834ea9e10381167754`. The separately resolved guidance revision at task start, baseline, validation, PR, warning, grouped-export, precision, project-identity and latest resumed repair checkpoints was `12dd19a006cfe3f9404c905671bc6d27b217260b`. Loaded skills: autonomous-development, software-audit, technical-documentation, release-management, program-about-guide, github-readme-maintenance and program-build-workflow. Guidance and the specification blob were unchanged at those checkpoints. Related work is documented in [GEOMETRY_PERFORMANCE.md](GEOMETRY_PERFORMANCE.md) and [FORGE_3D_EXPORT_BENCHMARK.md](FORGE_3D_EXPORT_BENCHMARK.md).

Base: `f30ae63edc255156571ef8ae02458e6e6e6a0882`, branch `fix/forge-3d-export-20261208`. The original checkout contains unrelated uncommitted changes and is untouched.

| ID | Requirement and acceptance criteria | Dependencies | Status | Implementation / evidence / blocker |
| --- | --- | --- | --- | --- |
| EX-01 | Trace exports and reproduce native-profile behavior with fresh exports, isolating Forge output from subsequent slicer saves. | None | IN PROGRESS | `ui/js/export.js` writes a standard core 3MF or a Bambu-compatible project containing PLA filament types when enabled. Bambu CLI crashed on an older fresh project; removing the false Bambu application/version identifiers allowed fresh sample projects to import. This does not establish GUI profile behavior; the original owner saves are unavailable. |
| EX-02 | Default 3MF has neutral interoperable geometry, units, relationships and material assignments; slicer-specific project metadata is explicitly selected without silently overriding manufacturing settings. | EX-01 | IN PROGRESS | Version 0.39.0 defaults new preferences and batch projects to core assemblies with names, core colors and no slicer project profiles; saved previous choices remain. Bambu CLI imports the grouped label as one filament even with two explicit colors and profiles, so manual assignments and names are necessary. Additional beds are coordinates, not slicer plates. GUI profile behavior and portable interoperability remain unverified. |
| EX-03 | Representative printable solids are manifold, free of invalid overlaps and degeneracies, with dimensions, tolerances and functional features preserved. | EX-01 | IN PROGRESS | Guarded exact-coordinate cleanup for drawer 3MF, OBJ and AMF passed 43 sampled source meshes, component and vertex-link checks and solid comparisons; grouped, standard, Bambu, OBJ and AMF magnet exports have no exact zero-area faces in the focused test. Float32 placement reintroduced degeneracies and could not be safely repaired in a standard-format sample, so text formats now use Float64 placement; an actual unchanged drawer STL has 224 exact zero-area faces. The export dialog warns for drawer STL formats; this does not repair them. More configurations, final serialization and physical fit need validation. Prior work found overlapping handle and drawer solids. |
| EX-04 | Measure and safely reduce unnecessary mesh complexity with feature-aware budgets and verified tessellation accuracy. | EX-03 | IN PROGRESS | Export regressions check 12, 32 and 72 triangle budgets for rectangular slabs with zero, one and three through-holes. Three aligned holes formerly had two zero faces and six winding errors; a guarded rotated-copy retry preserves original coordinates and resolves that fixture. Four rounded slab samples meet a 0.02 mm radial target and segment-derived budgets after 3MF serialization. Guarded repair removes exact degenerate faces in tested drawer formats. General multi-hole budgets and curve-tolerance guarantees remain open. |
| EX-05 | Evaluate material, supports, retractions, walls, orientation and extrusion alignment separately from export fixes; obtain approval for substantive functional design changes. | EX-01 | IN PROGRESS | The benchmark report identifies default wall, floor, perforation, handle and print-orientation considerations and the needed toolpath and strength comparisons. A synthetic two-color CLI drawer scenario required arrangement and showed 535 filament changes, with 49,929.89 seconds estimated flushing. Separating its unchanged meshes onto two test-only plates eliminated estimated filament changes but requires two print cycles; it is not a same-layout comparison or physical measurement. Intended-material validation and physical testing remain. No functional geometry changes have been made. |
| EX-06 | Verify Bambu Studio, OrcaSlicer and PrusaSlicer imports and profiles, 3MF interoperability and existing export formats. Record versions and limitations. | EX-01, EX-02 | IN PROGRESS | Bambu Studio 2.9.1.70 and OrcaSlicer 2.5.3 CLI lost grouped-core names or assignments; PrusaSlicer 2.9.7 CLI split assemblies and by default moved raised parts onto the bed. Fresh Bambu-compatible label and drawer projects without project colors sliced in both Bambu and Orca CLI using explicitly supplied profiles and colors; drawer slicing required arrangement. Omitting explicit colors caused a one-filament label slice in Bambu CLI. CLI settings take priority and do not establish GUI profile preservation. GUI access is unavailable in this unattended session. |
| EX-07 | Regression-test validity, dimensions, triangle budgets, volume, component count, units, materials, transforms, settings absence and reimport for labels, dividers, magnet cavities, drawers, housings and assemblies; distinguish intentional disconnected solids. | EX-01 through EX-04 | IN PROGRESS | Nineteen `30-export` tests pass, including grouped, Bambu, standard, OBJ and AMF magnet-drawer exact zero-face checks, dimensions and volume, unsafe-repair failure, planar and sampled rounded feature budgets and the STL warning. A Bambu drawer with colors disabled retains part slots and matching model geometry and transforms without project settings; the comparison ignores date metadata. All five serialized magnet-drawer formats pass indexed edge, winding and vertex-link checks and retain source component counts. Sampled standard, OBJ and AMF label parts and standard divider parts also pass topology checks. The opt-in 43-mesh cleanup experiment checks vertex links, components and solid differences. Actual GUI reimports, broader exported mesh validity and other required examples remain. |
| EX-08 | Record comparable generation and export times, sizes, mesh counts and validity, slicer time, estimated print time and filament where measurable; document environment and limitations. | EX-01 | IN PROGRESS | [Baseline report](FORGE_3D_EXPORT_BENCHMARK.md) and opt-in `32-export-baseline` cover a label and two drawers. Matched before/after precision files were sliced using identical profiles; both used only one filament and the drawer required arrangement. Two matched actual label exports with and without project colors sliced with explicitly supplied two-color profiles. No intended-multicolor or physical-print comparison exists. |
| EX-09 | Complete original-specification audit, documentation, tests, commit, push and PR; merge only with authorization and all required checks and approvals. | EX-01 through EX-08 | IN PROGRESS | [PR #59](https://github.com/Shwhat/TopLabel/pull/59) is an authorized partial delivery. Current audit: zero of nine requirements verified. Integration does not complete the specification; continue the remaining work. |

Post-placement STL investigation: a 43-mesh Manifold round trip retained
one exact zero-area face in each of two 2 by 2 handles, despite successful
status and indexed topology checks. It also changed nonzero triangle sets in
sampled handles; feature preservation is unproven. A second guarded cleanup
removed the remaining zero faces in those two samples, but its results have
not been checked for feature preservation. Boolean differences against those
round-trip solids were zero. Three test-only STL candidates, including the
2 by 2 assembly after the second cleanup, imported as manifold in PrusaSlicer
CLI. See the benchmark
for results and the opt-in reproduction. No production STL change was made.
Exact integer planar-area signatures differ on 298 planes for the sampled
one-column loop handle, demonstrating that its oriented surface changes
relative to the quantized input. The experiment is not a safe general repair.
Direct post-quantization cleanup passed 43 synthetic meshes but rejected
the actual default-pull-out handle, including in offset-placement probes;
the failed candidate had a four-face edge and two invalid vertex links.
Do not silently change pull-out to avoid the failure.
Guidance refresh for this investigation: authenticated Agents main
`12dd19a006cfe3f9404c905671bc6d27b217260b`, with the same applicable skills
and no changed guidance; approved specification commit
`088e0cb283c28dfa384bb54f7b61b3f7da7606cc`, current blob
`9e28b1a5660109345701af834ea9e10381167754` unchanged.
Profile-neutral CLI checkpoint: freshly resolved guidance main remained
`12dd19a006cfe3f9404c905671bc6d27b217260b`; the selected skills and guidance
were reloaded without changes. The separately approved specification commit
remains `088e0cb283c28dfa384bb54f7b61b3f7da7606cc`, and its current blob
remains `9e28b1a5660109345701af834ea9e10381167754`.

### Current state / next action

The user checkout is untouched. Version 0.39.0 adds grouped standard exports
and preserves 3MF vertex precision without changing generated design geometry.
It also identifies Bambu-compatible projects as Forge files rather than native
Bambu files; two fresh samples now import in Bambu and Orca CLI.
Nineteen focused export tests pass, including a rejected unsafe triangulation,
feature budgets and OBJ/AMF precision and shape checks. The full suite passed
368 tests, including all 72 drawer tests. An earlier experimental guard failed
four full-suite cases and was withdrawn. The replacement passed the focused
design, divider and text suites. Go vet/tests, standalone HTML
assembly and four screenshot-tool tests also passed after that extension.
The opt-in 43-mesh experiment exercises the production
cleanup across six handle styles, magnets, stops and holder grooves. Exact
coordinate welding, zero-face removal and collinear edge splits retain
component counts and match Manifold solids in these samples. Guarded 3MF
cleanup is not a guarantee of valid geometry, and STL remains unchanged.
An actual no-magnet combined drawer STL contains 224 exact zero-area faces;
the per-color downloads contain 222 and two. The label STL sample contains
none. The baseline capture records these files for further investigation.
A test-only ASCII STL from cleaned AMF contained no exact zero faces, but
PrusaSlicer CLI removed 14 degenerate facets and reported four open edges.
ASCII serialization alone is not a validated STL repair.
A handle-centered Float32 simulation avoided collapse in the no-magnet
sample, but a separate compacted magnet fixture still had 12 zero faces.
GUI profile verification requires interactive computer
access; `/computer on` can enable it in an interactive session. Portable
OrcaSlicer and PrusaSlicer CLI tests exposed the limitations above.
Next, reproduce fresh GUI imports with selected native profiles and preserve
named multi-color component relationships
in a neutral format. Validate current cleanup across additional designs,
exported files and slicers, and investigate safe handling of STL without
changing intended geometry. Validate the triangulation retry across additional
outlines and exported formats. Complete the other requirements and rerun the
full original-specification audit; do not treat this partial checkpoint as
completion.

## Adjustable round and square pegs (2026-12-07)

Source: user-reported warning, peg-hole and square-peg requests recorded in the
original checkout's handoff. The user confirmed that pegs should match the
chosen hole with press-fit adjustment. Guidance loaded at
`ffdbe2b8b2e718d4edc3f4f98b3d3ed19f8134a1`.

| ID | Requirement | Status | Evidence / next action |
| --- | --- | --- | --- |
| AP-01 | Hole size to 8 mm, matching shaft and adjustable fit | VERIFIED | Focused tests measure 4 and 8 mm holes, shafts and track contact, including default 15 mm retained depth and fit limits. |
| AP-02 | Square peg toggle with matching bore and coupon | VERIFIED | Tests measure square shafts and bores, coupon bores and markings, actual travel and contacts, and save/reopen/undo. |
| AP-03 | Remove the three reported recurring warnings | VERIFIED | Warning checks pass while invalid-geometry errors and the absent-guide warning remain. |
| AP-04 | Preserve existing projects and deliver documentation | IN PROGRESS | Migrate legacy hole sizes to keep the 4 mm shaft. Complete tests, CI and release evidence. |

### Current state / next action

Local checks passed: 17 stop, 10 drawer color/cache and 6 static tests, Go
vet/tests, four screenshot-tool tests and the dependency audit. Standalone
assembly and screenshot inventory checks pass. Integrate only after required
CI. Physical fit, removal, retention and loaded anti-tip capture are not
verified; test prints remain necessary.

## Independent anti-tip and flush pegs (2026-12-07)

Source: follow-up to [drawer stop specification](DRAWER_STOP_SPEC.md), with the
user's requested independent controls and flush inside-floor peg heads.
Guidance loaded at `ffdbe2b8b2e718d4edc3f4f98b3d3ed19f8134a1`.

| ID | Requirement | Status | Evidence / next action |
| --- | --- | --- | --- |
| IF-01 | Independent switches, editable guide dimensions and legacy geometry migration | VERIFIED | Persisted fields and non-blocking guide warnings; focused tests cover controls, save/reopen, migration and actual geometry. |
| IF-02 | Flush inside-floor peg heads with 2 mm underside projection and removal access | VERIFIED | Recess and tool notch, floor-dependent peg and fit coupon; tests measure actual geometry, track contact and print orientation. Physical fit and strength remain unverified. |
| IF-03 | Existing 80 mm divider and 2 mm slots remain usable | VERIFIED | Synthetic representative geometry verifies the divider clears the housing with independently chosen guides and enabled stops. |
| IF-04 | Documentation, version, checks, integration and Docker publication | IN PROGRESS | Version 0.35.0; complete checks and record integration evidence on the PR. |

### Current state / next action

Local checks passed: 15 stop, 72 drawer and 6 static tests, Go vet/tests, four
screenshot-tool tests and the dependency audit. Standalone assembly and the
screenshot inventory check pass. Integrate only after required PR CI.
Existing raised-head pegs are incompatible with recessed bores. Print and test
the new floor-thickness-specific coupon, removal, retention and loaded capture.

## Drawer-stop settings access follow-up (2026-12-07)

The reported hidden-menu deadlock is reproduced through the real Properties
controls with a design requiring retained depth greater than 15.4 mm. Enabling
at 15 mm is refused and the corrective field was hidden. Version 0.34.2 keeps
retained depth and peg diameter editable while disabled; no safety or geometry
rules change. Guidance remains
`ffdbe2b8b2e718d4edc3f4f98b3d3ed19f8134a1`.

- Implementation: complete; inactive fields are visible with explanatory text.
- Validation: regression failed on the hidden field in 0.34.1 and passes the
  rejected-enable/edit-to-16-mm/successful-enable workflow in 0.34.2. All 11 stop
  tests, 6 static checks, Go vet/tests, dependency audit and 4 screenshot-tool
  tests passed. Standalone HTML assembles; screenshot inventory/check is current.
- Delivery: local verification complete; pull-request CI, merge and Docker
  publication follow. Final integration evidence will be recorded on the PR.

## Drawer-stop diagnostic follow-up (2026-12-07)

The reported screenshot showed a combined capture/clearance error. The failing
project was unavailable, so its exact settings could not be reproduced.
Version 0.34.1 replaces that warning with measured, dimension-specific errors
without changing physical limits, and tolerates numeric rounding at inclusive
wall-thickness and peg-tip-clearance minima. Guidance remains
`ffdbe2b8b2e718d4edc3f4f98b3d3ed19f8134a1`.

- Implementation: complete; no geometry or saved-setting changes.
- Validation: 10 retention tests and 6 static checks passed, including each
  measured error, a successful correction and exact inclusive minima. Go
  vet/tests, dependency audit and 4 screenshot-tool tests passed; the standalone
  HTML assembles and screenshot inventory/stale checks are current.
- Delivery: local verification complete; pull-request CI, merge and Docker
  publication follow. Final integration evidence will be recorded on the PR.

## Drawer retention stops (2026-12-07)

Source: [drawer stop specification](DRAWER_STOP_SPEC.md), authored in this session
on 2026-12-07; implementation baseline `ac39c0b` on main. The source specification
was untracked in the original checkout, so no prior specification commit exists.
Guidance and skills loaded at
`ffdbe2b8b2e718d4edc3f4f98b3d3ed19f8134a1`: autonomous-development, software-audit,
shared-ui-development, release-management, program-about-guide and
screenshot-management.

| ID | Requirement and acceptance | Dependencies | Status | Implementation and evidence |
| --- | --- | --- | --- | --- |
| DS-01 | Opt-in settings, valid edits, undo and saved-design compatibility | None | VERIFIED | Stops are off by default; retained depth and bore size persist. Focused Chromium suite saves/reopens a project and exercises undo/redo and migration. |
| DS-02 | Paired pads, bores, pegs and blind tracks stop at 15 mm in both housing modes | DS-01 | VERIFIED | Shared layout and worker geometry; six 2 x 2 cases cover both housing modes and three front styles with magnets and perforated/solid floors. Actual Boolean intersections check each peg at closed, midpoint, stop and overtravel positions across full lateral play. Track skin, bore radius, pad height and unchanged housing bounds are measured. |
| DS-03 | Required revised anti-tip guides and explicit invalid-configuration errors | DS-02 | VERIFIED | Guides use 3/0.3/1/2 mm while stops are enabled; disabled designs retain old dimensions. Tests measure the gap and actual guide collision before peg disengagement. Unsafe settings are refused. The built-in project's wide divider clears after increasing tray walls to 4.1 mm, verified by actual solid intersections. |
| DS-04 | Separate printable pegs, fit coupon, preview movement and color reuse | DS-02 | VERIFIED | Focused tests export an individual peg and coupon STL, measure all three coupon bores and head-down placement, check preview at maximum travel and cached peg recoloring. |
| DS-05 | Versioned user docs, specification decisions, handoff and regression checks | DS-01 through DS-04 | VERIFIED | Version 0.34.0; About, Capabilities, export/messages guide, README and specification updated. Full `npm test`: 328 passed, including 8 stop tests. Go vet/tests, dependency audit and 4 screenshot-tool tests pass. Standalone HTML builds two separate pegs and validates fused printable output. Screenshot inventory/check: 35 outstanding, 0 release reviews pending. |
| DS-06 | Push, CI, merge and Docker publication | DS-05 | VERIFIED | [PR #49](https://github.com/Shwhat/TopLabel/pull/49) merged as `c49bd05`; PR CI passed 328 tests. Docker run `47921725458` published matching latest/0.34.0 OCI indexes for amd64/arm64. Final evidence is recorded on the PR. |

### Current state / next action

Version 0.34.0 was delivered in PR #49. The feature worktree preserves the original
checkout's unrelated documentation edits/deletions and `result.json`.

Physical prototype testing remains an operator prerequisite, not a software load
rating. Fit, installation access, wear, stop strength and loaded lift resistance
cannot be certified from browser geometry tests. This work does not complete the
separate geometry-performance investigation below.

## Geometry performance specification (2026-12-05)

Source: [Forge geometry performance specification at 09818859522960046ffda697988025de738ebfdc](https://github.com/Shwhat/Agents/blob/09818859522960046ffda697988025de738ebfdc/specifications/ManaWorks/FORGE-GEOMETRY-PERFORMANCE-SPEC.md).
Guidance and skills refreshed at `ffdbe2b8b2e718d4edc3f4f98b3d3ed19f8134a1`: autonomous-development, software-audit, release-management, program-about-guide, technical-documentation and program-build-workflow. The assigned specification's blob is unchanged at that revision.
Baseline: TopLabel `fb607137321849af2b989b87ae2f7f0c6a9a24f4`. Work is isolated from the original checkout's uncommitted changes.

| ID | Requirement and acceptance | Dependencies | Status | Implementation and evidence / blocker |
| --- | --- | --- | --- | --- |
| GP-01 | Profile triangle counts, generation stages and expensive operations; establish root causes | None | IN PROGRESS | [Interim measurements](GEOMETRY_PERFORMANCE.md) include stage timings, selected 2D Boolean timings, exact-coordinate duplicate and zero-area scans, and a cross-component volume audit. In the 2 x 2 sample, the separate handle and fused export body intersect by 6.703 cubic mm even when assigned different filament slots. Test-only subtraction retained the combined union and indexed topology in eight cases; slicer, individual-part and manufacturing consequences need investigation. One welded knob has an invalid indexed edge; a topology-checked edge-collapse experiment preserved topology and volume in sampled handle styles. Detailed per-pass and partial coplanar overlap analysis remains. |
| GP-02 | Trace input, rebuilding, rendering, buffers, disposal and background lifecycle | None | IN PROGRESS | `render()` schedules builds; prior whole-document cache invalidated on slot edits; renderer now reuses scene objects for retained mesh identities. Further lifecycle profiling remains. |
| GP-03 | Apply dependency-based updates for materials, camera, text, magnets, dimensions, positions, quantity, export and preferences; preserve real dependencies | GP-01, GP-02 | IN PROGRESS | Drawer appearance and assigned label or divider base, symbol, grid, text or mana slot changes that preserve grouping, unused default text colors and row-based layout metadata reuse assembly geometry; shaping uses specific settings, descriptors and exact input meshes rather than all drawer settings, and tray templates survive handle, display, row, column and pull-out changes. Legacy layout defaults and metadata remain dependencies. Label and divider previews reuse unchanged meshes for base, symbol and grid filament changes, and for text or mana changes that preserve grouping. A bounded part cache avoids meshing matching solid and slab inputs; other byte-identical meshes retain preview buffers. Focused `37-` suites verify reuse and invalidation. Other components still rebuild. |
| GP-04 | Evaluate separate preview and export representations, explicit tessellation error and manufacturing fidelity | GP-01 | IN PROGRESS | Test-only adaptive text subdivision evaluates a 0.01 mm curve bound and a scale-aware bound including initial rounding in four samples. Later offsets, unions, rounding, exports and manufacturing fidelity remain unverified. Preview and export are unchanged. |
| GP-05 | Optimize excessive geometry, primitives, repeated components and Boolean work without arbitrary decimation | GP-01 | IN PROGRESS | Identical labels and unchanged project dividers reuse generation, and bounded text and SVG outline caches avoid repeating work. Supported WebGL devices retain indexed preview buffers with flat shading. Matching tray previews also share buffers, reducing four sampled tray attribute and index buffers from 412,896 to 103,224 bytes, without reducing draw calls or printable triangles. Test-only adaptive text samples reduced triangles, but require further accuracy and manufacturing validation before use. Remaining geometry optimization is unimplemented. |
| GP-06 | Profile main-thread blocking and implement applicable cancellation, batching and on-demand rendering | GP-01, GP-02 | IN PROGRESS | The renderer is event-driven; perforated tray preparation and construction, detailed-tray construction, trimming and shaping run in cancellable workers. For a 4 x 4 sample, the maximum 10 ms timer gap fell from 135 ms before the worker changes to 33 ms after them, with a 2,997 ms total build. These are single samples and not direct input-to-paint measurements; other stages still run on the main thread. |
| GP-07 | Optional diagnostics with counts, times, causes, cache, rendering and available memory estimates | GP-01, GP-02 | IN PROGRESS | Opt-in console snapshots report component counts, cache causes, generation and worker times, selected 2D Boolean durations, lazy Manifold evaluation and mesh extraction time, render submissions, resource counts and labeled memory estimates. Label and assembly preview misses identify changed dependency paths and assets; tray and shaping misses identify changed settings or input categories. Other cache causes remain broad. `37-geometry-diagnostics.mjs` verifies opt-in behavior and core measurements. Direct Clipper calls, 3D Boolean-only duration and actual display FPS are not isolated. |
| GP-08 | Repeatable before/after benchmarks for all eight specified scenarios and interactions | GP-01 | IN PROGRESS | [Partial results](GEOMETRY_PERFORMANCE.md) include cache-cleared generation and interaction samples, plus camera-rotation callbacks on SwiftShader and a hardware-backed RTX 3080. One hardware drawer sample fell below 60 callbacks per second and one text input sample exceeded 100 ms. These are not physical presentation measurements. Experimental holder batching reduced draw calls in one 2 x 2 sample but did not change callback cadence. Actual display presentation, broader hardware, memory and full scenario/interaction coverage remain. |
| GP-09 | Verify performance targets, no unbounded growth, manufacturing validity and project compatibility | GP-03 through GP-08 | NOT STARTED | No verification yet. |
| GP-10 | Automated regressions for dependencies, budgets, resources, export accuracy, compatibility and stale results | GP-03 through GP-06 | IN PROGRESS | Full `npm test` passed 316 tests for version 0.33.21, including selective per-drawer shaping, exact comparisons with the original algorithm, warning ordering and stale-result rejection, shared tray and label placement, lifecycle, fallback and float32 precision checks, per-model ring reuse, bounded part-mesh reuse and byte-identical preview buffers. Tests include exact printable mesh comparisons, warning and failure handling, real color actions, default text slots, group membership and merge changes, mana preview identities and cancellation. Go tests and vet passed. The assembled 0.33.21 standalone HTML built a one-drawer loop-handle model with valid indexed topology and reported worker timing; version 0.33.20 also built a perforated detailed tray. Pixel and picking comparisons cover labels, drawers and textured cards, and fallback selection. Full specified coverage remains incomplete. |
| GP-11 | Record actual architecture, root causes, benchmark methodology, before/after results, limitations and pipeline diagrams; update changelog and guide | GP-01 through GP-10 | IN PROGRESS | Interim report and guide updated; complete results and architecture audit remain. |
| GP-12 | Full audit, tests, commit, push, PR and merge only after required checks and approvals | GP-01 through GP-11 | IN PROGRESS | Partial checkpoint [PR #46](https://github.com/Shwhat/TopLabel/pull/46) was merged by the owner; [PR #47](https://github.com/Shwhat/TopLabel/pull/47) is another partial checkpoint. Full scope and the final audit remain incomplete. |

### Current state / next action

On branch `perf/forge-geometry-continuation` from merged `be10b49`, investigate the measured handle/holder overlap in separate multi-color export solids, and profile remaining main-thread work and real input-to-paint latency. Extend the adaptive text experiment to bound error after quantization, styling and maximum layout scaling, across fonts and exports. Extend the topology-checked edge-collapse experiment to other dimensions, housing and manufacturing exports. Batching independent collapses reduced the sampled loop-handle times to about 100 ms each, still blocking and not suitable for production. Continue selective component invalidation beyond the current caches and expand the opt-in diagnostics. Do not remove faces without proving manifold and manufacturing validity. Complete all still-open specification requirements before considering the work finished. The original checkout is dirty; do not overwrite or incorporate its unrelated changes. The session-local Go toolchain was restored from the existing archive after baseline `npm test -- 00-static` failed because Go was absent from PATH.

The repeated-handle translation probe compares corresponding components in all six styles, including the three recessed parts per drawer. Its nonzero Boolean volume differences do not prove an acceptable geometric error or manufacturing equivalence, so it remains test-only. An initial per-part comparison found that avoiding one unchanged symbol mesh alone did not offset comparison cost. A later bounded cache also retains earlier base and text meshes, making repeated text edits a useful case. Other byte-identical label and divider meshes retain preview buffers after generation.
Label and divider construction now reuses unchanged ring trees during meshing, with per-model weak ownership and coordinate and structural mutation checks. Three sampled text edits produced identical meshes and warnings and avoided two repeated ring constructions apiece; the performance report records the timings and their limitations. Regression tests also compare STL bytes for concurrently built labels and backed dividers.
Label and divider title edits now retain the preview when a set is selected; without one the title remains a dependency for name and short-name text. The investigation records a local before/after profile. Version 0.33.15 passed six static tests and 69 focused cache, worker and diagnostics tests.
The handle-shaping profile isolates worker startup and Manifold call timings. Most of the sampled local shaping time occurred when `getMesh` evaluated the lazy solid tree and extracted its mesh, not in isolated worker initialization. Grouping existing layer unions gave no consistent improvement; replacing a whole foot with one hull added substantial volume and was rejected. Both remain test-only and are documented in the investigation.
Shaping now excludes housing meshes unless framed recessed corners actually need shaping. A magnet-diameter regression checks reuse, changed cavity hosts and fresh-mesh equivalence, as well as invalidation when the housing is shaped. Version 0.33.16 passed six static tests and 70 cache, worker and diagnostics tests. The performance report records the local samples and limitations.
Preview and printable-tray keys now omit magnet dimensions while the magnet count is zero. Validation remains active and enabling magnets or changing active settings invalidates affected geometry. Version 0.33.17 passed six static tests and 72 cache, worker and diagnostics tests. The performance report records the headless before/after measurements.
Version 0.33.18 shares matching tray preview geometry with independent transforms and materials while retaining independent printable arrays. Focused tests cover placement, visibility, disposal, fallback rendering and purchased-knob cuts. Six placement tests and 29 geometry benchmarks also passed on an RTX 3080 through Direct3D 11. The performance report records the measured buffer saving, sampled picking and pixel comparison, reconstruction timings and limitations.
Version 0.33.19 extends preview sharing to repeated label parts from the same template, with independent materials, positions and printable arrays. The four-label sample reduced label preview attribute and index bytes from 729,024 to 182,256; the performance report records pixel, picking and timing samples. Eight repeated-label tests and 30 geometry benchmarks passed with an RTX 3080 through Direct3D 11. Focused tests cover different labels, placement, materials, printable output and shared-buffer disposal.
Version 0.33.20 retains exact per-drawer shaping results from the previous build when housing shaping is unnecessary. Quantity changes submit only unmatched groups, while changed input meshes invalidate their own group. The performance report records single before, after and forced-fresh samples and their limitations. Framed recessed housing shaping retains the whole-set path.
The adaptive text experiment compares sampled final outlines with a finer rounded reference. Two representative samples exceeded 0.01 mm sampled distance despite satisfying the initial curve-and-rounding budget. A rotated, synthetic-bold and italic sample also exposed three invalid base edges with the original flattener; printable export validation rejects it. Investigate both before proposing a production tessellation change.
The rotated-text failure reaches the independently capped slab fallback because the pocket extends into the base's 0.05 mm safety inset. Two test-only repairs were not safe to ship: naive interface differences produced 1,676 invalid edges, and a relaxed inset guard changed measured solid volumes in both directions. Continue with a general boundary-matching repair and accuracy validation.
An experimental Manifold union of independently closed slab meshes had valid indexed topology in five samples, but took up to 1,277.9 ms locally and is not production-ready. Investigate a cancellable worker path only for failed base construction, including exact input and output validation, warnings, export equivalence, slicers and broader shapes.
The experimental worker union produced the same STL bytes as a local ten-slab union, allowed a timer to fire while running and rejected an aborted call. It does not yet integrate with the production cache or export paths.
An isolated Bambu CLI run produced G-code for the experimental rotated-text base STL with a P2S profile. The separate text, color fit and physical print remain unverified, and one reported timing field is anomalous.
A test-only standard 3MF containing the experimental base and text sliced to G-code but Bambu reported only one filament despite two supplied profiles. Multi-color assignment and fit remain unverified.
A separate test-only Bambu project using substituted control settings sliced both parts with the intended two filament assignments and no reported mesh repairs. It does not validate the unmodified export or physical fit. A Boolean probe found 0.0526336 cubic mm of base/text overlap after independent ring cleanup even though the source slab outlines do not intersect. Disabling cleanup reduced that overlap in the sample but is not validated for other geometry. The slab-union proposal must preserve shared boundaries as well as topology.
Temporarily disabling `CleanPolygons` globally caused the existing two-tone inlay export regression to fail on invalid base topology. The unmodified implementation passed after restoration. Do not remove cleanup globally as a shortcut to boundary preservation.
The existing 4 x 4 worker responsiveness test measured main-thread detailed-tray perforation preparation at 11.8 ms before it was moved into the cancellable worker. A dense valid square pattern took 92.0, 72.5 and 69.8 ms in three direct samples; after the move a zero-delay timer fired after 7.1 ms during a dense detailed build and 5.2 ms during a simple-tray build. Worst-case latency and physical presentation remain unmeasured. The worker uses the same polygon helpers and reports their diagnostic timings; server and standalone assembly both supply the Clipper source.

The pinned source is [Shwhat/Agents at 23fa66b20d3cc20b1913d4e87d0d120148db4017](https://github.com/Shwhat/Agents/tree/23fa66b20d3cc20b1913d4e87d0d120148db4017). This implementation follows `REBRAND-SPEC.md`, `BRAND.md`, `PLATFORM-DIRECTION.md`, the rebrand prompt, and the ManaWorks branding, 3D-printable SVG, and engineering drawings skills at that revision. The baseline is TopLabel main at `967699e`, which includes the custom drawing package changes.

| ID | Scope and acceptance | Status | Implementation and evidence |
| --- | --- | --- | --- |
| MW-01 | Source provenance and canonical assets | VERIFIED | The canonical icon, banner, tokens, black Arcane Core and black ring are vendored. `python tools/brand.py` builds the app config and manifest from the tokens. Git blob IDs match the upstream tokens, icon, banner and both symbols. The browser regression test compares the bundled SVGs and icon with the source files. PNGs are derivatives of the canonical icon and banner. |
| MW-02 | Workspace chrome, navigation, About, authentication, icons, favicon, browser title, install manifest, themes, and messages | VERIFIED | Checked workspace in light and dark themes, narrow sign-in in both themes, manifest name and icon sizes, About and Help labels, and mobile Pages preview in Chromium. The auth form is shared by sign-in and account creation. The workspace uses a static shell while loading. |
| MW-03 | Both first-party symbols available alongside existing sources, with stable IDs and project persistence | VERIFIED | Layout > Symbol > Source includes `brand-arcane-core` and `brand-arcane-core-ring`. They are bundled separately from uploads and cached libraries. The Chromium suite selects both, undoes changes, reloads autosave, saves and reopens project JSON, duplicates a labeled design and completes a library refresh. Position, rotation, scale, style and filament controls use the same layout item path as existing symbols. |
| MW-04 | Correct vector geometry, raised, inlaid and engraved output, engineering sheets and export identity | VERIFIED | Checked one filled region and three transparent cutouts for the core, two regions and four cutouts for the ring, and closed, consistently wound meshes at 72% scale, rotated 23 degrees and offset 2 mm. The focused tests check STL, standard 3MF, AMF, SVG and DXF generation, OBJ geometry, inlaid divider front and back meshes, and Forge branding on PDF, SVG, DXF and PNG engineering sheets. A local drawing preview shows the ring and original title with the Forge footer. Physical printing and slicer-specific import were not performed. |
| MW-05 | In-place compatibility, existing data, stable provider IDs and independent deployment | VERIFIED | Started baseline, Forge and baseline again against the same directory. The same account session, saved label with custom legacy product text and cached Scryfall set were readable on each build with byte-equivalent JSON data. The rebrand adds static resources and a new symbol source, with no data migration or Vault integration. A baseline binary predates the two new symbol sources. |
| MW-06 | Accurate README, user docs, Pages source, release notes, screenshot inventory and Wiki audit | VERIFIED | Updated the bundled guide, README, developer handoff, unreleased 0.33.0 notes, production Pages source and social image. The screenshot checklist registers workspace, sign-in, and drawing captures. The base branch no longer contains public application screenshots. Captures with fixture data were reviewed locally. Wiki is enabled in GitHub settings but its Git repository is uninitialized or inaccessible from the authenticated checkout. The checked-in guide is the maintained user documentation. |
| MW-07 | Review and publication gate | BLOCKED | GitHub Pages publishes `main:/docs`, and `.github/workflows/docker.yml` publishes container images on pushes to main. Merging would trigger those public outputs. Pending separate rollout authorization and resolution of the documented naming concern. |
| MW-08 | Final audit, regression tests and repository integration | TESTING | Go vet and tests, Go builds for Windows and Linux amd64/arm64, local Docker build and container health check, standalone HTML assembly, npm audit, screenshot checklist check and the focused Forge suite passed. The standalone HTML build also loaded both symbols at a 390 px viewport while offline. The first full browser run passed 204 of 205 tests. The color-preset test passed on both baseline and Forge in isolation, and now clicks the slot name before editing so deferred dialog focus cannot redirect the input. The full local rerun passed all 205 cases. Hosted validation exposed a separate timing race in two drawer tests, which now wait for the asynchronous server save before reopening the project. GitHub checks are tracked in [PR #39](https://github.com/Shwhat/TopLabel/pull/39). |

## Legacy compatibility identifiers

- Repository and Pages URLs retain `Shwhat/TopLabel` and `/TopLabel/`. The installed container image and tags, Compose project and service setup, container name and command, ports, volumes and mounts, Go module and npm package name, and `TOPLABEL_*` environment variables retain their current identities.
- Account and session storage, `toplabel_session`, `X-TopLabel`, `toplabel:` browser storage, API paths and existing file and provider identifiers are unchanged. Project JSON still uses `TopLabel project` and `TopLabel settings` format markers, and the project download extension remains `.toplabel.json`.
- Historical engineering and bug records retain references to the earlier product name. Saved text, artwork and titles remain user content.

## Review evidence

Local screenshots are under `build/` with names beginning `forge-`. They cover desktop light and dark, narrow sign-in light and dark, a generated drawing, and the mobile Pages preview. The upgrade and rollback smoke check used a locally built pre-rebrand binary and the checked-in library fixture.

## Current state and next action

Confirm the browser regression on the final pull request head. Keep the review branch separate from `main` until the rollout gate clears.
