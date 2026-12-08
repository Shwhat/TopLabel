// Exports: Bambu 3MF, standard 3MF, STL, STL per color. Files are unpacked and checked with Python.
import { execFileSync } from 'child_process';
import fs from 'fs';
import os from 'os';
import path from 'path';

const check = `
import sys, zipfile, json, struct, collections
import xml.etree.ElementTree as ET
p = sys.argv[1]; out = {}
if p.endswith('.stl'):
    b = open(p, 'rb').read(); n = struct.unpack('<I', b[80:84])[0]; out = {'tris': n, 'size_ok': len(b) == 84 + 50 * n}
else:
    z = zipfile.ZipFile(p); out['files'] = sorted(z.namelist())
    NS = '{http://schemas.microsoft.com/3dmanufacturing/core/2015/02}'
    objs = []
    for n in z.namelist():
        if n.endswith('.model'):
            r = ET.fromstring(z.read(n))
            if n == '3D/3dmodel.model':
                out['unit'] = r.get('unit')
                out['materials'] = [[b.get('name'), b.get('displaycolor')] for b in r.iter(NS + 'base')]
                out['items'] = [[i.get('objectid'), i.get('transform')] for i in r.iter(NS + 'item')]
            for o in r.iter(NS + 'object'):
                m = o.find(NS + 'mesh')
                if m is None: continue
                tris = [(int(t.get('v1')), int(t.get('v2')), int(t.get('v3'))) for t in m.find(NS + 'triangles')]
                e = collections.Counter(tuple(sorted(x)) for a, b, c in tris for x in ((a, b), (b, c), (c, a)))
                verts = [tuple(float(v.get(axis)) for axis in ('x', 'y', 'z')) for v in m.find(NS + 'vertices')]
                zs = [v[2] for v in verts]
                volume = sum((verts[a][0] * (verts[b][1] * verts[c][2] - verts[b][2] * verts[c][1]) +
                    verts[a][1] * (verts[b][2] * verts[c][0] - verts[b][0] * verts[c][2]) +
                    verts[a][2] * (verts[b][0] * verts[c][1] - verts[b][1] * verts[c][0])) / 6 for a, b, c in tris)
                bounds = [[min(v[i] for v in verts), max(v[i] for v in verts)] for i in range(3)]
                objs.append({'id': o.get('id'), 'name': o.get('name'), 'tris': len(tris), 'vertices': len(verts),
                    'open_edges': sum(1 for v in e.values() if v != 2), 'zmin': round(min(zs), 3),
                    'zmax': round(max(zs), 3), 'bounds': bounds, 'volume': volume, 'pid': o.get('pindex')})
        elif n.endswith('.stl'):
            b = z.read(n); out.setdefault('stl', []).append([n, struct.unpack('<I', b[80:84])[0]])
        elif n.endswith('.config') or n.endswith('.rels') or n.endswith('.xml'):
            if 'project_settings' in n: out['project'] = json.loads(z.read(n))
            else: ET.fromstring(z.read(n))
    out['objects'] = objs
    if 'Metadata/model_settings.config' in z.namelist():
        r = ET.fromstring(z.read('Metadata/model_settings.config'))
        out['parts'] = [[x.find("metadata[@key='name']").get('value'), x.find("metadata[@key='extruder']").get('value')] for x in r.iter('part')]
        out['item'] = ET.fromstring(z.read('3D/3dmodel.model')).find(NS + 'build').find(NS + 'item').get('transform')
print(json.dumps(out))
`;
const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'tl-exp-'));
fs.writeFileSync(path.join(tmp, 'check.py'), check);
const inspect = (t, d) => { const f = path.join(tmp, d.name); fs.writeFileSync(f, d.bytes); return JSON.parse(execFileSync(process.platform === 'win32' ? 'python' : 'python3', [path.join(tmp, 'check.py'), f]).toString()); };

