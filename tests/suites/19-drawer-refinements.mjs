export const tests = {
  'new project defaults and fitted divider geometry': async t => {
    await t.open();
    const prefs=await t.eval(()=>JSON.stringify({palette:PREFS.palette,bed:PREFS.bed,colors3mf:PREFS.colors3mf,namePattern:PREFS.namePattern}));
    await t.act('newProject'); await t.page.click('[data-design-tab="drawers"]'); await t.built();
    const r=await t.eval(()=>{
      const d=L.drawers, label=projectDesign('label'), divider=projectDesign('divider');
      const tray=meshBounds([MODEL.meshes.find(m=>m.role==='tray')]);
      const plate=meshBounds(MODEL.meshes.filter(m=>m.role==='divider'));
      return {d,label,divider,tray,plate,prefs:{bed:PREFS.bed,colors3mf:PREFS.colors3mf,namePattern:PREFS.namePattern}};
    });
    t.eq([r.d.columns,r.d.rows,r.d.housing,r.d.slotCount,r.d.magnetCount,r.d.connectors],[1,1,'single',26,2,false]);
    t.near(r.d.housingDepth,295,0.001,'saved housing depth');
    t.eq([r.d.perforation.floor,r.d.labelWidth,r.d.labelHeight,r.d.holderSlotGap],['square',77,92.9,2.2]);
    t.eq([r.label.set,r.d.cardImage],[null,'']);
    t.eq(await t.eval(()=>JSON.stringify({palette:PREFS.palette,bed:PREFS.bed,colors3mf:PREFS.colors3mf,namePattern:PREFS.namePattern})),prefs,'shared preferences are unchanged');
    t.eq([r.label.base.slot,r.label.text.font,r.divider.div.pattern.kind],[5,'comic-neue','hex']);
    t.near(r.d.height,65,0.001,'default automatic wall height');
    t.near(r.plate.z0,r.tray.z0+r.d.floor+r.d.clearance,0.01,'divider bottom stays inside');
    t.near(r.plate.z1-r.tray.z1,10,0.01,'divider extends 10 mm above drawer');
    t.ok(await t.page.locator('#props [data-p="drawers.slotSpacing"]').count()===0,'automatic spacing is read-only');
    t.ok((await t.page.locator('#props').textContent()).includes('Equal gap (mm)'),'calculated gap is displayed');
    t.ok((await t.page.locator('#props').textContent()).includes('Spacing between centers (mm)'),'calculated spacing is displayed');
    t.ok(!await t.eval(()=>MODEL.warnings.some(w=>w.includes('may not fit the slot'))),'fitted divider does not report a false fit warning');
  },
  'equal slot gaps follow depth and preserve explicit positions': async t => {
    await t.open(); await t.act('newProject'); await t.page.click('[data-design-tab="drawers"]'); await t.built();
    await t.prop('drawers.slotCount',3); await t.prop('drawers.housingDepth',250);
    const r=await t.eval(()=>{const d=L.drawers,p=drawerSlotPositions(d);return {p,depth:d.depth,width:d.slotWidth};});
    const gaps=[r.p[0]-r.width/2,r.p[1]-r.p[0]-r.width,r.p[2]-r.p[1]-r.width,r.depth-r.p[2]-r.width/2];
    for(const gap of gaps) t.near(gap,gaps[0],0.0001,'equal end and intermediate gaps');
    await t.prop('drawers.slotMode','individual');
    t.eq(await t.eval(()=>drawerSlotPositions(L.drawers)),r.p,'switching preserves calculated positions');
    await t.prop('drawers.slotPositions.1',r.p[1]+1);
    t.near(await t.eval(()=>drawerSlotPositions(L.drawers)[1]),r.p[1]+1,0.001,'individual positions remain editable');
  },
  'clearance, exposed divider, bottom handle and lip thickness stay independent': async t => {
    await t.open(); await t.act('newProject'); await t.page.click('[data-design-tab="drawers"]'); await t.built();
    const prop=async (key,value)=>{ try { await t.prop(key,value); } catch(e) { throw new Error(`${key}: ${await t.eval(()=>BUILD_ERR)}; ${e.message}`); } };
    await prop('drawers.slotCount',3); await prop('drawers.dividerExposedHeight',14);
    await prop('drawers.aboveCardClearance',8);
    const measure=()=>t.eval(()=>{
      const d=L.drawers, dims=drawerDimensions(d), front=meshBounds([MODEL.meshes.find(m=>m.role==='front')]);
      const holder=meshBounds(MODEL.meshes.filter(m=>m.role==='holder')), handle=meshBounds(MODEL.meshes.filter(m=>m.role==='handle'));
      const tray=meshBounds([MODEL.meshes.find(m=>m.role==='tray')]), divider=meshBounds(MODEL.meshes.filter(m=>m.role==='divider'));
      const housing=MODEL.meshes.find(m=>m.role==='housing');
      return {d,front,holder,handle,tray,divider,clearance:dims.openH-d.clearance-d.floor-(d.orientation==='horizontal'?Math.max(76,d.objectWidth):Math.max(100,d.objectHeight)),
        recess:Array.from(housing.pos).some((v,i)=>i%3===1&&Math.abs(v-d.frontThickness)<0.001)};
    });
    let a=await measure();
    t.near(a.clearance,8,0.001,'clearance from card top to housing interior');
    t.near(a.divider.z1-a.tray.z1,14,0.01,'exposed height follows control');
    t.near(a.handle.z0,a.front.z0,0.01,'handle bottom aligns with face');
    await prop('drawers.holderLipThickness',3);
    let b=await measure();
    t.near(b.front.x1-b.front.x0,a.front.x1-a.front.x0,0.01,'front width is unchanged');
    t.near(b.front.z1-b.front.z0,a.front.z1-a.front.z0,0.01,'front height is unchanged');
    t.near(b.holder.x1-b.holder.x0,a.holder.x1-a.holder.x0,0.01,'holder width is unchanged');
    t.near(b.holder.z1-b.holder.z0,a.holder.z1-a.holder.z0,0.01,'holder height is unchanged');
    t.near(b.d.frontThickness,8.2,0.001,'linked lips grow front depth');
    t.ok(b.recess,'housing recess follows front depth');
    await prop('drawers.orientation','horizontal');
    b=await measure();
    t.near(b.d.height,49.4,0.001,'horizontal wall height uses 65%');
    t.near(b.clearance,8,0.001,'above-card clearance follows orientation');
    t.near(b.handle.z0,b.front.z0,0.01,'handle remains aligned after resize');
    await prop('drawers.labelMode','none'); await prop('drawers.handleAlignBottom',false); await prop('drawers.handleZ',0);
    b=await measure(); t.ok(b.handle.z0>b.front.z0+1,'manual vertical placement is available');
    const error=await t.eval(()=>{
      const d=clone(L.drawers); d.autoWallHeight=false; d.height=200;
      try { applyDrawerObjectSizing(d); return ''; } catch(e) { return e.message; }
    });
    t.ok(error.includes('Reduce the wall height'),'impossible above-card clearance is rejected explicitly');
  },
  'legacy drawer documents preserve saved settings': async t => {
    await t.open();
    const r=await t.eval(()=>{
      const old=drawerDefaults(), d=old.drawers;
      Object.assign(d,{slotCount:2,slotMode:'even',slotStart:20,slotSpacing:30,handleZ:-10});
      for(const k of ['wallHeightRatio','aboveCardClearance','clearanceSizing','dividerExposedHeight','dividerEdgeFit','handleAlignBottom','frontSurroundThickness']) delete d[k];
      const restored=normalizeDrawerSystem(old).drawers;
      return {positions:drawerSlotPositions(restored),mode:restored.slotMode,ratio:restored.wallHeightRatio,align:restored.handleAlignBottom,exposed:restored.dividerExposedHeight};
    });
    t.eq(r,{positions:[20,50],mode:'individual',ratio:0.75,align:false,exposed:0});
  },
  'new project respects a smaller existing filament palette': async t => {
    await t.open(); await t.eval(()=>{PREFS.palette=[{name:'Only',color:'#123456'}];});
    await t.act('newProject');
    const r=await t.eval(()=>{
      const label=projectDesign('label'), divider=projectDesign('divider');
      return {palette:PREFS.palette,slots:[label.base.slot,label.symbol.slot,label.symbol.slot2,label.text.slot,...textItems(label).map(i=>i.slot),
        divider.base.slot,divider.symbol.slot,divider.symbol.slot2,divider.text.slot,...textItems(divider).map(i=>i.slot)]};
    });
    t.eq(r.palette,[{name:'Only',color:'#123456'}]);
    t.ok(r.slots.every(s=>s===1),'all new project filament slots exist in the unchanged palette');
  },
  'new project drawer remains a fused export after changing lip thickness': async t => {
    await t.open(); await t.act('newProject'); await t.page.click('[data-design-tab="drawers"]'); await t.built();
    await t.prop('drawers.holderLipThickness',3);
    const r=await t.eval(async()=>{
      const source=drawerExportGroups(MODEL).find(g=>g.key==='drawer-1'), group=await drawerFuseGroup(source);
      const mesh=group.meshes.find(m=>m.role==='tray'), engine=await drawerManifold();
      const solid=new engine.Manifold(new engine.Mesh({numProp:3,vertProperties:mesh.pos,triVerts:mesh.idx}));
      const pieces=solid.decompose(), result={status:solid.status(),bodies:pieces.filter(p=>p.volume()>0).length,cavities:pieces.filter(p=>p.volume()<0).length,closed:drawerMeshIsClosed(mesh)};
      pieces.forEach(p=>p.delete()); solid.delete(); return result;
    });
    t.eq(r,{status:'NoError',bodies:1,cavities:2,closed:true});
  },
};
