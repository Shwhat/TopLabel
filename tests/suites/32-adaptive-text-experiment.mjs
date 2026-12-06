export const tests = {
  'adaptive text subdivision reports bounded curve error and mesh differences': async t => {
    await t.open();
    const results = await t.eval(async () => {
      const original = flattenCommands;
      let tolerance = 0.01;
      const midpoint = (a, b) => [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2];
      const distance = (p, a, b) => {
        const dx = b[0] - a[0], dy = b[1] - a[1], length = dx * dx + dy * dy;
        const t = length ? Math.max(0, Math.min(1, ((p[0] - a[0]) * dx + (p[1] - a[1]) * dy) / length)) : 0;
        return Math.hypot(p[0] - a[0] - t * dx, p[1] - a[1] - t * dy);
      };
      const sampledBoundaryDistance = (paths, reference) => {
        const segments = reference.flatMap(path => path.map((p, i) => {
          const next = path[(i + 1) % path.length];
          return [[p.X / GU, p.Y / GU], [next.X / GU, next.Y / GU]];
        }));
        let maximum = 0;
        for (const path of paths) for (let i = 0; i < path.length; i += 4) {
          const p = path[i], q = path[(i + 1) % path.length];
          for (const point of [[p.X / GU, p.Y / GU], [(p.X + q.X) / (2 * GU), (p.Y + q.Y) / (2 * GU)]]) {
            let nearest = Infinity;
            for (const [a, b] of segments) nearest = Math.min(nearest, distance(point, a, b));
            maximum = Math.max(maximum, nearest);
          }
        }
        return maximum;
      };
      let maxBound = 0;
      const adaptive = (commands, scale) => {
        const rings = [];
        let current = null, point = [0, 0];
        const push = p => current.push({ X: Math.round(p[0] * scale), Y: Math.round(-p[1] * scale) });
        const curve = (points, depth) => {
          const end = points[points.length - 1];
          const bound = Math.max(...points.slice(1, -1).map(p => distance(p, points[0], end)));
          if (bound <= tolerance) { maxBound = Math.max(maxBound, bound); push(end); return; }
          if (depth >= 20) throw new Error('Adaptive curve subdivision exceeded its depth limit.');
          const levels = [points];
          while (levels[levels.length - 1].length > 1) {
            const last = levels[levels.length - 1];
            levels.push(last.slice(1).map((p, i) => midpoint(last[i], p)));
          }
          curve(levels.map(level => level[0]), depth + 1);
          curve(levels.map(level => level[level.length - 1]).reverse(), depth + 1);
        };
        for (const command of commands) {
          if (command.type === 'M') {
            if (current && current.length > 2) rings.push(current);
            current = []; point = [command.x, command.y]; push(point);
          } else if (command.type === 'L') {
            point = [command.x, command.y]; push(point);
          } else if (command.type === 'Q' || command.type === 'C') {
            const end = [command.x, command.y], controls = [[command.x1, command.y1]];
            if (command.type === 'C') controls.push([command.x2, command.y2]);
            curve([point, ...controls, end], 0);
            point = end;
          } else if (command.type === 'Z') {
            if (current && current.length > 2) rings.push(current);
            current = null;
          }
        }
        if (current && current.length > 2) rings.push(current);
        return rings;
      };
      const results = [];
      try {
        const samples = [
          { font: 'comic-neue', size: 7, scale: 100, italic: false },
          { font: 'comic-neue', size: 20, scale: 100, italic: false },
          { font: 'patrick-hand', size: 7, scale: 250, italic: true },
          { font: 'cinzel-decorative', size: 0.5, scale: 1000, italic: false },
          { font: 'patrick-hand', size: 7, scale: 250, italic: true, bold: true, rotation: 23 }
        ];
        for (const { font, size, scale, italic, bold = false, rotation = 0 } of samples) {
          if (!LIB.fonts.some(item => item.id === font)) throw new Error(`Missing experimental font ${font}.`);
          const label = newLabel();
          Object.assign(label.size, { w: 200, h: 60 });
          Object.assign(label.text, { font, size, italic, bold });
          label.arr.rows = [row({ t: 'text', lines: [{ src: 'custom', text: 'Example label 2026' }], slot: 2, scale, rot:rotation })];
          flattenCommands = original;
          const baseline = await buildLabel(label), baselineMeshes = partMeshes(baseline);
          flattenCommands = adaptive;
          tolerance = 0.01;
          maxBound = 0;
          const candidate = await buildLabel(label), candidateMeshes = partMeshes(candidate);
          const baselinePaths = baseline.parts.find(part => part.key === 'text').paths;
          const candidatePaths = candidate.parts.find(part => part.key === 'text').paths;
          const fixedBound = maxBound;
          const scaleFactor = scale / 100 * (italic ? 1.105 : 1);
          tolerance = 0.01 / scaleFactor - Math.SQRT2 / (2 * GU);
          if (tolerance <= 0) throw new Error('Polygon resolution cannot support the requested scaled bound.');
          maxBound = 0;
          textBlockCache.clear();
          const scaled = await buildLabel(label), scaledMeshes = partMeshes(scaled);
          const scaledPaths = scaled.parts.find(part => part.key === 'text').paths;
          const scaledBound = maxBound;
          tolerance = 0.0001 / scaleFactor;
          textBlockCache.clear();
          const reference = await buildLabel(label);
          const referencePaths = reference.parts.find(part => part.key === 'text').paths;
          const exportError = (() => {
            try { validatePrintableMeshes(baselineMeshes); return ''; }
            catch (error) { return error.message; }
          })();
          results.push({ font, fontKey:fontKey(fontInfo(font), bold, italic), size, scale, italic, bold, rotation, maxBound:scaledBound,
            baselineTriangles: meshStats(baselineMeshes).tris, candidateTriangles: meshStats(candidateMeshes).tris,
            differenceArea: gTotalArea(gDiff(baselinePaths, candidatePaths)) + gTotalArea(gDiff(candidatePaths, baselinePaths)),
            baselineTopology: baselineMeshes.map(mesh => ({ key: mesh.key, ...meshTopology(mesh) })),
            topology: candidateMeshes.map(mesh => ({ key: mesh.key, ...meshTopology(mesh) })),
            fixedBound, scaledTolerance: 0.01 / scaleFactor - Math.SQRT2 / (2 * GU),
            initialQuantizationBound: (scaledBound + Math.SQRT2 / (2 * GU)) * scaleFactor,
            scaledTriangles: meshStats(scaledMeshes).tris,
            scaledDifferenceArea: gTotalArea(gDiff(baselinePaths, scaledPaths)) + gTotalArea(gDiff(scaledPaths, baselinePaths)),
            referenceDifferenceArea: gTotalArea(gDiff(referencePaths, scaledPaths)) + gTotalArea(gDiff(scaledPaths, referencePaths)),
            sampledBoundaryDistance: Math.max(sampledBoundaryDistance(referencePaths, scaledPaths),
              sampledBoundaryDistance(scaledPaths, referencePaths)),
            exportError,
            scaledTopology: scaledMeshes.map(mesh => ({ key: mesh.key, ...meshTopology(mesh) })) });
        }
      } finally {
        flattenCommands = original;
      }
      return results;
    });
    t.ok(results.every(result => result.fixedBound <= 0.01 && result.initialQuantizationBound <= 0.01 + 1e-12),
      'subdivided curves meet their pre-transform and initial-quantization bounds');
    t.ok(results.every(result => Number.isFinite(result.sampledBoundaryDistance)),
      'each final-outline comparison has measurable boundaries');
    console.log('        ADAPTIVE_TEXT_EXPERIMENT ' + JSON.stringify(results));
  }
};
