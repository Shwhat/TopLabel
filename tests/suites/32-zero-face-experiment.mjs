export const tests = process.env.FORGE_MESH_EXPERIMENT ? {
  'evaluate exact-coordinate cleanup across drawer handle styles': async t => {
    await t.open();
    const results = await t.eval(async () => {
      const engine = await drawerManifold(), results = [];
      const cleanup = mesh => {
        const positions = new Map(), remap = [];
        for (let i = 0; i < mesh.pos.length; i += 3) {
          const key = `${mesh.pos[i]},${mesh.pos[i + 1]},${mesh.pos[i + 2]}`;
          if (!positions.has(key)) positions.set(key, i / 3);
          remap.push(positions.get(key));
        }
        const faces = [], links = new Map();
        let removed = 0;
        for (let i = 0; i < mesh.idx.length; i += 3) {
          const a = remap[mesh.idx[i]], b = remap[mesh.idx[i + 1]], c = remap[mesh.idx[i + 2]], p = mesh.pos;
          const u = [p[3*b]-p[3*a], p[3*b+1]-p[3*a+1], p[3*b+2]-p[3*a+2]];
          const v = [p[3*c]-p[3*a], p[3*c+1]-p[3*a+1], p[3*c+2]-p[3*a+2]];
          if (u[1]*v[2]-u[2]*v[1] === 0 && u[2]*v[0]-u[0]*v[2] === 0 && u[0]*v[1]-u[1]*v[0] === 0) { removed++; continue; }
          faces.push(a, b, c);
          for (const [vertex, x, y] of [[a,b,c], [b,c,a], [c,a,b]]) {
            if (!links.has(vertex)) links.set(vertex, []);
            links.get(vertex).push([x, y]);
          }
        }
        let badLinks = 0;
        for (const edges of links.values()) {
          const neighbors = new Map();
          for (const [a, b] of edges) {
            if (!neighbors.has(a)) neighbors.set(a, []);
            if (!neighbors.has(b)) neighbors.set(b, []);
            neighbors.get(a).push(b); neighbors.get(b).push(a);
          }
          const seen = new Set(), stack = [neighbors.keys().next().value];
          while (stack.length) {
            const v = stack.pop();
            if (seen.has(v)) continue;
            seen.add(v); stack.push(...neighbors.get(v));
          }
          if (seen.size !== neighbors.size || [...neighbors.values()].some(n => n.length !== 2)) badLinks++;
        }
        return { ...mesh, idx: new Uint32Array(faces), removed, badLinks };
      };
      for (const style of ['loop', 'square', 'angled', 'bar', 'knob', 'recessed']) {
        const doc = drawerDefaults(), d = doc.drawers;
        Object.assign(d, { columns:1, rows:1, handle:style, labelMode:'none', pullOut:0 });
        applyDrawerAutoEdges(d); syncDrawerDepth(d);
        const model = await buildDrawerSystem(doc);
        const groups = await Promise.all(drawerExportGroups(model).map(drawerFuseGroup));
        for (const mesh of groups.flatMap(group => group.meshes.map(drawerPrintMesh))) {
          const candidate = cleanup(mesh), topology = meshTopology(candidate);
          const entry = { style, name:mesh.name, triangles:mesh.idx.length/3, removed:candidate.removed,
            topology, badLinks:candidate.badLinks };
          if (!topology.invalid && !topology.winding && !candidate.badLinks) {
            const original = drawerMeshToSolid(engine, mesh), cleaned = drawerMeshToSolid(engine, candidate);
            let missing, added;
            try {
              entry.status = [original.status(), cleaned.status()];
              entry.volume = [original.volume(), cleaned.volume()];
              if (entry.status.every(status => status === 'NoError')) {
                missing = original.subtract(cleaned); added = cleaned.subtract(original);
                entry.differenceStatus = [missing.status(), added.status()];
                entry.differenceVolume = [missing.volume(), added.volume()];
              }
            } finally {
              if (missing) missing.delete();
              if (added) added.delete();
              cleaned.delete(); original.delete();
            }
          }
          results.push(entry);
        }
      }
      return results;
    });
    t.eq([...new Set(results.map(r => r.style))], ['loop', 'square', 'angled', 'bar', 'knob', 'recessed']);
    t.ok(results.some(r => r.removed > 0), 'the samples include exact zero-area faces');
    for (const result of results.filter(r => !r.topology.invalid && !r.topology.winding && !r.badLinks)) {
      t.eq(result.status, ['NoError', 'NoError'], result.name + ': solid conversion succeeds');
      t.eq(result.differenceStatus, ['NoError', 'NoError'], result.name + ': solid comparison succeeds');
      t.near(result.volume[0], result.volume[1], 1e-8, result.name + ': volume is unchanged');
      t.ok(result.differenceVolume.every(v => Math.abs(v) < 1e-8), result.name + ': no measurable solid difference');
    }
    console.log('        ZERO_FACE_EXPERIMENT ' + JSON.stringify(results));
  },
} : {};
