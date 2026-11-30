export const tests = {
  'engineering drawing view selects components and exports every format': async t => {
    await t.open();
    await t.page.click('#open-drawings');
    await t.page.waitForSelector('#drawing-sheet svg');
    t.eq(await t.page.getAttribute('#work', 'data-view'), 'drawings');
    t.eq(await t.page.locator('#dlg').evaluate(dialog => dialog.open), false);
    t.ok(await t.page.locator('#pane2d').isHidden());
    t.ok(await t.page.locator('#pane3d').isHidden());
    const fittedWidth = await t.page.locator('#drawing-sheet').evaluate(sheet => sheet.clientWidth);
    await t.page.fill('#drawing-zoom', '200');
    await t.page.locator('#drawing-zoom').dispatchEvent('change');
    t.eq(await t.page.locator('#drawing-sheet').evaluate(sheet => sheet.clientWidth), 840);
    await t.page.click('#drawing-fit');
    t.eq(await t.page.locator('#drawing-sheet').evaluate(sheet => sheet.clientWidth), fittedWidth);
    t.ok(await t.page.locator('#drawing-sheet').innerText().then(s => s.includes('Section X')));
    await t.page.selectOption('#drawing-scope', 'label');
    const text = await t.page.locator('#drawing-sheet').innerText();
    t.ok(text.includes('Front') && text.includes('Side') && text.includes('Top') && text.includes('Isometric'));
    for (const fmt of ['svg','dxf','png','pdf']) {
      const file = await t.download(() => t.page.click(`[data-drawing-export="${fmt}"]`));
      t.ok(file.name.endsWith('.'+fmt));
      const head = file.bytes.subarray(0, 8).toString();
      t.ok(fmt === 'png' ? file.bytes[0] === 137 : head.startsWith({ svg:'<svg', dxf:'0\nSECTIO', pdf:'%PDF-1.4' }[fmt]));
    }
    await t.page.selectOption('#drawing-scope','selected');
    await t.page.locator('[data-drawing-part]').evaluateAll(inputs => {
      inputs.forEach(input => { input.checked = false; });
      inputs[0].dispatchEvent(new Event('change',{ bubbles:true }));
    });
    t.eq(await t.page.locator('#drawing-sheet').innerText(),'Select at least one component.');
    await t.act('view3d');
    t.ok(await t.page.locator('#panedrawings').isHidden());
    await t.page.click('#open-drawings');
    await t.page.waitForFunction(() => document.querySelector('#drawing-scope').value === 'selected');
    t.eq(await t.page.locator('#dlg').evaluate(dialog => dialog.open), false);
  },
  'section cuts intersect a known box and PDF offsets point to objects': async t => {
    await t.open();
    const result = await t.eval(async () => {
      const geometry = new THREE.BoxGeometry(10,20,30);
      const mesh = { pos:geometry.attributes.position.array, idx:geometry.index.array, name:'Box' };
      const cut = drawingSection(mesh,0,0);
      const sheet = engineeringSheet([mesh],'Box');
      const pdf = await drawingPDF(sheet).text();
      const start = Number(pdf.match(/startxref\n(\d+)/)[1]);
      geometry.dispose();
      return { cut:cut.length, plane:cut.filter((_,i)=>i%3===0).every(x=>x===0), outside:drawingSection(mesh,0,100).length, xref:pdf.slice(start,start+4) };
    });
    t.ok(result.cut > 0); t.ok(result.plane); t.eq(result.outside,0); t.eq(result.xref,'xref');
  },
};
