/* ============================================================================
   model.js — Infinity Crystal sculpture + printed base assembly.
   Analytic (direct) tier; geometry ported from kernel_poc.html.

   CLASSIC SCRIPT (no import/export) — loads over file:// with no server.
   Sets window.MODEL = { meta, MATERIALS, parts:[...] }; runtime.js reads it.
   ============================================================================ */
(function () {
"use strict";

/* ---- analytic geometry math ---- */
const sub=(a,b)=>[a[0]-b[0],a[1]-b[1],a[2]-b[2]];
const cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]];
const dot=(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2];
const len=a=>Math.hypot(a[0],a[1],a[2]);
const unit=a=>{const l=len(a)||1;return [a[0]/l,a[1]/l,a[2]/l];};
const sub2=(a,b)=>[a[0]-b[0],a[1]-b[1]];
const norm2=a=>{const l=Math.hypot(a[0],a[1])||1;return [a[0]/l,a[1]/l];};
function offsetPoly(poly,d){
  const n=poly.length, out=[];
  for(let i=0;i<n;i++){
    const p0=poly[(i-1+n)%n], p1=poly[i], p2=poly[(i+1)%n];
    const e1=norm2(sub2(p1,p0)), e2=norm2(sub2(p2,p1));
    const n1=[e1[1],-e1[0]], n2=[e2[1],-e2[0]];
    let k=1+(n1[0]*n2[0]+n1[1]*n2[1]); if(Math.abs(k)<1e-6) k=1;
    out.push([p1[0]+d*(n1[0]+n2[0])/k, p1[1]+d*(n1[1]+n2[1])/k]);
  } return out;
}
const lift=(poly,z)=>poly.map(p=>[p[0],p[1],z]);
function ringFaces(a,b){ const f=[], n=a.length;
  for(let i=0;i<n;i++){ const j=(i+1)%n; f.push([a[i],a[j],b[j],b[i]]); } return f; }
function polyArea(poly){ let a=0; const n=poly.length;
  for(let i=0;i<n;i++){ const p=poly[i], q=poly[(i+1)%n]; a+=p[0]*q[1]-q[0]*p[1]; }
  return Math.abs(a)/2; }
const midPoly=(a,b)=>a.map((p,i)=>[(p[0]+b[i][0])/2,(p[1]+b[i][1])/2]);
const prismatoid=(aBot,aMid,aTop,h)=>h/6*(aBot+4*aMid+aTop);
const maxR=poly=>Math.max(...poly.map(p=>Math.hypot(p[0],p[1])));
const minR=poly=>Math.min(...poly.map(p=>Math.hypot(p[0],p[1])));
function polyArea3D(f){
  let nx=0,ny=0,nz=0;
  for(let i=0;i<f.length;i++){ const a=f[i], b=f[(i+1)%f.length];
    nx+=(a[1]-b[1])*(a[2]+b[2]); ny+=(a[2]-b[2])*(a[0]+b[0]); nz+=(a[0]-b[0])*(a[1]+b[1]); }
  return Math.hypot(nx,ny,nz)/2;
}
function polyEdges(f){ const e=[];
  for(let k=0;k<f.length;k++) e.push(len(sub(f[k],f[(k+1)%f.length]))); return e; }
function edgeMapper(faces){
  const all=[]; for(const f of faces) for(const e of polyEdges(f)) all.push(e);
  const sorted=[...all].sort((a,b)=>a-b), tol=2, centers=[];
  for(const x of sorted) if(!centers.length||x-centers[centers.length-1]>tol) centers.push(x);
  return x=>{ let best=centers[0], bd=1e9;
    for(const c of centers){ const dd=Math.abs(c-x); if(dd<bd){bd=dd;best=c;} } return Math.round(best); };
}
const sig3d=(f,map)=>polyEdges(f).map(map).sort((a,b)=>a-b).join(',');

/* ---- panel thickening (display-only — butt-jointed acrylic slabs) ---- */
function thickenPanels(faces, thk){
  let cx=0,cy=0,cz=0,nv=0;
  for(const f of faces) for(const v of f){ cx+=v[0]; cy+=v[1]; cz+=v[2]; nv++; }
  const C=[cx/nv,cy/nv,cz/nv];
  const slab=[], outer=[];
  for(const f of faces){
    let n=unit(cross(sub(f[1],f[0]),sub(f[2],f[0])));
    const fc=[0,0,0]; for(const v of f){ fc[0]+=v[0]; fc[1]+=v[1]; fc[2]+=v[2]; }
    fc[0]/=f.length; fc[1]/=f.length; fc[2]/=f.length;
    if(dot(n,sub(fc,C))<0) n=[-n[0],-n[1],-n[2]];
    const inner=f, outF=f.map(v=>[v[0]+n[0]*thk, v[1]+n[1]*thk, v[2]+n[2]*thk]);
    outer.push(outF);
    slab.push(outF);
    slab.push([...inner].reverse());
    for(let k=0;k<f.length;k++){
      const a=inner[k], b=inner[(k+1)%f.length], a2=outF[k], b2=outF[(k+1)%f.length];
      slab.push([a,b,b2,a2]);
    }
  }
  return { slab, outer };
}

