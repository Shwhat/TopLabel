export const tests = {
  'worker preserves shaped meshes and keeps the main thread responsive': async t => {
    await t.open();
    const result = await t.eval(async () => {
      const doc=drawerDefaults(), d=doc.drawers;
      Object.assign(d,{columns:2,rows:2,autoEdges:false,insideRadius:0,outsideRadius:0,
        frontEdge:'round',frontEdgeSize:0.4,frontCornerRadius:0.4,handle:'loop',handleFillet:1,labelMode:'none'});
      d.perforation.floor='solid'; d.perforation.sides='solid';
      syncDrawerDepth(d);
      let before, after, elapsed, pending;
      const original=drawerShapeEdges;
      drawerShapeEdges=async (model,d,dims,shapes,signal) => {
        before=structuredClone({model,d,dims,shapes});
        const start=performance.now();
        let finished=false;
        const timer=new Promise(resolve=>setTimeout(()=>resolve({elapsed:performance.now()-start,pending:!finished}),50));
        await original(model,d,dims,shapes,signal);
        after=structuredClone(model);
        finished=true;
        ({elapsed,pending}=await timer);
      };
      try { await buildDrawerSystem(doc); } finally { drawerShapeEdges=original; }
      await drawerShapeEdgesLocal(before.model,before.d,before.dims,before.shapes);
      const shaped=mesh=>/^(front|holder|handle)-\d+$/.test(mesh.key) || mesh.role==='housing';
      const same=(a,b)=>a.length===b.length && a.every((value,i)=>value===b[i]);
      const equal=after.meshes.filter(shaped).every((mesh,i)=>{
        const expected=before.model.meshes.filter(shaped)[i];
        return mesh.key===expected.key && same(mesh.pos,expected.pos) && same(mesh.idx,expected.idx);
      });
      return {elapsed,pending,equal,warnings:after.warnings,expectedWarnings:before.model.warnings};
    });
    t.ok(result.pending,'timer fired while the worker was still shaping geometry');
    t.ok(result.elapsed<1500,`main thread timer delayed ${result.elapsed} ms`);
    t.ok(result.equal,'worker meshes match the original main-thread algorithm exactly');
    t.eq(result.warnings,result.expectedWarnings,'worker preserves warnings');
  },
  'worker failures and cancellation are surfaced': async t => {
    await t.open();
    const result=await t.eval(async () => {
      const d=drawerDefaults().drawers;
      Object.assign(d,{handle:'loop',handleFillet:1});
      const shapes=[{i:0,edge:0,corner:0}], model={meshes:[],warnings:[]};
      const controller=new AbortController();
      const cancelled=drawerShapeEdges(model,d,{},shapes,controller.signal).then(()=>'',error=>error.name);
      controller.abort();
      const OriginalWorker=window.Worker;
      window.Worker=class {
        postMessage() { queueMicrotask(()=>this.onmessage({data:{error:'worker test failure'}})); }
        terminate() {}
      };
      try {
        const failure=await drawerShapeEdges(model,d,{},shapes).then(()=>'',error=>error.message);
        return {cancelled:await cancelled,failure};
      } finally { window.Worker=OriginalWorker; }
    });
    t.eq(result.cancelled,'AbortError');
    t.eq(result.failure,'worker test failure');
  },
  'large drawer rebuild allows input while geometry is being shaped': async t => {
    await t.open();
    const result=await t.eval(async () => {
      const doc=drawerDefaults(),d=doc.drawers;
      Object.assign(d,{columns:4,rows:4,autoEdges:false,insideRadius:0,outsideRadius:0,
        frontEdge:'square',frontCornerRadius:0,handle:'loop',handleFillet:2,labelMode:'none',
        slotCount:27,antiTipGuides:false});
      d.perforation.floor='square'; d.perforation.sides='solid';
      syncDrawerDepth(d);
      let done=false;
      const start=performance.now();
      const timer=new Promise(resolve=>setTimeout(()=>resolve({delay:performance.now()-start,pending:!done}),150));
      await buildDrawerSystem(doc);
      done=true;
      return {...await timer,total:performance.now()-start};
    });
    t.ok(result.pending,'input timer ran before the build finished');
    t.ok(result.delay<2500,`150 ms input timer was delayed to ${Math.round(result.delay)} ms`);
    console.log(`        4x4 input timer ${Math.round(result.delay)} ms; total build ${Math.round(result.total)} ms`);
  },
  'new preview cancels obsolete shaping and retains the latest model': async t => {
    await t.open(); await t.act('newDrawers');
    await t.eval(() => {
      const original=drawerShapeEdges;
      window.workerBuilds={started:0,cancelled:0,finished:[]};
      drawerShapeEdges=async (model,d,dims,shapes,signal) => {
        window.workerBuilds.started++;
        try {
          await original(model,d,dims,shapes,signal);
          window.workerBuilds.finished.push(d.handleFillet);
        } catch(error) {
          if(error.name==='AbortError') window.workerBuilds.cancelled++;
          throw error;
        }
      };
      Object.assign(L.drawers,{columns:2,rows:2,autoEdges:false,handle:'loop',handleFillet:1});
      scheduleBuild();
    });
    await t.page.waitForFunction(()=>window.workerBuilds.started>0);
    await t.eval(()=>{ L.drawers.handleFillet=1.5; scheduleBuild(); });
    await t.built();
    const result=await t.eval(()=>({ ...window.workerBuilds, error:BUILD_ERR, fillet:L.drawers.handleFillet }));
    t.ok(result.cancelled>0,'obsolete worker was cancelled');
    t.eq(result.finished,[1.5],'only the latest worker completed');
    t.eq([result.error,result.fillet],['',1.5]);
  },
  'an interrupted export does not use a stale preview': async t => {
    await t.open(); await t.act('newDrawers');
    await t.eval(() => {
      const original=drawerShapeEdges;
      window.exportShapeStarted=false;
      drawerShapeEdges=async (...args)=>{ window.exportShapeStarted=true; return original(...args); };
      Object.assign(L.drawers,{columns:2,rows:2,autoEdges:false,handle:'loop',handleFillet:1});
      scheduleBuild();
      window.interruptedExport=exportDrawers('svg');
    });
    await t.page.waitForFunction(()=>window.exportShapeStarted);
    const result=await t.eval(async ()=>{
      L.drawers.handleFillet=1.5;
      scheduleBuild();
      return await window.interruptedExport;
    });
    t.eq(result,null,'export does not download the obsolete model');
    await t.built();
  }
};