export const tests = {
  'Bambu 3MF: parts on their filament slots, closed meshes, placed on the bed': async t => {
    await t.open(); await t.pickSet('TLA');
    await t.menu('export', 'exportDlg'); await t.page.selectOption('#dlg select[name=fmt]','bambu');
    const d = await t.download(() => t.page.click('#dlgbtns .primary'));
    t.eq(d.name, 'TLA - Avatar - The Last Airbender.3mf'.replace(' - The', ': The').replace(':', ''), 'file name');
    const r = inspect(t, d);
    t.eq(r.files, ['3D/3dmodel.model', '3D/Objects/object_1.model', '3D/_rels/3dmodel.model.rels', 'Metadata/model_settings.config', 'Metadata/plate_1.png', 'Metadata/project_settings.config', '[Content_Types].xml', '_rels/.rels']);
    t.eq(r.parts, [['Base', '1'], ['Symbol', '2'], ['Text', '2']]);
    t.eq(r.objects.map(o => o.open_edges), [0, 0, 0], 'closed meshes');
    t.eq(r.item, '1 0 0 0 1 0 0 0 1 175 160 1.5', 'centred on the H2D bed, resting on it');
    t.eq(r.objects.map(o => [o.zmin, o.zmax]), [[-1.5, 0.5], [0, 1.5], [0, 1.5]]);
    t.eq(r.project.filament_colour.slice(0, 3), ['#161616', '#FFFFFF', '#C12E1F']);
  },
  'Export dialog: format, bed, colors, file name pattern are used and remembered': async t => {
    await t.open(); await t.pickSet('NEO');
    await t.key('Control+e');
    await t.page.selectOption('#dlg select[name=bed]', 'a1mini');
    await t.page.uncheck('#dlg input[name=colors]');
    await t.page.fill('#dlg input[name=pattern]', '{name} {rarity}');
    const d = await t.download(() => t.page.click('#dlgbtns .primary'));
    t.eq(d.name, 'Kamigawa Neon Dynasty Common.3mf');
    const r = inspect(t, d);
    t.ok(!r.files.includes('Metadata/project_settings.config'), 'no filament colors');
    t.ok(r.item.includes(' 90 90 '), 'centred on the A1 mini bed');
    t.eq(await t.eval(() => [PREFS.bed, PREFS.colors3mf, PREFS.namePattern]), ['a1mini', false, '{name} {rarity}']);
  },
  'label and drawer export dialogs disclose project filament types': async t => {
    await t.open();
    for (const kind of ['label', 'drawer']) {
      if (kind === 'drawer') await t.act('newDrawers');
      await t.menu('export', 'exportDlg');
      const text = await t.page.locator('#dlg').innerText();
      t.ok(text.includes('With Bambu 3MF colors enabled, the project includes PLA filament types.'), kind + ' warns about PLA metadata');
      t.ok(text.includes('Check printer, process, filament assignments and part placement'), kind + ' requests slicer verification');
      await t.page.locator('#dlgbtns').getByText('Cancel').click();
    }
  },
  'standard 3MF: one colored object per part': async t => {
    await t.open(); await t.pickSet('BLB'); await t.prop('symbol.slot', 5);
    const d = await t.download(() => t.eval(() => exportLabel('3mf')));
    const r = inspect(t, d);
    t.eq(r.objects.map(o => [o.pid, o.open_edges, o.zmin]), [['0', 0, 0], ['1', 0, 1.5], ['2', 0, 1.5]]);
  },
  'standard 3MF preserves mesh dimensions, volume, materials and placement without project settings': async t => {
    await t.open(); await t.pickSet('NEO');
    const source = await t.eval(() => {
      const bounds = meshBounds(MESHES);
      return MESHES.map(m => {
        let volume = 0;
        const p = m.pos, I = m.idx;
        for (let i = 0; i < I.length; i += 3) {
          const a = I[i] * 3, b = I[i + 1] * 3, c = I[i + 2] * 3;
          volume += (p[a] * (p[b + 1] * p[c + 2] - p[b + 2] * p[c + 1]) +
            p[a + 1] * (p[b + 2] * p[c] - p[b] * p[c + 2]) +
            p[a + 2] * (p[b] * p[c + 1] - p[b + 1] * p[c])) / 6;
        }
        const box = meshBounds([m]);
        return { name:m.name, vertices:p.length / 3, triangles:I.length / 3, volume,
          bounds:[[box.x0, box.x1], [box.y0, box.y1], [box.z0 - bounds.z0, box.z1 - bounds.z0]],
          slot:m.slot, color:slotColor(m.slot).toUpperCase() + 'FF', slotName:slotName(m.slot) };
      });
    });
    const r = inspect(t, await t.download(() => t.eval(() => exportLabel('3mf'))));
    t.eq(r.files, ['3D/3dmodel.model', '[Content_Types].xml', '_rels/.rels'], 'no slicer project metadata');
    t.eq(r.unit, 'millimeter');
    t.eq(r.objects.length, source.length);
    t.eq(r.items.length, source.length);
    source.forEach((s, i) => {
      const o = r.objects[i];
      t.eq([o.name, o.vertices, o.tris, o.open_edges], [s.name, s.vertices, s.triangles, 0], s.name);
      for (let axis = 0; axis < 3; axis++) {
        t.near(o.bounds[axis][1] - o.bounds[axis][0], s.bounds[axis][1] - s.bounds[axis][0], 0.00001, s.name + ' extent');
      }
      t.near(o.bounds[2][0], s.bounds[2][0], 0.00001, s.name + ' height placement');
      t.near(o.volume, s.volume, 0.01, s.name + ' volume');
      t.eq(r.materials[Number(o.pid)], [s.slotName, s.color], s.name + ' material');
      t.eq(r.items[i], [o.id, '1 0 0 0 1 0 0 0 1 175 160 0'], s.name + ' build transform');
    });
  },
  'standard drawer 3MF preserves printable housing and magnet-cavity meshes': async t => {
    await t.open(); await t.act('newDrawers');
    await t.prop('drawers.slotCount', 1); await t.prop('drawers.magnetCount', 2);
    const source = await t.eval(async () => {
      const groups = await Promise.all(drawerExportGroups(MODEL).map(drawerFuseGroup));
      return groups.flatMap(group => group.meshes.map(m => {
        const mesh = drawerPrintMesh(m), b = meshBounds([mesh]);
        let volume = 0;
        const p = mesh.pos, I = mesh.idx;
        for (let i = 0; i < I.length; i += 3) {
          const a = I[i] * 3, b = I[i + 1] * 3, c = I[i + 2] * 3;
          volume += (p[a] * (p[b + 1] * p[c + 2] - p[b + 2] * p[c + 1]) +
            p[a + 1] * (p[b + 2] * p[c] - p[b] * p[c + 2]) +
            p[a + 2] * (p[b] * p[c + 1] - p[b + 1] * p[c])) / 6;
        }
        return { name:mesh.name, role:mesh.role, vertices:p.length / 3, triangles:I.length / 3, volume,
          extents:[b.x1 - b.x0, b.y1 - b.y0, b.z1 - b.z0], color:slotColor(mesh.slot).toUpperCase() + 'FF',
          slotName:slotName(mesh.slot) };
      }));
    });
    const r = inspect(t, await t.download(() => t.eval(() => exportDrawers('3mf'))));
    t.ok(source.some(m => m.role === 'housing') && source.some(m => m.role === 'tray'), 'housing and drawer are present');
    t.eq(r.files, ['3D/3dmodel.model', '[Content_Types].xml', '_rels/.rels'], 'no slicer project metadata');
    t.eq(r.unit, 'millimeter');
    t.eq(r.objects.length, source.length);
    t.eq(r.items.length, source.length);
    source.forEach((s, i) => {
      const o = r.objects[i];
      t.eq([o.name, o.vertices, o.tris, o.open_edges], [s.name, s.vertices, s.triangles, 0], s.name);
      for (let axis = 0; axis < 3; axis++)
        t.near(o.bounds[axis][1] - o.bounds[axis][0], s.extents[axis], 0.00005, s.name + ' extent');
      t.near(o.volume, s.volume, 0.1, s.name + ' volume');
      t.eq(r.materials[Number(o.pid)], [s.slotName, s.color], s.name + ' material');
      t.eq(r.items[i][0], o.id, s.name + ' build reference');
    });
  },
  'standard divider 3MF retains part dimensions and materials': async t => {
    await t.open(); await t.pickSet('NEO'); await t.act('newDivider');
    const source = await t.eval(() => MESHES.map(m => {
      const b = meshBounds([m]);
      return { name:m.name, vertices:m.pos.length / 3, triangles:m.idx.length / 3,
        extents:[b.x1 - b.x0, b.y1 - b.y0, b.z1 - b.z0], color:slotColor(m.slot).toUpperCase() + 'FF',
        slotName:slotName(m.slot) };
    }));
    const r = inspect(t, await t.download(() => t.eval(() => exportLabel('3mf'))));
    t.eq(r.unit, 'millimeter');
    t.eq(r.objects.length, source.length);
    t.eq(r.items.length, source.length);
    source.forEach((s, i) => {
      const o = r.objects[i];
      t.eq([o.name, o.vertices, o.tris, o.open_edges], [s.name, s.vertices, s.triangles, 0], s.name);
      for (let axis = 0; axis < 3; axis++)
        t.near(o.bounds[axis][1] - o.bounds[axis][0], s.extents[axis], 0.00001, s.name + ' extent');
      t.eq(r.materials[Number(o.pid)], [s.slotName, s.color], s.name + ' material');
      t.eq(r.items[i][0], o.id, s.name + ' build reference');
    });
  },
  'STL combined and STL per color': async t => {
    await t.open(); await t.pickSet('FDN'); await t.page.selectOption('#rows .lrow2:nth-child(3) [data-if="slot"]', '3'); await t.built();
    const tris = await t.eval(() => MESHES.reduce((s, m) => s + m.idx.length / 3, 0));
    await t.menu('export', 'exportDlg'); await t.page.selectOption('#dlg select[name=fmt]','stl');
    const d = await t.download(() => t.page.click('#dlgbtns .primary'));
    t.eq(inspect(t, d), { tris, size_ok: true });
    const z = await t.download(() => t.eval(() => exportLabel('stlcolors')));
    t.eq(z.name, 'FDN - Foundations (STL per color).zip');
    t.eq(inspect(t, z).stl.map(s => s[0]), ['FDN - Foundations - slot 1 Black.stl', 'FDN - Foundations - slot 2 White.stl', 'FDN - Foundations - slot 3 Red.stl']);
  },
  'two-tone inlay exports four closed parts': async t => {
    await t.open(); await t.pickSet('NEO'); await t.prop('symbol.rarity', 'R'); await t.prop('symbol.style', 'twotone'); await t.prop('depth.id', 'inlay');
    const r = inspect(t, await t.download(() => t.eval(() => exportLabel('bambu'))));
    t.eq(r.parts.map(p => p[0]), ['Base', 'Symbol outline', 'Symbol fill', 'Text']);
    t.eq(r.objects.map(o => o.open_edges), [0, 0, 0, 0]);
  },
};
