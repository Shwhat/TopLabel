// Project tabs retain independent documents and undo histories.
let PROJECT = null;
const DESIGN_KINDS = ['label', 'divider', 'drawers'];
function projectChanged() { if (PROJECT) { PROJECT.dirty = true; PROJECT.revision++; } }
function rememberDesign() {
  if (!PROJECT || !L) return;
  PROJECT.tabs[PROJECT.active] = { doc: L, id: labelId, dirty, undo: undoStack, redo: redoStack };
}
function makeProjectDesign(kind) {
  if (kind === 'label') return newLabel();
  if (kind === 'divider') return newDivider();
  const label = PROJECT && PROJECT.tabs.label && PROJECT.tabs.label.doc;
  const doc = newDrawerSystem(label);
  if (label) doc.drawers.labels[0] = { labelId: '__project', labelName: 'Project label' };
  return doc;
}
function projectDesign(kind) {
  if (!PROJECT.tabs[kind]) PROJECT.tabs[kind] = { doc: makeProjectDesign(kind), id: '', dirty: false, undo: [], redo: [] };
  return PROJECT.tabs[kind].doc;
}
function initProject(saved = null) {
  const project = { active: L.kind, tabs: {}, id: '', dirty: false, revision: 0 };
  if (saved) {
    if (saved.schema !== 1 || !DESIGN_KINDS.includes(saved.active) || !saved.tabs) throw new Error('Unsupported or invalid project.');
    project.id = saved.id || '';
    project.dirty = !!saved.dirty;
    for (const kind of DESIGN_KINDS) {
      const tab = saved.tabs[kind];
      if (!tab) continue;
      const doc = normalizeLabel(clone(tab.doc));
      if (doc.kind !== kind) throw new Error(`The ${kind} project tab has the wrong document type.`);
      project.tabs[kind] = { doc, id: tab.id || '', dirty: !!tab.dirty, undo: [], redo: [] };
    }
    if (!project.tabs[saved.active]) throw new Error('The active project tab is missing.');
    project.active = saved.active;
    const tab = project.tabs[project.active];
    L = tab.doc; labelId = tab.id; dirty = tab.dirty; undoStack = []; redoStack = [];
  }
  PROJECT = project;
  if (!saved) rememberDesign();
}
function projectAutosave() {
  if (!PROJECT) return null;
  rememberDesign();
  const tabs = {};
  for (const kind of DESIGN_KINDS) {
    const tab = PROJECT.tabs[kind];
    if (tab) tabs[kind] = { doc: clone(tab.doc), id: tab.id, dirty: tab.dirty };
  }
  return { schema: 1, active: PROJECT.active, id: PROJECT.id, dirty: PROJECT.dirty, tabs };
}
function standaloneDesign() {
  const doc = clone(L);
  if (doc.kind === 'drawers') {
    for (const item of doc.drawers.labels) {
      if (item && item.labelId === '__project') {
        item.label = clone(projectDesign('label')); item.labelId = ''; item.labelName = 'Project label (saved copy)';
      }
    }
  }
  return doc;
}
function switchDesign(kind) {
  if (!PROJECT || !DESIGN_KINDS.includes(kind)) return;
  if (!$('#aboutview').classList.contains('hidden')) closeAbout();
  if (PROJECT.active === kind) return;
  rememberDesign();
  projectDesign(kind);
  PROJECT.active = kind;
  const tab = PROJECT.tabs[kind];
  L = tab.doc; labelId = tab.id; dirty = tab.dirty; undoStack = tab.undo; redoStack = tab.redo;
  V3.fitted = ''; render(); scheduleAutosave();
}
function renderDesignTabs() {
  if (!PROJECT) return;
  $$('[data-design-tab]').forEach(button => {
    const active = button.dataset.designTab === PROJECT.active;
    button.classList.toggle('on', active); button.setAttribute('aria-selected', String(active));
  });
}
$('#design-tabs').addEventListener('click', e => {
  const button = e.target.closest('[data-design-tab]');
  if (button) switchDesign(button.dataset.designTab);
});
function saveProject() {
  rememberDesign();
  for (const kind of DESIGN_KINDS) projectDesign(kind);
  const existing = SAVED.labels.find(x => x.id === PROJECT.id && x.label && x.label.kind === 'project');
  const persist = async name => {
    const currentProject = PROJECT, revision = PROJECT.revision;
    const snapshot = projectAutosave();
    const project = { kind: 'project', schema: 1, active: snapshot.active, tabs: snapshot.tabs };
    const item = { id: existing ? existing.id : 'p_' + uid(), name, updated: new Date().toISOString(), label: project };
    const saved = existing ? SAVED.labels.map(x => x.id === item.id ? item : x) : SAVED.labels.concat([item]);
    try {
      await host.write('labels.json', saved);
      SAVED.labels = saved;
      if (PROJECT === currentProject) { PROJECT.id = item.id; PROJECT.dirty = PROJECT.revision !== revision; }
      renderLabels(); scheduleAutosave(); flash('Project saved as ' + name);
    } catch (e) { console.error(e); flash('Could not save project: ' + e.message); }
  };
  if (existing) { persist(existing.name); return; }
  dialog('Save project', [['name', 'Project name', 'Card storage project', 'text']], v => {
    if (!v.name) { alert('Enter a project name.'); return false; }
    persist(v.name);
  }, 'Save', '<div class="note">Saves the Labels, Dividers and Drawers tabs together.</div>');
}
function openProject(doc, id) {
  initProject({ schema: doc.schema, active: doc.active, tabs: doc.tabs, id, dirty: false });
  V3.fitted = ''; render(); scheduleAutosave();
}
function fitDesignToDrawer(kind) {
  rememberDesign();
  const d = projectDesign('drawers').drawers;
  try { validateDrawerSystem(d); } catch (e) { flash(e.message); return; }
  if (kind === 'label') {
    if(d.labelMode!=='holder') { flash('Choose a removable label holder in the Drawers tab first.'); return; }
    const front=d.frontOverlap||d.frontExtraWidth>0||d.frontExtraHeight>0;
    const w=Math.floor((d.labelWidth-0.201)*100)/100;
    const h=Math.floor((d.labelHeight-0.101)*100)/100;
    const slotDepth=front?d.frontThickness-0.5-d.holderLipThickness-0.2:2.5;
    const depth=L.size.t+Math.max(0,L.depth.symbol.raise,L.depth.text.raise);
    const zs=Math.min(1,(slotDepth-0.01)/depth);
    if(w<5||h<5||zs<=0||L.size.t*zs<0.2) { flash('The holder is too small or shallow for this label. Increase its size or front thickness.'); return; }
    commit(() => {
      const scale = Math.min(w / L.size.w, h / L.size.h);
      L.size.w = w; L.size.h = h; L.size.preset = 'custom';
      L.size.r = r2(L.size.r * scale); L.arr.margin = r2(L.arr.margin * scale);
      L.arr.gap = r2(L.arr.gap * scale); L.text.size = r2(L.text.size * scale);
      L.text.min = r2(L.text.min * scale);
      if(zs<1) {
        const down=v=>Math.floor(v*zs*10000)/10000;
        L.size.t=down(L.size.t); L.size.edgeR=down(L.size.edgeR);
        for(const part of ['symbol','text']) { L.depth[part].raise=down(L.depth[part].raise); L.depth[part].sink=down(L.depth[part].sink); }
        matchDepth();
      }
    });
    flash('Label sized to the configured drawer holder.');
  } else {
    const w = d.width + (d.slotCount?2*d.slotDepth:0) - 2 * d.clearance, h = d.height - 2 * d.clearance;
    const thickness=d.slotCount?Math.min(L.size.t,d.slotWidth-2*d.clearance):L.size.t;
    if (w < 5 || h < 5 || thickness<0.2 || thickness > d.depth - 2 * d.clearance || (d.slotCount && d.slotHeight-d.clearance<1.01)) {
      flash('The drawer interior is too small for this divider and clearance.'); return;
    }
    commit(() => {
      const sx = w / L.size.w, sy = h / L.size.h;
      L.size.w = Math.floor((w + 1e-8) * 100) / 100; L.size.h = Math.floor((h + 1e-8) * 100) / 100; L.size.preset = 'custom'; L.div.shape = 'custom';
      L.size.t = Math.floor((thickness + 1e-8) * 100) / 100;
      L.size.r = r2(L.size.r * Math.min(sx, sy)); L.div.band = r2(L.div.band * sy);
      L.div.tabH = d.slotCount ? Math.max(0,Math.ceil((d.height-d.slotHeight-d.clearance)*100)/100) : r2(L.div.tabH * sy);
      L.div.tabInset = d.slotCount ? d.slotDepth : r2(L.div.tabInset * sx);
    });
    flash('Divider sized to the drawer interior with clearance on each side.');
  }
}
