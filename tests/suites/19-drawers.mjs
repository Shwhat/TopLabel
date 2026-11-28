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
        return p.length > 0 && [...edges.values()].every(n => n === 2);
      }),
    }));
    t.eq([r.kind,r.schema,r.trays,r.interior],[ 'drawers',1,2,[68,93,18] ]);
    t.ok(r.outside[0] > r.interior[0] && r.closed, 'all component meshes are closed');
  },
  'single housing has repeated openings and omits modular connectors when selected': async t => {
    await t.open();
    await t.act('newDrawers');
    await t.prop('drawers.housing','single');
    await t.prop('drawers.columns',3);
    await t.prop('drawers.rows',2);
    await t.prop('drawers.connectors',false);
    const r = await t.eval(() => ({
      drawers: MODEL.meshes.filter(m => /^Drawer /.test(m.name)).length,
      modules: MODEL.meshes.filter(m => /^Module /.test(m.name)).length,
      connectors: MODEL.meshes.filter(m => /connector/i.test(m.name)).length,
      housing: MODEL.info.outside,
      labels: L.drawers.labels.length,
    }));
    t.eq([r.drawers,r.modules,r.connectors,r.labels],[6,0,0,6]);
    t.ok(r.housing[0] > 3*L.drawers.width && r.housing[2] > 2*L.drawers.height, 'single housing dimensions include openings and shared walls');
  },
  'handle choices rebuild matching features': async t => {
    await t.open();
    await t.act('newDrawers');
    for (const [style,label] of [['bar','Bar handle'],['knob','Knob'],['recessed','Recessed grip frame'],['none','']]) {
      await t.prop('drawers.handle',style);
      const count = await t.eval(s => MODEL.meshes.filter(m => m.name.includes(s)).length,label);
      t.eq(count,style==='none'?0:style==='recessed'?6:2,`${style} handle count`);
    }
  },
  'invalid dimensions are rejected and oversized warning mode identifies parts': async t => {
    await t.open();
    await t.act('newDrawers');
    const changed = await t.eval(() => {
      const before=L.drawers.width;
      const c=clone(L.drawers);c.width=0;
      try { validateDrawerSystem(c); return false; } catch (e) { return before===68&&/width/.test(e.message); }
    });
    t.ok(changed,'non-positive interior width is rejected');
    await t.prop('drawers.printer.height',5);
    t.ok(await t.eval(() => MODEL.info.oversized.length>0),'oversized components are reported');
  },
  'drawer documents save, reopen, autosave, undo and redo without changing dimensions': async t => {
    await t.open();
    await t.act('newDrawers');
    await t.prop('drawers.width',70);
    await t.act('undo');
    t.eq(await t.eval(()=>L.drawers.width),68,'undo restores interior width');
    await t.act('redo');
    t.eq(await t.eval(()=>L.drawers.width),70,'redo reapplies interior width');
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
    await t.prop('drawers.printer.height',5);
    await t.eval(() => { L.drawers.printer.mode='split'; scheduleBuild(); });
    await t.page.waitForTimeout(100);
    t.ok(await t.eval(() => /cut through its usable tray opening/i.test(BUILD_ERR)), 'split mode does not cut through usable tray space');
  },
  'automatic split mode creates closed, in-volume tray and housing pieces': async t => {
    await t.open();
    await t.act('newDrawers');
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
      fits:MODEL.meshes.every(m=>{const b=meshBounds([m]),p=L.drawers.printer;return b.x1-b.x0<=p.width-2*p.margin+1e-5&&b.y1-b.y0<=p.depth-2*p.margin+1e-5&&b.z1-b.z0<=p.height+1e-5;}),
    }));
    t.ok(r.count>0&&r.assembled&&r.closed&&r.fits,'split pieces are closed, fit all printer axes, and include assembly guidance');
    t.eq(r.oversized,[]);
  },
  'drawer export contains named assemblies, filament assignments and plate placements': async t => {
    await t.open();
    await t.act('newDrawers');
    const file=await t.download(()=>t.page.evaluate(()=>exportDrawers()));
    t.ok(file.name.endsWith('.3mf'),'drawer export has a 3MF filename');
    const entries=readZip(file.bytes),model=entries.get('3D/3dmodel.model')?.toString()||'',settings=entries.get('Metadata/model_settings.config')?.toString()||'';
    t.ok(model.includes('<item objectid=')&&settings.includes('<plate>'),'3MF contains plate instances and settings');
    t.ok(settings.includes('Drawer assembly 1-1')&&settings.includes('Module left wall 1-1'),'3MF names drawer and housing assemblies');
    t.ok(settings.includes('Removable label 1-1')&&settings.includes('key="extruder" value="1"'),'3MF preserves removable labels and filament slots');
    t.ok(settings.includes('transform="1 0 0 0 1 0 0 0 1'),'3MF includes placement transforms');
  },
};