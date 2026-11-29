import { inflateRawSync } from 'node:zlib';

function readZip(bytes) {
  const entries = new Map(), view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  for (let offset=0;offset+30<=bytes.length;) {
    if(view.getUint32(offset,true)!==0x04034b50)break;
    const method=view.getUint16(offset+8,true),compressed=view.getUint32(offset+18,true);
    const nameLength=view.getUint16(offset+26,true),extraLength=view.getUint16(offset+28,true);
    const start=offset+30+nameLength+extraLength,name=new TextDecoder().decode(bytes.subarray(offset+30,offset+30+nameLength));
    const data=bytes.subarray(start,start+compressed);
    entries.set(name,method===8?inflateRawSync(data):Buffer.from(data));
    offset=start+compressed;
  }
  return entries;
}

export const tests = {
  'drawer presets change the physical interior of every tray': async t => {
    await t.open();
    await t.page.click('[data-design-tab="drawers"]'); await t.built();
    for (const [preset, expected] of [['catalog',[69,220,65.38]],['sleeved',[68,93,18]],['toploader',[77,102,27]]]) {
      await t.page.selectOption('[data-drawer-preset]',preset); await t.built();
      const cavities = await t.eval(() => MODEL.meshes.filter(m=>m.role==='tray').map(m=>{
        const b=meshBounds([m]), p=m.pos, floor=b.z0+L.drawers.floor, floorPoints=[];
        for(let i=0;i<p.length;i+=3) if(Math.abs(p[i+2]-floor)<0.0001) floorPoints.push([p[i],p[i+1]]);
        return [Math.max(...floorPoints.map(p=>p[0]))-Math.min(...floorPoints.map(p=>p[0])),
          Math.max(...floorPoints.map(p=>p[1]))-Math.min(...floorPoints.map(p=>p[1])),b.z1-floor];
      }));
      t.eq(cavities.length,2);
      for (const cavity of cavities) cavity.forEach((v,i)=>t.near(v,expected[i],0.001,`${preset} interior axis ${i}`));
    }
    await t.page.selectOption('[data-drawer-preset]','custom'); await t.built();
    t.eq(await t.eval(()=>[L.drawers.width,L.drawers.depth,L.drawers.height]),[77,102,27],'custom preserves the current measurements');
  },
  'example-sized drawer has a full front and an open curved pull': async t => {
    await t.open(); await t.act('newDrawers');
    const result = await t.eval(() => {
      const tray = MODEL.meshes.find(m => m.role === 'tray'), front = MODEL.meshes.find(m => m.role === 'front'), handle = MODEL.meshes.find(m => m.name.startsWith('Curved pull handle'));
      const b = meshBounds([tray]), f = meshBounds([front]), h = meshBounds([handle]);
      const holder = meshBounds(MODEL.meshes.filter(m=>m.role==='holder'&&m.key==='holder-1'));
      const geometry = new THREE.BufferGeometry();
      geometry.setAttribute('position', new THREE.BufferAttribute(handle.pos, 3));
      geometry.setIndex(new THREE.BufferAttribute(handle.idx, 1));
      const mesh = new THREE.Mesh(geometry, new THREE.MeshBasicMaterial({ side: THREE.DoubleSide }));
      const ray = new THREE.Raycaster(new THREE.Vector3((h.x0+h.x1)/2, holder.y0-5, h.z1+1), new THREE.Vector3(0,0,-1));
      const empty = ray.intersectObject(mesh).length === 0;
      const edges = new Map(), ix = handle.idx;
      for (let i=0;i<ix.length;i+=3) for (const [a,b] of [[ix[i],ix[i+1]],[ix[i+1],ix[i+2]],[ix[i+2],ix[i]]]) {
        const key=a<b?`${a}:${b}`:`${b}:${a}`; edges.set(key,(edges.get(key)||0)+(a<b?1:-1));
      }
      const oriented = [...edges.values()].every(value=>value===0);
      geometry.dispose(); mesh.material.dispose();
      return { interior: MODEL.info.interior, body: [b.x1-b.x0,b.y1-b.y0,b.z1-b.z0], front: [f.x1-f.x0,f.z1-f.z0], depth: b.y1-holder.y0, handle: [h.x1-h.x0,holder.y0-h.y0,h.z1-h.z0], empty, oriented };
    });
    t.eq(result.interior,[69,220,65.38]);
    result.body.forEach((v,i)=>t.near(v,[76,227,67.38][i],0.01,'tray exterior'));
    result.front.forEach((v,i)=>t.near(v,[84.7,109][i],0.01,'front exterior'));
    t.near(result.depth,231,0.01,'drawer depth excluding pull');
    result.handle.forEach((v,i)=>t.near(v,[63,15.9,6][i],0.15,'pull dimensions'));
    t.ok(result.empty,'the curved pull has an open grip');
    t.ok(result.oriented,'the pull has consistent mesh winding');
  },
  'curved pull shape and grip width change a closed handle and survive project saving': async t => {
    await t.open(); await t.page.click('[data-design-tab="drawers"]'); await t.built();
    const before=await t.eval(()=>Array.from(MODEL.meshes.find(m=>m.key==='handle-1').pos));
    await t.prop('drawers.handleCurve',0.5); await t.prop('drawers.handleGrip',4);
    const r=await t.eval(()=>{
      const m=MODEL.meshes.find(m=>m.key==='handle-1'), edges=new Map();
      for(let i=0;i<m.idx.length;i+=3)for(const [a,b] of [[m.idx[i],m.idx[i+1]],[m.idx[i+1],m.idx[i+2]],[m.idx[i+2],m.idx[i]]]){
        const k=a<b?`${a}:${b}`:`${b}:${a}`,v=edges.get(k)||[0,0];v[0]++;v[1]+=a<b?1:-1;edges.set(k,v);
      }
      const b=meshBounds([m]);
      return {positions:Array.from(m.pos),size:[b.x1-b.x0,b.z1-b.z0],closed:[...edges.values()].every(([n,w])=>n===2&&w===0)};
    });
    t.ok(r.closed,'the customized grip is closed and consistently wound');
    t.ok(r.positions.some((v,i)=>Math.abs(v-before[i])>0.1),'the adjustable shape changes the mesh');
    t.near(r.size[0],63,0.02,'custom handle width'); t.near(r.size[1],6,0.02,'custom handle height');
    await t.prop('drawers.handleCurve',1); t.eq(await t.eval(()=>L.drawers.handleCurve),0.5,'invalid curvature is rejected');
    t.ok((await t.eval(()=>$('#st-msg').textContent)).includes('between 0 and 0.5'),'invalid curvature is explained');
    await t.prop('drawers.handleGrip',10); t.eq(await t.eval(()=>L.drawers.handleGrip),4,'a grip that folds around the curve is rejected');
    t.ok((await t.eval(()=>$('#st-msg').textContent)).includes('too wide for this curve'),'unsafe grip explains how to fix it');
    await t.prop('drawers.handleGrip',30); t.eq(await t.eval(()=>L.drawers.handleGrip),4,'oversized grip is rejected');
    await t.act('saveProject'); await t.page.fill('#dlg input[name="name"]','Custom handle'); await t.confirm();
    await t.prop('drawers.handleCurve',0);
    await t.act('openDlg');
    const id=await t.eval(()=>SAVED.labels.find(x=>x.name==='Custom handle').id);
    await t.page.selectOption('#dlg select[name="id"]',id); await t.confirm();
    t.eq(await t.eval(()=>[L.drawers.handleCurve,L.drawers.handleGrip]),[0.5,4],'project restores customized handle');
  },
  'adjustable holder lips retain insertion clearance and limit label depth': async t => {
    await t.open(); await t.prop('size.t',4);
    await t.page.click('[data-design-tab="drawers"]'); await t.built();
    const oldDepth=await t.eval(()=>{const b=meshBounds(MODEL.meshes.filter(m=>m.key.startsWith('label-1-')));return b.y1-b.y0;});
    await t.prop('drawers.holderLipWidth',3); await t.prop('drawers.holderLipThickness',1.4);
    const r=await t.eval(()=>{
      const lip=meshBounds(MODEL.meshes.filter(m=>m.name==='Label holder left lip 1-1'));
      const label=MODEL.meshes.filter(m=>m.key.startsWith('label-1-')), b=meshBounds(label);
      const holder=MODEL.meshes.filter(m=>m.key==='holder-1');
      const overlap=(a,b)=>{a=meshBounds([a]);b=meshBounds([b]);return ['x','y','z'].every(k=>Math.min(a[k+'1'],b[k+'1'])-Math.max(a[k+'0'],b[k+'0'])>0.001);};
      return {width:lip.x1-lip.x0,thickness:lip.y1-lip.y0,depth:b.y1-b.y0,clear:label.every(m=>holder.every(h=>!overlap(m,h)))};
    });
    t.near(r.width,3.2,0.001,'lip includes the 0.2 mm attachment overlap');
    t.near(r.thickness,1.4,0.001,'lip thickness');
    t.ok(r.depth<=1.901&&r.depth<oldDepth-0.4&&r.clear,'insert scales to the shallower slot without intersecting the holder');
    await t.prop('drawers.holderLipWidth',20); t.eq(await t.eval(()=>L.drawers.holderLipWidth),3,'lip wider than the holder permits is rejected');
    await t.prop('drawers.holderLipThickness',6); t.eq(await t.eval(()=>L.drawers.holderLipThickness),1.4,'invalid lip thickness is rejected');
    await t.act('saveProject'); await t.page.fill('#dlg input[name="name"]','Custom holder'); await t.confirm();
    await t.prop('drawers.holderLipWidth',1);
    await t.act('openDlg'); const id=await t.eval(()=>SAVED.labels.find(x=>x.name==='Custom holder').id);
    await t.page.selectOption('#dlg select[name="id"]',id); await t.confirm();
    t.eq(await t.eval(()=>[L.drawers.holderLipWidth,L.drawers.holderLipThickness]),[3,1.4],'project restores customized holder');
  },
  'front and top-loading holder are attached to the drawer, not the label': async t => {
    await t.open(); await t.page.click('[data-design-tab="drawers"]'); await t.built();
    const r=await t.eval(()=>{
      const tray=MODEL.meshes.find(m=>m.key==='drawer-1'), front=MODEL.meshes.find(m=>m.key==='front-1');
      const holder=MODEL.meshes.filter(m=>m.key==='holder-1'),joins=MODEL.meshes.filter(m=>m.name==='Front attachment 1-1'),label=MODEL.meshes.filter(m=>m.key.startsWith('label-1-'));
      const left=meshBounds([holder.find(m=>m.name.startsWith('Label holder left wall'))]),right=meshBounds([holder.find(m=>m.name.startsWith('Label holder right wall'))]),stop=meshBounds([holder.find(m=>m.name.startsWith('Label holder lower stop'))]);
      const overlap=(a,b)=>{a=meshBounds([a]);b=meshBounds([b]);return ['x','y','z'].every(k=>Math.min(a[k+'1'],b[k+'1'])-Math.max(a[k+'0'],b[k+'0'])>0.001);};
      const attached=new Set([front]),rest=[tray,...holder,...joins];
      let changed=true;
      while(changed){changed=false;for(const m of rest)if(!attached.has(m)&&[...attached].some(a=>overlap(a,m))){attached.add(m);changed=true;}}
      const ray=new THREE.Raycaster(new THREE.Vector3((left.x1+right.x0)/2,(left.y0+left.y1)/2,left.z1+1),new THREE.Vector3(0,0,-1));
      const hits=holder.flatMap(m=>{const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.BufferAttribute(m.pos,3));g.setIndex(new THREE.BufferAttribute(m.idx,1));const material=new THREE.MeshBasicMaterial({side:THREE.DoubleSide}),object=new THREE.Mesh(g,material);const intersections=ray.intersectObject(object);g.dispose();material.dispose();return intersections;});
      return {width:right.x0-left.x1,height:left.z1-stop.z1,attached:attached.size===rest.length+1,openTop:hits.length>0&&Math.min(...hits.map(h=>h.distance))>left.z1-stop.z1,
        grouped:[tray,front,...holder,...joins].every(m=>m.assemblyKey==='drawer-1'),
        separate:label.length>0&&label.every(m=>m.assemblyKey==='label-1'&&![front,...holder,...joins].some(part=>overlap(m,part))),
        labelTop:meshBounds(label).z1,slotTop:left.z1};
    });
    t.near(r.width,65,0.01,'STEP-inspired holder opening width');
    t.near(r.height,99,0.01,'STEP-inspired holder opening height');
    t.ok(r.attached&&r.grouped&&r.openTop,'front and holder overlap, export with the drawer, and allow top insertion');
    t.ok(r.separate&&r.labelTop<=r.slotTop+0.001,'the insert remains separate and fits the open-top slot');
  },
  'front overlaps each housing opening on three sides without colliding when closed': async t => {
    await t.open(); await t.act('newDrawers'); await t.prop('drawers.rows',2); await t.prop('drawers.frontThickness',5);
    await t.eval(()=>{L.drawers.pullOut=0.1;scheduleBuild();}); await t.built();
    for (const construction of ['single','modular']) {
      await t.prop('drawers.housing',construction);
      const r=await t.eval(()=>{
        const d=L.drawers,dim=drawerDimensions(d), wall=dim.housingWall, gap=d.connectors?d.connectorClearance:0, out=[];
        for(let i=0;i<d.columns*d.rows;i++){
          const row=Math.floor(i/d.columns),col=i%d.columns;
          const x=d.housing==='single'?wall+col*(dim.openW+wall):col*(dim.moduleW+gap)+wall;
          const z=d.housing==='single'?wall+row*(dim.openH+wall):row*(dim.moduleH+gap)+wall;
          const f=meshBounds([MODEL.meshes.find(m=>m.name===`Front plate ${row+1}-${col+1}`)]);
          out.push([x-f.x0,f.x1-(x+dim.openW),f.z1-(z+dim.openH),f.z0-z,f.y1]);
        }
        return {out,thickness:d.frontThickness,clearance:d.clearance};
      });
      for(const f of r.out){
        f.slice(0,3).forEach(v=>t.near(v,r.thickness,0.001,'front overlap'));
        t.near(f[3],r.clearance,0.001,'bottom remains within the opening');
        t.ok(f[4]<0,'the overlapping face remains in front of the housing when closed');
      }
    }
  },
  'rounded and chamfered tray edges and top-opening slots form closed printable geometry': async t => {
    await t.open(); await t.act('newDrawers');
    await t.prop('drawers.slotCount',3); await t.prop('drawers.slotStart',25); await t.prop('drawers.slotSpacing',30);
    let roundedVertices=0;
    for(const style of ['round','chamfer']) {
      await t.prop('drawers.outsideCorner',style); await t.prop('drawers.insideCorner',style);
      const r=await t.eval(()=>{
        const m=MODEL.meshes.find(x=>x.key==='drawer-1'),d=L.drawers,b=meshBounds([m]),edges=new Map();
        for(let i=0;i<m.idx.length;i+=3)for(const [a,b] of [[m.idx[i],m.idx[i+1]],[m.idx[i+1],m.idx[i+2]],[m.idx[i+2],m.idx[i]]]){
          const k=a<b?`${a}:${b}`:`${b}:${a}`,v=edges.get(k)||[0,0];v[0]++;v[1]+=a<b?1:-1;edges.set(k,v);
        }
        const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.BufferAttribute(m.pos,3));g.setIndex(new THREE.BufferAttribute(m.idx,1));
        const object=new THREE.Mesh(g,new THREE.MeshBasicMaterial({side:THREE.DoubleSide}));
        const ray=(y,z)=>new THREE.Raycaster(new THREE.Vector3(b.x0+d.wall+0.01,y,z),new THREE.Vector3(-1,0,0)).intersectObject(object)[0];
        const samples=Array.from({length:d.slotCount},(_,i)=>ray(b.y0+d.wall+d.slotStart+i*d.slotSpacing,b.z1-d.slotHeight/2).point.x);
        const normal=ray(b.y0+d.wall+d.slotStart+d.slotWidth+2,b.z1-d.slotHeight/2).point.x;
        g.dispose();object.material.dispose();
        return {closed:[...edges.values()].every(([n,w])=>n===2&&w===0),samples,normal,expected:b.x0+d.wall-d.slotDepth,wall:b.x0+d.wall,vertices:m.pos.length};
      });
      t.ok(r.closed,`${style} tray is watertight and consistently oriented`);
      r.samples.forEach(v=>t.near(v,r.expected,0.002,'slot cut depth'));
      t.near(r.normal,r.wall,0.002,'wall remains between slots');
      if(style==='round') roundedVertices=r.vertices; else t.ok(r.vertices<roundedVertices,'chamfered corners have a distinct profile');
    }
    await t.prop('drawers.perforation.sides','hex');
    t.ok(await t.eval(()=>drawerMeshIsClosed(MODEL.meshes.find(m=>m.key==='drawer-1'))&&MODEL.warnings.some(w=>w.includes('side perforations were omitted'))),'side holes crossing slots are omitted with a warning and the tray remains closed');
    await t.prop('drawers.slotDepth',4); t.eq(await t.eval(()=>L.drawers.slotDepth),1.5,'slots cannot cut through the outer wall');
    await t.prop('drawers.slotSpacing',1); t.eq(await t.eval(()=>L.drawers.slotSpacing),30,'overlapping slots are rejected');
  },
  'mixed edge styles and slot boundary settings produce closed trays or a clear validation error': async t => {
    await t.open();
    const results=await t.eval(()=>{
      const cases=[
        {outsideRadius:0,insideRadius:1,outsideCorner:'round',insideCorner:'chamfer'},
        {outsideRadius:1,insideRadius:0,outsideCorner:'chamfer',insideCorner:'round'},
        {outsideRadius:1,insideRadius:1,outsideCorner:'round',insideCorner:'chamfer'},
        {outsideRadius:1,insideRadius:1,slotStart:2.3},
        {outsideRadius:1,insideRadius:1,slotStart:217.7}
      ];
      return cases.map(settings=>{
        const doc=drawerDefaults(),d=doc.drawers;
        Object.assign(d,{slotCount:1,...settings});
        try {
          validateDrawerSystem(d);
          const dim=drawerDimensions(d);
          const mesh=drawerDetailedTray('test','test',1,dim.trayW,dim.trayD,dim.trayH,d.wall,d.floor,d.perforation,d);
          return {closed:drawerMeshIsClosed(mesh)};
        } catch(e) { return {error:e.message}; }
      });
    });
    for(const result of results.slice(0,3)) t.ok(result.closed,`mixed edge styles must be closed: ${JSON.stringify(result)}`);
    for(const result of results.slice(3)) t.ok(result.closed || (result.error && result.error.includes('slot')),`slot boundary must be closed or rejected: ${JSON.stringify(result)}`);
  },
  'older saved drawers retain their original dimensions and handle': async t => {
    await t.open();
    const result=await t.eval(()=>{
      const old=drawerDefaults(); Object.assign(old.drawers,{preset:'sleeved',width:68,depth:93,height:18,wall:2,floor:2,handle:'bar',handleWidth:26,handleHeight:6,handleDepth:4,handleZ:-4,labelWidth:42,labelHeight:8});
      delete old.drawers.frontExtraWidth; delete old.drawers.frontExtraHeight; delete old.drawers.frontThickness;
      delete old.drawers.frontOverlap; delete old.drawers.insideRadius; delete old.drawers.outsideRadius;
      delete old.drawers.perforation;
      delete old.drawers.handleCurve; delete old.drawers.handleGrip; delete old.drawers.holderLipWidth; delete old.drawers.holderLipThickness;
      const restored=normalizeDrawerSystem(old), dims=drawerDimensions(restored.drawers);
      const thin=clone(restored.drawers); thin.wall=0.3; validateDrawerSystem(thin);
      return [restored.drawers.handle,dims.drawerW,dims.drawerD,dims.drawerH,restored.drawers.perforation.floor,restored.drawers.perforation.sides,restored.drawers.labelWidth,restored.drawers.labelHeight,restored.drawers.handleCurve,restored.drawers.handleGrip,restored.drawers.holderLipWidth,restored.drawers.holderLipThickness,restored.drawers.frontOverlap,restored.drawers.insideRadius,restored.drawers.outsideRadius];
    });
    t.eq(result,['bar',72,97,20,'solid','solid',42,8,0,0,0,0.8,false,0,0]);
  },
  'label fit accounts for insert depth as well as width and height': async t => {
    await t.open();
    const r=await t.eval(async()=>{
      const doc=drawerDefaults(),label=clone(L);
      Object.assign(label.size,{w:40,h:50,t:4});
      doc.drawers.labels=[{label,labelId:'',labelName:'Thick insert'},null];
      doc.drawers.labelFit='original';
      let error='';try{await buildDrawerSystem(doc);}catch(e){error=e.message;}
      doc.drawers.labelFit='fit';
      const model=await buildDrawerSystem(doc),b=meshBounds(model.meshes.filter(m=>m.key.startsWith('label-1-')));
      return {error,depth:b.y1-b.y0};
    });
    t.ok(/does not fit.*insert depth/.test(r.error),'original-size inserts that are too thick are rejected');
    t.ok(r.depth<=2.501,'scale-to-fit also reduces the insert depth');
  },
  'floor and side patterns cut watertight holes independently': async t => {
    await t.open(); await t.act('newDrawers');
    await t.prop('drawers.perforation.sides','hex');
    const r=await t.eval(()=>{
      const m=MODEL.meshes.find(m=>m.role==='tray'),b=meshBounds([m]),d=L.drawers;
      const geometry=new THREE.BufferGeometry();geometry.setAttribute('position',new THREE.BufferAttribute(m.pos,3));geometry.setIndex(new THREE.BufferAttribute(m.idx,1));
      const object=new THREE.Mesh(geometry,new THREE.MeshBasicMaterial({side:THREE.DoubleSide}));
      const hits=(origin,direction,far)=>{const ray=new THREE.Raycaster(new THREE.Vector3(...origin),new THREE.Vector3(...direction),0,far);return ray.intersectObject(object).length;};
      const midX=(b.x0+b.x1)/2,midY=(b.y0+b.y1)/2,midZ=b.z0+d.floor+d.height/2;
      const result={floor:hits([midX,midY,b.z0-1],[0,0,1],d.floor+2),side:hits([b.x0-1,midY,midZ],[1,0,0],d.wall+2),border:hits([b.x0+0.5,b.y0+0.5,b.z0-1],[0,0,1],d.floor+2)};
      const edges=new Map();
      for(let i=0;i<m.idx.length;i+=3)for(const [a,b] of [[m.idx[i],m.idx[i+1]],[m.idx[i+1],m.idx[i+2]],[m.idx[i+2],m.idx[i]]]){
        const k=a<b?`${a}:${b}`:`${b}:${a}`,v=edges.get(k)||[0,0];v[0]++;v[1]+=a<b?1:-1;edges.set(k,v);
      }
      result.closed=[...edges.values()].every(([n,w])=>n===2&&w===0);
      geometry.dispose();object.material.dispose();return result;
    });
    t.eq([r.floor,r.side],[0,0],'both patterns make through-holes');
    t.ok(r.border>0&&r.closed,'the border remains solid and the perforated tray is watertight and oriented');
    await t.prop('drawers.perforation.floor','solid');
    t.eq(await t.eval(()=>[L.drawers.perforation.floor,L.drawers.perforation.sides]),['solid','hex']);
  },
  'all divider patterns make closed side perforations': async t => {
    await t.open(); await t.act('newDrawers'); await t.prop('drawers.perforation.floor','solid');
    for (const kind of ['hex','circle','square','diamond','slot']) {
      await t.prop('drawers.perforation.sides',kind);
      const r=await t.eval(()=>{
        const m=MODEL.meshes.find(m=>m.role==='tray'),b=meshBounds([m]),d=L.drawers,edges=new Map();
        for(let i=0;i<m.idx.length;i+=3)for(const [a,b] of [[m.idx[i],m.idx[i+1]],[m.idx[i+1],m.idx[i+2]],[m.idx[i+2],m.idx[i]]]){
          const k=a<b?`${a}:${b}`:`${b}:${a}`,v=edges.get(k)||[0,0];v[0]++;v[1]+=a<b?1:-1;edges.set(k,v);
        }
        const geometry=new THREE.BufferGeometry();geometry.setAttribute('position',new THREE.BufferAttribute(m.pos,3));geometry.setIndex(new THREE.BufferAttribute(m.idx,1));
        const mesh=new THREE.Mesh(geometry,new THREE.MeshBasicMaterial({side:THREE.DoubleSide}));
        const ray=new THREE.Raycaster(new THREE.Vector3(b.x0-1,(b.y0+b.y1)/2,b.z0+d.floor+d.height/2-1),new THREE.Vector3(1,0,0),0,d.wall+2);
        const holes=ray.intersectObject(mesh).length===0;geometry.dispose();mesh.material.dispose();
        return {closed:[...edges.values()].every(([n,w])=>n===2&&w===0),holes};
      });
      t.ok(r.closed&&r.holes,`${kind} cuts an oriented, watertight side hole: ${JSON.stringify(r)}`);
    }
  },
  'project tabs save and restore their independent designs': async t => {
    await t.open();
    await t.prop('size.w',80);
    await t.page.click('[data-design-tab="drawers"]'); await t.built();
    await t.prop('drawers.width',75);
    await t.page.click('[data-design-tab="divider"]'); await t.built();
    await t.page.click('#props [data-act="fitDrawer"]'); await t.built();
    t.eq(await t.eval(()=>[L.size.w,L.size.h]),[74.3,64.68]);
    await t.page.click('[data-design-tab="label"]'); await t.built();
    t.eq(await t.eval(()=>L.size.w),80,'switching tabs preserves the label');
    await t.page.click('#props [data-act="fitDrawer"]'); await t.built();
    t.eq(await t.eval(()=>[L.size.w,L.size.h]),[64.79,98.89],'label sizes to configured holder with insertion clearance');
    await t.act('saveProject'); await t.page.fill('#dlg input[name="name"]','Test project'); await t.confirm();
    await t.page.waitForFunction(()=>SAVED.labels.some(x=>x.name==='Test project'&&x.label.kind==='project'));
    await t.prop('size.w',50);
    await t.act('openDlg');
    const id=await t.eval(()=>SAVED.labels.find(x=>x.name==='Test project').id);
    await t.page.selectOption('#dlg select[name="id"]',id); await t.confirm();
    t.eq(await t.eval(()=>[L.kind,L.size.w,L.size.h]),['label',64.79,98.89]);
    await t.page.click('[data-design-tab="drawers"]'); await t.built();
    t.eq(await t.eval(()=>[L.drawers.width,L.drawers.labels[0].labelId]),[75,'__project']);
    await t.page.click('[data-design-tab="divider"]'); await t.built();
    t.eq(await t.eval(()=>[L.size.w,L.size.h]),[74.3,64.68]);
    await t.page.waitForTimeout(2200); await t.open();
    t.eq(await t.eval(()=>[L.kind,L.size.w,PROJECT.tabs.drawers.doc.drawers.width]),['divider',74.3,75],'autosave restores all tabs');
  },
  'project labels scale into a fixed holder and update when the label changes': async t => {
    await t.open();
    await t.page.click('[data-design-tab="drawers"]'); await t.built();
    const sizes=()=>t.eval(()=>{
      const left=meshBounds(MODEL.meshes.filter(m=>/Label holder left wall 1-1/.test(m.name)));
      const right=meshBounds(MODEL.meshes.filter(m=>/Label holder right wall 1-1/.test(m.name)));
      const stop=meshBounds(MODEL.meshes.filter(m=>/Label holder lower stop 1-1/.test(m.name)));
      const label=meshBounds(MODEL.meshes.filter(m=>m.key.startsWith('label-1-')));
      return {holder:[right.x0-left.x1,left.z1-stop.z1],label:[label.x1-label.x0,label.z1-label.z0]};
    });
    const before=await sizes();
    t.near(before.holder[0],65,0.001); t.near(before.holder[1],99,0.001);
    t.ok(before.label[0]<=65.001&&before.label[1]<=99.001,'label fits the fixed holder');
    await t.page.click('[data-design-tab="label"]'); await t.built();
    await t.prop('size.w',40); await t.prop('size.h',8);
    await t.page.click('[data-design-tab="drawers"]'); await t.built();
    const after=await sizes();
    t.near(after.holder[0],65,0.001); t.near(after.holder[1],99,0.001);
    t.ok(after.label[1]<before.label[1]-20,'drawer uses the updated project label');
  },
  'each drawer views its assigned label in its own slot': async t => {
    await t.open(); await t.act('saveAs'); await t.page.fill('#dlg input[name="name"]','Saved insert'); await t.confirm();
    const id=await t.eval(()=>SAVED.labels.find(x=>x.name==='Saved insert').id);
    await t.prop('size.w',40);
    await t.page.click('[data-design-tab="drawers"]'); await t.built();
    await t.page.selectOption('[data-drawer-label="1"]',id); await t.built();
    await t.eval(()=>{for(const m of MESHES)if(m.key.startsWith('label-2-'))LAYERS_OFF.add(m.key);draw3D();});
    await t.page.click('[data-drawer-focus="1"]');
    const r=await t.eval(()=>{
      const labels=MESHES.filter(m=>m.key.startsWith('label-2-')), bounds=meshBounds(labels), target=V3.controls.target;
      let visible=false;
      for(const x of [0.3,0.5,0.7])for(const z of [0.3,0.5,0.7]){
        const ray=new THREE.Raycaster(new THREE.Vector3(bounds.x0+(bounds.x1-bounds.x0)*x,V3.camera.position.y,bounds.z0+(bounds.z1-bounds.z0)*z),new THREE.Vector3(0,1,0));
        const hit=ray.intersectObjects(V3.group.children)[0];
        if(hit&&hit.object.userData.key.startsWith('label-2-'))visible=true;
      }
      return {selected:L.drawers.labels.map(x=>x&&x.labelId),view:PREFS.view,visible,
        targetX:target.x,slot:meshBounds(MESHES.filter(m=>m.key==='holder-2')),
        orientation:[V3.camera.position.x-target.x,V3.camera.position.y<target.y,V3.camera.position.z-target.z],
        separate:labels.every(m=>m.assemblyKey==='label-2'),assignedWidth:L.drawers.labels[1].label.size.w};
    });
    t.eq(r.selected,['__project',id]); t.eq(r.view,'3d');
    t.ok(r.visible&&r.separate,'the chosen insert is visible in front of its slot and remains a separate export object');
    t.near(r.targetX,(r.slot.x0+r.slot.x1)/2,0.001,'view targets the second drawer');
    t.near(r.orientation[0],0,0.001); t.ok(r.orientation[1]); t.near(r.orientation[2],0,0.001);
    t.eq(r.assignedWidth,76,'saved labels retain their selected snapshot');
    await t.eval(id=>{SAVED.labels=SAVED.labels.filter(x=>x.id!==id);renderProps();},id);
    t.eq(await t.page.inputValue('[data-drawer-label="1"]'),'__current','a deleted saved label remains visibly assigned as its copied snapshot');
    await t.page.click('[data-drawer-focus="1"]');
    await t.page.selectOption('[data-drawer-label="1"]',''); await t.built();
    await t.page.click('[data-drawer-focus="1"]');
    t.ok((await t.eval(()=>$('#st-msg').textContent)).includes('Choose a label'),'empty slots give actionable guidance');
  },
  'saving a standalone drawer captures its project label': async t => {
    await t.open(); await t.prop('size.w',52);
    await t.page.click('[data-design-tab="drawers"]'); await t.built();
    await t.act('saveAs'); await t.page.fill('#dlg input[name="name"]','Standalone drawer'); await t.confirm();
    await t.page.waitForFunction(()=>SAVED.labels.some(x=>x.name==='Standalone drawer'));
    const stored=await t.eval(()=>SAVED.labels.find(x=>x.name==='Standalone drawer').label.drawers.labels[0]);
    t.eq([stored.labelId,stored.label.size.w],['',52],'standalone copy does not depend on another project');
  },
  'an unsupported project leaves the current design intact': async t => {
    await t.open(); await t.prop('size.w',81);
    const result=await t.eval(()=>{
      const current=PROJECT;
      const opened=openLabel({kind:'project',schema:99,active:'label',tabs:{}},'bad');
      return {opened,unchanged:PROJECT===current,width:L.size.w,message:$('#st-msg').textContent};
    });
    t.eq([result.opened,result.unchanged,result.width],[false,true,81]);
    t.ok(result.message.includes('Could not open project'),'the failure is shown to the user');
  },
  'new drawer system builds printable trays and reports the interior and outside dimensions': async t => {
    await t.open();
    await t.act('newDrawers');
    const r = await t.eval(() => ({
      kind: MODEL.kind,
      schema: L.schema,
      trays: MODEL.meshes.filter(m => /^Drawer /.test(m.name)).length,
      interior: MODEL.info.interior,
      outside: MODEL.info.outside,
      closed: MODEL.meshes.every(m => {
        const edges = new Map(), p = m.pos, ix = m.idx;
        for (let i = 0; i < ix.length; i += 3) for (const [a,b] of [[ix[i],ix[i+1]],[ix[i+1],ix[i+2]],[ix[i+2],ix[i]]]) {
          const k = a < b ? `${a}:${b}` : `${b}:${a}`; edges.set(k,(edges.get(k)||0)+1);
        }
        return p.length > 0 && [...edges.values()].every(n=>n===2);
      }),
    }));
    t.eq([r.kind,r.schema,r.trays,r.interior],[ 'drawers',1,2,[69,220,65.38] ]);
    t.ok(r.outside[0] > r.interior[0] && r.closed, 'all component meshes are closed');
  },
  'single housing has repeated openings and omits modular connectors when selected': async t => {
    await t.open();
    await t.act('newDrawers');
    await t.prop('drawers.housing','single');
    await t.prop('drawers.columns',3);
    await t.prop('drawers.rows',2);
    await t.prop('drawers.connectors',false);
    const r = await t.eval(() => {
      const d=L.drawers,m=MODEL.meshes.find(m=>m.role==='housing'),dim=drawerDimensions(d);
      const geometry=new THREE.BufferGeometry();geometry.setAttribute('position',new THREE.BufferAttribute(m.pos,3));geometry.setIndex(new THREE.BufferAttribute(m.idx,1));
      const mesh=new THREE.Mesh(geometry,new THREE.MeshBasicMaterial({side:THREE.DoubleSide})),ow=dim.openW,oh=dim.openH,wall=dim.housingWall;
      let openings=true;
      for(let c=0;c<d.columns;c++)for(let row=0;row<d.rows;row++){
        const x=wall+c*(ow+wall)+ow/2,z=wall+row*(oh+wall)+oh/2;
        const ray=new THREE.Raycaster(new THREE.Vector3(x,-1,z),new THREE.Vector3(0,1,0),0,dim.housingD+2);
        const hits=ray.intersectObject(mesh);openings=openings&&hits.length>=2&&hits.every(hit=>hit.point.y>=dim.housingD-wall-0.001);
      }
      const edges=new Map();
      for(let i=0;i<m.idx.length;i+=3)for(const [a,b] of [[m.idx[i],m.idx[i+1]],[m.idx[i+1],m.idx[i+2]],[m.idx[i+2],m.idx[i]]]){
        const k=a<b?`${a}:${b}`:`${b}:${a}`;edges.set(k,(edges.get(k)||0)+(a<b?1:-1));
      }
      geometry.dispose();mesh.material.dispose();
      return {drawers:MODEL.meshes.filter(m=>/^Drawer /.test(m.name)).length,modules:MODEL.meshes.filter(m=>/^Module /.test(m.name)).length,
        connectors:MODEL.meshes.filter(m=>/connector/i.test(m.name)).length,housing:MODEL.info.outside,interior:[d.width,d.height],
        labels:d.labels.length,shells:MODEL.meshes.filter(m=>m.role==='housing').length,closed:drawerMeshIsClosed(m),oriented:[...edges.values()].every(v=>v===0),openings};
    });
    t.eq([r.drawers,r.modules,r.connectors,r.labels],[6,0,0,6]);
    t.ok(r.housing[0] > 3*r.interior[0] && r.housing[2] > 2*r.interior[1] && r.shells===1 && r.closed && r.oriented && r.openings, 'one closed housing includes the openings and shared walls');
  },
  'handle choices rebuild matching features': async t => {
    await t.open();
    await t.act('newDrawers');
    for (const [style,label] of [['loop','Curved pull handle'],['square','Square pull handle'],['angled','Angled pull handle'],['bar','Bar handle'],['knob','Knob'],['recessed','Recessed grip frame'],['none','']]) {
      await t.prop('drawers.handle',style);
      const count = await t.eval(s => MODEL.meshes.filter(m => s && m.name.includes(s)).length,label);
      t.eq(count,style==='none'?0:style==='recessed'?6:2,`${style} handle count`);
    }
  },
  'all handle styles flatten at the drawer bottom and remain closed': async t => {
    await t.open(); await t.act('newDrawers');
    for(const style of ['loop','square','angled','bar','knob','recessed']){
      await t.prop('drawers.handle',style); await t.prop('drawers.handleZ',-53.5);
      const r=await t.eval(()=>{
        const tray=meshBounds([MODEL.meshes.find(m=>m.key==='drawer-1')]);
        const handles=MODEL.meshes.filter(m=>m.key==='handle-1');
        const closed=handles.every(m=>{const e=new Map();for(let i=0;i<m.idx.length;i+=3)for(const [a,b] of [[m.idx[i],m.idx[i+1]],[m.idx[i+1],m.idx[i+2]],[m.idx[i+2],m.idx[i]]]){
          const k=a<b?`${a}:${b}`:`${b}:${a}`,v=e.get(k)||[0,0];v[0]++;v[1]+=a<b?1:-1;e.set(k,v);}return [...e.values()].every(([n,w])=>n===2&&w===0);});
        return {bottom:meshBounds(handles).z0,tray:tray.z0,closed};
      });
      t.near(r.bottom,r.tray,0.001,`${style} is flat with the tray bottom`);
      t.ok(r.closed,`${style} has closed, oriented geometry after trimming`);
      await t.prop('drawers.handleZ',-51.5);
    }
  },
  'drawer actions size project label and divider for their actual slots': async t => {
    const built=async step=>{try { await t.built(); } catch(e) { throw new Error(`${step}: ${await t.eval(()=>BUILD_ERR)}; ${e.message}`); }};
    await t.open(); await t.prop('size.t',4); await t.page.click('[data-design-tab="drawers"]'); await t.built();
    await t.prop('drawers.slotCount',2);
    await t.page.click('[data-act="fitProjectLabel"]'); await built('fit label');
    t.eq(await t.eval(()=>L.kind),'label');
    t.eq(await t.eval(()=>[L.size.w,L.size.h]),[64.79,98.89]);
    t.ok(await t.eval(()=>L.size.t+Math.max(L.depth.symbol.raise,L.depth.text.raise)<=2.49),'label depth is reduced to fit');
    await t.page.click('[data-design-tab="drawers"]'); await built('return after label fit');
    try { await t.prop('drawers.labelFit','original'); } catch(e) { throw new Error(`original label fit: ${await t.eval(()=>BUILD_ERR)}; ${e.message}`); }
    await t.page.click('[data-act="fitProjectDivider"]'); await built('fit divider');
    t.eq(await t.eval(()=>[L.kind,L.size.w,L.size.h,L.size.t]),['divider',71.3,64.68,1.9]);
    t.ok(await t.eval(()=>{
      const d=projectDesign('drawers').drawers, bottom=d.height-d.slotHeight-d.clearance-L.size.h/2;
      return dividerOutline(L).flat().every(p=>p.Y/GU>=bottom-0.001 || Math.abs(p.X/GU)<=d.width/2-d.clearance+0.001);
    }),'the divider below the grooves fits between the inner side walls');
    await t.act('undo'); t.ok(await t.eval(()=>L.size.w!==71.3),'divider fitting can be undone');
    await t.act('redo'); t.eq(await t.eval(()=>L.size.w),71.3,'divider fitting can be redone');
    await t.page.click('[data-design-tab="drawers"]'); await built('return after divider fit');
    t.ok(await t.eval(()=>!BUILD_ERR),'the fitted project label builds at its original size');
    await t.prop('drawers.labelMode','none');
    await t.page.click('[data-act="fitProjectLabel"]');
    t.ok(await t.eval(()=>L.kind==='drawers' && $('#st-msg').textContent.includes('removable label holder')),'label fitting explains when a holder is unavailable');
  },
  'invalid dimensions are rejected and oversized warning mode identifies parts': async t => {
    await t.open();
    await t.act('newDrawers');
    const changed = await t.eval(() => {
      const before=L.drawers.width;
      const c=clone(L.drawers);c.width=0;
      try { validateDrawerSystem(c); return false; } catch (e) { return before===69&&/width/.test(e.message); }
    });
    t.ok(changed,'non-positive interior width is rejected');
    await t.prop('drawers.perforation.border',100);
    t.ok(await t.eval(()=>MODEL.warnings.some(w=>w.includes('No floor perforations fit'))),'a pattern that cannot fit is reported');
    await t.prop('drawers.printer.height',5);
    t.ok(await t.eval(() => MODEL.info.oversized.length>0),'oversized components are reported');
  },
  'housing build-volume checks use the back-down orientation': async t => {
    await t.open(); await t.act('newDrawers'); await t.prop('drawers.printer.height',150);
    t.ok(await t.eval(()=>MODEL.info.oversized.some(s=>s.startsWith('Housing '))), 'the housing depth is checked against build height');
    await t.prop('drawers.printer.height',340);
    t.ok(await t.eval(()=>!MODEL.info.oversized.some(s=>s.startsWith('Housing '))), 'the housing fits when the printer is tall enough');
  },
  'drawer documents save, reopen, autosave, undo and redo without changing dimensions': async t => {
    await t.open();
    await t.act('newDrawers');
    await t.prop('drawers.width',70);
    await t.act('undo');
    t.eq(await t.eval(()=>L.drawers.width),69,'undo restores interior width');
    await t.act('redo');
    t.eq(await t.eval(()=>L.drawers.width),70,'redo reapplies interior width');
    await t.prop('drawers.perforation.sides','square');
    await t.prop('drawers.slotCount',2);
    await t.prop('drawers.outsideCorner','chamfer');
    await t.act('saveAs');
    await t.page.fill('#dlg input[name="name"]','Test drawer system');
    await t.confirm();
    await t.page.waitForFunction(()=>SAVED.labels.some(x=>x.name==='Test drawer system'));
    await t.act('newLabel');
    await t.act('openDlg');
    const id=await t.eval(()=>SAVED.labels.find(x=>x.name==='Test drawer system').id);
    await t.page.selectOption('#dlg select[name="id"]',id);
    await t.confirm();
    t.eq(await t.eval(()=>[L.kind,L.schema,L.drawers.width]),['drawers',1,70],'saved drawer schema opens');
    t.eq(await t.eval(()=>L.drawers.perforation.sides),'square','saved perforation settings reopen');
    t.eq(await t.eval(()=>[L.drawers.slotCount,L.drawers.outsideCorner]),[2,'chamfer'],'saved slot and edge settings reopen');
    await t.page.waitForTimeout(1700);
    t.eq(await t.eval(()=>PREFS.autosave.label.kind),'drawers','autosave stores the drawer document');
  },
  'original-size saved labels that exceed the front are rejected': async t => {
    await t.open();
    await t.act('newDrawers');
    await t.page.selectOption('#props [data-p="drawers.labelFit"]','original');
    await t.page.waitForFunction(()=>/does not fit/.test(BUILD_ERR));
    t.ok(await t.eval(()=>MODEL===null),'invalid front geometry is not previewed as valid');
  },
  'automatic split mode refuses an oversized part when no safe split is available': async t => {
    await t.open();
    await t.act('newDrawers');
    await t.prop('drawers.perforation.floor','solid');
    await t.prop('drawers.printer.height',5);
    await t.eval(() => { L.drawers.printer.mode='split'; scheduleBuild(); });
    await t.page.waitForTimeout(100);
    const err=await t.eval(() => BUILD_ERR);
    t.ok(/could not be split into closed pieces|cut through its usable tray opening|attached features that cannot be safely split/i.test(err), `split mode refuses unsafe cuts: ${err}`);
  },
  'automatic splitting refuses perforated trays rather than filling holes': async t => {
    await t.open(); await t.act('newDrawers');
    await t.eval(()=>{L.drawers.housing='modular';L.drawers.printer.width=75;L.drawers.printer.mode='split';scheduleBuild();});
    await t.page.waitForFunction(()=>BUILD_ERR&&/perforated and cannot be safely split/.test(BUILD_ERR));
    t.ok(await t.eval(()=>MODEL===null),'unsafe perforated cuts do not produce an exportable model');
  },
  'automatic splitting refuses to detach the front and holder': async t => {
    await t.open(); await t.act('newDrawers');
    await t.eval(()=>{L.drawers.housing='modular';L.drawers.perforation.floor='solid';L.drawers.printer.width=75;L.drawers.printer.mode='split';scheduleBuild();});
    await t.page.waitForFunction(()=>BUILD_ERR&&/attached features that cannot be safely split/.test(BUILD_ERR));
    t.ok(await t.eval(()=>MODEL===null),'splitting does not detach the drawer features');
  },
  'automatic split mode creates closed, in-volume tray and housing pieces': async t => {
    await t.open();
    await t.act('newDrawers');
    await t.eval(() => { Object.assign(L.drawers, { housing:'modular',width:68, depth:93, height:18, wall:2, frontOverlap:false,frontExtraWidth:0, frontExtraHeight:0, outsideRadius:0,insideRadius:0,handle:'none', labelMode:'none', labelWidth:42, labelHeight:8 }); L.drawers.perforation.floor='solid'; scheduleBuild(); });
    await t.built();
    await t.prop('drawers.printer.width',70);
    await t.prop('drawers.printer.mode','split');
    const r=await t.eval(()=>({
      count:MODEL.meshes.filter(m=>/\(split \d+ of \d+\)$/.test(m.name)).length,
      assembled:!!MODEL.info.assembly,
      oversized:MODEL.info.oversized,
      closed:MODEL.meshes.every(m=>{
        const edges=new Map(),ix=m.idx;
        for(let i=0;i<ix.length;i+=3)for(const [a,b] of [[ix[i],ix[i+1]],[ix[i+1],ix[i+2]],[ix[i+2],ix[i]]]){
          const k=a<b?`${a}:${b}`:`${b}:${a}`;edges.set(k,(edges.get(k)||0)+1);
        }
        return [...edges.values()].every(n=>n===2);
      }),
      fits:MODEL.meshes.every(m=>{const b=meshBounds([drawerPrintMesh(m)]),p=L.drawers.printer;return b.x1-b.x0<=p.width-2*p.margin+1e-5&&b.y1-b.y0<=p.depth-2*p.margin+1e-5&&b.z1-b.z0<=p.height+1e-5;}),
    }));
    t.ok(r.count>0&&r.assembled&&r.closed&&r.fits,'split pieces are closed, fit all printer axes, and include assembly guidance');
    t.eq(r.oversized,[]);
  },
  'drawer export contains named assemblies, filament assignments and plate placements': async t => {
    await t.open();
    await t.act('newDrawers');
    const expected=await t.eval(()=>{const b=meshBounds([MODEL.meshes.find(m=>m.role==='housing')]);return [b.x1-b.x0,b.z1-b.z0,b.y1-b.y0];});
    const file=await t.download(()=>t.page.evaluate(()=>exportDrawers()));
    t.ok(file.name.endsWith('.3mf'),'drawer export has a 3MF filename');
    const entries=readZip(file.bytes),model=entries.get('3D/3dmodel.model')?.toString()||'',settings=entries.get('Metadata/model_settings.config')?.toString()||'';
    t.ok(model.includes('<item objectid=')&&settings.includes('<plate>'),'3MF contains plate instances and settings');
    t.ok(settings.includes('Drawer assembly 1-1')&&settings.includes('value="Housing"'),'3MF names drawer and housing assemblies');
    t.ok(settings.includes('Front plate 1-1')&&settings.includes('Curved pull handle 1-1'),'3MF includes the front and pull');
    t.ok(settings.includes('Removable label 1-1')&&settings.includes('key="extruder" value="1"'),'3MF preserves removable labels and filament slots');
    t.ok(settings.includes('transform="1 0 0 0 1 0 0 0 1'),'3MF includes placement transforms');
    const objects=[...settings.matchAll(/<object id="\d+">([\s\S]*?)<\/object>/g)].map(m=>m[1]);
    const drawer=objects.find(o=>o.includes('value="Drawer assembly 1-1"')),label=objects.find(o=>o.includes('value="Removable label 1-1"'));
    t.ok(drawer&&drawer.includes('value="Front plate 1-1"')&&drawer.includes('value="Label holder left wall 1-1"'),'the front and holder share the drawer export object');
    t.ok(label&&!label.includes('Label holder'),'the removable label is a separate export object');
    const id=settings.match(/<part id="(\d+)" subtype="normal_part">\s*<metadata key="name" value="Housing"/)?.[1];
    t.ok(id,'housing is exported as one named mesh');
    const objectModel=entries.get('3D/Objects/object_1.model').toString();
    const mesh=objectModel.match(new RegExp(`<object id="${id}"[^>]*>([\\s\\S]*?)</object>`))?.[1]||'';
    const vertices=[...mesh.matchAll(/<vertex x="([^"]+)" y="([^"]+)" z="([^"]+)"\s*\/>/g)].map(m=>m.slice(1).map(Number));
    t.ok(vertices.length>0,'housing vertices are present');
    const mins=[0,1,2].map(i=>Math.min(...vertices.map(v=>v[i]))),maxs=[0,1,2].map(i=>Math.max(...vertices.map(v=>v[i])));
    maxs.forEach((v,i)=>t.near(v-mins[i],expected[i],0.01,'exported housing print orientation'));
    for (const x of [mins[0],maxs[0]]) for (const y of [mins[1],maxs[1]])
      t.ok(vertices.some(v=>Math.abs(v[0]-x)<0.001&&Math.abs(v[1]-y)<0.001&&Math.abs(v[2]-mins[2])<0.001),'closed-back corners are on the build plate');
  },
};