/* ---- crystal geometry ---- */
function buildCrystal(p){
  const n=p.n, H=p.H;
  const zg=(p.ratio/(p.ratio+1))*H;
  const midR=p.midW/2, baseR=p.botW/2;
  const faces=[]; let bottom=[]; let cols=[]; let panelMeasure=null;
  if(p.mode==='tri'){
    const zamp=(p.zz/100)*H; const base=[], gird=[];
    for(let i=0;i<n;i++){ const a=(i/n)*Math.PI*2;
      base.push([baseR*Math.cos(a),baseR*Math.sin(a),0]);
      gird.push([midR*Math.cos(a),midR*Math.sin(a),zg+(i%2===0?zamp:-zamp)]); }
    const apex=[0,0,H];
    for(let i=0;i<n;i++){ const j=(i+1)%n;
      faces.push([base[i],base[j],gird[i]]); faces.push([gird[i],base[j],gird[j]]); }
    for(let i=0;i<n;i++){ const j=(i+1)%n; faces.push([gird[i],gird[j],apex]); }
    bottom=base.map(pt=>[pt[0],pt[1]]); cols=base.map((pt,i)=>[pt,gird[i]]);
  } else {
    const m=Math.max(2,Math.round(n/2)); const R=midR, ra=baseR;
    const rL=R*Math.min(0.97,Math.max(0.55,0.5+(p.zz/14)*0.45));
    const zL=H+(zg-H)*rL/(R*Math.cos(Math.PI/m));
    const A=[], Bb=[];
    for(let k=0;k<m;k++){ const aa=2*Math.PI*k/m, ab=aa+Math.PI/m;
      A.push([R*Math.cos(aa),R*Math.sin(aa),zg]); Bb.push([rL*Math.cos(ab),rL*Math.sin(ab),zL]); }
    const apex=[0,0,H], ba0=[ra,0,0];
    const nrm=cross(sub(Bb[0],A[0]),sub(ba0,A[0]));
    const dirB=[Math.cos(Math.PI/m),Math.sin(Math.PI/m),0];
    const rb=dot(nrm,A[0])/dot(nrm,dirB);
    const baseA=[], baseB=[];
    for(let k=0;k<m;k++){ const aa=2*Math.PI*k/m, ab=aa+Math.PI/m;
      baseA.push([ra*Math.cos(aa),ra*Math.sin(aa),0]); baseB.push([rb*Math.cos(ab),rb*Math.sin(ab),0]); }
    for(let k=0;k<m;k++){ bottom.push([baseA[k][0],baseA[k][1]]); bottom.push([baseB[k][0],baseB[k][1]]);
      cols.push([baseA[k],A[k]]); cols.push([baseB[k],Bb[k]]); }
    for(let k=0;k<m;k++) faces.push([apex,A[k],Bb[k],A[(k+1)%m]]);
    for(let k=0;k<m;k++){ faces.push([baseA[k],A[k],Bb[k],baseB[k]]);
      faces.push([baseB[k],Bb[k],A[(k+1)%m],baseA[(k+1)%m]]); }
    // Panel A (diamond, apex-to-girdle quad) and Panel B (vertical, base-to-girdle quad)
    // edge lengths — used for the "cut length" calculated measurement below.
    const longDiamond=Math.max(len(sub(apex,A[0])), len(sub(A[1],apex)));
    const vA=len(sub(baseA[0],A[0])), vB=len(sub(Bb[0],baseB[0]));
    const longB=Math.max(vA,vB), shortB=Math.min(vA,vB);
    panelMeasure={ longDiamond, longB, shortB, total:3*longB+3*longDiamond+3*shortB };
  }
  const section=h=>cols.map(([p0,p1])=>{
    const t=p1[2]>1e-9?Math.max(0,Math.min(1,h/p1[2])):0;
    return [p0[0]+(p1[0]-p0[0])*t, p0[1]+(p1[1]-p0[1])*t]; });
  const capH=p.sheetThk||3;
  faces.push([...section(capH)].reverse().map(pt=>[pt[0],pt[1],capH]));
  let maxEdge=0;
  for(const f of faces) for(let k=0;k<f.length;k++){ const a=f[k], b=f[(k+1)%f.length];
    maxEdge=Math.max(maxEdge,Math.hypot(a[0]-b[0],a[1]-b[1],a[2]-b[2])); }
  const thk=p.sheetThk||0;
  let renderFaces=faces, edgeFaces=faces;
  if(thk>0){ const t=thickenPanels(faces,thk); renderFaces=t.slab; edgeFaces=t.outer; }
  return { faces, maxEdge, zg, bottom, section, panelThk:thk, renderFaces, edgeFaces, panelMeasure };
}

