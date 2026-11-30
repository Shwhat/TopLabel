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
const DRAWING_PAPERS = {
  letter: ["Letter (8.5 x 11 in)", 215.9, 279.4],
  legal: ["Legal (8.5 x 14 in)", 215.9, 355.6],
  tabloid: ["Tabloid (11 x 17 in)", 279.4, 431.8],
  a4: ["A4", 210, 297],
  a3: ["A3", 297, 420]
};
const DRAWING_VIEWS = ["Front", "Side", "Top", "Isometric", "Section"];
function normalizeDrawingSettings(value = {}) {
  const input = value && typeof value === "object" ? value : {};
  const finite = (key, fallback, min, max) => Number.isFinite(Number(input[key])) ? clamp(Number(input[key]), min, max) : fallback;
  return {
    paper: Object.hasOwn(DRAWING_PAPERS, input.paper) ? input.paper : "letter",
    orientation: input.orientation === "portrait" ? "portrait" : "landscape",
    margin: finite("margin", 10, 5, 40),
    scale: ["auto", "1", "0.5", "0.25", "0.1"].includes(input.scale) ? input.scale : "auto",
    scope: ["all", "drawers", "label", "divider", "selected"].includes(input.scope) ? input.scope : "all",
    excluded: Array.isArray(input.excluded) ? input.excluded.filter((key) => typeof key === "string") : [],
    views: Array.isArray(input.views) ? DRAWING_VIEWS.filter((name) => input.views.includes(name)) : [...DRAWING_VIEWS],
    axis: Math.round(finite("axis", 0, 0, 2)),
    offset: finite("offset", 0, -1e4, 1e4),
    dimensions: input.dimensions !== false,
    precision: Math.round(finite("precision", 2, 0, 4)),
    schedule: input.schedule !== false,
    page: Math.round(finite("page", 0, 0, 1e4)),
    exportFormat: ["svg", "dxf", "png", "pdf"].includes(input.exportFormat) ? input.exportFormat : "pdf",
    exportScope: input.exportScope === "all" ? "all" : "current"
  };
}
function engineeringPages(meshes, title, settings, notes = []) {
  const paper = DRAWING_PAPERS[settings.paper];
  const [width, height] = settings.orientation === "landscape" ? [paper[2], paper[1]] : [paper[1], paper[2]];
  const margin = settings.margin, pages = [];
  const measure = (value) => Number(value.toFixed(settings.precision)).toString();
  const newPage = (name) => {
    const page = { name, width, height, lines: [], texts: [{ x: margin, y: margin + 4, value: title }, { x: margin, y: margin + 11, value: name + " - dimensions in mm" }] };
    pages.push(page);
    return page;
  };
  const projections = [(p) => [p[0], -p[2]], (p) => [p[1], -p[2]], (p) => [p[0], -p[1]], (p) => [(p[0] - p[1]) * 0.7071, (p[0] + p[1]) * 0.4082 - p[2] * 0.8165], (p) => [p[(settings.axis + 1) % 3], -p[(settings.axis + 2) % 3]]];
  const edges = meshes.map(drawingEdges);
  DRAWING_VIEWS.forEach((name, index) => {
    if (!settings.views.includes(name)) return;
    const page = newPage(name), points = [];
    meshes.forEach((mesh, i) => {
      const coordinates = index === 4 ? drawingSection(mesh, settings.axis, settings.offset) : edges[i];
      for (let k = 0; k < coordinates.length; k += 3) points.push(projections[index](coordinates.slice(k, k + 3)));
    });
    if (!points.length) {
      page.texts.push({ x: margin, y: margin + 25, value: "No intersections at this section position." });
      return;
    }
    let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity;
    for (const [x, y] of points) {
      x0 = Math.min(x0, x);
      y0 = Math.min(y0, y);
      x1 = Math.max(x1, x);
      y1 = Math.max(y1, y);
    }
    const w = x1 - x0, h = y1 - y0, availableW = width - 2 * margin - 22, availableH = height - 2 * margin - 50;
    const fit = Math.min(availableW / (w || 1), availableH / (h || 1));
    const scale = settings.scale === "auto" ? fit : Number(settings.scale);
    if (scale > fit + 1e-6) throw new Error(name + " exceeds the printable area at the selected scale. Choose a smaller scale, larger paper, or automatic fit.");
    const ox = margin + (availableW - w * scale) / 2, oy = margin + 25 + (availableH - h * scale) / 2;
    for (let i = 0; i < points.length; i += 2) page.lines.push([ox + (points[i][0] - x0) * scale, oy + (points[i][1] - y0) * scale, ox + (points[i + 1][0] - x0) * scale, oy + (points[i + 1][1] - y0) * scale]);
    page.texts.push({ x: margin, y: height - margin - 8, value: "Scale " + measure(scale) + ":1" + (index === 4 ? "   Section " + "XYZ"[settings.axis] + " = " + measure(settings.offset) + " mm" : "") });
    if (settings.dimensions && index < 3) {
      const bottom = oy + h * scale + 8, right = ox + w * scale + 8;
      page.lines.push([ox, bottom, ox + w * scale, bottom], [right, oy, right, oy + h * scale]);
      for (const x of [ox, ox + w * scale]) page.lines.push([x, bottom - 2, x, bottom + 2]);
      for (const y of [oy, oy + h * scale]) page.lines.push([right - 2, y, right + 2, y]);
      page.texts.push({ x: ox + w * scale / 2, y: bottom - 2, value: measure(w) }, { x: right + 2, y: oy + h * scale / 2, value: measure(h) });
    }
  });
  if (settings.schedule) {
    const rows = meshes.map((mesh) => {
      const b = meshBounds([mesh]);
      return (mesh.name || mesh.key) + ": size " + [b.x1 - b.x0, b.y1 - b.y0, b.z1 - b.z0].map(measure).join(" x ") + " mm; origin " + [b.x0, b.y0, b.z0].map(measure).join(", ") + " mm";
    }).concat(notes.map((note) => note.replace(/-?\d+\.\d+/g, (value) => measure(Number(value)))));
    let page, y = height;
    const maxCharacters = Math.max(20, Math.floor((width - 2 * margin) / 1.9));
    for (const row of rows) {
      const words = String(row).split(/\s+/);
      let line = "";
      const wrapped = [];
      for (const word of words) {
        if (line.length + word.length + 1 > maxCharacters && line) {
          wrapped.push(line);
          line = "";
        }
        let remainder = word;
        while (remainder.length > maxCharacters) {
          if (line) {
            wrapped.push(line);
            line = "";
          }
          wrapped.push(remainder.slice(0, maxCharacters));
          remainder = remainder.slice(maxCharacters);
        }
        line += (line ? " " : "") + remainder;
      }
      if (line) wrapped.push(line);
      for (const value of wrapped) {
        if (y > height - margin - 16) {
          page = newPage("Dimension schedule");
          y = margin + 23;
        }
        page.texts.push({ x: margin, y, value });
        y += 6;
      }
    }
  }
  pages.forEach((page, i) => page.texts.push({ x: margin, y: height - margin, value: "Page " + (i + 1) + " of " + pages.length }));
  return pages;
}
function engineeringSheet(meshes, title, axis = 0, offset = 0, notes = []) {
  return engineeringPages(meshes, title, { ...normalizeDrawingSettings(), axis, offset }, notes)[0];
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
function drawingPDF(sheets) {
  const pages = Array.isArray(sheets) ? sheets : [sheets];
  const objects = ["", "", "<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>"];
  const ids = [], scale = 72 / 25.4;
  for (const page of pages) {
    const id = objects.length + 1, contentId = id + 1;
    ids.push(id);
    const height = page.height * scale;
    const content = ["0.5 w", ...page.lines.map(([x, y, x2, y2]) => `${x * scale} ${height - y * scale} m ${x2 * scale} ${height - y2 * scale} l S`), ...page.texts.map((t) => `BT /F1 8 Tf ${t.x * scale} ${height - t.y * scale} Td (${t.value.replace(/[^\x20-\x7e]/g, "?").replace(/[\\()]/g, "\\$&")}) Tj ET`)].join("\n");
    objects.push(`<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ${page.width * scale} ${height}] /Resources << /Font << /F1 3 0 R >> >> /Contents ${contentId} 0 R >>`, `<< /Length ${content.length} >>
stream
${content}
endstream`);
  }
  objects[0] = "<< /Type /Catalog /Pages 2 0 R >>";
  objects[1] = `<< /Type /Pages /Kids [${ids.map((id) => id + " 0 R").join(" ")}] /Count ${pages.length} >>`;
  let pdf = "%PDF-1.4\n";
  const offsets = [];
  objects.forEach((object, i) => {
    offsets.push(pdf.length);
    pdf += `${i + 1} 0 obj
${object}
endobj
`;
  });
  const start = pdf.length;
  pdf += `xref
0 ${objects.length + 1}
${"0000000000 65535 f "}
${offsets.map((offset) => String(offset).padStart(10, "0") + " 00000 n \n").join("")}trailer
<< /Size ${objects.length + 1} /Root 1 0 R >>
startxref
${start}
%%EOF`;
  return new Blob([pdf], { type: "application/pdf" });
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
let drawingData = null;
let drawingPages = [];
let drawingPageError = "";
function drawingSettings() {
  return PROJECT ? PROJECT.drawings : normalizeDrawingSettings();
}
function drawingPartKey(mesh) {
  return mesh.drawingGroup + "/" + mesh.key;
}
function drawingPageOptions() {
  return drawingPages.map((page, i) => `<option value="${i}" ${drawingSettings().page === i ? "selected" : ""}>${i + 1}. ${esc(page.name)}</option>`).join("");
}
function showDrawingPage() {
  const settings = drawingSettings();
  settings.page = clamp(settings.page, 0, Math.max(0, drawingPages.length - 1));
  const page = drawingPages[settings.page];
  $("#drawing-sheet").innerHTML = page ? drawingSVG(page) : esc(drawingPageError || "Select at least one component and one view or dimension schedule.");
  $$("[data-drawing-page]").forEach((select) => {
    select.innerHTML = drawingPageOptions();
  });
  $$("[data-drawing-page-button]").forEach((button) => button.classList.toggle("on", Number(button.dataset.drawingPageButton) === settings.page));
  resizeDrawingSheet();
}
function refreshDrawingPages(updateProperties = true) {
  if (!drawingData || drawingData.project !== PROJECT) return;
  const settings = drawingSettings(), { components, notes, designs, title } = drawingData;
  const meshes = components.filter((mesh) => settings.scope === "all" || settings.scope === mesh.drawingGroup || settings.scope === "selected" && !settings.excluded.includes(drawingPartKey(mesh)));
  const groups = new Set(meshes.map((mesh) => mesh.drawingGroup));
  drawingPages = [];
  drawingPageError = "";
  try {
    if (meshes.length) drawingPages = engineeringPages(meshes, title, settings, notes.flatMap((list, i) => groups.has(designs[i].kind) ? list : []));
  } catch (e) {
    drawingPageError = e.message;
  }
  $("#drawing-controls").innerHTML = `<label>Page <select data-drawing-page aria-label="Drawing page"></select></label><label>Zoom (%) <input id="drawing-zoom" type="number" min="10" max="800" step="10" value="100"></label><button type="button" class="btn" id="drawing-fit">Fit page</button>`;
  $("#drawing-fit").onclick = fitDrawingSheet;
  $("#drawing-zoom").onchange = (e) => {
    drawingZoom = clamp(num(e.target.value, 100), 10, 800);
    drawingFit = false;
    resizeDrawingSheet();
  };
  if (updateProperties) renderDrawingProperties($("#props"));
  else {
    const tree = $("#drawing-page-tree");
    if (tree) {
      drawingPages.forEach((page, i) => {
        let button = tree.children[i];
        if (!button) {
          button = document.createElement("button");
          button.type = "button";
          button.className = "btn small";
          button.dataset.drawingPageButton = i;
          tree.appendChild(button);
        }
        button.textContent = i + 1 + ". " + page.name;
      });
      while (tree.children.length > drawingPages.length) tree.lastElementChild.remove();
    }
  }
  showDrawingPage();
}
function renderDrawingProperties(container) {
  if (!PROJECT) return;
  const settings = drawingSettings();
  const existing = container.querySelector("#drawing-properties");
  const root = document.createElement("details");
  root.id = "drawing-properties";
  root.className = "pgrp property-group";
  root.dataset.group = "Drawings";
  root.open = existing ? existing.open : PROPERTY_OPEN.get("Drawings") || PREFS.view === "drawings";
  const select = (label, key, options, id = "") => `<div class="prow"><label>${label}</label><select ${id ? `id="${id}"` : ""} data-drawing-setting="${key}">${options.map(([value, name]) => `<option value="${value}" ${String(settings[key]) === String(value) ? "selected" : ""}>${esc(name)}</option>`).join("")}</select></div>`;
  const number = (label, key, min, max, step) => `<div class="prow"><label>${label}</label><input type="number" min="${min}" max="${max}" step="${step}" data-drawing-setting="${key}" value="${settings[key]}"></div>`;
  const checkbox = (label, key) => `<div class="prow"><label>${label}</label><input type="checkbox" data-drawing-setting="${key}" ${settings[key] ? "checked" : ""}></div>`;
  const components = drawingData?.project === PROJECT ? drawingData.components : [];
  root.innerHTML = `<summary data-drawing-open>Drawings</summary>
    <details open><summary>Page setup</summary>${select("Paper size", "paper", Object.entries(DRAWING_PAPERS).map(([key, paper]) => [key, paper[0]]))}${select("Orientation", "orientation", [["landscape", "Landscape"], ["portrait", "Portrait"]])}${number("Margins (mm)", "margin", 5, 40, 1)}</details>
    <details open><summary>Drawing scale</summary>${select("Scale", "scale", [["auto", "Automatic fit"], ["1", "1:1"], ["0.5", "1:2"], ["0.25", "1:4"], ["0.1", "1:10"]])}</details>
    <details open><summary>Contents</summary>${select("Scope", "scope", [["all", "Complete project"], ["drawers", "Drawer system"], ["label", "Label"], ["divider", "Divider"], ["selected", "Selected components"]], "drawing-scope")}
    <details><summary>Components</summary>${components.map((mesh, i) => `<label class="drawing-choice"><input type="checkbox" data-drawing-part="${i}" data-part-key="${esc(drawingPartKey(mesh))}" ${settings.excluded.includes(drawingPartKey(mesh)) ? "" : "checked"}>${esc(mesh.drawingGroup + " / " + mesh.name)}</label>`).join("")}</details>
    ${DRAWING_VIEWS.map((name) => `<label class="drawing-choice"><input type="checkbox" data-drawing-view="${name}" ${settings.views.includes(name) ? "checked" : ""}>${name}</label>`).join("")}
    ${select("Section axis", "axis", [[0, "X"], [1, "Y"], [2, "Z"]], "drawing-axis")}${number("Section position (mm)", "offset", -1e4, 1e4, 0.1)}${checkbox("Dimension schedule", "schedule")}</details>
    <details open><summary>Pages</summary><div id="drawing-page-tree">${drawingPages.map((page, i) => `<button type="button" class="btn small" data-drawing-page-button="${i}">${i + 1}. ${esc(page.name)}</button>`).join("")}</div></details>
    <details open><summary>Dimensions</summary>${checkbox("Show dimensions", "dimensions")}${number("Decimal places", "precision", 0, 4, 1)}</details>
    <details open><summary>Export</summary>${select("Format", "exportFormat", [["pdf", "PDF"], ["svg", "SVG"], ["dxf", "DXF"], ["png", "PNG"]])}${select("Pages", "exportScope", [["current", "Current page"], ["all", "All pages"]])}<button type="button" class="btn" data-drawing-export>Export drawing</button></details>`;
  if (existing) existing.replaceWith(root);
  else container.appendChild(root);
}
function saveDrawingSettings() {
  projectChanged();
  scheduleAutosave();
}
document.addEventListener("change", (e) => {
  const input = e.target;
  if (input.matches("[data-drawing-page]")) {
    drawingSettings().page = Number(input.value);
    showDrawingPage();
    saveDrawingSettings();
    return;
  }
  if (!input.matches("[data-drawing-setting],[data-drawing-part],[data-drawing-view]")) return;
  const settings = drawingSettings();
  if (input.dataset.drawingSetting) {
    const key = input.dataset.drawingSetting;
    settings[key] = input.type === "checkbox" ? input.checked : input.type === "number" ? Number(input.value) : input.value;
    PROJECT.drawings = normalizeDrawingSettings(settings);
    if (input.type === "number") input.value = PROJECT.drawings[key];
  } else if (input.dataset.partKey) {
    settings.excluded = settings.excluded.filter((key) => key !== input.dataset.partKey);
    if (!input.checked) settings.excluded.push(input.dataset.partKey);
  } else {
    settings.views = settings.views.filter((name) => name !== input.dataset.drawingView);
    if (input.checked) settings.views.push(input.dataset.drawingView);
  }
  saveDrawingSettings();
  if (PREFS.view !== "drawings") setView("drawings");
  else refreshDrawingPages(false);
});
document.addEventListener("click", (e) => {
  const summary = e.target.closest("[data-drawing-open]");
  if (summary && PREFS.view !== "drawings") {
    e.preventDefault();
    summary.parentElement.open = true;
    if (!$("#aboutview").classList.contains("hidden")) closeAbout();
    setView("drawings");
  }
  const page = e.target.closest("[data-drawing-page-button]");
  if (page) {
    drawingSettings().page = Number(page.dataset.drawingPageButton);
    if (PREFS.view !== "drawings") setView("drawings");
    showDrawingPage();
    saveDrawingSettings();
  }
  if (e.target.closest("[data-drawing-export]")) exportDrawingPages().catch((error) => flash("Drawing export failed: " + error.message));
});
async function drawingPageBlob(page, format) {
  if (format === "pdf") return drawingPDF(page);
  if (format === "dxf") return new Blob([drawingDXF(page)], { type: "application/dxf" });
  const svg = new Blob([drawingSVG(page)], { type: "image/svg+xml" });
  if (format === "svg") return svg;
  const url = URL.createObjectURL(svg);
  try {
    const image = new Image();
    image.src = url;
    await image.decode();
    const canvas = document.createElement("canvas");
    canvas.width = Math.round(page.width * 4);
    canvas.height = Math.round(page.height * 4);
    canvas.getContext("2d").drawImage(image, 0, 0, canvas.width, canvas.height);
    const blob = await new Promise((resolve) => canvas.toBlob(resolve, "image/png"));
    if (!blob) throw new Error("PNG encoding failed");
    return blob;
  } finally {
    URL.revokeObjectURL(url);
  }
}
async function exportDrawingPages() {
  if (!drawingPages.length) {
    flash(drawingPageError || "No drawing pages to export.");
    return;
  }
  const settings = drawingSettings(), format = settings.exportFormat;
  const pages = settings.exportScope === "all" ? drawingPages : [drawingPages[settings.page]];
  const name = safeFile(drawingData.title) + " drawings";
  if (format === "pdf") {
    download(name + ".pdf", drawingPDF(pages));
    return;
  }
  if (settings.exportScope === "current") {
    download(name + " - page " + (settings.page + 1) + "." + format, await drawingPageBlob(pages[0], format));
    return;
  }
  const files = [];
  for (let i = 0; i < pages.length; i++) files.push({ name: name + " - page " + (i + 1) + "." + format, data: new Uint8Array(await (await drawingPageBlob(pages[i], format)).arrayBuffer()) });
  download(name + ".zip", await makeZip(files));
}
async function openEngineeringDrawings() {
  const sequence = ++drawingBuildSequence;
  const project = PROJECT;
  if (PREFS.view === 'drawings') $('#drawing-properties')?.setAttribute('open','');
  try {
    rememberDesign();
    const designs = ['drawers','label','divider'].map(kind => clone(projectDesign(kind)));
    const models = await Promise.all(designs.map(doc => doc.kind === 'drawers' ? buildDrawerSystem(doc, projectLabelDocs(doc), designs[2]) : buildLabel(doc)));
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
    if (sequence !== drawingBuildSequence || PROJECT !== project || PREFS.view !== 'drawings') return;
    drawingData = { project: PROJECT, title: labelTitle(L), components, notes, designs };
    refreshDrawingPages();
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
