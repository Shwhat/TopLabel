'use strict';
// Drawer-system documents are versioned independently from labels so old label files
// keep their existing shape and migration path.
const DRAWER_SCHEMA = 1;
const DRAWER_PRESETS = [
  ['catalog', 'Card catalog example (editable)', 69, 220, 65.38],
  ['sleeved', 'Standard sleeved card (editable)', 68, 93, 18],
  ['toploader', 'Toploader (editable)', 77, 102, 27],
  ['custom', 'Custom', 68, 93, 18],
];
const DRAWER_HANDLES = [['loop', 'Curved pull'], ['square', 'Square pull'], ['angled', 'Angled pull'], ['bar', 'Bar'], ['knob', 'Knob'], ['recessed', 'Recessed grip'], ['none', 'No handle']];
const DRAWER_LABEL_MODES = [['holder', 'Removable label holder'], ['integrated', 'Integrated label'], ['none', 'No label']];
const DRAWER_FIT_MODES = [['fit', 'Scale to fit'], ['original', 'Keep original size']];
const DRAWER_HOUSINGS = [['modular', 'Individual stackable modules'], ['single', 'Single housing']];
const DRAWER_PRINT_MODES = [['warn', 'Warn only'], ['split', 'Automatically split oversized parts']];

function drawerDefaults(source = null) {
  const firstLabel = source && source.kind !== 'drawers' ? { label: clone(source), labelId: '', labelName: 'Current open label' } : null;
  return {
    kind: 'drawers', schema: DRAWER_SCHEMA, name: 'Card drawer system',
    drawers: {
      preset: 'catalog', width: 69, depth: 220, height: 65.38,
      columns: 2, rows: 1, housing: 'single',
      wall: 3.5, floor: 2, clearance: 0.35, connectorClearance: 0.3,
      frontExtraWidth: 10, frontExtraHeight: 41.62, frontThickness: 4, frontOverlap: true,
      perforation: { floor: 'hex', sides: 'solid', w: 8.28, h: 6.35, cx: 9.1, cy: 8.06, stagger: true, border: 2 },
      outsideCorner: 'round', outsideRadius: 1, insideCorner: 'round', insideRadius: 1,
      slotCount: 0, slotStart: 20, slotSpacing: 20, slotWidth: 2.6, slotDepth: 1.5, slotHeight: 16,
      handle: 'loop', handleWidth: 63, handleHeight: 6, handleDepth: 15.9,
      handleX: 0, handleZ: -51.5, handleCurve: 0, handleGrip: 0,
      labelMode: 'holder', labelFit: 'fit', labelWidth: 65, labelHeight: 99,
      holderLipWidth: 0, holderLipThickness: 0.8,
      labels: Array(2).fill(null).map((_, i) => i === 0 ? firstLabel : null),
      connectors: true, pullOut: 8,
      printer: { width: 350, depth: 320, height: 340, margin: 5, mode: 'warn' },
    },
  };
}
function newDrawerSystem(source = null) { return drawerDefaults(source); }
function normalizeDrawerSystem(doc) {
  const d = drawerDefaults();
  if (!doc || typeof doc !== 'object') throw new Error('The saved drawer system is not an object.');
  const version=Number(doc.schema||0);
  if(!Number.isInteger(version)||version<0||version>DRAWER_SCHEMA)throw new Error(`Drawer document schema ${doc.schema} is not supported.`);
  const out = Object.assign({}, d, doc, { kind: 'drawers', schema: DRAWER_SCHEMA });
  out.drawers = Object.assign({}, d.drawers, doc.drawers || {});
  out.drawers.printer = Object.assign({}, d.drawers.printer, doc.drawers && doc.drawers.printer || {});
  out.drawers.perforation = Object.assign({}, d.drawers.perforation, doc.drawers && doc.drawers.perforation || { floor: 'solid', sides: 'solid' });
  if (!doc.drawers || !Object.prototype.hasOwnProperty.call(doc.drawers, 'frontExtraWidth')) out.drawers.frontExtraWidth = 0;
  if (!doc.drawers || !Object.prototype.hasOwnProperty.call(doc.drawers, 'frontExtraHeight')) out.drawers.frontExtraHeight = 0;
  if (!doc.drawers || !Object.prototype.hasOwnProperty.call(doc.drawers, 'frontOverlap')) out.drawers.frontOverlap = false;
  if (!doc.drawers || !Object.prototype.hasOwnProperty.call(doc.drawers, 'outsideRadius')) out.drawers.outsideRadius = 0;
  if (!doc.drawers || !Object.prototype.hasOwnProperty.call(doc.drawers, 'insideRadius')) out.drawers.insideRadius = 0;
  const count = Math.max(1, Math.min(36, Math.floor(Number(out.drawers.columns) * Number(out.drawers.rows)) || 1));
  out.drawers.labels = Array.from({ length: count }, (_, i) => {
    const item = out.drawers.labels && out.drawers.labels[i];
    if (!item || typeof item !== 'object') return null;
    if (item.labelId === '__project') return { labelId: '__project', labelName: 'Project label' };
    return item.label && typeof item.label === 'object' ? item : { label: item, labelId: '', labelName: 'Saved label' };
  });
  return out;
}
function validateDrawerSystem(d) {
  const positive = ['width', 'depth', 'height', 'wall', 'floor', 'clearance', 'frontThickness', 'handleWidth', 'handleHeight', 'handleDepth', 'labelWidth', 'labelHeight', 'pullOut'];
  for (const k of positive) {
    const v = Number(d[k]);
    if (!Number.isFinite(v) || v <= 0) throw new Error(`${k} must be a finite number greater than 0.`);
  }
  for(const k of ['handleX','handleZ'])if(!Number.isFinite(Number(d[k])))throw new Error(`${k} must be a finite number.`);
  if (!Number.isFinite(Number(d.handleCurve)) || d.handleCurve < 0 || d.handleCurve > 0.5) throw new Error('Handle curve must be between 0 and 0.5.');
  if (!Number.isFinite(Number(d.handleGrip)) || d.handleGrip < 0 || (d.handleGrip > 0 && d.handleGrip < 0.5)) throw new Error('Grip width must be 0 (automatic) or at least 0.5 mm.');
  if (d.handle==='loop' && d.handleGrip > 0 && d.handleGrip > Math.min(d.handleWidth/3,d.handleDepth*2/3)) throw new Error('Grip width is too large for the handle width or projection.');
  if (['square','angled'].includes(d.handle) && d.handleGrip > 0 && d.handleGrip > Math.min(d.handleWidth/4,d.handleDepth/2)) throw new Error('Grip width is too large for this pull. Reduce grip width or increase handle width and projection.');
  if (d.handle==='loop' && (d.handleCurve > 0 || d.handleGrip > 0)) {
    const r=d.handleGrip ? d.handleGrip/2 : Math.min(d.handleHeight/2,d.handleWidth/6,d.handleDepth/3);
    const a=d.handleWidth/2-r, b=d.handleDepth-r, curve=Number(d.handleCurve);
    for (let i=0;i<=128;i++) {
      const theta=Math.PI*i/128, s=Math.sin(theta), c=Math.cos(theta), s2=s*s;
      const g=1+curve*(3*s2-5*s2*s2), gp=curve*(6*s-20*s*s2)*c;
      const dx=-a*s, dy=-b*c*g, ddx=-a*c, ddy=b*s*g-b*c*gp;
      if (r*Math.abs(dx*ddy-dy*ddx)/Math.pow(Math.hypot(dx,dy),3)>=0.8) throw new Error('Grip is too wide for this curve. Reduce grip width or adjust handle width and projection.');
    }
  }
  if (!Number.isFinite(Number(d.holderLipWidth)) || d.holderLipWidth < 0 || (d.holderLipWidth > 0 && d.holderLipWidth < 0.2)) throw new Error('Holder lip width must be 0 (automatic) or at least 0.2 mm.');
  if (d.labelMode==='holder' && d.holderLipWidth > Math.min(d.labelWidth,d.labelHeight)/4) throw new Error('Holder lip width must not exceed one quarter of the holder width or height.');
  if (!Number.isFinite(Number(d.holderLipThickness)) || d.holderLipThickness < 0.2 || d.holderLipThickness > 5) throw new Error('Holder lip thickness must be between 0.2 and 5 mm.');
  for (const k of ['frontExtraWidth', 'frontExtraHeight']) if (!Number.isFinite(Number(d[k])) || Number(d[k]) < 0 || Number(d[k]) > 300) throw new Error(`${k} must be between 0 and 300 mm.`);
  if (typeof d.frontOverlap !== 'boolean') throw new Error('Choose a valid front overlap setting.');
  if (d.frontOverlap && d.frontExtraHeight < d.frontThickness+d.clearance) throw new Error('Increase extra front height to leave room for the top overlap and drawer clearance.');
  for (const k of ['outsideCorner','insideCorner']) if (!['round','chamfer'].includes(d[k])) throw new Error('Choose a rounded or chamfered corner style.');
  for (const k of ['outsideRadius','insideRadius']) if (!Number.isFinite(Number(d[k])) || d[k]<0 || d[k]>d.wall) throw new Error('Corner sizes must be between 0 and the wall thickness.');
  if ((d.outsideRadius>0 || d.insideRadius>0) && Number(d.outsideRadius)+Number(d.insideRadius)>d.wall-0.4) throw new Error('Inside and outside edge sizes must leave at least 0.4 mm of wall at the rim.');
  if (d.insideRadius*2>=Math.min(d.width,d.depth) || Math.max(d.insideRadius,d.outsideRadius)>=d.height) throw new Error('Drawer edge sizes are too large for the interior dimensions.');
  if (!Number.isInteger(Number(d.slotCount)) || d.slotCount<0 || d.slotCount>20) throw new Error('Divider slot count must be a whole number from 0 to 20.');
  for (const k of ['slotStart','slotSpacing','slotWidth','slotDepth','slotHeight']) if (!Number.isFinite(Number(d[k])) || d[k]<=0) throw new Error(`${k} must be a finite number greater than 0.`);
  if (d.slotCount) {
    if (d.slotWidth<0.5 || d.slotDepth>d.wall-0.4 || d.slotHeight>d.height-0.5) throw new Error('Divider slots need at least 0.5 mm width and must leave 0.4 mm of wall and 0.5 mm above the floor.');
    if (d.slotDepth<=d.insideRadius || d.slotHeight<=Math.max(d.insideRadius,d.outsideRadius)) throw new Error('Divider slots must be deeper than the inside edge and taller than both edge sizes.');
    if (d.slotCount>1 && d.slotSpacing<d.slotWidth+0.5) throw new Error('Increase divider slot spacing to leave material between slots.');
    if (d.slotStart-d.slotWidth/2<=d.insideRadius+0.001 || d.slotStart+(d.slotCount-1)*d.slotSpacing+d.slotWidth/2>=d.depth-d.insideRadius-0.001) throw new Error('Divider slots must fit between the inside corners of the drawer.');
  }
  const pattern = d.perforation;
  if (!pattern || !Object.prototype.hasOwnProperty.call(PATTERNS,pattern.floor) || !Object.prototype.hasOwnProperty.call(PATTERNS,pattern.sides)) throw new Error('Choose a supported drawer perforation pattern.');
  for (const k of ['w', 'h', 'cx', 'cy', 'border']) if (!Number.isFinite(Number(pattern[k])) || Number(pattern[k]) < (k === 'border' ? 1 : 2)) throw new Error(`Perforation ${k} must be at least ${k === 'border' ? 1 : 2} mm.`);
  if (pattern.floor !== 'solid' || pattern.sides !== 'solid') {
    if (Math.max(d.insideRadius,d.outsideRadius)>pattern.border) throw new Error('Increase the perforation border or reduce the drawer edge sizes.');
    const cells = (Math.ceil(d.depth / pattern.cx) + 4) * (Math.ceil(Math.max(d.width, d.height) / pattern.cy) + 4);
    if (cells > 2500) throw new Error('The drawer perforation pattern has too many holes. Increase spacing.');
  }
  if (d.width < 5 || d.depth < 5 || d.height < 3) throw new Error('Interior width and depth must be at least 5 mm and interior height at least 3 mm.');
  if(d.width>500||d.depth>500||d.height>300)throw new Error('Interior dimensions are limited to 500 mm in width and depth and 300 mm in height.');
  if (d.wall > 10 || d.floor > 10 || d.clearance > 5) throw new Error('Wall, floor, or clearance is outside the supported range.');
  if (!Number.isInteger(Number(d.columns)) || d.columns < 1 || d.columns > 6 ||
      !Number.isInteger(Number(d.rows)) || d.rows < 1 || d.rows > 6) {
    throw new Error('Rows and columns must be whole numbers from 1 to 6.');
  }
  if (!['modular', 'single'].includes(d.housing) || !DRAWER_HANDLES.some(x => x[0] === d.handle) ||
      !DRAWER_LABEL_MODES.some(x => x[0] === d.labelMode) || !DRAWER_FIT_MODES.some(x => x[0] === d.labelFit)) {
    throw new Error('Choose a supported housing, handle, label, and label-fit option.');
  }
  if (!Number.isFinite(Number(d.connectorClearance)) || d.connectorClearance < 0 || d.connectorClearance > 2) {
    throw new Error('Connector clearance must be from 0 to 2 mm.');
  }
  const p = d.printer || {};
  for (const k of ['width', 'depth', 'height']) if (!Number.isFinite(Number(p[k])) || Number(p[k]) <= 0) {
    throw new Error(`Printer build ${k} must be a finite number greater than 0.`);
  }
  if (!Number.isFinite(Number(p.margin)) || p.margin < 0 || p.margin * 2 >= Math.min(p.width, p.depth)) {
    throw new Error('Printer margin must be non-negative and leave a usable build area.');
  }
  if (!['warn', 'split'].includes(p.mode)) throw new Error('Choose warning-only or automatic splitting mode.');
}
function drawerProps() {
  const d = L.drawers, saved = SAVED.labels.filter(x => x.label && (!x.label.kind || x.label.kind === 'label')).sort((a, b) => natCmp(a.name, b.name));
  const opts = xs => xs.map(([v, n]) => [v, n]);
  const field = (label, path, type = 'num') => pIn(label, 'drawers.' + path, type);
  const select = (label, path, values) => pSel(label, 'drawers.' + path, opts(values));
  const preset = `<div class="prow"><label>Starting preset</label><select data-drawer-preset>${DRAWER_PRESETS.map(x => `<option value="${x[0]}" ${d.preset === x[0] ? 'selected' : ''}>${esc(x[1])}</option>`).join('')}</select></div>`;
  const labelSelects = Array.from({ length: d.columns * d.rows }, (_, i) => {
    const current = d.labels[i], opts = [['', 'None'], ['__project', 'Project label']];
    const savedAvailable = current && saved.some(x=>x.id===current.labelId);
    if (current && current.label && !savedAvailable) opts.push(['__current', current.labelName || 'Current open label']);
    opts.push(...saved.map(x => [x.id, x.name]));
    const selected = !current ? '' : (current.labelId==='__project' || savedAvailable ? current.labelId : '__current');
    const position=`${Math.floor(i/d.columns)+1}-${i%d.columns+1}`;
    return `<div class="prow"><label>Drawer ${position}</label><div class="pair"><select data-drawer-label="${i}" aria-label="Label for drawer ${position}">${opts.map(([v, n]) => `<option value="${esc(v)}" ${selected === v ? 'selected' : ''}>${esc(n)}</option>`).join('')}</select><button class="btn small" type="button" data-drawer-focus="${i}" title="View this drawer's label in its slot">View</button></div></div>`;
  }).join('');
  const dims = drawerDimensions(d);
  return `<div class="ident">${esc(L.name || 'Card drawer system')}</div><div class="sub">Interior measurements are the minimum clear space inside each drawer.</div><div id="propwarn"></div>
  <div class="pgrp"><h4>Interior size</h4>${preset}${field('Width (mm)', 'width')}${field('Depth (mm)', 'depth')}${field('Height (mm)', 'height')}
    <div class="note">Editable starting points only. Measure your cards, sleeves, or deck box.</div>
    <div class="note">Drawer outside: ${r2(dims.drawerW)} x ${r2(dims.drawerD)} x ${r2(dims.drawerH)} mm. Usable interior: ${r2(d.width)} x ${r2(d.depth)} x ${r2(d.height)} mm.</div></div>
  <div class="pgrp"><h4>Layout</h4>${field('Columns', 'columns', 'int')}${field('Rows', 'rows', 'int')}${select('Construction', 'housing', DRAWER_HOUSINGS)}
    <div class="note">Housing outside: ${r2(dims.housingW)} x ${r2(dims.housingD)} x ${r2(dims.housingH)} mm.</div></div>
  <div class="pgrp"><h4>Construction</h4>${field('Wall thickness (mm)', 'wall')}${field('Floor thickness (mm)', 'floor')}${field('Overlap housing on three sides', 'frontOverlap', 'bool')}${d.frontOverlap?'':field('Extra front width (mm)', 'frontExtraWidth')}${field('Extra front height (mm)', 'frontExtraHeight')}${field('Front plate thickness (mm)', 'frontThickness')}${field('Drawer clearance per side (mm)', 'clearance')}
    <div class="note">With overlap on, front thickness sets the overlap at the top and each side. Clearance is applied on each side of the tray.</div></div>
  <div class="pgrp"><h4>Drawer perforations</h4>${select('Floor pattern', 'perforation.floor', Object.entries(PATTERNS).map(([k,v])=>[k,v.name]))}${select('Side pattern', 'perforation.sides', Object.entries(PATTERNS).map(([k,v])=>[k,v.name]))}
    ${field('Hole width (mm)', 'perforation.w')}${field('Hole height (mm)', 'perforation.h')}${field('Columns every (mm)', 'perforation.cx')}${field('Rows every (mm)', 'perforation.cy')}${field('Stagger rows', 'perforation.stagger', 'bool')}${field('Border (mm)', 'perforation.border')}
    <div class="note">Patterns cut through the floor and both long sides. Sizes and spacing are shared; a solid border remains around each pattern.</div></div>
  <div class="pgrp"><h4>Drawer corners</h4>${select('Outside', 'outsideCorner', [['round','Rounded'],['chamfer','Chamfered']])}${field('Outside size (mm)', 'outsideRadius')}${select('Inside', 'insideCorner', [['round','Rounded'],['chamfer','Chamfered']])}${field('Inside size (mm)', 'insideRadius')}
    <div class="note">Styles and sizes apply to vertical tray corners and the top rim; 0 leaves a square edge.</div></div>
  <div class="pgrp"><h4>Divider slots</h4>${field('Quantity', 'slotCount', 'int')}${field('First position (mm)', 'slotStart')}${field('Spacing (mm)', 'slotSpacing')}${field('Width (mm)', 'slotWidth')}${field('Depth into wall (mm)', 'slotDepth')}${field('Height (mm)', 'slotHeight')}
    <div class="note">Matching grooves open at the top of both side walls. Position is measured from the inside front wall.</div></div>
  <div class="pgrp"><h4>Handle</h4>${select('Style', 'handle', DRAWER_HANDLES)}${field('Width (mm)', 'handleWidth')}${field('Height (mm)', 'handleHeight')}${field('Projection (mm)', 'handleDepth')}${field('Horizontal offset (mm)', 'handleX')}${field('Vertical offset (mm)', 'handleZ')}
    ${d.handle==='loop'?field('Curve shape (0-0.5)', 'handleCurve'):''}${['loop','square','angled'].includes(d.handle)?field('Grip width (mm, 0 = auto)', 'handleGrip'):''}
    <div class="note">A handle extending below the drawer is trimmed flat at its bottom.</div></div>
  <div class="pgrp"><h4>Front labels</h4>${select('Attachment', 'labelMode', DRAWER_LABEL_MODES)}${select('Label sizing', 'labelFit', DRAWER_FIT_MODES)}
    ${field('Holder width (mm)', 'labelWidth')}${field('Holder height (mm)', 'labelHeight')}${d.labelMode==='holder'?`${field('Lip width (mm, 0 = auto)', 'holderLipWidth')}${field('Lip thickness (mm)', 'holderLipThickness')}`:''}${labelSelects}
    <div class="btnrow"><button class="btn small" data-act="fitProjectLabel">Size project label to holder</button><button class="btn small" data-act="fitProjectDivider">Size project divider to drawer</button></div>
    <div class="note">Choose a label for each drawer and use View to inspect it in its slot. The project label follows the Labels tab. Inserts scale uniformly to fit the holder's width, height and depth; original-size labels that do not fit are rejected.</div></div>
  <div class="pgrp"><h4>Connectors</h4>${field('External module connectors', 'connectors', 'bool')}${field('Connector clearance (mm)', 'connectorClearance', 'num')}
    <div class="note">Rear bridge clips join adjacent modules. Connector clearance sets the gap between modules. No connectors are used in a single housing.</div></div>
  <div class="pgrp"><h4>Printer and splitting</h4>${field('Build width (mm)', 'printer.width')}${field('Build depth (mm)', 'printer.depth')}${field('Build height (mm)', 'printer.height')}${field('Plate margin (mm)', 'printer.margin')}${select('Oversized parts', 'printer.mode', DRAWER_PRINT_MODES)}
    <div class="note">Parts are measured in the shown print orientation against all three build-volume axes.</div><div class="note" id="drawerassembly"></div><div class="note" id="drawerparts"></div></div>`;
}
function drawerDimensions(d) {
  const trayW = d.width + 2 * d.wall, trayD = d.depth + 2 * d.wall, trayH = d.height + d.floor;
  const front = d.frontOverlap || d.frontExtraWidth > 0 || d.frontExtraHeight > 0;
  const frontExtension = d.frontOverlap ? 2*(d.frontThickness+d.clearance) : d.frontExtraWidth;
  const w = trayW + frontExtension, dep = trayD + (front ? d.frontThickness : 0), h = trayH + d.frontExtraHeight;
  const ow = d.frontOverlap ? trayW+2*d.clearance : w+2*d.clearance;
  const oh = d.frontOverlap ? h+d.clearance-d.frontThickness : h+2*d.clearance;
  const od = dep + 2 * d.clearance;
  const housingWall = d.frontOverlap ? Math.max(d.wall,2*d.frontThickness+d.clearance) : d.wall;
  if (d.housing === 'modular') {
    const moduleW=ow+2*housingWall,moduleH=oh+2*housingWall,moduleD=od+housingWall,gap=d.connectors?d.connectorClearance:0;
    return { trayW,trayD,trayH,drawerW:w,drawerD:dep,drawerH:h,frontExtension,openW:ow,openH:oh,housingWall,moduleW,moduleH,moduleD,
      housingW:d.columns*moduleW+(d.columns-1)*gap,
      housingD:moduleD+(d.connectors?1.2:0),
      housingH:d.rows*moduleH+(d.rows-1)*gap };
  }
  return {
    trayW, trayD, trayH, drawerW: w, drawerD: dep, drawerH: h, frontExtension, openW:ow, openH:oh, housingWall,
    moduleW:ow+2*housingWall,moduleD:od+housingWall,moduleH:oh+2*housingWall,
    housingW: d.columns * ow + (d.columns + 1) * housingWall,
    housingD: od + housingWall,
    housingH: d.rows * oh + (d.rows + 1) * housingWall,
  };
}
function drawerWelder(key, name, slot) {
  const map = new Map(), pos = [], idx = [];
  const vertex = (x, y, z) => {
    const k = `${Math.round(x * 1e4)},${Math.round(y * 1e4)},${Math.round(z * 1e4)}`;
    if (!map.has(k)) { map.set(k, pos.length / 3); pos.push(x, y, z); }
    return map.get(k);
  };
  const triangle = (a, b, c) => { if (a !== b && b !== c && a !== c) idx.push(a, b, c); };
  const face = (points, normal) => {
    const a = points[0], b = points[1], c = points[2];
    const u = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], v = [c[0] - a[0], c[1] - a[1], c[2] - a[2]];
    const cross = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]];
    const forward = cross[0] * normal[0] + cross[1] * normal[1] + cross[2] * normal[2] > 0;
    const ids = points.map(p => vertex(...p));
    for (let i = 1; i < ids.length - 1; i++) forward ? triangle(ids[0], ids[i], ids[i + 1]) : triangle(ids[0], ids[i + 1], ids[i]);
  };
  const addBox = (x0, y0, z0, x1, y1, z1) => {
    const p = (x, y, z) => [x, y, z];
    face([p(x0,y0,z0),p(x0,y1,z0),p(x1,y1,z0),p(x1,y0,z0)],[0,0,-1]);
    face([p(x0,y0,z1),p(x1,y0,z1),p(x1,y1,z1),p(x0,y1,z1)],[0,0,1]);
    face([p(x0,y0,z0),p(x1,y0,z0),p(x1,y0,z1),p(x0,y0,z1)],[0,-1,0]);
    face([p(x1,y0,z0),p(x1,y1,z0),p(x1,y1,z1),p(x1,y0,z1)],[1,0,0]);
    face([p(x1,y1,z0),p(x0,y1,z0),p(x0,y1,z1),p(x1,y1,z1)],[0,1,0]);
    face([p(x0,y1,z0),p(x0,y0,z0),p(x0,y0,z1),p(x0,y1,z1)],[-1,0,0]);
  };
  const mesh = () => ({ key, name, slot, pos: new Float32Array(pos), idx: new Uint32Array(idx) });
  return { face, addBox, mesh };
}
function drawerBox(key, name, slot, x0, y0, z0, x1, y1, z1) {
  const W = drawerWelder(key, name, slot); W.addBox(x0, y0, z0, x1, y1, z1); return W.mesh();
}
function drawerPatternHoles(pattern, kind, w, h, cx, cy) {
  if (kind === 'solid') return [];
  const {holes,area} = dividerHoles({ size:{w,h}, div:{band:pattern.border,tabInset:0,pattern:{...pattern,kind}} });
  return gExPolys(holes).filter(poly => {
    const eps=0.002;
    return poly.outer.every(([x,y])=>x>area.x0+eps&&x<area.x1-eps&&y>area.y0+eps&&y<area.y1-eps);
  }).map(poly => {
    if (poly.holes.length) throw new Error('The perforation pattern creates isolated material. Increase the hole spacing.');
    return poly.outer.map(([x,y])=>[x+cx,y+cy]);
  });
}
function drawerFaceWithHoles(W, outer, holes, map, normal) {
  const {pts,tris}=triangulate({outer,holes});
  for (const tri of tris) W.face(tri.map(i=>map(...pts[i])),normal);
}
function drawerHoleWalls(W, holes, map, normal) {
  for (const ring of holes) for (let i=0;i<ring.length;i++) {
    const a=ring[i], b=ring[(i+1)%ring.length], dx=b[0]-a[0], dy=b[1]-a[1];
    W.face([map(...a,0),map(...b,0),map(...b,1),map(...a,1)],normal(-dy,dx));
  }
}
function drawerTray(key, name, slot, w, dep, h, wall, floor, pattern) {
  const W=drawerWelder(key,name,slot),p=(x,y,z)=>[x,y,z],xs=[0,wall,w-wall,w],ys=[0,wall,dep-wall,dep],z0=0,z1=h;
  const floorHoles=drawerPatternHoles(pattern,pattern.floor,w-2*wall,dep-2*wall,w/2,dep/2);
  const sideHoles=drawerPatternHoles(pattern,pattern.sides,dep-2*wall,h-floor,dep/2,(h+floor)/2);
  const floorOuter=[[wall,wall],[w-wall,wall],[w-wall,dep-wall],[wall,dep-wall]];
  for(let i=0;i<3;i++)for(let j=0;j<3;j++){
    const x0=xs[i],x1=xs[i+1],y0=ys[j],y1=ys[j+1];
    if(i===1&&j===1) drawerFaceWithHoles(W,floorOuter,floorHoles,(x,y)=>p(x,y,z0),[0,0,-1]);
    else W.face([p(x0,y0,z0),p(x0,y1,z0),p(x1,y1,z0),p(x1,y0,z0)],[0,0,-1]);
    if(i===0||i===2||j===0||j===2)W.face([p(x0,y0,z1),p(x1,y0,z1),p(x1,y1,z1),p(x0,y1,z1)],[0,0,1]);
  }
  for(let j=0;j<3;j++){
    const y0=ys[j],y1=ys[j+1];
    const outer=[[y0,z0],[y1,z0],[y1,z1],[y0,z1]];
    drawerFaceWithHoles(W,outer,j===1?sideHoles:[],(y,z)=>p(xs[0],y,z),[-1,0,0]);
    drawerFaceWithHoles(W,outer,j===1?sideHoles:[],(y,z)=>p(xs[3],y,z),[1,0,0]);
  }
  for(let i=0;i<3;i++){
    const x0=xs[i],x1=xs[i+1];
    W.face([p(x0,ys[0],z0),p(x1,ys[0],z0),p(x1,ys[0],z1),p(x0,ys[0],z1)],[0,-1,0]);
    W.face([p(x0,ys[3],z0),p(x1,ys[3],z0),p(x1,ys[3],z1),p(x0,ys[3],z1)],[0,1,0]);
  }
  const ix0=xs[1],ix1=xs[2],iy0=ys[1],iy1=ys[2],iz=floor;
  const sideOuter=[[iy0,iz],[iy1,iz],[iy1,z1],[iy0,z1]];
  drawerFaceWithHoles(W,sideOuter,sideHoles,(y,z)=>p(ix0,y,z),[1,0,0]);
  drawerFaceWithHoles(W,sideOuter,sideHoles,(y,z)=>p(ix1,y,z),[-1,0,0]);
  W.face([p(ix0,iy0,z1),p(ix1,iy0,z1),p(ix1,iy0,iz),p(ix0,iy0,iz)],[0,1,0]);
  W.face([p(ix0,iy1,z1),p(ix1,iy1,z1),p(ix1,iy1,iz),p(ix0,iy1,iz)],[0,-1,0]);
  drawerFaceWithHoles(W,floorOuter,floorHoles,(x,y)=>p(x,y,iz),[0,0,1]);
  drawerHoleWalls(W,floorHoles,(x,y,t)=>p(x,y,t*floor),(x,y)=>[x,y,0]);
  for (const x of [0,w-wall]) drawerHoleWalls(W,sideHoles,(y,z,t)=>p(x+t*wall,y,z),(y,z)=>[0,y,z]);
  return Object.assign(W.mesh(),{perforations:{floor:floorHoles.length,sides:sideHoles.length}});
}
function drawerCornerRing(x0,y0,x1,y1,r,style) {
  if (!r) return [[x0,y0],[x1,y0],[x1,y1],[x0,y1]];
  const n=style==='round'?8:1, out=[];
  for (const [cx,cy,start] of [[x1-r,y0+r,-Math.PI/2],[x1-r,y1-r,0],[x0+r,y1-r,Math.PI/2],[x0+r,y0+r,Math.PI]]) {
    for(let i=0;i<=n;i++){const a=start+i*Math.PI/(2*n);out.push([cx+r*Math.cos(a),cy+r*Math.sin(a)]);}
  }
  return out;
}
function drawerDetailedTray(key,name,slot,w,dep,h,wall,floor,pattern,d) {
  const W=drawerWelder(key,name,slot), p=(x,y,z)=>[x,y,z];
  const outer=drawerCornerRing(0,0,w,dep,d.outsideRadius,d.outsideCorner);
  const inner=drawerCornerRing(wall,wall,w-wall,dep-wall,d.insideRadius,d.insideCorner);
  const slots=Array.from({length:d.slotCount},(_,i)=>wall+d.slotStart+i*d.slotSpacing);
  const bottom=h-d.slotHeight, half=d.slotWidth/2, rim=Math.max(d.insideRadius,d.outsideRadius), rimBase=h-rim;
  const floorHoles=drawerPatternHoles(pattern,pattern.floor,w-2*wall,dep-2*wall,w/2,dep/2);
  const allSideHoles=drawerPatternHoles(pattern,pattern.sides,dep-2*wall,h-floor,dep/2,(h+floor)/2);
  const sideHoles=allSideHoles.filter(r=>!slots.some(y=>Math.max(...r.map(q=>q[1]))>=bottom-0.001 && Math.max(...r.map(q=>q[0]))>=y-half-0.001 && Math.min(...r.map(q=>q[0]))<=y+half+0.001));
  const notched=(ring,inset)=>{
    const out=[];
    for(let i=0;i<ring.length;i++) {
      const a=ring[i], b=ring[(i+1)%ring.length]; out.push(a);
      if (Math.abs(a[0]-b[0])>1e-6 || (Math.abs(a[0]-(wall-inset))>1e-6 && Math.abs(a[0]-(w-wall+inset))>1e-6)) continue;
      const dir=Math.sign(b[1]-a[1]), back=a[0]<w/2?wall-d.slotDepth:w-wall+d.slotDepth;
      for(const y of slots.slice().sort((x,y)=>dir*(x-y))) {
        const near=y-dir*half, far=y+dir*half;
        out.push([a[0],near],[back,near],[back,far],[a[0],far]);
      }
    }
    return out;
  };
  drawerFaceWithHoles(W,outer,floorHoles,(x,y)=>p(x,y,0),[0,0,-1]);
  drawerFaceWithHoles(W,inner,floorHoles,(x,y)=>p(x,y,floor),[0,0,1]);
  const walls=(ring,inside)=>{
    for(let i=0;i<ring.length;i++){
      const a=ring[i], b=ring[(i+1)%ring.length], dx=b[0]-a[0],dy=b[1]-a[1];
      const normal=inside?[-dy,dx,0]:[dy,-dx,0];
      const side=Math.abs(dx)<1e-6 && (Math.abs(a[0]-(inside?wall:0))<1e-6 || Math.abs(a[0]-(inside?w-wall:w))<1e-6);
      if(side){
        const lo=Math.min(a[1],b[1]),hi=Math.max(a[1],b[1]), z0=inside?floor:0;
        const outline=[[lo,z0],[hi,z0],[hi,rimBase]];
        if(inside) for(const y of slots.slice().sort((x,y)=>y-x)) outline.push([y+half,rimBase],[y+half,bottom],[y-half,bottom],[y-half,rimBase]);
        outline.push([lo,rimBase]);
        drawerFaceWithHoles(W,outline,sideHoles,(y,z)=>p(a[0],y,z),normal);
      }else W.face([p(...a,inside?floor:0),p(...b,inside?floor:0),p(...b,rimBase),p(...a,rimBase)],normal);
    }
  };
  walls(outer,false); walls(inner,true);
  drawerHoleWalls(W,floorHoles,(x,y,t)=>p(x,y,t*floor),(x,y)=>[x,y,0]);
  for (const x of [0,w-wall]) drawerHoleWalls(W,sideHoles,(y,z,t)=>p(x+t*wall,y,z),(y,z)=>[0,y,z]);
  for(const y of slots) for(const [x,back,normal] of [[wall,wall-d.slotDepth,1],[w-wall,w-wall+d.slotDepth,-1]]) {
    W.face([p(back,y-half,bottom),p(back,y+half,bottom),p(back,y+half,rimBase),p(back,y-half,rimBase)],[normal,0,0]);
    W.face([p(x,y-half,bottom),p(back,y-half,bottom),p(back,y-half,rimBase),p(x,y-half,rimBase)],[0,1,0]);
    W.face([p(x,y+half,bottom),p(back,y+half,bottom),p(back,y+half,rimBase),p(x,y+half,rimBase)],[0,-1,0]);
    W.face([p(x,y-half,bottom),p(back,y-half,bottom),p(back,y+half,bottom),p(x,y+half,bottom)],[0,0,1]);
  }
  const inset=(r,style,z)=>{
    if(!r || z<=h-r)return 0;
    const f=(z-(h-r))/r;
    return style==='chamfer'?r*f:r*(1-Math.sqrt(Math.max(0,1-f*f)));
  };
  let prevOuter=outer,prevInner=notched(inner,0),prevZ=rimBase;
  if(rim) for(let k=1;k<=8;k++) {
    const z=rimBase+rim*k/8, ro=inset(d.outsideRadius,d.outsideCorner,z), ri=inset(d.insideRadius,d.insideCorner,z);
    const nextOuter=drawerCornerRing(ro,ro,w-ro,dep-ro,d.outsideRadius,d.outsideCorner);
    const nextInner=notched(drawerCornerRing(wall-ri,wall-ri,w-wall+ri,dep-wall+ri,d.insideRadius,d.insideCorner),ri);
    for(const [oldRing,newRing,inside] of [[prevOuter,nextOuter,false],[prevInner,nextInner,true]]) for(let i=0;i<oldRing.length;i++){
      const j=(i+1)%oldRing.length,a=oldRing[i],b=oldRing[j],dx=b[0]-a[0],dy=b[1]-a[1];
      W.face([p(...a,prevZ),p(...b,prevZ),p(...newRing[j],z),p(...newRing[i],z)],inside?[-dy,dx,0]:[dy,-dx,0]);
    }
    prevOuter=nextOuter;prevInner=nextInner;prevZ=z;
  }
  drawerFaceWithHoles(W,prevOuter,[prevInner],(x,y)=>p(x,y,h),[0,0,1]);
  return Object.assign(W.mesh(),{perforations:{floor:floorHoles.length,sides:sideHoles.length},skippedSideHoles:allSideHoles.length-sideHoles.length});
}
function drawerHousing(key, name, x, z, width, depth, height, wall, columns, rows) {
  const W=drawerWelder(key,name,1), p=(a,b,c)=>[x+a,b,z+c], holes=[], xs=[0],zs=[0];
  const openingW=(width-(columns+1)*wall)/columns, openingH=(height-(rows+1)*wall)/rows, back=depth-wall;
  for(let c=0;c<columns;c++) xs.push(wall+c*(openingW+wall),wall+c*(openingW+wall)+openingW);
  for(let r=0;r<rows;r++) zs.push(wall+r*(openingH+wall),wall+r*(openingH+wall)+openingH);
  xs.push(width);zs.push(height);
  for(let c=0;c<columns;c++) for(let r=0;r<rows;r++){
    const x0=wall+c*(openingW+wall), x1=x0+openingW, z0=wall+r*(openingH+wall), z1=z0+openingH;
    holes.push([[x0,z0],[x1,z0],[x1,z1],[x0,z1]]);
    W.face([p(x0,back,z0),p(x1,back,z0),p(x1,back,z1),p(x0,back,z1)],[0,-1,0]);
  }
  for(let i=0;i<xs.length-1;i++) for(let j=0;j<zs.length-1;j++){
    const x0=xs[i],x1=xs[i+1],z0=zs[j],z1=zs[j+1];
    if(i%2===0||j%2===0) W.face([p(x0,0,z0),p(x1,0,z0),p(x1,0,z1),p(x0,0,z1)],[0,-1,0]);
    W.face([p(x0,depth,z0),p(x1,depth,z0),p(x1,depth,z1),p(x0,depth,z1)],[0,1,0]);
  }
  drawerHoleWalls(W,holes,(a,b,t)=>p(a,t*back,b),(a,b)=>[a,0,b]);
  for(let j=0;j<zs.length-1;j++){
    const z0=zs[j],z1=zs[j+1];
    W.face([p(0,0,z0),p(0,depth,z0),p(0,depth,z1),p(0,0,z1)],[-1,0,0]);
    W.face([p(width,0,z0),p(width,depth,z0),p(width,depth,z1),p(width,0,z1)],[1,0,0]);
  }
  for(let i=0;i<xs.length-1;i++){
    const x0=xs[i],x1=xs[i+1];
    W.face([p(x0,0,0),p(x1,0,0),p(x1,depth,0),p(x0,depth,0)],[0,0,-1]);
    W.face([p(x0,0,height),p(x1,0,height),p(x1,depth,height),p(x0,depth,height)],[0,0,1]);
  }
  return W.mesh();
}
function drawerHandleProfile(radius,height,cz,zmin,sides) {
  const points=Array.from({length:sides},(_,i)=>{const a=2*Math.PI*i/sides;return [radius*Math.cos(a),cz+height/2*Math.sin(a)];});
  const result=[];
  let prev=points[points.length-1],prevIn=prev[1]>=zmin;
  for(const cur of points){
    const curIn=cur[1]>=zmin;
    if(curIn!==prevIn){const t=(zmin-prev[1])/(cur[1]-prev[1]);result.push([prev[0]+t*(cur[0]-prev[0]),zmin]);}
    if(curIn)result.push(cur);
    prev=cur;prevIn=curIn;
  }
  const clean=result.filter((p,i)=>!i||Math.hypot(p[0]-result[i-1][0],p[1]-result[i-1][1])>1e-6);
  if(clean.length>1&&Math.hypot(clean[0][0]-clean[clean.length-1][0],clean[0][1]-clean[clean.length-1][1])<1e-6)clean.pop();
  if(clean.length<3)throw new Error('Move the handle up so at least 0.2 mm remains above the drawer bottom.');
  return clean;
}
function drawerCylinder(key, name, slot, cx, cy, cz, radius, length, zmin) {
  const W = drawerWelder(key, name, slot), n = 24, front = [], back = [];
  const profile=drawerHandleProfile(radius,radius*2,cz,zmin,n);
  for (const [x,z] of profile) { front.push([cx+x,cy-length,z]); back.push([cx+x,cy,z]); }
  W.face(front.slice().reverse(), [0,-1,0]); W.face(back, [0,1,0]);
  for (let i = 0; i < profile.length; i++) {
    const j = (i + 1) % profile.length, a=profile[i],b=profile[j];
    W.face([front[i],front[j],back[j],back[i]],[b[1]-a[1],0,a[0]-b[0]]);
  }
  return W.mesh();
}
function drawerCurvedPull(key, name, slot, cx, cy, cz, width, height, depth, curve, grip, zmin) {
  const W = drawerWelder(key, name, slot), segments = 32;
  const radius = grip ? grip/2 : Math.min(height / 2, width / 6, depth / 3), a = width / 2 - radius, b = depth - radius, rings = [];
  const profile=drawerHandleProfile(radius,height,cz,zmin,12);
  const tangent = theta => { const sin=Math.sin(theta), s2=sin*sin; return [-a*sin,-b*Math.cos(theta)*(1+curve*(3*s2-5*s2*s2))]; };
  for (let i = 0; i <= segments; i++) {
    const theta = Math.PI * i / segments, sin=Math.sin(theta), [dx,dy]=tangent(theta), length = Math.hypot(dx, dy);
    const nx = -dy / length, ny = dx / length, ring = [];
    for (const [u,z] of profile) ring.push([cx + a * Math.cos(theta) + u * nx,
      cy - b * (sin+curve*sin*sin*sin*(1-sin*sin)) + u * ny, z]);
    rings.push(ring);
  }
  W.face(rings[0], [0, 1, 0]); W.face(rings[segments], [0, 1, 0]);
  for (let i = 0; i < segments; i++) for (let j = 0; j < profile.length; j++) {
    const k = (j + 1) % profile.length, u=profile[k][0]-profile[j][0], z=profile[k][1]-profile[j][1];
    const theta = (i + .5) * Math.PI / segments, [dx,dy]=tangent(theta), length = Math.hypot(dx, dy);
    W.face([rings[i][j], rings[i + 1][j], rings[i + 1][k], rings[i][k]],
      [-dy / length * z, dx / length * z, -u]);
  }
  return W.mesh();
}
function drawerAngularPull(key,name,slot,cx,cy,cz,width,height,depth,grip,angled,zmin) {
  const W=drawerWelder(key,name,slot), t=grip||Math.min(height,width/5,depth/3);
  const left=cx-width/2, right=cx+width/2, y=cy-depth, inset=angled?width*0.2:0;
  const ring=[[right,cy],[right-inset,y],[left+inset,y],[left,cy],[left+t,cy],[left+inset+t,y+t],[right-inset-t,y+t],[right-t,cy]];
  const z0=Math.max(zmin,cz-height/2),z1=cz+height/2;
  drawerFaceWithHoles(W,ring,[],(x,y)=>[x,y,z0],[0,0,-1]);
  drawerFaceWithHoles(W,ring,[],(x,y)=>[x,y,z1],[0,0,1]);
  for(let i=0;i<ring.length;i++){
    const a=ring[i],b=ring[(i+1)%ring.length],dx=b[0]-a[0],dy=b[1]-a[1];
    W.face([[...a,z0],[...b,z0],[...b,z1],[...a,z1]],[-dy,dx,0]);
  }
  return W.mesh();
}
function drawerAddPart(model, mesh, quantity = 1, role = 'part') {
  if (role === 'part') {
    if (/connector/i.test(mesh.name)) role='connector';
    else if (/^Drawer /.test(mesh.name)) role='tray';
    else if (/^Module /.test(mesh.name)||/^Housing /.test(mesh.name)) role='housing';
    else if (/handle|knob/i.test(mesh.name)) role='handle';
    else if (/holder/i.test(mesh.name)) role='holder';
  }
  mesh.role=role;
  const index=(mesh.key.match(/^(?:drawer|handle|holder)-(\d+)/)||[])[1];
  if(index&&['tray','handle'].includes(role)){mesh.assemblyKey=`drawer-${index}`;mesh.assemblyName=mesh.name.replace(/^Drawer /,'Drawer assembly ');}
  if(index&&role==='holder'){mesh.assemblyKey=`drawer-${index}`;}
  model.parts.push({ key: mesh.key, name: mesh.name, slot: mesh.slot, quantity, role });
  model.meshes.push(mesh);
}
async function buildDrawerSystem(doc, projectLabel = null) {
  const d = doc.drawers; validateDrawerSystem(d);
  const dims = drawerDimensions(d), model = { kind: 'drawers', parts: [], meshes: [], warnings: [], info: { interior: [d.width,d.depth,d.height], outside: [dims.housingW,dims.housingD,dims.housingH],
    assembly:d.housing==='single'?'Print the housing with its closed back on the build plate, then slide the drawers into the openings.':
      d.connectors?'Print each module with its closed back on the build plate, then bond each rear bridge clip across its matching module seam.':
        'Print each module with its closed back on the build plate, then bond adjacent modules together.' } };
  const trayW = dims.trayW, trayD = dims.trayD, trayH = dims.trayH;
  const front = d.frontOverlap || d.frontExtraWidth > 0 || d.frontExtraHeight > 0, frontThickness = front ? d.frontThickness : 0;
  const openW = dims.openW, openH = dims.openH;
  const wall = dims.housingWall, grid = d.columns * d.rows;
  if (d.housing === 'single') {
    drawerAddPart(model,drawerHousing('housing','Housing',0,0,dims.housingW,dims.housingD,dims.housingH,wall,d.columns,d.rows),1,'housing');
  }
  for (let i=0;i<grid;i++) {
    const row=Math.floor(i/d.columns), col=i%d.columns;
    const moduleGap=d.connectors?d.connectorClearance:0;
    const ox=(d.housing==='single' ? wall+col*(openW+wall)+d.clearance : col*(dims.moduleW+moduleGap)+wall+d.clearance)+(d.frontOverlap?0:d.frontExtraWidth/2);
    const oz=d.housing==='single' ? wall+row*(openH+wall)+d.clearance : row*(dims.moduleH+moduleGap)+wall+d.clearance;
    const oy=d.frontOverlap ? -d.pullOut : d.clearance-d.pullOut+frontThickness;
    const suffix=`${row+1}-${col+1}`, key=`drawer-${i+1}`;
    const tray=d.slotCount||d.insideRadius||d.outsideRadius
      ? drawerDetailedTray(key,`Drawer ${suffix}`,1,trayW,trayD,trayH,d.wall,d.floor,d.perforation,d)
      : drawerTray(key,`Drawer ${suffix}`,1,trayW,trayD,trayH,d.wall,d.floor,d.perforation);
    if(i===0) for(const surface of ['floor','sides']) if(d.perforation[surface]!=='solid'&&!tray.perforations[surface]) model.warnings.push(`No ${surface} perforations fit inside the selected border. Reduce the hole size or border.`);
    if(i===0 && tray.skippedSideHoles) model.warnings.push(`${tray.skippedSideHoles} side perforations were omitted where they meet divider slots.`);
    tray.assemblyKey=key;tray.assemblyName=`Drawer assembly ${suffix}`;
    for(let k=0;k<tray.pos.length;k+=3){tray.pos[k]+=ox;tray.pos[k+1]+=oy;tray.pos[k+2]+=oz;}
    drawerAddPart(model,tray);
    const frontY=oy-frontThickness+0.05, centerX=ox+trayW/2, centerZ=oz+dims.drawerH/2;
    const frontX0=ox-dims.frontExtension/2, frontX1=ox+trayW+dims.frontExtension/2, frontZ1=oz+dims.drawerH;
    const insetHolder=front&&d.labelMode==='holder', holderBack=insetHolder?0.5:0;
    const holderLip=Number(d.holderLipThickness), holderGap=0.1;
    const slotDepth=insetHolder?frontThickness-holderBack-holderLip-2*holderGap:2.5;
    if(insetHolder&&slotDepth<0.5) throw new Error('Increase front plate thickness to leave room for the label holder.');
    if (front) {
      const face=drawerBox(`front-${i+1}`,`Front plate ${suffix}`,1,frontX0,insetHolder?oy-holderBack:oy-frontThickness,oz,frontX1,d.frontOverlap?oy:oy+Math.min(0.5,d.wall/2),frontZ1);
      face.assemblyKey=key; face.assemblyName=`Drawer assembly ${suffix}`;
      drawerAddPart(model,face,1,'front');
      if(d.frontOverlap) {
        const join=drawerBox(`front-${i+1}`,`Front attachment ${suffix}`,1,ox,oy-(insetHolder?holderBack+0.05:0.1),oz,ox+trayW,oy+0.1,oz+trayH);
        join.assemblyKey=key; join.assemblyName=`Drawer assembly ${suffix}`;
        drawerAddPart(model,join,1,'front');
      }
    }
    if(d.handle!=='none'){
      const hx=centerX+d.handleX, hz=centerZ+d.handleZ, hw=d.handleWidth, hh=d.handleHeight, hd=d.handleDepth;
      const top=hz+(d.handle==='knob'?Math.min(hw,hh):hh)/2;
      if(Math.abs(d.handleX)+hw/2>dims.drawerW/2 || top>frontZ1 || top<oz+0.2) throw new Error(`Handle on drawer ${suffix} must fit across the front and leave at least 0.2 mm above the drawer bottom.`);
      if(d.handle==='loop') drawerAddPart(model,drawerCurvedPull(`handle-${i+1}`,`Curved pull handle ${suffix}`,1,hx,frontY,hz,hw,hh,hd,d.handleCurve,d.handleGrip,oz));
      else if(d.handle==='square'||d.handle==='angled') drawerAddPart(model,drawerAngularPull(`handle-${i+1}`,`${d.handle==='square'?'Square':'Angled'} pull handle ${suffix}`,1,hx,frontY,hz,hw,hh,hd,d.handleGrip,d.handle==='angled',oz));
      else if(d.handle==='knob') drawerAddPart(model,drawerCylinder(`handle-${i+1}`,`Knob ${suffix}`,1,hx,frontY,hz,Math.min(hw,hh)/2,hd,oz));
      else if(d.handle==='recessed'){
        const t=Math.max(1.2,hh*.2);
        const z0=Math.max(oz,hz-hh/2),z1=hz+hh/2;
        drawerAddPart(model,drawerBox(`handle-${i+1}`,`Recessed grip frame ${suffix}`,1,hx-hw/2,frontY-hd,z0,hx-hw/2+t,frontY,z1));
        drawerAddPart(model,drawerBox(`handle-${i+1}`,`Recessed grip frame ${suffix}`,1,hx+hw/2-t,frontY-hd,z0,hx+hw/2,frontY,z1));
        if(hz-hh/2+t>z0) drawerAddPart(model,drawerBox(`handle-${i+1}`,`Recessed grip frame ${suffix}`,1,hx-hw/2,frontY-hd,z0,hx+hw/2,frontY,Math.min(z1,hz-hh/2+t)));
      } else {
        drawerAddPart(model,drawerBox(`handle-${i+1}`,`Bar handle ${suffix}`,1,hx-hw/2,frontY-hd,Math.max(oz,hz-hh/2),hx+hw/2,frontY,hz+hh/2));
      }
    }
    if(d.housing==='modular'){
      const mw=dims.moduleW,mh=dims.moduleH,md=dims.moduleD, x=col*(mw+moduleGap),z=row*(mh+moduleGap);
      drawerAddPart(model,drawerHousing(`module-${i+1}`,`Module housing ${suffix}`,x,z,mw,md,mh,wall,1,1),1,'housing');
      if(d.connectors){
        const cc=d.connectorClearance, clipT=1.2, clipH=6;
        if(col>0) for(const zc of [z+mh*.3,z+mh*.7]) drawerAddPart(model,drawerBox(`connector-${i+1}`,`Module back-bridge connector ${suffix}`,1,x-wall-cc/2-1,md,zc-clipH/2,x+wall+cc/2+1,md+clipT,zc+clipH/2));
        if(row>0) for(const xc of [x+mw*.3,x+mw*.7]) drawerAddPart(model,drawerBox(`connector-${i+1}`,`Module back-bridge connector ${suffix}`,1,xc-clipH/2,md,z-wall-cc/2-1,xc+clipH/2,md+clipT,z+wall+cc/2+1));
      }
    }
    const selection=d.labels[i];
    const saved=selection && (selection.labelId==='__project'?projectLabel:selection.label);
    if(selection && selection.labelId==='__project' && !saved) throw new Error('The project label is unavailable. Open the Labels tab first.');
    if(d.labelMode!=='none'){
      let labelW=d.labelWidth,labelH=d.labelHeight, meshes=[];
      if(saved){
        const labelDoc=normalizeLabel(clone(saved)), labelModel=await buildLabel(labelDoc);
        meshes=partMeshes(labelModel);
        labelW=Number(labelDoc.size.w); labelH=Number(labelDoc.size.h);
      }
      const frontW=dims.drawerW-2*d.wall-2, frontH=dims.drawerH-2*d.wall;
      const availW=d.labelMode==='holder'?d.labelWidth:frontW;
      const availH=d.labelMode==='holder'?d.labelHeight:frontH-(d.handle==='none'?0:d.handleHeight+2);
      if(availW>frontW || availH>frontH || availH<=0) throw new Error(`The label area on drawer ${suffix} exceeds the available front area. Reduce its size or adjust the handle.`);
      if(d.labelMode==='holder'&&(availW<=2*holderGap||availH<=holderGap)) throw new Error('The label holder is too small to leave insertion clearance.');
      const labelBounds=meshes.length?meshBounds(meshes):null;
      const labelDepth=labelBounds?labelBounds.z1-labelBounds.z0:0;
      const fitScale=Math.min((availW-(d.labelMode==='holder'?2*holderGap:0))/labelW,(availH-(d.labelMode==='holder'?holderGap:0))/labelH,d.labelMode==='holder'&&labelDepth>0?slotDepth/labelDepth:Infinity);
      if(saved&&fitScale<1&&d.labelFit==='original') throw new Error(`Label ${i+1} is ${r2(labelW)} x ${r2(labelH)} x ${r2(labelDepth)} mm and does not fit the ${r2(availW)} x ${r2(availH)} mm front area${d.labelMode==='holder'?` with ${r2(slotDepth)} mm insert depth`:''}.`);
      const scale=d.labelFit==='fit'?fitScale:1;
      const labelCenterZ=oz+dims.drawerH-(d.labelMode==='holder'?0:d.wall)-availH/2;
      const labelBackY=insetHolder?oy-holderBack-holderGap:frontY-holderGap;
      const areaW=d.labelMode==='holder'?availW:labelW*scale, areaH=d.labelMode==='holder'?availH:labelH*scale;
      const handleX0=centerX+d.handleX-d.handleWidth/2, handleX1=centerX+d.handleX+d.handleWidth/2;
      const handleZ0=centerZ+d.handleZ-d.handleHeight/2, handleZ1=centerZ+d.handleZ+d.handleHeight/2;
      if((saved||d.labelMode==='holder') && d.handle!=='none' && centerX-areaW/2<handleX1 && centerX+areaW/2>handleX0 &&
          labelCenterZ-areaH/2<handleZ1 && labelCenterZ+areaH/2>handleZ0) {
        throw new Error(`The label or holder and handle overlap on drawer ${suffix}. Move or resize one of them.`);
      }
      if(saved&&meshes.length){
        for(const m of meshes){
          const pos=m.pos;
          for(let k=0;k<pos.length;k+=3){const x=pos[k],y=pos[k+1],z=pos[k+2];pos[k]=centerX+x*scale;pos[k+1]=(d.labelMode==='holder'?labelBackY-(z-labelBounds.z0)*scale:frontY-z*scale);pos[k+2]=labelCenterZ+y*scale;}
          m.key=`label-${i+1}-${m.key}`;m.name=`${m.name} ${suffix}`;
          m.assemblyKey=d.labelMode==='integrated'?`drawer-${i+1}`:`label-${i+1}`;
          m.assemblyName=d.labelMode==='integrated'?`Drawer assembly ${suffix}`:`Removable label ${suffix}`;
          drawerAddPart(model,m,1,d.labelMode);
        }
        if(d.labelMode==='holder') addDrawerLabelHolder(model,i+1,suffix,centerX-availW/2,labelCenterZ-availH/2,availW,availH,frontY,slotDepth,holderLip,holderGap,Math.min(0.2,d.wall/2),d.holderLipWidth,insetHolder?{x0:frontX0,x1:frontX1,z0:oz,backY:oy-holderBack}:null);
      }else if(d.labelMode==='holder'){
        addDrawerLabelHolder(model,i+1,suffix,centerX-availW/2,labelCenterZ-availH/2,availW,availH,frontY,slotDepth,holderLip,holderGap,Math.min(0.2,d.wall/2),d.holderLipWidth,insetHolder?{x0:frontX0,x1:frontX1,z0:oz,backY:oy-holderBack}:null);
      }
      if(saved&&d.labelFit==='fit'&&Math.abs(scale-1)>1e-6) model.warnings.push(`Label ${i+1} scaled to ${Math.round(scale*100)}% to fit.`);
    }
  }
  validateDrawerPrintability(model,d);
  return model;
}
function addDrawerLabelHolder(model,index,suffix,x0,z0,w,h,frontY,slotDepth,lipDepth,gap,overlap,lipWidth,front) {
  const lip=Number(lipWidth)||Math.min(1.2,w/4,h/4), key=`holder-${index}`, x1=x0+w, z1=z0+h;
  const backY=front?front.backY:frontY, faceY=front?frontY-0.05:backY-slotDepth-lipDepth-2*gap;
  const left=front?front.x0:x0-lip, right=front?front.x1:x1+lip, bottom=front?front.z0:z0-lip;
  const add=(name,a,b,c,d,e,f)=>drawerAddPart(model,drawerBox(key,`${name} ${suffix}`,1,a,b,c,d,e,f),1,'holder');
  add('Label holder left wall',left,faceY,z0,x0,backY+overlap,z1);
  add('Label holder right wall',x1,faceY,z0,right,backY+overlap,z1);
  add('Label holder lower stop',left,faceY,bottom,right,backY+overlap,z0);
  add('Label holder left lip',x0-0.2,faceY,z0,x0+lip,faceY+lipDepth,z1);
  add('Label holder right lip',x1-lip,faceY,z0,x1+0.2,faceY+lipDepth,z1);
  add('Label holder lower lip',x0,faceY,z0-0.2,x1,faceY+lipDepth,z0+lip);
}
function drawerPrintMesh(mesh) {
  if (mesh.role !== 'housing') return mesh;
  const pos=new Float32Array(mesh.pos);
  for(let i=0;i<pos.length;i+=3){const y=pos[i+1];pos[i+1]=pos[i+2];pos[i+2]=-y;}
  return Object.assign({},mesh,{pos});
}
function validateDrawerPrintability(model,d) {
  const p=d.printer, maxX=p.width-2*p.margin,maxY=p.depth-2*p.margin,maxZ=p.height;
  const limits=[maxX,maxY,maxZ];
  const printBounds=ms=>meshBounds(ms.map(drawerPrintMesh));
  const fits=ms=>{const b=printBounds(ms);return b.x1-b.x0<=maxX+1e-5&&b.y1-b.y0<=maxY+1e-5&&b.z1-b.z0<=maxZ+1e-5;};
  const groups=()=>{
    const map=new Map();
    model.meshes.forEach((m,i)=>{const k=m.assemblyKey||`piece-${i}`;if(!map.has(k))map.set(k,{name:m.assemblyName||m.name,meshes:[]});map.get(k).meshes.push(m);});
    return [...map.values()];
  };
  const oversized=groups().filter(g=>!fits(g.meshes));
  if(oversized.length&&p.mode==='split'){
    let splitPieces=0;
    for(const g of oversized){
      const bounds=printBounds(g.meshes),sizes=[bounds.x1-bounds.x0,bounds.y1-bounds.y0,bounds.z1-bounds.z0];
      const printAxis=sizes.map((v,i)=>v/limits[i]).reduce((best,v,i)=>v>sizes[best]/limits[best]?i:best,0);
      const candidates=g.meshes.filter(m=>['tray','housing','part'].includes(m.role)).sort((a,b)=>{
        const A=printBounds([a]),B=printBounds([b]);return (B[['x1','y1','z1'][printAxis]]-B[['x0','y0','z0'][printAxis]])-(A[['x1','y1','z1'][printAxis]]-A[['x0','y0','z0'][printAxis]]);
      });
      if(!candidates.length)throw new Error(`${g.name} exceeds the selected build volume and cannot be split without cutting a functional feature. Use a larger build volume or warning-only mode.`);
      const target=candidates[0], housing=target.role==='housing';
      const axis=housing?[0,2,1][printAxis]:printAxis, targetLimits=housing?[maxX,maxZ,maxY]:limits;
      if (target.role==='tray' && (d.perforation.floor!=='solid'||d.perforation.sides!=='solid')) throw new Error(`${target.name} is perforated and cannot be safely split. Use a larger build volume or solid patterns.`);
      if (target.role==='tray' && d.slotCount) throw new Error(`${target.name} has divider slots that cannot be safely split. Use a larger build volume or remove the slots.`);
      if (target.role==='tray' && g.meshes.length>1) throw new Error(`${target.name} has attached features that cannot be safely split. Use a larger build volume or remove those features.`);
      const pieces=splitDrawerMesh(target,targetLimits,oversized.length&&fits([target])?axis:null);
      model.meshes=model.meshes.flatMap(m=>m===target?pieces:[m]);
      splitPieces+=pieces.length;
    }
    model.parts=model.meshes.map(m=>({key:m.key,name:m.name,slot:m.slot,quantity:1,role:m.role}));
    model.info.assembly+=' Bond each pair of matching flat split faces with suitable adhesive. Split faces have zero designed gap; test the joint with the chosen material.';
    model.warnings.push(`Automatic splitting created ${splitPieces} pieces. Glue matching flat faces; physical strength has not been tested.`);
  }
  const stillOversized=groups().filter(g=>!fits(g.meshes)).map(g=>{const b=printBounds(g.meshes);return`${g.name} (${[b.x1-b.x0,b.y1-b.y0,b.z1-b.z0].map(r2).join(' x ')} mm)`;});
  if(stillOversized.length&&p.mode==='split') throw new Error(`Split pieces still exceed the selected build volume: ${stillOversized.join('; ')}.`);
  if(stillOversized.length) model.warnings.push(`Oversized for the selected printer (including ${p.margin} mm plate margins): ${stillOversized.join('; ')}.`);
  model.info.oversized=stillOversized;
}
function splitDrawerMesh(mesh,limits,forceAxis=null) {
  const pending=[{mesh,depth:0,forceAxis}], out=[];
  while(pending.length){
    const item=pending.pop(), b=meshBounds([item.mesh]), sizes=[b.x1-b.x0,b.y1-b.y0,b.z1-b.z0];
    if(item.forceAxis==null&&sizes.every((v,i)=>v<=limits[i]+1e-5)){out.push(item.mesh);continue;}
    if(item.depth>=8)throw new Error(`${mesh.name} needs more than eight cuts to fit; no safe split was generated.`);
    const axis=item.forceAxis==null?sizes.map((v,i)=>v/limits[i]).reduce((best,v,i)=>v>sizes[best]/limits[best]?i:best,0):item.forceAxis;
    if(mesh.role==='tray'&&axis===2)throw new Error(`${mesh.name} would need a cut through its usable tray opening to fit. Use a taller build volume or warning-only mode.`);
    const cut=[(b.x0+b.x1)/2,(b.y0+b.y1)/2,(b.z0+b.z1)/2][axis];
    const halves=splitDrawerMeshAt(item.mesh,axis,cut);
    if(!halves||halves.length!==2)throw new Error(`${mesh.name} could not be split into closed pieces.`);
    pending.push({mesh:halves[0],depth:item.depth+1,forceAxis:null},{mesh:halves[1],depth:item.depth+1,forceAxis:null});
  }
  return out.map((m,i)=>Object.assign(m,{key:`${mesh.key}-split-${i+1}`,name:`${mesh.name} (split ${i+1} of ${out.length})`,role:mesh.role}));
}
function splitDrawerMeshAt(mesh,axis,cut) {
  const segments=[], source=mesh.pos,indices=mesh.idx;
  const low=drawerWelder(mesh.key+'-a',mesh.name,mesh.slot),high=drawerWelder(mesh.key+'-b',mesh.name,mesh.slot);
  const get=i=>[source[i*3],source[i*3+1],source[i*3+2]];
  const key=p=>p.map(v=>Math.round(v*1e5)).join(',');
  const intersection=(a,b)=>{const t=(cut-a[axis])/(b[axis]-a[axis]),p=a.map((v,i)=>v+(b[i]-v)*t);p[axis]=cut;return p;};
  for(let i=0;i<indices.length;i+=3){
    const tri=[get(indices[i]),get(indices[i+1]),get(indices[i+2])],cross=[];
    for(let k=0;k<3;k++){
      const a=tri[k],b=tri[(k+1)%3];
      if((a[axis]<cut&&b[axis]>cut)||(a[axis]>cut&&b[axis]<cut)){
        const p=intersection(a,b);if(!cross.some(q=>key(q)===key(p)))cross.push(p);
      }
    }
    if(cross.length===2)segments.push(cross);
    const u=tri[1].map((v,j)=>v-tri[0][j]),v=tri[2].map((q,j)=>q-tri[0][j]);
    const normal=[u[1]*v[2]-u[2]*v[1],u[2]*v[0]-u[0]*v[2],u[0]*v[1]-u[1]*v[0]];
    for(const side of [-1,1]){
      const inside=p=>side<0?p[axis]<=cut+1e-7:p[axis]>=cut-1e-7;
      const poly=[];let prev=tri[tri.length-1],prevIn=inside(prev);
      for(const cur of tri){const curIn=inside(cur);if(curIn!==prevIn)poly.push(intersection(prev,cur));if(curIn)poly.push(cur);prev=cur;prevIn=curIn;}
      const clean=poly.filter((p,j)=>j===0||key(p)!==key(poly[j-1]));
      if(clean.length>2){const target=side<0?low:high;target.face(clean,normal);}
    }
  }
  if(!segments.length)return null;
  const adjacency=new Map(),coords=new Map(),add=(a,b)=>{
    const ka=key(a),kb=key(b);if(ka===kb)return;
    coords.set(ka,a);coords.set(kb,b);
    if(!adjacency.has(ka))adjacency.set(ka,new Set());if(!adjacency.has(kb))adjacency.set(kb,new Set());
    adjacency.get(ka).add(kb);adjacency.get(kb).add(ka);
  };
  for(const [a,b] of segments)add(a,b);
  if([...adjacency.values()].some(n=>n.size!==2))return null;
  const loops=[],used=new Set();
  for(const start of adjacency.keys())for(const first of adjacency.get(start)){
    const edge=[start,first].sort().join('|');if(used.has(edge))continue;
    const loop=[start];let previous=start,current=first;used.add(edge);
    for(let guard=0;guard<adjacency.size+2;guard++){
      if(current===start)break;
      loop.push(current);
      const next=[...adjacency.get(current)].find(k=>k!==previous);if(!next)return null;
      used.add([current,next].sort().join('|'));previous=current;current=next;
    }
    if(current!==start||loop.length<3)return null;
    loops.push(loop.map(k=>coords.get(k)));
  }
  if(loops.length!==1)return null;
  // The cut plane closes each piece. Tray cross-sections are concave but have no enclosed holes.
  for(const loop of loops){
    const uv=loop.map(p=>new THREE.Vector2(p[(axis+1)%3],p[(axis+2)%3]));
    const tris=THREE.ShapeUtils.triangulateShape(uv,[]);
    for(const tri of tris){
      const face=tri.map(i=>loop[i]);
      const n=[0,0,0];n[axis]=1;low.face(face,n);n[axis]=-1;high.face(face,n);
    }
  }
  const a=low.mesh(),b=high.mesh();
  if(!drawerMeshIsClosed(a)||!drawerMeshIsClosed(b))return null;
  return[a,b];
}
function drawerMeshIsClosed(mesh) {
  const edges=new Map(),ix=mesh.idx;
  for(let i=0;i<ix.length;i+=3)for(const [a,b] of [[ix[i],ix[i+1]],[ix[i+1],ix[i+2]],[ix[i+2],ix[i]]]){
    const k=a<b?`${a}:${b}`:`${b}:${a}`;edges.set(k,(edges.get(k)||0)+1);
  }
  return edges.size>0&&[...edges.values()].every(n=>n===2);
}
function drawerPreviewMeshes(model) { return model.meshes; }
function drawerPartList(model) {
  const grouped=new Map();
  for(const p of model.parts){const k=`${p.name}|${p.slot}`;grouped.set(k,(grouped.get(k)||0)+p.quantity);}
  return [...grouped.entries()].map(([k,q])=>{const [name,slot]=k.split('|');return `${name} x${q} (slot ${slot})`;}).join('; ');
}
async function exportDrawers() {
  if(building||!MODEL||MODEL.kind!=='drawers') await runBuild();
  if(!MODEL||!MODEL.meshes.length){flash(BUILD_ERR||'Nothing to export');return null;}
  if(BUILD_ERR){flash(BUILD_ERR);return null;}
  const groups=new Map();
  MODEL.meshes.forEach((m,i)=>{const key=m.assemblyKey||`piece-${i}`;if(!groups.has(key))groups.set(key,{name:m.assemblyName||m.name,meshes:[]});groups.get(key).meshes.push(m);});
  const objects=[...groups.values()].map(o=>Object.assign({},o,{meshes:o.meshes.map(drawerPrintMesh)}));
  const bed={w:L.drawers.printer.width,h:L.drawers.printer.depth};
  const placements=packPlates(objects.map(o=>{const b=meshBounds(o.meshes);return{w:b.x1-b.x0,h:b.y1-b.y0};}),bed,2,L.drawers.printer.margin);
  objects.forEach((o,i)=>Object.assign(o,placements[i]));
  const thumb=await snapshotPNG();
  const file={name:safeFile(L.name||'Card drawer system')+'.3mf',blob:await bambuProject(objects,{bedSize:bed,name:L.name||'Card drawer system',colors:PREFS.colors3mf!==false,thumb})};
  download(file.name,file.blob);flash('Exported '+file.name);return file;
}