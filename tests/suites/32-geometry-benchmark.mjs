export const tests = {
  'geometry benchmark reports primitive, label and drawer costs': async t => {
    await t.open();
    const result = await t.eval(async () => {
      const report = {};
      const summarize = (meshes, ms) => ({
        ms: Math.round(ms * 10) / 10,
        triangles: meshes.reduce((n, m) => n + m.idx.length / 3, 0),
        vertices: meshes.reduce((n, m) => n + m.pos.length / 3, 0),
        components: meshes.map(m => ({ key: m.key, triangles: m.idx.length / 3, vertices: m.pos.length / 3 }))
      });
      let start = performance.now();
      const box = drawerBox('box', 'Box', 1, 0, 0, 0, 10, 20, 30);
      report.box = summarize([box], performance.now() - start);
      const label = newLabel();
      label.arr.rows = [];
      start = performance.now();
      report.blankLabel = summarize(partMeshes(await buildLabel(label)), performance.now() - start);
      const text = newLabel();
      text.arr.rows = [row({ t: 'text', lines: [{ src: 'custom', text: 'Example label' }], slot: 2 })];
      start = performance.now();
      report.textLabel = summarize(partMeshes(await buildLabel(text)), performance.now() - start);
      const symbol = newLabel();
      symbol.arr.rows = [row(symItem())];
      symbol.symbol.src = 'brand-arcane-core';
      start = performance.now();
      report.svgLabel = summarize(partMeshes(await buildLabel(symbol)), performance.now() - start);
      for (const [name, columns, rows, magnets] of [['drawer', 1, 1, 0], ['magnets', 1, 1, 2], ['multiDrawer', 2, 2, 0]]) {
        const doc = drawerDefaults();
        Object.assign(doc.drawers, { columns, rows, magnetCount: magnets });
        syncDrawerDepth(doc.drawers);
        start = performance.now();
        const model = await buildDrawerSystem(doc);
        report[name] = summarize(model.meshes, performance.now() - start);
        report[name].preview = summarize(model.previewMeshes, 0);
      }
      const repeated = drawerDefaults();
      Object.assign(repeated.drawers, { columns: 2, rows: 2, labels: Array.from({ length: 4 }, () => ({ label: clone(text) })) });
      syncDrawerDepth(repeated.drawers);
      let labelBuilds = 0;
      const originalBuildLabel = buildLabel;
      buildLabel = async (...args) => { labelBuilds++; return originalBuildLabel(...args); };
      try {
        start = performance.now();
        const model = await buildDrawerSystem(repeated);
        report.repeatedLabels = summarize(model.meshes, performance.now() - start);
        report.repeatedLabels.labelBuilds = labelBuilds;
      } finally {
        buildLabel = originalBuildLabel;
      }
      return report;
    });
    t.eq(result.box.triangles, 12, 'rectangular solid triangle count');
    console.log('        GEOMETRY_BENCHMARK ' + JSON.stringify(result));
  },
  'drawer appearance update reports rebuild cost': async t => {
    await t.open();
    await t.act('newDrawers');
    await t.eval(() => {
      const original = buildDrawerSystem;
      window.benchmarkBuilds = 0;
      buildDrawerSystem = async (...args) => { window.benchmarkBuilds++; return original(...args); };
      window.benchmarkBefore = { model: MODEL, meshes: MODEL.meshes.slice() };
    });
    const start = Date.now();
    await t.prop('drawers.handleSlot', 2);
    const elapsed = Date.now() - start;
    const result = await t.eval(() => ({
      builds: window.benchmarkBuilds,
      sameModel: window.benchmarkBefore.model === MODEL,
      sameMeshes: MODEL.meshes.filter((mesh, i) => mesh === window.benchmarkBefore.meshes[i]).length,
      count: MODEL.meshes.length
    }));
    console.log('        APPEARANCE_BENCHMARK ' + JSON.stringify({ elapsed, ...result }));
  }
};
