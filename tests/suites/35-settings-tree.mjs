export const tests = {
  'tree actions preserve the active design and view and survive panel updates': async t => {
    await t.open();await t.act('newProject');
    const before=await t.eval(()=>({kind:L.kind,view:PREFS.view}));
    await t.eval(()=>{window.treeModel=MODEL;window.treeDoc=JSON.stringify(L);});
    await t.page.click('#props > .tree-actions [data-tree-action="collapse"]');
    t.ok(await t.eval(()=>[...$('#props').querySelectorAll('details')].every(d=>!d.open)),'global collapse closes all levels');
    await t.page.click('#props > .tree-actions [data-tree-action="expand"]');
    t.ok(await t.eval(()=>[...$('#props').querySelectorAll('details')].every(d=>d.open)),'global expand opens all levels');
    await t.page.click('[data-design-kind="assembly"] > summary [data-tree-action="collapse"]');
    t.ok(await t.eval(()=>{const root=$('[data-design-kind="assembly"]');return !root.open&&[...root.querySelectorAll('details')].every(d=>!d.open)&&$('[data-design-kind="drawers"]').open;}),'section collapse leaves other sections expanded');
    await t.page.click('[data-design-kind="assembly"] > summary [data-tree-action="expand"]');
    await t.page.click('#drawing-properties > summary [data-tree-action="collapse"]');
    await t.eval(()=>{renderProps();renderDrawingProperties($('#props'));renderPartToggles();});
    t.ok(await t.eval(()=>!$('#drawing-properties').open&&[...$('#drawing-properties').querySelectorAll('details')].every(d=>!d.open)),'drawing collapse persists through replacement');
    t.ok(await t.eval(()=>MODEL===window.treeModel&&JSON.stringify(L)===window.treeDoc),'tree actions preserve model and document');
    t.eq(await t.eval(()=>({kind:L.kind,view:PREFS.view})),{kind:before.kind,view:before.view});
    await t.page.click('.visibility-group > summary [data-tree-action="collapse"]');
    await t.page.click('.visibility-group > summary [data-tree-action="expand"]');
    await t.eval(()=>renderPartToggles());
    t.ok(await t.eval(()=>[...$('.visibility-group').querySelectorAll('details')].every(d=>d.open)),'visibility children retain expansion');
    t.ok(await t.eval(()=>{const root=$('.visibility-group');root.open=false;rememberPropertyDetails($('#props'));root.open=true;renderPartToggles();return root.open;}),'a refresh keeps a section opened before its toggle event fires');
    // A section that has not been populated yet still uses the global expansion choice.
    await t.page.click('[data-design-kind="label"] > summary');await t.built();
    t.eq(await t.eval(()=>[...$('[data-design-kind="label"]').querySelectorAll('details')].filter(d=>!d.open).map(d=>({key:d.dataset.treeKey,scope:d.dataset.treeScope}))),[],'newly populated section follows expand all');
  },
  'frameless and surface styles ignore inactive frame widths and framed selection repairs them explicitly': async t => {
    await t.open();await t.act('newDrawers');
    for(const width of [0,10,null,'bad']) {
      await t.eval(value=>{L.drawers.frameWidth=value;renderProps();},width);
      for(const style of ['surface','frameless']) {
        await t.prop('drawers.frontPosition',style);
        t.eq(await t.eval(()=>drawerFrontStyle(L.drawers)),style,'selected style is committed');
        t.ok(await t.eval(()=>!BUILD_ERR&&MODEL.meshes.filter(m=>m.role==='housing').every(drawerMeshIsClosed)),'housing builds and stays closed');
      }
      await t.prop('drawers.frontPosition','framed');
      const result=await t.eval(()=>({style:drawerFrontStyle(L.drawers),width:L.drawers.frameWidth,message:$('#st-msg').textContent,field:!!$('[data-p="drawers.frameWidth"]')}));
      t.eq(result.style,'framed');t.ok(result.width>=.4&&result.width<1.3&&result.field);t.ok(result.message.includes('Frame width adjusted'),'adjustment is reported');
    }
    await t.prop('drawers.frontPosition','frameless');await t.prop('drawers.frontGap',1);
    await t.prop('drawers.frontPosition','framed');t.ok(await t.eval(()=>L.drawers.frameWidth<.5),'1 mm gap fits within a 3 mm housing with a smaller frame');
    await t.prop('drawers.frontPosition','frameless');await t.prop('drawers.frontGap',1.2);
    await t.prop('drawers.frontPosition','framed');
    t.eq(await t.eval(()=>({selected:$('[data-p="drawers.frontPosition"]').value,style:drawerFrontStyle(L.drawers)})),{selected:'frameless',style:'frameless'},'a rejected style restores the selection');
    t.ok(await t.eval(()=>$('#st-msg').textContent.includes('reduce Front edge gap')),'unavailable frame explains the visible correction');
    await t.prop('drawers.frontPosition','surface');t.eq(await t.eval(()=>drawerFrontStyle(L.drawers)),'surface');
  },
  'housing and front controls are separate and standard styles restore automatic sizing': async t => {
    await t.open();await t.act('newDrawers');
    t.ok(await t.eval(()=>{const group=$('[data-group="drawers:Housing construction"]');return !!group.querySelector('[data-p="drawers.clearance"]')&&!group.querySelector('[data-p="drawers.frontPosition"]')&&!$('[data-p="drawers.frontOverlap"]')&&!$('[data-p="drawers.alignFront"]');}),'normal controls omit redundant checkboxes');
    await t.prop('drawers.frontPosition','custom');await t.prop('drawers.frontExtraWidth',8);
    await t.prop('drawers.frontPosition','frameless');
    t.eq(await t.eval(()=>[L.drawers.frontOverlap,L.drawers.alignFront,L.drawers.recessFront,L.drawers.recessFrame]),[true,true,true,false]);
    await t.prop('drawers.housing','modular');await t.prop('drawers.rows',2);
    await t.prop('drawers.frontPosition','framed');
    t.ok(await t.eval(()=>!BUILD_ERR&&MODEL.meshes.filter(m=>m.role==='housing').every(drawerMeshIsClosed)),'modular framed housing stays closed');
    await t.prop('drawers.frontPosition','frameless');
    t.ok(await t.eval(()=>!BUILD_ERR&&MODEL.meshes.filter(m=>m.role==='housing').every(drawerMeshIsClosed)),'modular frameless housing stays closed');
    await t.act('undo');t.eq(await t.eval(()=>drawerFrontStyle(L.drawers)),'framed');
    await t.act('redo');t.eq(await t.eval(()=>drawerFrontStyle(L.drawers)),'frameless');
    await t.eval(()=>{L.drawers.alignFront=false;renderProps();$('[data-group="drawers:Drawer front"] details').open=true;});
    await t.prop('drawers.frontExtraWidth',12);
    t.eq(await t.eval(()=>[L.drawers.frontOverlap,L.drawers.alignFront,L.drawers.frontExtraWidth]),[false,false,12],'editing an older custom front applies its independent width');
  }
};
