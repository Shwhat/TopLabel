export const tests = {
  'unchanged tray settings reuse a template without sharing placed meshes': async t => {
    await t.open();
    const result = await t.eval(async () => {
      const doc = drawerDefaults(), d = doc.drawers;
      Object.assign(d, { columns: 2, rows: 1, labelMode: 'none', handle: 'none' });
      syncDrawerDepth(d);
      const detailed = drawerDetailedTray, worker = drawerGeometryWorker;
      let builds = 0, trims = 0;
      drawerDetailedTray = (...args) => { builds++; return detailed(...args); };
      drawerGeometryWorker = async (...args) => { if (args[2].mesh) trims++; return worker(...args); };
      const trays = model => model.meshes.filter(m => m.role === 'tray');
      const same = (left, right) => left.length === right.length && left.every((mesh, i) =>
        mesh.pos.length === right[i].pos.length && mesh.idx.length === right[i].idx.length &&
        mesh.pos.every((value, j) => value === right[i].pos[j]) &&
        mesh.idx.every((value, j) => value === right[i].idx[j]));
      try {
        const first = await buildDrawerSystem(doc);
        const expected = structuredClone(trays(first));
        trays(first)[0].pos[0] += 1;
        const second = await buildDrawerSystem(doc);
        const reused = [builds, trims];
        d.showMagnets = !d.showMagnets;
        const fresh = await buildDrawerSystem(doc);
        const invalidated = [builds, trims];
        d.width += 1;
        await buildDrawerSystem(doc);
        return { reused, invalidated, changedDimensions: [builds, trims],
          equal: same(expected, trays(second)) && same(trays(second), trays(fresh)),
          warnings: JSON.stringify(second.warnings) === JSON.stringify(fresh.warnings),
          independent: trays(second).every((mesh, i) => mesh.pos !== trays(first)[i].pos && mesh.idx !== trays(first)[i].idx) };
      } finally {
        drawerDetailedTray = detailed;
        drawerGeometryWorker = worker;
      }
    });
    t.eq(result.reused, [1, 1], 'unchanged settings skip tray generation and trimming');
    t.eq(result.invalidated, [2, 2], 'changed settings invalidate the template');
    t.eq(result.changedDimensions, [3, 3], 'changed dimensions invalidate the template');
    t.ok(result.equal && result.warnings && result.independent, 'reused trays match fresh, independent geometry');
  },
  'repeated drawer labels reuse generation without changing printable meshes': async t => {
    await t.open();
    const result = await t.eval(async () => {
      const doc = drawerDefaults(), d = doc.drawers;
      Object.assign(d, { columns: 2, rows: 2, slotCount: 0, autoEdges: false, insideRadius: 0,
        outsideRadius: 0, frontEdge: 'square', frontCornerRadius: 0, handle: 'none', antiTipGuides: false });
      d.perforation.floor = 'solid';
      d.perforation.sides = 'solid';
      const label = newLabel();
      label.arr.rows = [row({ t: 'text', lines: [{ src: 'custom', text: 'Example' }], slot: 2 })];
      d.labels = Array.from({ length: 4 }, () => ({ label: clone(label) }));
      d.labels[3].label.arr.rows[0].items[0].lines[0].text = 'Different';
      syncDrawerDepth(d);
      const original = buildLabel;
      let builds = 0;
      buildLabel = async (...args) => { builds++; return original(...args); };
      try {
        const cached = await buildDrawerSystem(doc);
        const cachedBuilds = builds;
        builds = 0;
        const distinct = clone(doc);
        distinct.drawers.labels.forEach((entry, i) => { entry.label.name = 'distinct-' + i; });
        const uncached = await buildDrawerSystem(distinct);
        const cachedLabels = cached.meshes.filter(m => m.role === 'label');
        const otherLabels = uncached.meshes.filter(m => m.role === 'label');
        const equal = cachedLabels.length === otherLabels.length && cachedLabels.every((mesh, i) => {
          const other = otherLabels[i];
          return mesh.key === other.key && mesh.slot === other.slot &&
            mesh.pos.length === other.pos.length && mesh.idx.length === other.idx.length &&
            mesh.pos.every((value, j) => value === other.pos[j]) &&
            mesh.idx.every((value, j) => value === other.idx[j]);
        });
        return { cachedBuilds, uncachedBuilds: builds, equal,
          closed: cachedLabels.every(m => !meshTopology(m).invalid && !meshTopology(m).winding),
          independent: cachedLabels.every((m, i) => cachedLabels.every((other, j) => i === j || m.pos !== other.pos)) };
      } finally {
        buildLabel = original;
      }
    });
    t.eq([result.cachedBuilds, result.uncachedBuilds], [2, 4], 'only identical documents share generation');
    t.ok(result.equal, 'cached and independently built printable meshes match exactly');
    t.ok(result.closed, 'printable label meshes remain closed and consistently wound');
    t.ok(result.independent, 'placed meshes have independent position arrays');
  },
  'an asset failure does not cache an incomplete label for later drawers': async t => {
    await t.open();
    const builds = await t.eval(async () => {
      const doc = drawerDefaults(), d = doc.drawers;
      Object.assign(d, { columns: 2, rows: 1, slotCount: 0, autoEdges: false, insideRadius: 0,
        outsideRadius: 0, frontEdge: 'square', frontCornerRadius: 0, handle: 'none', antiTipGuides: false });
      d.perforation.floor = 'solid';
      d.perforation.sides = 'solid';
      const label = newLabel();
      label.arr.rows = [];
      d.labels = [{ label: clone(label) }, { label: clone(label) }];
      syncDrawerDepth(d);
      const original = buildLabel;
      let count = 0;
      buildLabel = async (...args) => {
        count++;
        const model = await original(...args);
        if (count === 1) assetLoadFailures++;
        return model;
      };
      try {
        await buildDrawerSystem(doc);
        return count;
      } finally {
        buildLabel = original;
      }
    });
    t.eq(builds, 2, 'a label is retried after an asset load failure');
  }
};
