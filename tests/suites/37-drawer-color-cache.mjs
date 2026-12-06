export const tests = {
  'drawer colors reuse meshes while updating preview and export slots': async t => {
    await t.open();
    await t.act('newDrawers');
    await t.eval(() => {
      const original = buildDrawerSystem;
      window.colorBuilds = 0;
      buildDrawerSystem = async (...args) => { window.colorBuilds++; return original(...args); };
      window.colorBefore = {
        model: MODEL,
        meshes: MODEL.meshes.slice(),
        geometries: new Map(previewGeometries),
        children: V3.group.children.slice(),
        materials: V3.group.children.map(child => child.material)
      };
    });
    for (const [field, role] of [['handleSlot', 'handle'], ['housingSlot', 'housing'], ['drawerSlot', 'tray']]) {
      await t.prop('drawers.' + field, 2);
      const result = await t.eval(role => ({
        builds: window.colorBuilds,
        sameModel: MODEL === window.colorBefore.model,
        sameMeshes: MODEL.meshes.every((m, i) => m === window.colorBefore.meshes[i]),
        sameGeometry: [...window.colorBefore.geometries].every(([mesh, geometry]) => previewGeometries.get(mesh) === geometry),
        sameChildren: window.colorBefore.children.every((child, i) => V3.group.children[i] === child && child.material === window.colorBefore.materials[i]),
        meshSlots: MODEL.meshes.filter(m => m.role === role).map(m => m.slot),
        partSlots: MODEL.parts.filter(m => m.role === role).map(m => m.slot),
        previewSlots: VIEW_MESHES.filter(m => m.role === role).map(m => m.slot),
        colors: V3.group.children.filter(child => VIEW_MESHES.some(m => m.role === role && m.key === child.userData.key))
          .map(child => '#' + child.material.color.getHexString())
      }), role);
      t.eq(result.builds, 0, field + ' must not rebuild geometry');
      t.ok(result.sameModel && result.sameMeshes && result.sameGeometry && result.sameChildren, field + ' reuses model, scene objects, materials and GPU geometry');
      t.ok(result.meshSlots.length && result.meshSlots.every(slot => slot === 2), field + ' printable meshes');
      t.ok(result.partSlots.every(slot => slot === 2) && result.previewSlots.every(slot => slot === 2), field + ' part and preview slots');
      t.ok(result.colors.length && result.colors.every(color => color.toLowerCase() === '#ffffff'), field + ' material color');
    }
    await t.prop('drawers.cardOpacity', 40);
    t.eq(await t.eval(() => ({
      builds: window.colorBuilds,
      opacity: V3.group.children.filter(child => child.userData.previewSource.cardSurface === 'card').map(child => child.material.opacity)
    })), { builds: 0, opacity: [0.4, 0.4] }, 'card appearance changes without geometry regeneration');
    await t.prop('drawers.sleeveColor', '#a23b72');
    const sleeve = await t.eval(() => ({
      builds: window.colorBuilds,
      colors: V3.group.children.filter(child => child.userData.previewSource.cardSurface === 'sleeve').map(child => '#' + child.material.color.getHexString())
    }));
    t.eq(sleeve.builds, 0, 'sleeve material changes without geometry regeneration');
    t.ok(sleeve.colors.length && sleeve.colors.every(color => color === '#a23b72'), 'sleeve material color updates');
    await t.act('undo');
    t.eq(await t.eval(() => L.drawers.sleeveColor), '#314783', 'undo restores appearance');
    await t.prop('drawers.rows', 2);
    t.ok(await t.eval(() => window.colorBuilds > 0), 'drawer quantity changes invalidate geometry');
  },
  'repeated material and visibility updates release removed resources': async t => {
    await t.open();
    await t.act('newDrawers');
    const result = await t.eval(() => {
      paint3D();
      const before = { children: V3.group.children.length, geometries: V3.renderer.info.memory.geometries };
      for (let i = 0; i < 10; i++) {
        LAYER_OPACITY.set('handle-1', i % 2 ? 0.5 : 1);
        draw3D();
        LAYERS_OFF.add('handle-1');
        draw3D();
        LAYERS_OFF.delete('handle-1');
        draw3D();
      }
      LAYER_OPACITY.delete('handle-1');
      draw3D();
      return { before, after: { children: V3.group.children.length, geometries: V3.renderer.info.memory.geometries } };
    });
    t.eq(result.after, result.before, 'scene and renderer geometry counts return to baseline');
  }
};
