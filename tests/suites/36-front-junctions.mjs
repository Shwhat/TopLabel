function junctionDoc() {
  const doc=drawerDefaults(), d=doc.drawers;
  Object.assign(d,{columns:1,rows:1,pullOut:0,autoEdges:false,insideRadius:0,outsideRadius:0,frontEdge:'square',frontCornerRadius:0,handle:'none',labelMode:'none'});
  d.perforation.floor='solid';d.perforation.sides='solid';return doc;
}
export const tests={
  'frameless fronts fit intact openings with full thickness outer and shared walls': async t=>{
    await t.open();
    const results=await t.eval(async factory=>{
      const make=eval('('+factory+')'), results=[];
      for(const housing of ['single','modular'])for(const grid of [1,2])for(const gap of [.2,1])for(const wall of [2,5]){
        const doc=make(),d=doc.drawers;Object.assign(d,{housing,columns:grid,rows:grid,frontGap:gap,housingWall:wall});
        const model=await buildDrawerSystem(doc),dims=drawerDimensions(d),spacing=d.connectors?d.connectorClearance:0;
        for(let i=0;i<grid*grid;i++){
          const col=i%grid,row=Math.floor(i/grid);
          const x=housing==='single'?wall+col*(dims.openW+wall):wall+col*(dims.moduleW+spacing);
          const z=housing==='single'?wall+row*(dims.openH+wall):wall+row*(dims.moduleH+spacing);
          const shell=model.meshes.find(m=>m.key===(housing==='single'?'housing':`module-${i+1}`));
          const front=meshBounds(model.meshes.filter(m=>m.key===`front-${i+1}`));
          const geometry=new THREE.BufferGeometry();geometry.setAttribute('position',new THREE.BufferAttribute(shell.pos,3));geometry.setIndex(new THREE.BufferAttribute(shell.idx,1));
          const material=new THREE.MeshBasicMaterial({side:THREE.DoubleSide}),object=new THREE.Mesh(geometry,material);
          const sides=[.1,d.frontThickness+.1].map(y=>{
            const cast=direction=>new THREE.Raycaster(new THREE.Vector3(x+dims.openW/2,y,z+dims.openH/2),new THREE.Vector3(direction,0,0)).intersectObject(object)[0]?.point.x;
            return [cast(-1),cast(1)];
          });geometry.dispose();material.dispose();
          results.push({name:[housing,grid,gap,wall,i].join('/'),sides,x,right:x+dims.openW,front,gap,z,top:z+dims.openH,clearance:d.clearance,closed:drawerMeshIsClosed(shell)});
        }
      }return results;
    },junctionDoc.toString());
    for(const r of results){
      for(const [left,right]of r.sides){t.near(left,r.x,.001,r.name+' intact left wall');t.near(right,r.right,.001,r.name+' intact right wall');}
      t.near(r.front.x0,r.x+r.gap,.001,r.name+' left front gap');t.near(r.front.x1,r.right-r.gap,.001,r.name+' right front gap');
      t.near(r.front.z1,r.top-r.gap,.001,r.name+' top front gap');t.near(r.front.z0,r.z+r.clearance,.001,r.name+' bottom alignment');t.ok(r.closed,r.name+' closed housing');
    }
  },
  'front borders and tray bottoms align and export as one connected body across independent gaps': async t=>{
    await t.open();
    const results=await t.eval(async factory=>{
      const make=eval('('+factory+')'),results=[];
      for(const style of ['surface','framed','frameless'])for(const holder of [false,true])for(const gap of [.2,1])for(const floor of [1,3]){
        const doc=make(),d=doc.drawers;
        Object.assign(d,{recessFront:style!=='surface',recessFrame:style==='framed',housingWall:5,frontGap:gap,clearance:.35,floor,labelMode:holder?'holder':'none',frontThickness:holder?4:2});
        applyDrawerObjectSizing(d);fitDrawerFrontAttachments(d);
        const model=await buildDrawerSystem(doc),tray=meshBounds(model.meshes.filter(m=>m.key==='drawer-1')),front=meshBounds(model.meshes.filter(m=>m.key==='front-1'));
        const holders=model.meshes.filter(m=>m.key==='holder-1'),bounds=holders.length?meshBounds(holders):null;
        const fused=await drawerFuseGroup(drawerExportGroups(model).find(g=>g.key==='drawer-1'));
        const e=await drawerManifold(),solid=drawerMeshToSolid(e,fused.meshes.find(m=>m.role==='tray')),parts=solid.decompose();
        const connected=parts.filter(part=>part.volume()>1e-6).length===1;parts.forEach(part=>part.delete());solid.delete();
        // Binary STL is the printable triangle stream, including the bottom border.
        const bytes=stlBinary(fused.meshes),view=new DataView(bytes.buffer,bytes.byteOffset,bytes.byteLength);let exportedBottom=Infinity;
        for(let face=0;face<view.getUint32(80,true);face++)for(let vertex=0;vertex<3;vertex++)exportedBottom=Math.min(exportedBottom,view.getFloat32(84+face*50+12+vertex*12+8,true));
        results.push({name:[style,holder,gap,floor].join('/'),trayBottom:tray.z0,frontBottom:front.z0,holderBottom:bounds?.z0,exportedBottom,connected,closed:fused.meshes.every(drawerMeshIsClosed),gap:d.frontGap,clearance:d.clearance});
      }return results;
    },junctionDoc.toString());
    for(const r of results){
      t.near(r.frontBottom,r.trayBottom,.001,r.name+' front meets tray bottom');
      if(r.holderBottom!=null)t.near(r.holderBottom,r.trayBottom,.001,r.name+' holder border meets tray bottom');
      t.near(r.exportedBottom,r.trayBottom,.001,r.name+' exported bottom');t.ok(r.connected&&r.closed,r.name+' one closed printable body');t.eq(r.clearance,.35);t.ok([.2,1].includes(r.gap));
    }
  },
  'new and reopened projects fit holders to the narrower front': async t=>{
    await t.open();await t.act('newProject');
    t.ok(await t.eval(()=>!BUILD_ERR&&MODEL&&drawerFrontSize(projectDesign('drawers').drawers).w>=projectDesign('drawers').drawers.labelWidth+2*projectDesign('drawers').drawers.wall+2-.001),'new project holder fits');
    await t.eval(()=>{const saved=projectAutosave();saved.tabs.drawers.doc.drawers.labelWidth=77;saved.tabs.drawers.doc.drawers.labelHeight=100;applyProjectLabelDefaults(saved.tabs.label.doc);openProject(saved);});await t.built();
    t.ok(await t.eval(()=>!BUILD_ERR&&MODEL),'older wide holder reopens and builds');
    t.ok(await t.eval(()=>projectDesign('label').size.w<=projectDesign('drawers').drawers.labelWidth-2*projectDesign('drawers').drawers.labelClearX),'reopened project label matches its resized holder');
  }
};
