import fs from 'node:fs';
import path from 'node:path';

const ids = ['brand-arcane-core', 'brand-arcane-core-ring'];

export const tests = {
  'Forge identity and canonical bundled symbols agree with the source assets': async t => {
    await t.open();
    const brand = await t.eval(() => BRAND);
    const file = name => fs.readFileSync(path.join(t.root, 'assets/brand', name), 'utf8').replace(/\r\n/g, '\n');
    const tokens = JSON.parse(file('brand-tokens.json'));
    t.eq(brand.colors, tokens.colors);
    t.eq(brand.tagline, tokens.tagline);
    t.eq(brand.icon, file('icon.svg'));
    t.eq(Object.keys(brand.symbols), ids);
    for (const {id, file: source} of tokens.builtinSymbols) t.eq(brand.symbols[id].svg, file(source));
    t.eq(await t.page.locator('#app-brand').innerText(), 'ManaWorks Forge');
    t.ok((await t.page.title()).endsWith('ManaWorks Forge'));
    const manifest = await (await t.page.request.get(t.url + '/manifest.webmanifest')).json();
    t.eq([manifest.name, manifest.short_name, manifest.theme_color], [brand.name, brand.workspace, tokens.colors.obsidian]);
    const guest = await t.page.context().browser().newPage();
    try {
      await guest.goto(t.url + '/login');
      t.eq(await guest.locator('h1').innerText(), brand.name);
    } finally {
      await guest.close();
    }
    t.eq((await (await t.page.request.get(t.url + manifest.icons[0].src)).text()).replace(/\r\n/g, '\n'), brand.icon);
    for (const icon of manifest.icons.filter(icon => icon.type === 'image/png')) {
      const png = await (await t.page.request.get(t.url + icon.src)).body();
      t.eq([png.readUInt32BE(16), png.readUInt32BE(20)].join('x'), icon.sizes);
    }
  },

  'built-in symbols retain cutouts and the detached ring in raised and recessed exports': async t => {
    await t.open();
    for (const [index, id] of ids.entries()) {
      const results = await t.eval(async id => {
        const symbol = BRAND.symbols[id];
        const rings = symbolShapes(symbol.svg, 'detail').all;
        const result = {outer: rings.filter(r => gArea(r) > 0).length, holes: rings.filter(r => gArea(r) < 0).length, modes: []};
        for (const mode of ['standard', 'inlay', 'engraved']) {
          const label = newLabel();
          label.arr.rows = [{items: [{...newItem('symbol', label), src: id, rot: 23, x: 2, scale: 72}]}];
          label.depth = clone(DEPTH_PROFILES.find(p => p.id === mode));
          const model = await buildLabel(label);
          const meshes = partMeshes(model);
          const sheet = engineeringSheet(meshes, 'Brand geometry');
          const stl = stlBinary(meshes);
          validatePrintableMeshes(meshes);
          result.modes.push({
            mode, warnings: model.warnings, issues: meshes.map(mesh => meshTopology(mesh)),
            parts: meshes.length, height: model.height, engraved: model.engraved.length,
            mf: (await standard3MF(meshes, {name: 'Brand geometry'})).size,
            amf: amfXML(meshes, 'Brand geometry').includes(BRAND.name),
            stl: new TextDecoder().decode(stl.subarray(0, 15)),
            svg: svgTopView(model, 'Brand geometry').includes('<path'),
            dxf: dxfText(model).includes('ENTITIES'),
            pdf: (await drawingPDF(sheet).text()).includes('/Creator (ManaWorks Forge)'),
            drawing: drawingSVG(sheet).includes('ManaWorks Forge') && drawingDXF(sheet).includes('ManaWorks Forge'),
          });
        }
        return result;
      }, id);
      t.eq([results.outer, results.holes], [index + 1, index + 3]);
      for (const m of results.modes) {
        t.eq(m.warnings, []);
        t.ok(m.issues.every(issue => !issue.invalid && !issue.winding));
        t.eq(m.parts, m.mode === 'engraved' ? 1 : 2);
        t.eq(m.height, m.mode === 'standard' ? 3 : 2);
        t.eq(m.engraved, m.mode === 'engraved' ? 1 : 0);
        t.eq(m.stl, 'ManaWorks Forge');
        t.ok(m.svg && m.dxf && m.pdf && m.drawing && m.mf > 1000 && m.amf, 'exports contain geometry or Forge metadata');
      }
    }
  },

  'select a built-in symbol, save and reopen it, and refresh the library': async t => {
    await t.open();
    await t.act('newProject');
    const picker = t.page.locator('#rows select[data-if=src]').first();
    const choose = async id => {
      await picker.selectOption(id);
      await t.built();
      t.eq(await picker.inputValue(), id);
      t.ok(await t.eval(() => MESHES.length >= 2));
    };
    await choose(ids[0]);
    await choose(ids[1]);
    await t.key('Control+z');
    await t.built();
    t.eq(await picker.inputValue(), ids[0]);
    await t.eval(async () => {
      clearTimeout(autosaveTimer);
      PREFS.autosave = {label: L, id: labelId, dirty, project: projectAutosave()};
      await host.write('prefs.json', PREFS);
    });
    await t.page.reload();
    await t.built();
    t.eq(await picker.inputValue(), ids[0]);
    await t.eval(() => { window.showSaveFilePicker = undefined; });
    await t.menu('file', 'saveProject');
    const file = await t.download(() => t.confirm());
    t.eq(JSON.parse(file.bytes).format, 'TopLabel project');
    await choose(ids[1]);
    const chooser = t.page.waitForEvent('filechooser');
    await t.menu('file', 'openProjectFile');
    await (await chooser).setFiles({name: file.name, mimeType: 'application/json', buffer: file.bytes});
    await t.page.waitForFunction(() => PROJECT.fileSaved && L.arr.rows[0].items[0].src === 'brand-arcane-core');
    await t.built();
    t.eq(await picker.inputValue(), ids[0]);
    const before = await t.eval(() => SYMBOL_SOURCES);
    await t.menu('library', 'refreshLibrary');
    await t.page.waitForFunction(() => /^Done\./.test($('#rfstep').textContent), null, { timeout: 30000 });
    await t.page.click('#dlgbtns .primary');
    t.eq(await t.eval(() => SYMBOL_SOURCES), before);
    await choose(ids[1]);
  },
};
