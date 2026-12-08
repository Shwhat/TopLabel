import fs from 'fs';
import path from 'path';

export const tests = process.env.FORGE_STL_EXPERIMENT ? {
  'evaluate quantized drawer solid conversion': async t => {
    await t.open();
    const report = await t.eval(async () => {
      const engine = await drawerManifold(), results = [];
      window.STL_SOLID_CANDIDATES = {};
      const cases = ['loop','square','angled','bar','knob','recessed'].map(style => ({style, magnets:0}));
      cases.push({style:'loop',magnets:2}, {style:'loop',magnets:2,columns:2,rows:2},
        {style:'bar',magnets:2}, {style:'loop',magnets:0,stops:true},
        {style:'loop',magnets:0,labelMode:'holder',slotCount:3});
      for (const {style, magnets, columns=1, rows=1, stops=false, labelMode='none', slotCount=0} of cases) {
        const output=[];
        const doc = drawerDefaults(), d = doc.drawers;
        Object.assign(d, {columns, rows, handle:style, labelMode, slotCount, pullOut:0, magnetCount:magnets, stopEnabled:stops});
        applyDrawerAutoEdges(d); syncDrawerDepth(d);
        const model = await buildDrawerSystem(doc), groups = await Promise.all(drawerExportGroups(model).map(drawerFuseGroup));
        const objects = groups.map(group => ({ name:group.name, meshes:group.meshes.map(m => repairExactDegeneracies(drawerPrintMesh(m))) }));
        const bed = {w:d.printer.width, h:d.printer.depth};
        const placements = packPlates(objects.map(o => { const b=meshBounds(o.meshes); return {w:b.x1-b.x0,h:b.y1-b.y0}; }), bed, 2, d.printer.margin);
        objects.forEach((o, i) => Object.assign(o, placements[i]));
      for (const object of objects) {
        const bounds=meshBounds(object.meshes), dx=object.x-(bounds.x0+bounds.x1)/2+object.plate*bed.w*1.2;
        const dy=object.y-(bounds.y0+bounds.y1)/2, dz=-bounds.z0;
        for (const m of object.meshes) {
          const pos = new Float32Array(m.pos);
          for(let i=0;i<pos.length;i+=3){pos[i]+=dx;pos[i+1]+=dy;pos[i+2]+=dz;}
          const original = new engine.Mesh({numProp:3,vertProperties:pos,triVerts:m.idx.slice()});
          const merged = typeof original.merge === 'function' ? original.merge() : 'unavailable';
          const solid = new engine.Manifold(original);
          try {
            const produced = solid.getMesh(), candidate={pos:produced.vertProperties,idx:produced.triVerts};
            const zeroCount = mesh => {
              let zero=0; const p=mesh.pos;
              for(let i=0;i<mesh.idx.length;i+=3) {
                const [a,b,c]=mesh.idx.slice(i,i+3), u=[0,1,2].map(j=>p[3*b+j]-p[3*a+j]), v=[0,1,2].map(j=>p[3*c+j]-p[3*a+j]);
                if(u[1]*v[2]-u[2]*v[1]===0&&u[2]*v[0]-u[0]*v[2]===0&&u[0]*v[1]-u[1]*v[0]===0) zero++;
              }
              return zero;
            };
            const topology=meshTopology(candidate);
            const links=new Map(), parent=new Map();
            const find=v=>{if(!parent.has(v))parent.set(v,v);let r=v;while(parent.get(r)!==r)r=parent.get(r);return r;};
            for(let i=0;i<candidate.idx.length;i+=3) {
              const [a,b,c]=candidate.idx.slice(i,i+3);
              for(const [vertex,x,y] of [[a,b,c],[b,c,a],[c,a,b]]) {
                if(!links.has(vertex))links.set(vertex,[]);
                links.get(vertex).push([x,y]); parent.set(find(x),find(vertex)); parent.set(find(y),find(vertex));
              }
            }
            let badLinks=0;
            for(const edges of links.values()) {
              const neighbors=new Map();
              for(const [a,b] of edges){if(!neighbors.has(a))neighbors.set(a,[]);if(!neighbors.has(b))neighbors.set(b,[]);neighbors.get(a).push(b);neighbors.get(b).push(a);}
              const seen=new Set(), stack=[neighbors.keys().next().value];
              while(stack.length){const v=stack.pop();if(seen.has(v))continue;seen.add(v);stack.push(...neighbors.get(v));}
              if(seen.size!==neighbors.size||[...neighbors.values()].some(n=>n.length!==2))badLinks++;
            }
            const coordinates=p=>{const out=new Set();for(let i=0;i<p.length;i+=3)out.add(`${p[i]},${p[i+1]},${p[i+2]}`);return out;};
            const oldCoords=coordinates(pos), newCoords=coordinates(candidate.pos);
            const faces = mesh => {
              const out=new Map(), p=mesh.pos;
              for(let i=0;i<mesh.idx.length;i+=3) {
                const vertices=Array.from(mesh.idx.slice(i,i+3),v=>[p[3*v],p[3*v+1],p[3*v+2]]);
                const u=vertices[1].map((v,j)=>v-vertices[0][j]),v=vertices[2].map((v,j)=>v-vertices[0][j]);
                const area=Math.hypot(u[1]*v[2]-u[2]*v[1],u[2]*v[0]-u[0]*v[2],u[0]*v[1]-u[1]*v[0])/2;
                if(area)out.set(vertices.map(v=>v.join(',')).sort().join(';'),area);
              }
              return out;
            };
            const oldFaces=faces({pos,idx:m.idx}), newFaces=faces(candidate);
            const diffFaces = (a,b) => [...a].filter(([key])=>!b.has(key)).reduce((acc,[,area])=>({count:acc.count+1,area:acc.area+area}),{count:0,area:0});
            let postRepair = 'not needed', exportCandidate = candidate;
            if (zeroCount(candidate)) {
              try {
                const repaired = repairExactDegeneracies(candidate);
                const repairedSolid = drawerMeshToSolid(engine, repaired);
                const missing = solid.subtract(repairedSolid), added = repairedSolid.subtract(solid);
                try {
                  postRepair = {zero:zeroCount(repaired), topology:meshTopology(repaired),
                    status:[repairedSolid.status(),missing.status(),added.status()],
                    difference:[missing.volume(),added.volume()]};
                } finally { missing.delete(); added.delete(); repairedSolid.delete(); }
                exportCandidate = repaired;
              } catch (error) {
                postRepair = {error:error.message};
              }
            }
            output.push(exportCandidate);
            const reference=drawerMeshToSolid(engine,m), placed=reference.translate([dx,dy,dz]);
            const missing=placed.subtract(solid), added=solid.subtract(placed);
            try {
              const before=meshBounds([{pos:Float64Array.from(m.pos,(v,i)=>v+[dx,dy,dz][i%3]),idx:m.idx}]);
              const after=meshBounds([candidate]);
              results.push({style,magnets,columns,rows,stops,labelMode,name:m.name, merged, status:[solid.status(),reference.status(),missing.status(),added.status()],
                volume:[placed.volume(),solid.volume()], difference:[missing.volume(),added.volume()], before, after,
                triangles:[m.idx.length/3,candidate.idx.length/3], zero:[zeroCount({pos,idx:m.idx}),zeroCount(candidate)], topology, badLinks,
                components:new Set([...parent.keys()].map(find)).size,
                duplicates:candidate.pos.length/3-newCoords.size, introduced:[...newCoords].filter(p=>!oldCoords.has(p)).length,
                faceDifference:[diffFaces(oldFaces,newFaces),diffFaces(newFaces,oldFaces)],postRepair});
            } finally { missing.delete(); added.delete(); placed.delete(); reference.delete(); }
          } finally { solid.delete(); }
        }
      }
      if(style==='loop' && columns===1 && rows===1 && !stops && labelMode==='none') window.STL_SOLID_CANDIDATES[magnets] = output;
      if(style==='loop' && columns===2 && rows===2 && magnets===2) window.STL_SOLID_CANDIDATES['2x2'] = output;
      }
      return results;
    });
    console.log('        QUANTIZED_SOLID ' + JSON.stringify(report));
    t.ok(report.some(item => item.zero[0] > 0), 'fixtures include quantization degeneracies');
    t.ok(report.some(item => item.zero[1] > 0), 'a sampled candidate still has degenerate triangles');
    for (const item of report) {
      t.eq(item.status, ['NoError', 'NoError', 'NoError', 'NoError'], item.name + ': conversions and comparisons succeed');
      t.eq([item.topology.invalid, item.topology.winding, item.badLinks, item.duplicates, item.introduced],
        [0,0,0,0,0], item.name + ': candidate uses existing quantized positions with closed vertex links');
      if (item.zero[1]) {
        t.eq(item.postRepair.error, undefined, item.name + ': second cleanup succeeds');
        t.eq([item.postRepair.zero, item.postRepair.topology.invalid, item.postRepair.topology.winding],
          [0,0,0], item.name + ': second cleanup removes remaining exact zero faces');
        t.eq(item.postRepair.status, ['NoError','NoError','NoError'], item.name + ': second cleanup solid comparisons succeed');
      }
    }
    if (process.env.FORGE_STL_CAPTURE) for (const key of [0,2,'2x2']) {
      const file=await t.download(() => t.eval(key => {
        download(`solid-${key}.stl`, new Blob([stlBinary(window.STL_SOLID_CANDIDATES[key])], {type:'model/stl'}));
      }, key));
      fs.writeFileSync(path.join(process.env.FORGE_STL_CAPTURE, file.name), file.bytes, {flag:'wx'});
    }
  }
} : {};
