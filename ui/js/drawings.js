// Engineering sheets use model coordinates in millimeters throughout.
function drawingEdges(mesh) {
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.BufferAttribute(mesh.pos, 3));
  geometry.setIndex(new THREE.BufferAttribute(mesh.idx, 1));
  const edges = new THREE.EdgesGeometry(geometry, 20);
  const points = Array.from(edges.attributes.position.array);
  edges.dispose(); geometry.dispose();
  return points;
}
function drawingSection(mesh, axis, offset) {
  const lines = [];
  for (let i = 0; i < mesh.idx.length; i += 3) {
    const triangle = Array.from(mesh.idx.slice(i, i + 3), index => Array.from(mesh.pos.slice(index * 3, index * 3 + 3)));
    const hits = [];
    for (let j = 0; j < 3; j++) {
      const a = triangle[j], b = triangle[(j + 1) % 3];
      if ((a[axis] < offset) === (b[axis] < offset)) continue;
      const t = (offset - a[axis]) / (b[axis] - a[axis]);
      hits.push(a.map((v, k) => v + t * (b[k] - v)));
    }
    if (hits.length === 2) lines.push(...hits.flat());
  }
  return lines;
}
function engineeringSheet(meshes, title, sectionAxis = 0, sectionOffset = 0, notes = []) {
  const lines = [], texts = [];
  const text = (x, y, value) => texts.push({ x, y, value: String(value) });
  const line = (x, y, x2, y2) => lines.push([x, y, x2, y2]);
  text(12, 12, title + ' - dimensions in mm');
  text(12, 19, 'Projected edges include hidden features. Coordinates use the project origin.');
  const views = [
    ['Front', p => [p[0], -p[2]]], ['Side', p => [p[1], -p[2]]],
    ['Top', p => [p[0], -p[1]]], ['Isometric', p => [(p[0] - p[1]) * .7071, (p[0] + p[1]) * .4082 - p[2] * .8165]],
    [`Section ${'XYZ'[sectionAxis]} = ${f6(sectionOffset)}`, p => [p[(sectionAxis + 1) % 3], -p[(sectionAxis + 2) % 3]]],
  ];
  views.forEach(([name, project], viewIndex) => {
    const segments = meshes.map(m => viewIndex === 4 ? drawingSection(m, sectionAxis, sectionOffset) : drawingEdges(m));
    const projected = segments.map(points => {
      const out = [];
      for (let i = 0; i < points.length; i += 3) out.push(project(points.slice(i, i + 3)));
      return out;
    });
    const all = projected.flat();
    let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity;
    for (const [x,y] of all) { x0 = Math.min(x0,x); y0 = Math.min(y0,y); x1 = Math.max(x1,x); y1 = Math.max(y1,y); }
    const width = x1 - x0, height = y1 - y0;
    const scale = Math.min(155 / (width || 1), 90 / (height || 1));
    const ox = 20 + viewIndex % 2 * 200, oy = 35 + Math.floor(viewIndex / 2) * 120;
    text(ox, oy, name + (all.length ? ` (scale ${f6(scale)}:1)` : ''));
    if (!all.length) { text(ox, oy + 10, 'No intersections'); return; }
    const transform = p => [ox + (p[0] - x0) * scale, oy + 10 + (p[1] - y0) * scale];
    projected.forEach(points => {
      for (let i = 0; i < points.length; i += 2) line(...transform(points[i]), ...transform(points[i + 1]));
    });
    if (viewIndex < 3) {
      line(ox, oy + 105, ox + width * scale, oy + 105);
      line(ox, oy + 102, ox, oy + 108); line(ox + width * scale, oy + 102, ox + width * scale, oy + 108);
      text(ox + width * scale / 2, oy + 103, f6(width));
      line(ox + width * scale + 12, oy + 10, ox + width * scale + 12, oy + 10 + height * scale);
      line(ox + width * scale + 9, oy + 10, ox + width * scale + 15, oy + 10);
      line(ox + width * scale + 9, oy + 10 + height * scale, ox + width * scale + 15, oy + 10 + height * scale);
      text(ox + width * scale + 3, oy + 55, f6(height));
    }
  });
  let y = 405;
  text(12, y, 'Feature bounds and placement (X, Y, Z), measured from project origin'); y += 8;
  for (const mesh of meshes) {
    const b = meshBounds([mesh]);
    text(12, y, `${mesh.name || mesh.key}: size ${[b.x1-b.x0,b.y1-b.y0,b.z1-b.z0].map(f6).join(' x ')}; origin ${[b.x0,b.y0,b.z0].map(f6).join(', ')}`);
    y += 7;
  }
  for (const note of notes) {
    const chunks = note.match(/.{1,155}(?:\s|$)|.{1,155}/g) || [''];
    for (const chunk of chunks) { text(12, y, chunk); y += 7; }
  }
  return { lines, texts, width: 420, height: Math.max(450, y + 10) };
}
function drawingSVG(sheet) {
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${sheet.width}mm" height="${sheet.height}mm" viewBox="0 0 ${sheet.width} ${sheet.height}"><rect width="100%" height="100%" fill="white"/><g stroke="black" stroke-width=".2">${sheet.lines.map(p => `<line x1="${p[0]}" y1="${p[1]}" x2="${p[2]}" y2="${p[3]}"/>`).join('')}</g><g fill="black" font-family="sans-serif" font-size="3">${sheet.texts.map(t => `<text x="${t.x}" y="${t.y}">${xmlEsc(t.value)}</text>`).join('')}</g></svg>`;
}
function drawingDXF(sheet) {
  const out = ['0','SECTION','2','HEADER','9','$INSUNITS','70','4','0','ENDSEC','0','SECTION','2','ENTITIES'];
  for (const [x,y,x2,y2] of sheet.lines) out.push('0','LINE','8','DRAWING','10',x,'20',-y,'11',x2,'21',-y2);
  for (const t of sheet.texts) out.push('0','TEXT','8','DIMENSIONS','10',t.x,'20',-t.y,'40','3','1',t.value.replace(/[\r\n]/g,' '));
  return out.concat('0','ENDSEC','0','EOF').join('\n');
}
function drawingPDF(sheet) {
  const scale = 72 / 25.4, height = sheet.height * scale;
  const content = ['0.5 w', ...sheet.lines.map(([x,y,x2,y2]) => `${x*scale} ${height-y*scale} m ${x2*scale} ${height-y2*scale} l S`), ...sheet.texts.map(t => `BT /F1 8 Tf ${t.x*scale} ${height-t.y*scale} Td (${t.value.replace(/[^\x20-\x7e]/g,'?').replace(/[\\()]/g,'\\$&')}) Tj ET`)].join('\n');
  const objects = ['<< /Type /Catalog /Pages 2 0 R >>','<< /Type /Pages /Kids [3 0 R] /Count 1 >>',`<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ${sheet.width*scale} ${height}] /Resources << /Font << /F1 4 0 R >> >> /Contents 5 0 R >>`,'<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>',`<< /Length ${content.length} >>\nstream\n${content}\nendstream`];
  let pdf = '%PDF-1.4\n'; const offsets = [0];
  objects.forEach((o,i) => { offsets.push(pdf.length); pdf += `${i+1} 0 obj\n${o}\nendobj\n`; });
  const start = pdf.length;
  pdf += `xref\n0 6\n0000000000 65535 f \n${offsets.slice(1).map(o => String(o).padStart(10,'0')+' 00000 n \n').join('')}trailer\n<< /Size 6 /Root 1 0 R >>\nstartxref\n${start}\n%%EOF`;
  return new Blob([pdf], { type: 'application/pdf' });
}
let drawingBuildSequence = 0;
let drawingZoom = 100;
let drawingFit = true;
function resizeDrawingSheet() {
  const svg = $('#drawing-sheet svg');
  if (!svg) return;
  const width = Number(svg.getAttribute('viewBox').split(' ')[2]);
  const viewport = $('#drawing-viewport');
  const availableWidth = Math.max(100, viewport.clientWidth - 32);
  const height = Number(svg.getAttribute('viewBox').split(' ')[3]);
  const scale = drawingFit ? Math.min(availableWidth / width, Math.max(100, viewport.clientHeight - 32) / height) : drawingZoom / 100;
  $('#drawing-sheet').style.width = width * scale + 'px';
  if ($('#drawing-zoom')) $('#drawing-zoom').value = Math.round(scale * 100);
}
function fitDrawingSheet() {
  drawingFit = true;
  resizeDrawingSheet();
}
new ResizeObserver(() => { if (PREFS.view === 'drawings') resizeDrawingSheet(); }).observe($('#drawing-viewport'));
async function openEngineeringDrawings() {
  const sequence = ++drawingBuildSequence;
  const previous = {
    scope: $('#drawing-scope')?.value || 'all',
    axis: $('#drawing-axis')?.value || '0',
    offset: $('#drawing-offset')?.value,
    parts: new Map($$('[data-drawing-part]').map(input => [input.dataset.partKey, input.checked])),
  };
  try {
    rememberDesign();
    const designs = ['drawers','label','divider'].map(kind => clone(projectDesign(kind)));
    const models = await Promise.all(designs.map(doc => doc.kind === 'drawers' ? buildDrawerSystem(doc, designs[1], designs[2]) : buildLabel(doc)));
    const components = models.flatMap((model,i) => (model.kind === 'drawers' ? model.meshes : partMeshes(model)).map(m => ({ ...m, drawingGroup: designs[i].kind })));
    const notes = designs.map(doc => {
      const result = [];
      const model = models[designs.indexOf(doc)];
      if (model.info?.pattern) result.push(`${doc.kind} pattern quantity ${model.info.pattern.holes} places`);
      for (const part of model.parts || []) for (const pocket of part.solid?.pockets || []) {
        const b = gBounds(pocket.paths);
        if (!b) continue;
        result.push(`${doc.kind} pocket ${pocket.side}: bounds ${f6(b.w)} x ${f6(b.h)} mm, origin ${f6(b.x0)}, ${f6(b.y0)} mm, floor Z ${f6(pocket.z)} mm`);
      }
      const dimensions = (obj, prefix) => {
        for (const [key,value] of Object.entries(obj)) {
          if (typeof value === 'number' && Number.isFinite(value)) result.push(`${prefix} ${key.replace(/([A-Z])/g,' $1').toLowerCase()} = ${f6(value)}`);
          else if (value && typeof value === 'object' && !Array.isArray(value)) dimensions(value, prefix+' '+key);
        }
      };
      dimensions(doc.kind === 'drawers' ? doc.drawers : { size: doc.size, depth: doc.depth, divider: doc.div || {} }, doc.kind);
      result.unshift('Design parameters below use millimeters for lengths, degrees for angles, and counts for quantities.');
      if (doc.kind === 'drawers') {
        const positions = drawerSlotPositions(doc.drawers);
        result.push(`Divider slots ${positions.length} places, centers from front (mm): ${positions.map(f6).join(', ')}`);
        if (positions.length > 1) result.push('Slot center spacing (mm): '+positions.slice(1).map((v,i)=>f6(v-positions[i])).join(', '));
      }
      return result;
    });
    if (sequence !== drawingBuildSequence || PREFS.view !== 'drawings') return;
    $('#drawing-controls').innerHTML = `<label>Scope <select id="drawing-scope"><option value="all">Complete project</option><option value="drawers">Drawer system</option><option value="label">Label</option><option value="divider">Divider</option><option value="selected">Selected components</option></select></label><details><summary>Components</summary><div id="drawing-components">${components.map((m,i) => `<label style="display:block"><input type="checkbox" data-drawing-part="${i}" data-part-key="${esc(m.drawingGroup+'/'+m.key)}" checked>${esc(m.drawingGroup+' / '+m.name)}</label>`).join('')}</div></details><label>Section axis <select id="drawing-axis"><option value="0">X</option><option value="1">Y</option><option value="2">Z</option></select></label><label>Section position (mm) <input id="drawing-offset" type="number" step=".1" value="0"></label>${['svg','dxf','png','pdf'].map(fmt => `<button type="button" class="btn" data-drawing-export="${fmt}">${fmt.toUpperCase()}</button>`).join('')}<label>Zoom (%) <input id="drawing-zoom" type="number" min="10" max="800" step="10" value="100"></label><button type="button" class="btn" id="drawing-fit">Fit sheet</button>`;
    let sheet;
    const refresh = () => {
      const scope = $('#drawing-scope').value;
      const meshes = components.filter((m,i) => scope === 'all' || scope === m.drawingGroup || scope === 'selected' && $(`[data-drawing-part="${i}"]`).checked);
      const groups = new Set(meshes.map(m => m.drawingGroup));
      const selectedNotes = notes.flatMap((list,i) => groups.has(designs[i].kind) ? list : []);
      sheet = meshes.length ? engineeringSheet(meshes, L.name, Number($('#drawing-axis').value), Number($('#drawing-offset').value), selectedNotes) : null;
      $('#drawing-sheet').innerHTML = sheet ? drawingSVG(sheet) : 'Select at least one component.';
      resizeDrawingSheet();
    };
    const cavities = (models[0].previewMeshes || []).filter(m => m.role === 'cavity-preview');
    if (cavities.length) {
      const bounds = meshBounds([cavities[0]]);
      $('#drawing-offset').value = (bounds.x0 + bounds.x1) / 2;
    }
    $('#drawing-scope').value = previous.scope;
    $('#drawing-axis').value = previous.axis;
    if (previous.offset !== undefined) $('#drawing-offset').value = previous.offset;
    $$('[data-drawing-part]').forEach(input => {
      if (previous.parts.has(input.dataset.partKey)) input.checked = previous.parts.get(input.dataset.partKey);
    });
    $('#drawing-controls').onchange = e => {
      if (e.target.id === 'drawing-zoom') {
        drawingZoom = clamp(num(e.target.value, 100), 10, 800);
        drawingFit = false;
        resizeDrawingSheet();
      } else refresh();
    };
    $('#drawing-fit').onclick = fitDrawingSheet;
    $('#drawing-controls').onclick = async e => {
      const fmt = e.target.dataset.drawingExport; if (!fmt || !sheet) return;
      try {
        let blob = fmt === 'pdf' ? drawingPDF(sheet) : new Blob([fmt === 'dxf' ? drawingDXF(sheet) : drawingSVG(sheet)], { type: fmt === 'dxf' ? 'application/dxf' : 'image/svg+xml' });
        if (fmt === 'png') {
          const url = URL.createObjectURL(blob);
          try {
            const image = new Image(); image.src = url; await image.decode();
            const canvas = document.createElement('canvas'); canvas.width = sheet.width * 4; canvas.height = sheet.height * 4;
            canvas.getContext('2d').drawImage(image,0,0,canvas.width,canvas.height);
            blob = await new Promise(resolve => canvas.toBlob(resolve,'image/png'));
            if (!blob) throw new Error('PNG encoding failed');
          } finally { URL.revokeObjectURL(url); }
        }
        download(safeFile(L.name)+' drawings.'+fmt, blob);
      } catch (e) { flash('Drawing export failed: '+e.message); }
    };
    refresh();
  } catch (e) { if (sequence !== drawingBuildSequence) return; console.error(e); flash('Could not build drawings: '+e.message); }
}
$('#drawing-viewport').addEventListener('wheel', e => {
  if (!e.ctrlKey && !e.metaKey) return;
  e.preventDefault();
  const current = Number($('#drawing-zoom')?.value || 100);
  drawingZoom = clamp(current * Math.exp(-e.deltaY * .002), 10, 800);
  drawingFit = false;
  resizeDrawingSheet();
}, { passive: false });
