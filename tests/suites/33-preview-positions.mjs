const field = (key) => `#preview-positions input[type=number][data-preview-field="${key}"]`;
async function position(t, key, value) {
  await t.page.fill(field(key), String(value));
  await t.page.locator(field(key)).dispatchEvent("change");
  await t.eval(() => new Promise(requestAnimationFrame));
}
async function openPositions(t) {
  await t.page.locator("details.visibility-group > summary").click();
  await t.page.waitForSelector("#preview-positions");
}
export const tests = {
  "drawer opening has percent and mm units and updates without rebuilding geometry": async (t) => {
    await t.open();
    await t.act("newProject");
    await openPositions(t);
    const before = await t.eval(() => {
      window.previewGeometry = V3.group.children[0].geometry;
      return {
        seq: BUILD_SEQ,
        designs: JSON.stringify([L, projectDesign("drawers"), projectDesign("divider")]),
        camera: V3.camera.position.toArray(),
        source: crc32(stlBinary(VIEW_MODEL.meshes))
      };
    });
    await position(t, "opening", 25);
    const state = await t.eval(() => {
      const d = VIEW_DOC.drawers, m = VIEW_MESHES.find((mesh) => mesh.key === "drawer-1");
      return {
        offset: m.previewOffset[1],
        expected: d.pullOut - previewMeasurements(VIEW_MODEL, d, 0).length / 4,
        seq: BUILD_SEQ,
        designs: JSON.stringify([L, projectDesign("drawers"), projectDesign("divider")]),
        camera: V3.camera.position.toArray(),
        source: crc32(stlBinary(VIEW_MODEL.meshes)),
        sameGeometry: previewGeometry === V3.group.children[0].geometry
      };
    });
    t.near(state.offset, state.expected, 1e-4);
    t.eq(state.seq, before.seq);
    t.eq(state.designs, before.designs);
    t.eq(state.camera, before.camera);
    t.eq(state.source, before.source);
    t.ok(state.sameGeometry);
    await t.page.selectOption('[data-preview-unit="opening"]', "mm");
    await t.eval(() => new Promise(requestAnimationFrame));
    t.near(await t.eval(() => VIEW_MESHES.find((mesh) => mesh.key === "drawer-1").previewOffset[1]), state.offset, 1e-4, "unit switch preserves opening");
    await position(t, "opening", 100);
    t.near(await t.eval(() => VIEW_MESHES.find((mesh) => mesh.key === "drawer-1").previewOffset[1]), -92, 1e-3);
    await t.page.selectOption('[data-preview-unit="opening"]', 'percent');
    await t.eval(() => new Promise(requestAnimationFrame));
    t.near(await t.eval(() => VIEW_MESHES.find(mesh => mesh.key === 'drawer-1').previewOffset[1]), -92, .001, 'switching back to percent preserves opening');
    await t.page.click("[data-preview-reset]");
    await t.eval(() => new Promise(requestAnimationFrame));
    t.eq(await t.page.inputValue(field("opening")), "50");
  },
  "each drawer retains its own preview position and units when depth changes": async (t) => {
    await t.open();
    await t.act("newDrawers");
    await t.prop("drawers.rows", 2);
    await openPositions(t);
    await t.page.selectOption("[data-preview-drawer]", "1-1");
    await t.page.selectOption('[data-preview-unit="opening"]', "mm");
    await position(t, "opening", 50);
    await t.page.selectOption("[data-preview-drawer]", "1-2");
    await position(t, "opening", 25);
    await t.prop("drawers.housingDepth", 300);
    t.near(await t.eval(() => previewPlacement(MODEL, L.drawers, 0, PROJECT.preview).opening), 50, 1e-4);
    t.near(await t.eval(() => {
      const p = previewPlacement(MODEL, L.drawers, 1, PROJECT.preview);
      return p.opening - p.lengths.opening / 4;
    }), 0, 1e-4);
    t.eq(await t.eval(() => previewPlacement(MODEL, L.drawers, 2, PROJECT.preview).opening), 0);
    await t.page.selectOption("[data-preview-drawer]", "1-1");
    t.eq(await t.page.inputValue(field("opening")), "50");
    await position(t, "opening", -10);
    t.eq(await t.page.inputValue(field("opening")), "0");
  },
  "divider and card depth and lift move with the selected drawer": async (t) => {
    await t.open();
    await t.act("newProject");
    await openPositions(t);
    const source = await t.eval(() => {
      const divider = meshBounds(VIEW_MODEL.meshes.filter((mesh) => mesh.role === "divider"));
      const card = meshBounds(VIEW_MODEL.previewMeshes.filter((mesh) => mesh.role === "card-preview"));
      return { divider, card };
    });
    await position(t, "opening", 0);
    await t.page.selectOption("[data-preview-slot]", "20");
    await position(t, "dividerLift", 50);
    await position(t, "cardDepth", 20);
    await position(t, "cardLift", 100);
    const result = await t.eval(() => {
      const d = VIEW_DOC.drawers, dims = drawerDimensions(d), inside = d.frontThickness - d.pullOut - dims.frontShift + d.wall + d.pullOut;
      return {
        divider: meshBounds(VIEW_MESHES.filter((mesh) => mesh.role === "divider")),
        card: meshBounds(VIEW_MESHES.filter((mesh) => mesh.role === "card-preview")),
        inside,
        depth: d.depth,
        slots: drawerSlotPositions(d)
      };
    });
    t.near((result.divider.y0 + result.divider.y1) / 2, result.inside + result.slots[20], 1e-3);
    t.near(result.divider.z0, source.divider.z0 + (source.divider.z1 - source.divider.z0) / 2, 1e-3);
    t.near((result.card.y0 + result.card.y1) / 2, result.inside + result.depth * 0.2, 1e-3);
    t.near(result.card.z0, source.card.z1, 1e-3);
    await t.page.selectOption("[data-preview-slot]", "1");
    await position(t, "opening", 50);
    const shifted = await t.eval(() => ({
      divider: meshBounds(VIEW_MESHES.filter((mesh) => mesh.role === "divider")),
      card: meshBounds(VIEW_MESHES.filter((mesh) => mesh.role === "card-preview")),
      travel: previewMeasurements(VIEW_MODEL, VIEW_DOC.drawers, 0).length / 2
    }));
    t.near((shifted.divider.y0 + shifted.divider.y1) / 2, result.inside + result.slots[1] - shifted.travel, 1e-3);
    t.near(shifted.card.y0, result.card.y0 - shifted.travel, 1e-3);
    const migrated = await t.eval(() => {
      const snapshot = projectAutosave();
      snapshot.preview.drawers["1-1"].dividerDepth = { unit: "percent", value: 75 };
      initProject(snapshot);
      return PROJECT.preview.drawers["1-1"].dividerDepth;
    });
    t.eq(migrated, { unit: "slot", value: 20 });
  },
  "preview positions save with the project and printable export stays identical": async (t) => {
    await t.open();
    await t.act("newDrawers");
    await openPositions(t);
    const before = await t.download(() => t.eval(() => exportDrawers("stl", "drawer-1")));
    await t.page.selectOption("[data-preview-drawer]", "1-1");
    await position(t, "opening", 90);
    await position(t, "cardLift", 80);
    const after = await t.download(() => t.eval(() => exportDrawers("stl", "drawer-1")));
    t.ok(before.bytes.equals(after.bytes), "STL export is unchanged by preview positions");
    await t.menu("file", "saveProject");
    await t.page.selectOption("#dlg [name=location]", "server");
    await t.confirm();
    await t.page.waitForFunction(() => SAVED.labels.some((item) => item.label.kind === "project"));
    await t.eval(() => {
      const item = SAVED.labels.find((item2) => item2.label.kind === "project");
      openProject(item.label, item.id);
    });
    await t.built();
    t.eq(await t.page.inputValue(field("opening")), "90");
    t.eq(await t.page.inputValue(field("cardLift")), "80");
    const legacy = await t.eval(() => {
      const snapshot = projectAutosave();
      delete snapshot.preview;
      initProject(snapshot);
      return PROJECT.preview;
    });
    t.eq(legacy, { selected: "", drawers: {} });
  }
};
