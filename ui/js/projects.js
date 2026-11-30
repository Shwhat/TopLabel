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
function applyNewProjectDefaults() {
  const label=projectDesign('label'), divider=projectDesign('divider'), d=projectDesign('drawers').drawers;
  const slot=n=>palette().length>=n?n:nearestSlot(DEFAULT_PALETTE[n-1].color);
  Object.assign(label.size,{preset:'custom',w:76.59,h:99.59,t:1.4906,r:0,edge:'none',edgeR:0.0035});
  label.arr=arrFrom(ARRANGEMENTS.find(x=>x.id==='stack'));
  Object.assign(label.arr,{margin:6.48,gap:2.77});
  label.depth={id:'custom',sync:true,symbol:{raise:0.3993,sink:0.1996,engrave:false},text:{raise:0.3993,sink:0.1996,engrave:false}};
  label.base.slot=slot(5); Object.assign(label.text,{font:'comic-neue',bold:true,italic:false,upper:false,size:6.48,min:2.77,spacing:1.15,align:'center',slot:slot(2)});
  Object.assign(divider.size,{preset:'custom',w:78.4,h:74.65,t:1.3,r:0.54,edge:'none',edgeR:0.3009});
  divider.depth={id:'custom',sync:true,symbol:{raise:0,sink:0.3009,engrave:false},text:{raise:0,sink:0.3009,engrave:false}};
  Object.assign(divider.text,{font:'comic-neue',bold:true,italic:false,upper:false,size:7,min:3,spacing:1.15,align:'center',slot:2});
  Object.assign(divider.div,{shape:'custom',band:12.45,tabH:34.65,tabInset:1.2,pattern:{kind:'slot',border:2,w:3,h:16,cx:5.5,cy:18,stagger:false},back:{mode:'flush',sink:0.5}});
  for(const doc of [label,divider]) {
    doc.symbol.slot=slot(2); doc.symbol.slot2=slot(3); doc.text.slot=slot(2);
    for(const item of textItems(doc)) item.slot=slot(2);
  }
  Object.assign(d,{columns:1,rows:1,housing:'single',wall:3.1,frontThickness:4.3,frontSurroundThickness:4.2,frontGap:1,recessFront:true,recessFrame:false,frameWidth:0.8,
    perforation:{floor:'square',sides:'solid',w:6,h:6,cx:8,cy:8,stagger:true,border:2},outsideRadius:1.5,
    slotCount:27,slotWidth:2,slotDepth:1.2,slotHeight:30,magnetCount:2,
    cardWidth:76,cardHeight:100,cardThickness:1.6,handleWidth:63,handleHeight:6,handleDepth:15.9,
    labelWidth:77,labelHeight:100,autoFit:true,labelClearX:0.2,labelClearY:0.2,labelClearDepth:0.2,
    holderLipWidth:3,holderLipThickness:1,holderBackThickness:1,holderSlotGap:2.3,holderThicknessLinked:true,
    connectors:false,depthDriver:'housing',housingDepth:295,labels:[{labelId:'__project',labelName:'Project label'}]});
  d.drawerRearWall=d.housingRearWall=d.magnetThickness+2*d.magnetTolerance+2*d.magnetSkin;
  applyDrawerObjectSizing(d); applyDrawerAutoEdges(d); syncDrawerDepth(d); validateDrawerSystem(d);
  fitDocumentToDrawer(label,d,true); fitDocumentToDrawer(divider,d,true);
}
function projectDesign(kind) {
  if (!PROJECT.tabs[kind]) PROJECT.tabs[kind] = { doc: makeProjectDesign(kind), id: '', dirty: false, undo: [], redo: [] };
  return PROJECT.tabs[kind].doc;
}
function initProject(saved = null) {
  const project = { active: L.kind, tabs: {}, id: '', fileSaved: false, dirty: false, revision: 0, drawings: normalizeDrawingSettings(saved && saved.drawings) };
  if (saved) {
    if (saved.schema !== 1 || !DESIGN_KINDS.includes(saved.active) || !saved.tabs) throw new Error('Unsupported or invalid project.');
    project.id = saved.id || '';
    project.fileSaved = !!saved.fileSaved;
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
  return { schema: 1, active: PROJECT.active, id: PROJECT.id, fileSaved: PROJECT.fileSaved, dirty: PROJECT.dirty, drawings: clone(PROJECT.drawings), tabs };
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
  render(); scheduleAutosave();
}
function saveProject() {
  rememberDesign();
  for (const kind of DESIGN_KINDS) projectDesign(kind);
  const existing = SAVED.labels.find(x => x.id === PROJECT.id && x.label && x.label.kind === 'project');
  const persist = async name => {
    const currentProject = PROJECT, revision = PROJECT.revision;
    const snapshot = projectAutosave();
    const project = { kind: 'project', schema: 1, active: snapshot.active, drawings: snapshot.drawings, tabs: snapshot.tabs };
    const item = { id: existing ? existing.id : 'p_' + uid(), name, updated: new Date().toISOString(), label: project };
    const saved = existing ? SAVED.labels.map(x => x.id === item.id ? item : x) : SAVED.labels.concat([item]);
    try {
      await host.write('labels.json', saved);
      SAVED.labels = saved;
      if (PROJECT === currentProject) { PROJECT.id = item.id; PROJECT.fileSaved=false; PROJECT.dirty = PROJECT.revision !== revision; }
      renderLabels(); scheduleAutosave(); flash('Project saved as ' + name);
    } catch (e) { console.error(e); flash('Could not save project: ' + e.message); }
  };
  const saveFile = async name => {
    if (!window.showSaveFilePicker) {
      flash('Saving to a chosen location requires a supported browser in a secure context. Choose server storage instead.');
      return;
    }
    const currentProject=PROJECT, revision=PROJECT.revision, snapshot=projectAutosave();
    const project={format:'TopLabel project',version:APP_VERSION,project:{kind:'project',schema:1,active:snapshot.active,drawings:snapshot.drawings,tabs:snapshot.tabs}};
    try {
      const handle=await window.showSaveFilePicker({suggestedName:safeFile(name)+'.toplabel.json',types:[{description:'TopLabel project',accept:{'application/json':['.json']}}]});
      const writable=await handle.createWritable();
      await writable.write(JSON.stringify(project,null,2)); await writable.close();
      if(PROJECT===currentProject) { PROJECT.id=''; PROJECT.fileSaved=true; PROJECT.dirty=PROJECT.revision!==revision; }
      scheduleAutosave(); flash('Project saved to ' + handle.name);
    } catch(e) {
      if(e.name==='AbortError') { flash('Project save cancelled.'); return; }
      console.error(e); flash('Could not save project: '+e.message);
    }
  };
  dialog('Save project', [['name', 'Project name', existing ? existing.name : 'Card storage project', 'text'],
    ['location','Save location','computer','select',[['computer','Choose a file on this computer'],['server','Saved projects on this server']]]], v => {
    if (!v.name) { alert('Enter a project name.'); return false; }
    if(v.location==='computer') saveFile(v.name); else persist(v.name);
  }, 'Save', '<div class="note">Saves the label, divider and drawer designs together.</div>');
}
function openProjectFile() {
  const input=document.createElement('input'); input.type='file'; input.accept='.json,application/json';
  input.onchange=async()=>{
    const file=input.files[0]; if(!file || !confirmDiscard()) return;
    try {
      const data=JSON.parse(await file.text());
      if(data.format!=='TopLabel project' || !data.project || data.project.kind!=='project') throw new Error('This is not a TopLabel project file.');
      openProject(data.project,''); PROJECT.fileSaved=true; scheduleAutosave(); flash('Opened project ' + file.name);
    } catch(e) { console.error(e); flash('Could not open project: ' + e.message); }
  };
  input.click();
}
function openProject(doc, id) {
  initProject({ schema: doc.schema, active: doc.active, tabs: doc.tabs, drawings: doc.drawings, id, dirty: false });
  PREFS.workView=PROJECT.active==='drawers'?'assembly':PROJECT.active; savePrefs();
  V3.fitted = ''; render(); scheduleAutosave();
}
function newProject(profile = null) {
  if (!confirmDiscard()) return;
  if (profile) {
    try { initProject(clone(profile.project)); }
    catch(e) { flash('Could not open project profile: ' + e.message); return; }
    PROJECT.id=''; PROJECT.fileSaved=false; PROJECT.dirty=false;
    for (const kind of DESIGN_KINDS) {
      const tab=PROJECT.tabs[kind]; if(tab) { tab.id=''; tab.dirty=false; }
    }
    labelId=''; dirty=false;
  } else {
    L=newLabel(); labelId=''; dirty=false; undoStack=[]; redoStack=[];
    initProject();
    for (const kind of DESIGN_KINDS) projectDesign(kind);
    applyNewProjectDefaults();
  }
  PREFS.workView='assembly'; savePrefs();
  V3.fitted=''; render(); scheduleAutosave(); flash('New project');
}
function saveProjectProfile() {
  rememberDesign(); for(const kind of DESIGN_KINDS) projectDesign(kind);
  dialog('Save project profile', [['name','Profile name','','text'],['default','Use for new projects',true,'check']], v=>{
    if(!v.name) { alert('Enter a profile name.'); return false; }
    const snapshot=projectAutosave();
    snapshot.id=''; snapshot.fileSaved=false; snapshot.dirty=false;
    for(const tab of Object.values(snapshot.tabs)) { tab.id=''; tab.dirty=false; }
    const profiles=(SAVED.presets.projectProfiles||[]).filter(p=>p.name!==v.name);
    profiles.push({name:v.name,project:snapshot});
    const presets=Object.assign({},SAVED.presets,{projectProfiles:profiles,defaultProjectProfile:v.default?v.name:SAVED.presets.defaultProjectProfile});
    host.write('presets.json',presets).then(()=>{SAVED.presets=presets;flash('Project profile saved.');}).catch(e=>flash('Could not save project profile: '+e.message));
  },'Save','<div class="note">Profiles are shared with all users of this server and include all three designs.</div>');
}
function manageProjectProfiles() {
  const profiles=SAVED.presets.projectProfiles||[];
  if(!profiles.length) { flash('Save a project profile first.'); return; }
  dialog('Project profiles', [['profile','Profile',profiles[0].name,'select',profiles.map(p=>[p.name,p.name])],
    ['action','Action','new','select',[['new','Start a new project from this profile'],['default','Make this the default'],['delete','Delete this profile']]]], v=>{
    const profile=profiles.find(p=>p.name===v.profile); if(!profile) { flash('Project profile not found.'); return; }
    if(v.action==='new') { newProject(profile); return; }
    const presets=Object.assign({},SAVED.presets);
    if(v.action==='default') presets.defaultProjectProfile=profile.name;
    else { presets.projectProfiles=profiles.filter(p=>p!==profile); if(presets.defaultProjectProfile===profile.name) presets.defaultProjectProfile=''; }
    host.write('presets.json',presets).then(()=>{SAVED.presets=presets;flash('Project profiles updated.');}).catch(e=>flash('Could not update project profiles: '+e.message));
  },'Apply');
}
async function exportProjectSettings(kind) {
  rememberDesign();
  const kinds=kind==='all'?DESIGN_KINDS:[kind];
  const files=kinds.map(k=>{
    const data={format:'TopLabel settings',version:APP_VERSION,kind:k,document:clone(projectDesign(k)),filaments:clone(palette()),export:{bed:PREFS.bed,colors3mf:PREFS.colors3mf,namePattern:PREFS.namePattern}};
    if(k==='drawers') data.projectDependencies={label:clone(projectDesign('label')),divider:clone(projectDesign('divider'))};
    return {name:`TopLabel-${k}-settings.json`,data:JSON.stringify(data,null,2)};
  });
  if(kind==='all') download('TopLabel-settings.zip',await makeZip(files));
  else download(files[0].name,files[0].data,'application/json');
  flash(kind==='all'?'Exported settings for all three designs.':`Exported ${kind} settings.`);
}
function fitDocumentToDrawer(doc, d, automatic = false) {
  const kind=doc.kind;
  if(!automatic) delete doc.drawerFitReference;
  const ref=automatic?(doc.drawerFitReference || (doc.drawerFitReference={width:doc.size.w,height:doc.size.h,values:{}})):null;
  if(ref && (!(ref.width>0) || !(ref.height>0) || !ref.values || typeof ref.values!=='object')) throw new Error('The saved automatic sizing reference is invalid.');
  const scaleValue=(key,value,factor)=>{
    if(!ref) return r2(value*factor);
    const prev=ref.values[key];
    if(prev && (!Number.isFinite(prev.base)||!Number.isFinite(prev.factor)||prev.factor<=0)) throw new Error('The saved automatic sizing reference is invalid.');
    const base=prev && value===prev.last ? prev.base : value/(prev?prev.factor:1);
    const result=r2(base*factor); ref.values[key]={base,last:result,factor}; return result;
  };
  const fixedValue=(key,value,result,factor)=>{
    if(ref) { scaleValue(key,value,factor); ref.values[key].last=result; }
    return result;
  };
  const baseValue=(key,value)=>{
    const prev=ref && ref.values[key];
    return prev ? (value===prev.last ? prev.base : value/prev.factor) : value;
  };
  if (kind === 'label') {
    if(d.labelMode!=='holder') throw new Error('Choose a removable label holder in the Drawers settings first.');
    const front=d.frontOverlap||d.frontExtraWidth>0||d.frontExtraHeight>0;
    const w=Math.floor((d.labelWidth-2*d.labelClearX-0.001)*100)/100;
    const h=Math.floor((d.labelHeight-2*d.labelClearY-0.001)*100)/100;
    const slotDepth=front?d.frontThickness-d.holderBackThickness-d.holderLipThickness-0.2:2.5;
    const depth=baseValue('thickness',doc.size.t);
    const zs=Math.min(1,(slotDepth-d.labelClearDepth-0.01)/depth);
    if(w<5||h<5||zs<=0||depth*zs<0.2) throw new Error('The holder is too small or shallow for this label. Increase its size or front thickness.');
    const scale = ref ? Math.min(w/ref.width,h/ref.height) : Math.min(w / doc.size.w, h / doc.size.h);
    doc.size.w = w; doc.size.h = h; doc.size.preset = 'custom';
    doc.size.r = scaleValue('radius',doc.size.r,scale); doc.arr.margin = scaleValue('margin',doc.arr.margin,scale);
    doc.arr.gap = scaleValue('gap',doc.arr.gap,scale); doc.text.size = scaleValue('textSize',doc.text.size,scale);
    doc.text.min = scaleValue('textMin',doc.text.min,scale);
    const fitDepth=(key,value)=>fixedValue(key,value,Math.floor((baseValue(key,value)*zs+1e-8)*10000)/10000,zs);
    doc.size.t=fitDepth('thickness',doc.size.t); doc.size.edgeR=fitDepth('edgeRadius',doc.size.edgeR);
    doc.depth.symbol.sink=fitDepth('symbolSink',doc.depth.symbol.sink);
    doc.depth.text.sink=fitDepth('textSink',doc.depth.text.sink);
    if(zs<1-1e-8) {
      if(doc.depth.symbol.raise!==doc.depth.text.raise || doc.depth.symbol.sink!==doc.depth.text.sink || doc.depth.symbol.engrave!==doc.depth.text.engrave) doc.depth.sync=false;
      doc.depth.id='custom';
    }
  } else {
    const w = d.width + (d.slotCount?2*d.slotDepth:0) - 2 * d.clearance, h = d.height - drawerDividerOffset(d) + d.dividerExposedHeight - (d.dividerEdgeFit?0:d.clearance);
    const originalThickness=baseValue('thickness',doc.size.t);
    const originalSymbolRaise=baseValue('symbolRaise',doc.depth.symbol.raise);
    const originalTextRaise=baseValue('textRaise',doc.depth.text.raise);
    const depth=originalThickness+Math.max(0,originalSymbolRaise,originalTextRaise);
    const depthScale=d.slotCount?Math.min(1,(d.slotWidth-2*d.clearance)/depth):1;
    const thickness=originalThickness*depthScale;
    if (w < 5 || h < 5 || thickness<0.2 || thickness > d.depth - 2 * d.clearance || (d.slotCount && d.slotHeight-d.clearance<1.01)) {
      throw new Error('The drawer interior is too small for this divider and clearance.');
    }
    const sx = w / (ref?ref.width:doc.size.w), sy = h / (ref?ref.height:doc.size.h);
    doc.size.w = Math.floor((w + 1e-8) * 100) / 100; doc.size.h = Math.floor((h + 1e-8) * 100) / 100; doc.size.preset = 'custom'; doc.div.shape = 'custom';
    doc.size.t = fixedValue('thickness',doc.size.t,Math.floor((thickness + 1e-8) * 100) / 100,depthScale);
    const fitDepth=(key,value)=>fixedValue(key,value,Math.floor((baseValue(key,value)*depthScale+1e-8)*10000)/10000,depthScale);
    doc.size.edgeR=fitDepth('edgeRadius',doc.size.edgeR);
    for(const part of ['symbol','text']) {
      doc.depth[part].raise=fitDepth(part+'Raise',doc.depth[part].raise);
      doc.depth[part].sink=fitDepth(part+'Sink',doc.depth[part].sink);
    }
    if(depthScale<1) {
      doc.depth.id='custom';
    }
    doc.size.r = scaleValue('radius',doc.size.r,Math.min(sx,sy)); doc.div.band = scaleValue('band',doc.div.band,sy);
    doc.div.tabH = d.slotCount ? fixedValue('tabH',doc.div.tabH,Math.max(0,Math.ceil((d.height-d.slotHeight-drawerDividerOffset(d))*100)/100),sy) : scaleValue('tabH',doc.div.tabH,sy);
    doc.div.tabInset = d.slotCount ? fixedValue('tabInset',doc.div.tabInset,d.slotDepth,sx) : scaleValue('tabInset',doc.div.tabInset,sx);
  }
}
function fitDesignToDrawer(kind) {
  rememberDesign();
  const d=projectDesign('drawers').drawers, doc=clone(L);
  try { validateDrawerSystem(d); fitDocumentToDrawer(doc,d); } catch(e) { flash(e.message); return; }
  commit(()=>{L=doc;});
  flash(kind==='label'?'Label sized to the configured drawer holder.':'Divider sized to the drawer interior with clearance on each side.');
}
function fitProjectDocuments(d) {
  const changes=[];
  for(const kind of ['label','divider']) {
    if(kind==='label' && d.labelMode!=='holder') continue;
    const doc=projectDesign(kind), updated=clone(doc);
    fitDocumentToDrawer(updated,d,true);
    if(JSON.stringify(doc)!==JSON.stringify(updated)) changes.push({kind,updated});
  }
  return changes;
}
function clearProjectFitReferences() {
  const changes=[];
  for(const kind of ['label','divider']) {
    const doc=projectDesign(kind);
    if(doc.drawerFitReference) { const updated=clone(doc); delete updated.drawerFitReference; changes.push({kind,updated}); }
  }
  return changes;
}
function applyProjectFits(changes) {
  for(const {kind,updated} of changes) {
    const tab=PROJECT.tabs[kind];
    tab.undo.push(JSON.stringify(tab.doc)); if(tab.undo.length>150)tab.undo.shift();
    tab.redo=[]; tab.doc=updated; tab.dirty=true;
  }
}
