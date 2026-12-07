'use strict';

function drawerStopLayout(d, dims = drawerDimensions(d)) {
  const offset = 8, radius = 2, projection = 2, mount = 5, head = 1;
  const seating = d.frontOverlap ? (d.alignFront && d.recessFront ? d.frontThickness : 0)
    : d.clearance + (drawerHasFront(d) ? d.frontThickness : 0);
  const closedRear = seating - dims.frontShift + dims.trayD;
  const pad = 5.5, y = dims.trayD - offset;
  return {
    offset, radius, projection, mount, head, seating, closedRear,
    maxOpening: closedRear - d.stopRetainedDepth,
    trackWidth: Math.max(4.6, 2 * radius + 2 * d.clearance + 0.2),
    trackDepth: 2,
    trackStart: d.stopRetainedDepth - offset - radius,
    trackEnd: closedRear - offset + radius + 0.4,
    pads: [offset, dims.trayW - offset].map((x, i) => ({
      x, y, x0: i ? x - pad : d.wall - 0.1,
      x1: i ? dims.trayW - d.wall + 0.1 : x + pad,
      y0: y - pad, y1: dims.trayD - d.drawerRearWall + 0.1
    }))
  };
}
function drawerGuideDimensions(d) {
  return d.stopEnabled ? { projection: 3, gap: 0.3, setback: 1, leadIn: 2 }
    : { projection: 2, gap: 0.4, setback: 5, leadIn: 3 };
}
function validateDrawerStops(d) {
  if (typeof d.stopEnabled !== 'boolean') throw new Error('Choose a valid drawer-stop setting.');
  if (!d.stopEnabled) return;
  if (!Number.isFinite(d.stopRetainedDepth) || d.stopRetainedDepth < 15 ||
      !Number.isFinite(d.stopHoleDiameter) || d.stopHoleDiameter < 3.8 || d.stopHoleDiameter > 4.2)
    throw new Error('Drawer stops need at least 15 mm retained depth and a peg hole diameter from 3.8 to 4.2 mm.');
  if (!d.antiTipGuides) throw new Error('Drawer stops require anti-tip guides. Remove both pegs to withdraw the drawer.');
  const dims = drawerDimensions(d), s = drawerStopLayout(d, dims), guide = drawerGuideDimensions(d);
  if (d.housingWall < s.trackDepth + 1 - 1e-6)
    throw new Error('Drawer stops need housing walls at least 3 mm thick to leave 1 mm below the tracks.');
  if (d.floor > s.mount || dims.trayH - Math.max(d.insideRadius, d.outsideRadius) <= s.mount + s.head + 0.5 ||
      d.wall + 3.5 + 0.4 > s.offset || d.drawerRearWall + 3.5 + 0.4 > s.offset ||
      dims.trayW < 2 * (s.offset + 6.5) || dims.trayD < d.wall + 2 * s.offset)
    throw new Error('Drawer stop pads need a floor no thicker than 5 mm, space for the heads, and side and rear walls no thicker than 4.1 mm.');
  if (s.maxOpening < 1 || s.trackEnd > dims.moduleD - d.housingRearWall - 1 ||
      s.trackStart < Math.max(2, drawerFrontEdge(d) + 1))
    throw new Error('Drawer stops do not leave enough travel or material at the track ends. Adjust retained depth, front edges, or housing depth.');
  const inset = (dims.openW - dims.trayW) / 2;
  const capturedY = d.stopRetainedDepth - d.drawerRearWall - Math.max(d.insideRadius, d.outsideRadius) - 1;
  const engagement = s.projection - d.clearance;
  const rimGap = dims.openH - d.clearance - dims.trayH;
  if (rimGap <= guide.gap)
    throw new Error(`Drawer stops need more space above the tray: ${r2(rimGap)} mm available; must exceed ${guide.gap} mm. Increase opening height or reduce tray height.`);
  const requiredProjection = inset + d.clearance + d.outsideRadius + 0.4;
  if (guide.projection <= requiredProjection)
    throw new Error(`Drawer stops cannot capture the rounded rim: ${guide.projection} mm guide projection must exceed ${r2(requiredProjection)} mm. Reduce Tray fit clearance or tray outside radius.`);
  const minimumWall = guide.projection - inset + 0.1;
  if (d.wall < minimumWall - 1e-6)
    throw new Error(`Drawer stops need tray walls at least ${r2(minimumWall)} mm thick; current wall is ${r2(d.wall)} mm. Increase Drawer construction > Wall thickness.`);
  const minimumRetained = d.stopRetainedDepth - capturedY + s.seating + guide.setback + guide.leadIn;
  if (capturedY <= s.seating + guide.setback + guide.leadIn)
    throw new Error(`Drawer stops need retained depth greater than ${r2(minimumRetained)} mm to reach the guides; current retained depth is ${r2(d.stopRetainedDepth)} mm. Increase Retained drawer depth.`);
  const requiredEngagement = guide.gap * d.stopRetainedDepth / capturedY + 0.4;
  if (engagement <= requiredEngagement)
    throw new Error(`Drawer stop peg engagement is ${r2(engagement)} mm; must exceed ${r2(requiredEngagement)} mm. Reduce Tray fit clearance or increase Retained drawer depth.`);
  const bottomGap = s.trackDepth - engagement;
  if (bottomGap < 0.15 - 1e-6)
    throw new Error(`Drawer stop peg tips have ${r2(bottomGap)} mm bottom clearance; need at least 0.15 mm. Increase Tray fit clearance.`);
  const padTop = s.mount + s.head;
  if (d.magnetCount && d.floor + d.height / 2 - (d.magnetDiameter + 2 * d.magnetTolerance) / 2 < padTop + d.magnetSkin)
    throw new Error('Drawer stop pads and peg heads need more height below the rear magnets.');
  if (d.slotCount && dims.trayH - d.slotHeight < padTop + 0.4 &&
      drawerSlotPositions(d).some(y => d.wall + y + d.slotWidth / 2 > s.pads[0].y0))
    throw new Error('Rear divider slots overlap the drawer stop pads. Move the slots forward or reduce their height.');
  if (d.pullOut > s.maxOpening)
    throw new Error(`Drawer pull-out exceeds the stop travel of ${r2(s.maxOpening)} mm.`);
}
function drawerStopFloorHoles(holes, d, w, dep) {
  if (!d.stopEnabled) return holes;
  const s = drawerStopLayout(d, { trayW: w, trayD: dep, frontShift: 0 });
  return holes.filter(ring => {
    const xs = ring.map(p => p[0]), ys = ring.map(p => p[1]);
    return !s.pads.some(pad => Math.min(...xs) < pad.x1 + 1 && Math.max(...xs) > pad.x0 - 1 &&
      Math.min(...ys) < pad.y1 + 1 && Math.max(...ys) > pad.y0 - 1);
  });
}
function drawerStopPeg(key, name, slot, x, y, z) {
  const W = drawerWelder(key, name, slot), n = 64;
  const profile = [[1.7,-2],[2,-1.7],[2,4.8]];
  for (let i = 1; i <= 8; i++) {
    const a = Math.PI - i * Math.PI / 16;
    profile.push([2.2 + 0.2 * Math.cos(a), 4.8 + 0.2 * Math.sin(a)]);
  }
  profile.push([3.5,5],[3.5,5.8],[3.3,6]);
  const rings = profile.map(([r,h]) => Array.from({length:n}, (_, i) => {
    const a = 2 * Math.PI * i / n;
    return [x + r * Math.cos(a), y + r * Math.sin(a), z + h];
  }));
  W.face(rings[0], [0,0,-1]);
  for (let j = 0; j < rings.length - 1; j++) for (let i = 0; i < n; i++) {
    const next = (i + 1) % n, a = 2 * Math.PI * (i + 0.5) / n;
    const dr = profile[j+1][0] - profile[j][0], dh = profile[j+1][1] - profile[j][1];
    W.face([rings[j][i],rings[j][next],rings[j+1][next],rings[j+1][i]],
      [dh*Math.cos(a),dh*Math.sin(a),-dr]);
  }
  W.face(rings.at(-1), [0,0,1]);
  return W.mesh();
}
async function addDrawerStopPads(mesh, d, dims) {
  const engine = await drawerManifold(), M = engine.Manifold, resources = [];
  const keep = solid => { resources.push(solid); return solid; };
  const s = drawerStopLayout(d, dims);
  try {
    const solid = keep(drawerMeshToSolid(engine, mesh)), pads = [], tools = [];
    for (const p of s.pads) {
      const ring = drawerCornerRing(p.x0,p.y0,p.x1,p.y1,0.8,'round');
      const section = new engine.CrossSection([ring]);
      try {
        pads.push(keep(keep(section.extrude(s.mount - d.floor + 0.1)).translate([0,0,d.floor-0.1])));
      } finally { section.delete(); }
      tools.push(keep(keep(M.cylinder(s.mount+0.2,d.stopHoleDiameter/2,d.stopHoleDiameter/2,64)).translate([p.x,p.y,-0.1])));
      tools.push(keep(keep(M.cylinder(0.4,d.stopHoleDiameter/2,d.stopHoleDiameter/2+0.4,64)).translate([p.x,p.y,s.mount-0.3])));
    }
    const joined = keep(M.union([solid,...pads])), cut = keep(joined.subtract(keep(M.union(tools))));
    if (cut.status() !== 'NoError' || cut.isEmpty()) throw new Error('Could not build drawer stop pads and bores.');
    drawerSolidToMesh(mesh, cut);
    if (!drawerMeshIsClosed(mesh)) throw new Error('Drawer stop pads are not a closed mesh.');
    return mesh;
  } finally { resources.reverse().forEach(solid => solid.delete()); }
}
async function cutDrawerStopTracks(meshes, d, dims) {
  const engine = await drawerManifold(), M = engine.Manifold, resources = [];
  const keep = solid => { resources.push(solid); return solid; };
  const s = drawerStopLayout(d, dims), cols = d.housing === 'single' ? d.columns : 1;
  const rows = d.housing === 'single' ? d.rows : 1;
  try {
    for (const mesh of meshes) {
      const b = meshBounds([mesh]), tools = [];
      for (let col = 0; col < cols; col++) for (let row = 0; row < rows; row++) {
        const ox = b.x0 + d.housingWall + col * (dims.openW + d.housingWall) +
          d.clearance + (d.frontOverlap ? 0 : d.frontExtraWidth / 2);
        const floor = b.z0 + d.housingWall + row * (dims.openH + d.housingWall);
        for (const p of s.pads) {
          // A flat contact face keeps the stop position independent of lateral drawer play.
          const ring = drawerCornerRing(ox+p.x-s.trackWidth/2,s.trackStart,
            ox+p.x+s.trackWidth/2,s.trackEnd,0.5,'round');
          const section = new engine.CrossSection([ring]);
          try {
            tools.push(keep(keep(section.extrude(s.trackDepth+0.05)).translate([0,0,floor-s.trackDepth])));
          } finally { section.delete(); }
        }
      }
      const solid = keep(drawerMeshToSolid(engine, mesh)), cut = keep(solid.subtract(keep(M.union(tools))));
      if (cut.status() !== 'NoError' || cut.isEmpty()) throw new Error('Could not cut drawer stop tracks in ' + mesh.name + '.');
      drawerSolidToMesh(mesh, cut);
      if (!drawerMeshIsClosed(mesh)) throw new Error('Drawer stop tracks are not a closed mesh.');
    }
    return meshes;
  } finally { resources.reverse().forEach(solid => solid.delete()); }
}
async function exportDrawerStopCoupon() {
  const d = projectDesign('drawers').drawers;
  const meshes = await drawerGeometryWorker({drawerWelder,drawerStopPeg,drawerBox,drawerMeshToSolid,drawerSolidToMesh},
    async () => {
      const engine = await drawerManifold(), M = engine.Manifold, resources = [];
      const keep = solid => { resources.push(solid); return solid; };
      try {
        const coupon = drawerBox('stop-coupon','Peg fit coupon',1,0,0,0,36,12,5);
        const tools = [];
        for (let i = 0; i < 3; i++) {
          const radius = (3.9 + i * 0.1) / 2, x = 6 + 12 * i;
          tools.push(keep(keep(M.cylinder(5.2,radius,radius,64)).translate([x,6,-0.1])));
          tools.push(keep(keep(M.cylinder(0.4,radius,radius+0.4,64)).translate([x,6,4.7])));
          for (let tick = 0; tick <= i; tick++)
            tools.push(keep(keep(M.cube([0.6,2,0.6])).translate([x-i+2*tick-0.3,0,4.5])));
        }
        drawerSolidToMesh(coupon,keep(keep(drawerMeshToSolid(engine,coupon)).subtract(keep(M.union(tools)))));
        const peg = drawerStopPeg('stop-test-peg','Test peg',1,43,6,0);
        for (let i = 0; i < peg.pos.length; i += 3) {
          peg.pos[i+1] = 12 - peg.pos[i+1];
          peg.pos[i+2] = 6 - peg.pos[i+2];
        }
        return [coupon,peg];
      } finally { resources.reverse().forEach(solid => solid.delete()); }
    }, {});
  meshes.forEach(mesh => { mesh.slot = d.drawerSlot; });
  validatePrintableMeshes(meshes);
  const name = 'Drawer stop fit coupon - 1 notch 3.9 - 2 notches 4.0 - 3 notches 4.1.stl';
  const blob = new Blob([stlBinary(meshes,name)], {type:'model/stl'});
  download(name,blob);
  flash('Exported fit coupon: 1 notch = 3.9 mm, 2 = 4.0 mm, 3 = 4.1 mm. Test the separate 4 mm peg.');
  return {name,blob};
}