/* ---- base pedestal geometry ---- */
// Hollow pedestal: COLLAR (thin tube hugging the crystal) + SKIRT (flared outer shell).
//   footTop = baseH - socketDepth  →  skirt/collar junction
//   seatZ   = footTop - ledgeDepth →  collar floor (recessed ledge); crystal rests here
function buildBaseGeom(b, ctx){
  const G=ctx.crystal; const C=G.bottom;
  const {wall, socketDepth:sd, ledgeW, ledgeThk, flare, clear, baseH, ledgeDepth:ld}=b;
  const thk=G.panelThk||0, cl=clear+thk;
  const footTop=Math.max(ledgeThk+2, baseH-sd);
  const seatZ  =Math.max(ledgeThk+2, footTop-ld);
  const collarH=baseH-footTop, recess=footTop-seatZ;
  const sTop =G.section(baseH-seatZ);
  const sFoot=G.section(recess);
  const Is=offsetPoly(C,cl),      Os=offsetPoly(C,cl+wall);
  const Ifn=offsetPoly(sFoot,cl), Ofn=offsetPoly(sFoot,cl+wall);
  const It=offsetPoly(sTop,cl),   Ot=offsetPoly(sTop,cl+wall);
  const fi=z=>cl+wall+flare*(footTop-z)/footTop;
  const SiG=offsetPoly(sFoot,fi(0)), SoG=offsetPoly(sFoot,fi(0)+wall);
  let faces=[].concat(
    ringFaces(lift(It,baseH),   lift(Ifn,footTop)), ringFaces(lift(Ifn,footTop), lift(Is,seatZ)),
    ringFaces(lift(Os,seatZ),   lift(Ofn,footTop)), ringFaces(lift(Ofn,footTop), lift(Ot,baseH)),
    ringFaces(lift(Ot,baseH),   lift(It,baseH)),
    ringFaces(lift(SoG,0),      lift(Ofn,footTop)),
    ringFaces(lift(Ofn,footTop),lift(SiG,0)),
    ringFaces(lift(SiG,0),      lift(SoG,0)));
  const Lin=offsetPoly(C,-ledgeW);
  const ftO=lift(Os,seatZ),          ftI=lift(Lin,seatZ),
        fbO=lift(Os,seatZ-ledgeThk), fbI=lift(Lin,seatZ-ledgeThk);
  faces=faces.concat(ringFaces(ftO,ftI),ringFaces(fbI,fbO),ringFaces(ftI,fbI),ringFaces(fbO,ftO));
  // Quadrilateral-prism fins: perimeter A→C→B→D (CW in r-z).
  //   A=skirt-inner floor, B=collar-inner at ledge underside, C=ledge-inner corner,
  //   D=collar-inner raised by wall mm above footTop so A→D is approximately
  //   parallel to the skirt inner face (SiG→Ofn).
  const ribThk = b.ribThk || 0;
  const zD = Math.min(baseH - 1, footTop + wall/2);
  const ID = offsetPoly(G.section(zD - seatZ), cl);
  if(ribThk > 0){
    const nv=SiG.length, hw=ribThk/2;
    for(let i=0;i<nv;i++){
      const A=[SiG[i][0], SiG[i][1], 0];
      const B=[Is[i][0],  Is[i][1],  seatZ-ledgeThk];  // collar inner at ledge underside
      const C=[Lin[i][0], Lin[i][1], seatZ-ledgeThk];  // ledge inner corner (same z as B)
      const D=[ID[i][0],  ID[i][1],  zD];               // collar inner, raised for A→D ∥ skirt inner
      const rm=Math.hypot(A[0],A[1])||1;
      const tx=-A[1]/rm, ty=A[0]/rm;
      const o=(p,s)=>[p[0]+tx*s,p[1]+ty*s,p[2]];
      const AL=o(A,-hw),AR=o(A,hw),BL=o(B,-hw),BR=o(B,hw),CL=o(C,-hw),CR=o(C,hw);
      const DL=o(D,-hw),DR=o(D,hw);
      faces.push([AL,CL,BL,DL]);      // left cap  (CW)
      faces.push([AR,DR,BR,CR]);      // right cap (CCW)
      faces.push([AL,CL,CR,AR]);      // A→C: inner slope
      faces.push([CL,BL,BR,CR]);      // C→B: ledge underside (upward normal, visible from socket)
      faces.push([BL,DL,DR,BR]);      // B→D: diagonal inner face
      faces.push([DL,AL,AR,DR]);      // D→A: back face, flush with skirt inner
    }
  }
  const tube=(P0,P1,h)=>prismatoid(polyArea(P0),polyArea(midPoly(P0,P1)),polyArea(P1),h);
  const collar=(tube(Os,Ofn,recess)+tube(Ofn,Ot,collarH))-(tube(Is,Ifn,recess)+tube(Ifn,It,collarH));
  const skirt =tube(SoG,Ofn,footTop)-tube(SiG,Ofn,footTop);
  const vFloor=ledgeThk*Math.max(0,polyArea(Os)-polyArea(Lin));
  const vol=Math.max(0,collar+skirt+vFloor);
  const cavityW=2*minR(offsetPoly(sFoot, fi(seatZ-ledgeThk))), cavityH=seatZ-ledgeThk;
  const fits=cavityW>=60&&cavityH>=30;
  const rOut=Math.max(maxR(SoG),maxR(Ot));
  return { faces, vol, footprint:2*rOut, cavityW, cavityH, fits, seatZ,
           loops:{oB:SoG,oT:Ot} };
}

