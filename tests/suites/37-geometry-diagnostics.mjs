export const tests = {
  'diagnostics are opt-in and report geometry, cache and renderer activity': async t => {
    await t.open();
    t.eq(await t.eval(() => typeof window.forgeGeometryDiagnostics), 'undefined', 'diagnostics are disabled by default');
    await t.open('?geometryDiagnostics=1');
    await t.eval(() => { window.forgeGeometryDiagnostics.reset(); render(); });
    await t.built();
    const reused = await t.eval(() => {
      paint3D();
      const report = window.forgeGeometryDiagnostics.snapshot();
      return { report, actual: meshStats(MESHES) };
    });
    t.eq([reused.report.printable.triangles, reused.report.printable.vertices],
      [reused.actual.tris, reused.actual.verts], 'reported printable totals match the model');
    t.ok(reused.report.printable.components.length > 0 && reused.report.printable.uniqueBufferBytes > 0, 'component counts and buffer bytes are reported');
    t.ok(reused.report.caches.labelPreview.hits > 0, 'unchanged preview cache hits are counted');
    t.ok(reused.report.renderer.geometries > 0 && reused.report.render.lastCpuMs >= 0, 'renderer activity is reported');
    t.eq(reused.report.memory.gpuBytes, null, 'unavailable GPU memory is explicit');
    const width = await t.eval(() => Number(L.size.w));
    await t.prop('size.w', width + 1);
    const changed = await t.eval(() => window.forgeGeometryDiagnostics.snapshot());
    t.ok(changed.caches.labelPreview.misses > 0, 'geometry changes report a cache miss');
    t.ok(changed.timings.labelGenerationAndMeshing.count > 0 && changed.timings.labelGenerationAndMeshing.lastMs >= 0,
      'label generation and meshing are timed');
    const booleans = await t.eval(() => {
      window.forgeGeometryDiagnostics.reset();
      const a = gRect(20, 20), b = gRect(10, 10);
      gUnion(a); gDiff(a, b); gInter(a, b);
      return window.forgeGeometryDiagnostics.snapshot().timings;
    });
    for (const operation of ['polygonUnion', 'polygonDifference', 'polygonIntersection'])
      t.ok(booleans[operation].count === 1 && booleans[operation].lastMs >= 0, `${operation} is measured independently`);
    await t.act('newDrawers');
    const drawer = await t.eval(() => window.forgeGeometryDiagnostics.snapshot());
    t.ok(drawer.timings.trayConstructionWorker.count > 0 && drawer.timings.shapeWorker.count > 0, 'worker stages are timed');
    t.ok(drawer.caches.tray.misses > 0 && drawer.caches.drawerPreview.misses > 0, 'drawer cache misses are counted');
  }
};