/* ---- estimates ---- */
const MATERIALS={ pla:{rho:1.24,price:22}, petg:{rho:1.27,price:25},
                  resin:{rho:1.10,price:40}, abs:{rho:1.04,price:24} };
const ACRYLIC_DENSITY=1.18;
// Cutter quotes per panel's rectangular bounding box, not its actual cut area
// (a triangle costs the same as the rectangle it's cut from) — confirmed against
// quoted prices: 100×100=£2, 200×100=£4, 200×200=£8, 400×200=£16, all of which
// are exactly bbox-area(mm²) × this rate. Each panel is priced independently
// (no shared-sheet nesting) and summed — see PROJECT.md decision log.
const ACRYLIC_RATE_PER_M2 = 200; // £/m² of bounding-box area
// Unfold a planar face into local 2D coords (same projection as the DXF/SVG
// export's flatten()) so its axis-aligned bounding box can be measured.
function flattenFace(f){
  const o=f[0], u=unit(sub(f[1],o));
  const nrm=unit(cross(sub(f[1],o),sub(f[2],o)));
  const v=cross(nrm,u);
  return f.map(pt=>[dot(sub(pt,o),u), dot(sub(pt,o),v)]);
}
function panelBBoxArea(f){
  const pts2d=flattenFace(f);
  const xs=pts2d.map(p=>p[0]), ys=pts2d.map(p=>p[1]);
  return (Math.max(...xs)-Math.min(...xs)) * (Math.max(...ys)-Math.min(...ys));
}
function crystalMetrics(out, p){
  const faces=out.faces, map=edgeMapper(faces);
  const uniq=new Set(faces.map(f=>sig3d(f,map))).size;
  let area=0; for(const f of faces) area+=polyArea3D(f);
  const thk=p.sheetThk||3, m2=area/1e6;
  const grams=(area*thk/1000)*ACRYLIC_DENSITY;
  const rows=[
    ['Panels (total)', faces.length],
    ['Unique shapes', uniq],
    ['Largest edge', Math.round(out.maxEdge)+' mm'],
    ['Sheet area', m2.toFixed(2)+' m²'],
    ['Sheet thickness', thk+' mm'],
    ['Acrylic mass', grams.toFixed(0)+' g'] ];
  // 3×(panel B long edge) + 3×(diamond panel long edge) + 3×(panel B 2nd-longest/other vertical edge)
  if(out.panelMeasure) rows.push(['LED strip length', out.panelMeasure.total.toFixed(1)+' mm']);
  let bboxArea=0; for(const f of faces) bboxArea+=panelBBoxArea(f);
  rows.push(['Bounding-box area (cut cost)', (bboxArea/1e6).toFixed(2)+' m²']);
  return rows;
}
function crystalCost(out, p){
  let bboxArea=0; for(const f of out.faces) bboxArea+=panelBBoxArea(f);
  return { value:(bboxArea/1e6)*ACRYLIC_RATE_PER_M2, label:'Est. acrylic' };
}
function baseMetrics(out, p, ctx){
  const mats=ctx.MATERIALS||MATERIALS, m=mats[p.material]||mats.pla;
  const cm3=out.vol/1000, grams=cm3*m.rho;
  return [
    ['Volume (solid)', cm3.toFixed(0)+' cm³'],
    ['Mass', grams.toFixed(0)+' g'],
    ['Interior cavity', Math.round(out.cavityW)+' × '+Math.round(out.cavityH)+' mm'],
    ['Fits controller', out.fits?'yes':'tight'] ];
}
function baseCost(out, p, ctx){
  const mats=ctx.MATERIALS||MATERIALS, m=mats[p.material]||mats.pla;
  const grams=(out.vol/1000)*m.rho;
  return { value:grams/1000*m.price, label:'Filament cost' };
}

/* ============================================================ MODEL ========= */
window.MODEL = {
  meta: { name:'Infinity Crystal sculpture + base', units:'mm', fabricationDefault:'cut-sheet' },
  MATERIALS,
  parts: [
    { id:'crystal', name:'Crystal', engine:'direct', fab:'cut-sheet', dependsOn:[],
      render:{ styles:['acrylic','pla','clay','wire'], default:'acrylic' },
      exports:['stl','dxf','svg'],
      params:[
        { key:'H',    label:'Total height',      unit:'mm', min:300, max:1800, step:10,  default:1000, group:'Size' },
        { key:'ratio',label:'Bottom : Top ratio',unit:': 1',min:1,   max:3,    step:0.01,default:3 },
        { key:'midW', label:'Mid (widest) width',unit:'mm', min:150, max:700,  step:5,   default:400,  group:'Profile' },
        { key:'botW', label:'Bottom width',      unit:'mm', min:60,  max:700,  step:5,   default:200 },
        { key:'zz',   label:'Facet depth',       unit:'%',  min:0,   max:14,   step:0.5, default:8 },
        { key:'mode', label:'Faceting', type:'choice', default:'diamond', group:'Faceting',
          options:[['diamond','Diamonds'],['tri','Triangles']] },
        { key:'n',    label:'Sides', type:'choice', default:6, options:[[4,'4'],[6,'6'],[8,'8']] },
        { key:'sheetThk', label:'Acrylic sheet', unit:'mm', min:2, max:10, step:0.5, default:3, group:'Material' },
      ],
      build:(p,ctx)=>buildCrystal(p),
      transform:(p,ctx)=>({ z: ctx.base ? ctx.base.seatZ : 0 }),
      metrics:(out,p,ctx)=>crystalMetrics(out,p),
      cost:(out,p,ctx)=>crystalCost(out,p) },

    { id:'base', name:'Base (pedestal)', engine:'direct', fab:'printed', dependsOn:['crystal'],
      render:{ styles:['pla','black','darkgrey','clay','metal','wire'], default:'pla' },
      exports:['stl'],
      materials:['pla','petg','abs'],
      params:[
        { key:'baseH',      label:'Base height',     unit:'mm', min:30, max:350, step:5, default:75, group:'Shell' },
        { key:'wall',       label:'Wall thickness',  unit:'mm', min:2,  max:20,  step:1, default:5 },
        { key:'socketDepth',label:'Collar height',   unit:'mm', min:0,  max:150, step:5, default:25 },
        { key:'ledgeDepth', label:'Ledge depth (recess)', unit:'mm', min:0, max:120, step:5, default:20 },
        { key:'flare',      label:'Base flare',      unit:'mm', min:0,  max:200, step:5, default:40 },
        { key:'clear',      label:'Socket clearance',unit:'mm', min:0,  max:2,   step:0.1,default:0.1 },
        { key:'ledgeW',     label:'Ledge width',     unit:'mm', min:3,  max:40,  step:1, default:30, group:'Support lip' },
        { key:'ledgeThk',   label:'Ledge thickness', unit:'mm', min:3,  max:15,  step:1, default:5 },
        { key:'ribThk', label:'Rib thickness', unit:'mm', min:0, max:8, step:0.5, default:3, group:'Ribs' },
      ],
      build:(p,ctx)=>buildBaseGeom(p,ctx),
      transform:(p,ctx)=>({ z:0 }),
      metrics:(out,p,ctx)=>baseMetrics(out,p,ctx),
      cost:(out,p,ctx)=>baseCost(out,p,ctx) },
  ],
};
})();
