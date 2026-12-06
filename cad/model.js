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
const maxR=poly=>Math.max(...poly.map(p=>Math.hypot(p[0],p[1])));
const minR=poly=>Math.min(...poly.map(p=>Math.hypot(p[0],p[1])));
// Distance from the origin to polygon `poly` along the ray at angle `ang` — the
// polygon's radius in that direction (index-independent, so profiles with differing
// vertex orderings can be sampled at a common azimuth).
function radiusAt(poly, ang){
  const dx=Math.cos(ang), dy=Math.sin(ang);
  for(let i=0;i<poly.length;i++){
    const a=poly[i], b=poly[(i+1)%poly.length];
    const ex=b[0]-a[0], ey=b[1]-a[1];
    const den=ex*dy - ey*dx;
    if(Math.abs(den)<1e-9) continue;
    const t=(a[1]*dx - a[0]*dy)/den;      // param along edge a→b
    const s=(a[1]*ex - a[0]*ey)/den;      // distance along ray
    if(t>=-1e-9 && t<=1+1e-9 && s>0) return s;
  }
  return maxR(poly);
}
// A rib fin is a flat slab of finite width, so its faces are planes at a single radius
// while the profile it must meet curves away off-axis. Sampling only along the fin's
// centre line under-reaches at sharp corners (where the profile recedes fastest), which
// shows up as an unfused ledge. Sample across the fin's full width instead and take
// whichever extreme makes the fin span the feature everywhere: `min` for a face the fin
// must penetrate, `max` for an edge it must not overshoot.
function acrossFin(poly, ang, halfW){
  const d=Math.atan2(halfW, radiusAt(poly,ang));
  return [radiusAt(poly,ang-d), radiusAt(poly,ang), radiusAt(poly,ang+d)];
}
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

function lineIntersect(p1,p2,p3,p4){
  const d=(p1[0]-p2[0])*(p3[1]-p4[1])-(p1[1]-p2[1])*(p3[0]-p4[0]);
  if(Math.abs(d)<1e-9) return null;
  const t=((p1[0]-p3[0])*(p3[1]-p4[1])-(p1[1]-p3[1])*(p3[0]-p4[0]))/d;
  return [p1[0]+t*(p2[0]-p1[0]), p1[1]+t*(p2[1]-p1[1])];
}

/* Outer silhouette polygon at local height z=h, obtained by slicing the thickened
   outer faces with the horizontal plane. This is the crystal's TRUE outer surface
   (3 mm-thick panels, offset along their facet normals) — the profile the base
   collar must clear, not the analytic zero-thickness section. Each side facet
   crosses the plane in a chord; the silhouette corners are where consecutive
   facet chords meet (the panel seams), so the returned polygon has one vertex per
   seam and its edges lie exactly on the flat outer panel faces. */
function sliceOuterSilhouette(outerFaces, h){
  const chords=[];
  for(const f of outerFaces){
    const cuts=[];
    for(let k=0;k<f.length;k++){
      const a=f[k], b=f[(k+1)%f.length];
      const da=a[2]-h, db=b[2]-h;
      if((da>0)!==(db>0)){ const t=da/(da-db); cuts.push([a[0]+(b[0]-a[0])*t, a[1]+(b[1]-a[1])*t]); }
    }
    if(cuts.length===2) chords.push(cuts);
  }
  const az=c=>Math.atan2((c[0][1]+c[1][1])/2,(c[0][0]+c[1][0])/2);
  chords.sort((c1,c2)=>az(c1)-az(c2));
  const poly=[];
  for(let i=0;i<chords.length;i++){
    const A=chords[i], B=chords[(i+1)%chords.length];
    poly.push(lineIntersect(A[0],A[1],B[0],B[1]) || B[0]);
  }
  return poly;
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
  // Bottom cap: inset by capClear so it drops in between the panels (or onto the base shelf)
  // without binding, with a centre hole the LED strip leads thread through.
  const capH=p.sheetThk||3;
  const cap=offsetPoly(section(capH), -p.capClear).reverse().map(pt=>[pt[0],pt[1],capH]);
  if(p.capHole>0) cap.holes=[{ center:[0,0,capH], d:p.capHole }];
  faces.push(cap);
  let maxEdge=0;
  for(const f of faces) for(let k=0;k<f.length;k++){ const a=f[k], b=f[(k+1)%f.length];
    maxEdge=Math.max(maxEdge,Math.hypot(a[0]-b[0],a[1]-b[1],a[2]-b[2])); }
  const thk=p.sheetThk||0;
  let renderFaces=faces, edgeFaces=faces;
  // outerSection(h): the crystal's true outer silhouette at local height h — the
  // profile the base collar clears. Zero-thickness panels ⇒ it's just section(h);
  // thickened panels ⇒ slice the real outer faces (see sliceOuterSilhouette).
  let outerSection=section;
  if(thk>0){
    const t=thickenPanels(faces,thk); renderFaces=t.slab; edgeFaces=t.outer;
    outerSection=h=>sliceOuterSilhouette(t.outer, h);
  }
  return { faces, maxEdge, zg, bottom, section, outerSection, panelThk:thk, renderFaces, edgeFaces, panelMeasure };
}

/* ---- base pedestal geometry (KERNEL tier — replicad/OpenCASCADE) ---- */
// Thin-shell hollow pedestal, reproduced EXACTLY as the original design but built
// with real B-rep booleans so it comes out as one watertight solid (the analytic
// face-soup version couldn't guarantee that). Three independent thin bodies, each
// an OUTER loft minus an INNER loft, then fused:
//   footTop = baseH - socketDepth  →  skirt/collar junction
//   seatZ   = footTop - ledgeDepth →  recessed ledge; crystal rests here
//   ledgeBot= seatZ - ledgeThk     →  ledge underside
//
// Collar/skirt inner walls hug the crystal's TRUE outer silhouette (G.outerSection —
// the sliced 3 mm-thick outer surface) offset by `clear` only; profiles are the
// silhouette ± clear/wall (see buildBaseGeom for why a flat radial +panelThk is wrong).
//   • COLLAR — thin tube hugging the crystal, seatZ→baseH:
//       outer  Os@seatZ → Ofn@footTop → Ot@baseH   (outer-silhouette + clear + wall)
//       inner  Is@seatZ → Ifn@footTop → It@baseH   (outer-silhouette + clear), bored through the top
//   • SKIRT — thin flared shell, 0→footTop:
//       outer  SoG@0 → Ofn@footTop
//       inner  SiG@0 → Ofn2@footTop  (Ofn2 just inside Ofn), open at the base
//   • LEDGE — annular seat plate Os→Lin at ledgeBot→seatZ, with a central wiring hole (Lin)
//   • RIBS  — triangular buttress gussets (outer-bottom → outer-top → shelf-inner),
//             CARVED OUT of the skirt-inner cutter so they stand as integral skirt
//             material (never fused on — that fails on tangent faces); ribThk=0 ⇒ none
// Skirt and collar overlap at the footTop rim and the ledge overlaps the collar bottom,
// so those fuses join overlapping volumes (robust); the ribs are subtractive and rely
// on no fuse. All profile polygons are computed
// HERE (main thread) and passed as plain [x,y] arrays; the worker fn may reference
// ONLY (replicad, p), never this file's scope.
function runInWorker(replicad, p){
  const { draw } = replicad;
  const sk=(pts,z)=>{ let d=draw(pts[0]); for(let i=1;i<pts.length;i++) d=d.lineTo(pts[i]); return d.close().sketchOnPlane("XY", z); };
  const loft=(secs)=>{ const first=sk(secs[0][0], secs[0][1]); const rest=secs.slice(1).map(s=>sk(s[0], s[1])); return first.loftWith(rest, { ruled:true }); };
  const prism=(pts,z,h)=> sk(pts,z).extrude(h);

  // COLLAR: thin crystal-hugging tube (open top; annular bottom at seatZ).
  const collarOuter=loft([[p.Os,p.seatZ],[p.Ofn,p.footTop],[p.Ot,p.baseH]]);
  const collarInner=loft([[p.Is,p.seatZ],[p.Ifn,p.footTop],[p.It,p.baseH],[p.It,p.baseH+2]]);
  const collar=collarOuter.cut(collarInner);

  // SKIRT: thin flared shell (open at the base). RIBS are carved OUT of the skirt's
  // interior cutter rather than fused on: each buttress fin is then left behind as
  // solid material integral to the skirt (guaranteed part of the single solid). A
  // fused-on fin fails here because its outer edge runs parallel to the skirt wall
  // by design, so its face is tangent/coincident with the cavity wall — which OCC
  // cannot boolean-union (it returns a compound that only *looks* joined).
  const skirtOuter=loft([[p.SoG,0],[p.Ofn,p.footTop]]);
  let skirtInner=loft([[p.SiG,-2],[p.SiG,0],[p.Ofn2,p.footTop]]);
  if(p.ribs){
    // Collect the fins and subtract them in ONE cut. The fins are mutually disjoint,
    // so fusing them does no intersection work and yields a compound, which is a fine
    // cutting tool. (Measured only ~8% faster than six sequential cuts — the boolean
    // cost is inherent, not per-call — but one cut is the simpler formulation.)
    let fins=null;
    for(const r of p.ribs){
      // Buttress gusset: a [radius,height] polygon in the corner's radial plane
      // (x=radius, y=height on the "XZ" plane, whose normal is -Y → extrude grows in
      // -Y; shift +thk/2 to straddle y=0), rotated to the corner azimuth. Subtracted
      // from the cavity cutter, so the fin is left standing as solid material.
      let d=draw(r.profile[0]);
      for(let i=1;i<r.profile.length;i++) d=d.lineTo(r.profile[i]);
      const fin=d.close().sketchOnPlane("XZ").extrude(r.thk).translate(0,r.thk/2,0).rotate(r.deg,[0,0,0],[0,0,1]);
      fins=fins?fins.fuse(fin):fin;
    }
    if(fins) skirtInner=skirtInner.cut(fins);
  }
  const skirt=skirtOuter.cut(skirtInner);

  // LEDGE: recessed seat plate (extends 0.5 up into the collar for a clean fuse),
  // wiring hole punched through it.
  const ledge=prism(p.Os,p.ledgeBot,p.ledgeThk+0.5).cut(prism(p.Lin,p.ledgeBot-1,p.ledgeThk+3));

  return skirt.fuse(collar).fuse(ledge);
}

async function buildBaseGeom(b, ctx){
  const G=ctx.crystal; const C=G.bottom;
  const {wall, socketDepth:sd, ledgeW, ledgeThk, flare, clear, baseH, ledgeDepth:ld}=b;
  const footTop=Math.max(ledgeThk+2, baseH-sd);
  const seatZ  =Math.max(ledgeThk+2, footTop-ld);
  const ledgeBot=seatZ-ledgeThk, recess=footTop-seatZ;
  // The collar hugs the crystal's TRUE outer surface (3 mm-thick panels), so profiles
  // are offset from the outer silhouette by `clear` alone — NOT from the analytic
  // section by `clear+panelThk`. A flat radial `+panelThk` over-reserves on tilted
  // facets (the panels thicken along their normals, so their radial bulge is only
  // panelThk·|n_xy|), which is what produced the visible gap. `outerSection(h)` is
  // the sliced outer silhouette; the analytic `C` is still used for the wiring hole.
  const cl=clear;
  const Cb   =G.outerSection(0);
  const sTop =G.outerSection(baseH-seatZ);
  const sFoot=G.outerSection(recess);
  const Is=offsetPoly(Cb,cl),     Os=offsetPoly(Cb,cl+wall);
  const Ifn=offsetPoly(sFoot,cl), Ofn=offsetPoly(sFoot,cl+wall);
  const It=offsetPoly(sTop,cl),   Ot=offsetPoly(sTop,cl+wall);
  const fi=z=>cl+wall+flare*(footTop-z)/footTop;
  const SiG=offsetPoly(sFoot,fi(0)), SoG=offsetPoly(sFoot,fi(0)+wall);
  const Lin=offsetPoly(C,-ledgeW);
  // Skirt-inner top rim, kept a finite rim width inside the outer corner (Ofn) so the
  // skirt shell has non-zero thickness where it meets the collar (never a knife edge).
  const rimW=Math.min(wall*0.4, Math.max(wall-0.5, 0.5));
  const Ofn2=offsetPoly(sFoot, cl+wall-rimW);

  // Ribs: a buttress gusset at each corner filling the cavity pocket bounded by the flare
  // inner face, the ledge/collar outer face and the ledge underside — carved OUT of the
  // skirt's interior cutter (see runInWorker) so each fin is left behind as solid material
  // integral to the skirt, never a separately-fused body. In the corner's radial (r,z)
  // plane the profile runs:
  //   flare @ z=0 → flare @ footTop → collar outer face @ footTop → down that face to
  //   seatZ → on down the ledge outer face to ledgeBot → in along the ledge underside to
  //   the shelf inner edge → diagonal back down.
  // The pocket does NOT stop at the shelf: above `seatZ` it continues between the collar's
  // outer face and the flare's inner face, closing only where the two converge just below
  // `footTop`. Capping the fin at `seatZ` leaves exactly that triangle unfilled, so the fin
  // follows the collar outer face all the way up.
  // Containment and flushness both come from the boolean, not from tuning:
  //   • the outer edge is pushed `ribM` PAST the flare so the `skirtOuter` bound clips it
  //     exactly at the outer skin — flush with the flare inner face, no gap, never beyond
  //     the outer face (rib ⊆ skirtOuter by construction), and embedded in the wall along
  //     its full height, which is what welds it into the single solid;
  //   • the inner edge is pushed `ribI` INTO the ledge/collar so skirt.fuse(ledge) joins
  //     overlapping volumes rather than merely touching ones. `ribI < wall`, so the fin
  //     stays within the collar wall and never intrudes into the crystal socket.
  // The tip is held at the shelf inner edge as sampled across the fin's FULL width, so no
  // part of a `ribThk`-wide fin protrudes past the shelf edge into the socket opening.
  const ribThk=b.ribThk||0;
  let ribs=null;
  if(ribThk>0){
    const ribM=2, ribI=1;
    ribs=Cb.map(v=>{
      const ang=Math.atan2(v[1],v[0]);
      // The pocket the rib fills is bounded by the flare's INNER face — the skirtInner
      // cutter, which lofts SiG@0 → Ofn2@footTop. (Sampling the outer wall SoG→Ofn
      // instead leaves the rib short of the flare, because the inner wall flares out
      // faster going down.) `ribM` past it lets skirtOuter clip the fin flush.
      const halfW=ribThk/2;
      const rSiG=Math.max(...acrossFin(SiG,ang,halfW)), rOfn2=Math.max(...acrossFin(Ofn2,ang,halfW));
      const outerAt=z=>rSiG+(z/footTop)*(rOfn2-rSiG);
      const tip=Math.max(...acrossFin(Lin,ang,halfW));
      const rOfn=Math.min(...acrossFin(Ofn,ang,halfW)), rOs=Math.min(...acrossFin(Os,ang,halfW));
      // Near footTop the flare inner face has already converged inside the collar outer
      // face, so take whichever is further out as the top of the outer edge: interpolating
      // between two points that each clear their wall by ribM keeps the whole edge outside
      // the flare, and skirtOuter clips the excess away.
      const outerTop=Math.max(outerAt(footTop), rOfn)+ribM;
      return {
        deg:ang*180/Math.PI, thk:ribThk,
        profile:[
          [outerAt(0)+ribM, 0],          // flare @ base bottom-outer edge
          [outerTop,        footTop],    // flare @ skirt/collar junction
          [rOfn-ribI,       footTop],    // collar outer face @ footTop
          [rOs-ribI,        seatZ],      // down the collar outer face to shelf top
          [rOs-ribI,        ledgeBot],   // on down the ledge outer face
          [tip,             ledgeBot],   // in along the ledge underside to the shelf edge
        ],
      };
    });
  }

  const k=await window.CADABRA_KERNEL.ready();
  const out=await k.run(runInWorker, {
    Os, Ofn, Ot, Is, Ifn, It, SoG, SiG, Ofn2, Lin,
    footTop, baseH, seatZ, ledgeBot, ledgeThk, ribs,
  });

  const cavityW=2*minR(offsetPoly(sFoot, fi(ledgeBot))), cavityH=ledgeBot;
  const fits=cavityW>=60&&cavityH>=30;
  const footprint=2*Math.max(maxR(SoG), maxR(Ot));
  return { ...out, footprint, cavityW, cavityH, fits, seatZ };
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
  const cm3=(out.volume||0)/1000, grams=cm3*m.rho;
  return [
    ['Shell volume', cm3.toFixed(0)+' cm³'],
    ['Mass', grams.toFixed(0)+' g'],
    ['Interior cavity', Math.round(out.cavityW)+' × '+Math.round(out.cavityH)+' mm'],
    ['Fits controller', out.fits?'yes':'tight'] ];
}
function baseCost(out, p, ctx){
  const mats=ctx.MATERIALS||MATERIALS, m=mats[p.material]||mats.pla;
  const grams=((out.volume||0)/1000)*m.rho;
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
        { key:'H',    label:'Total height',      unit:'mm', min:300, max:1800, step:10,  default:900, group:'Size' },
        { key:'ratio',label:'Bottom : Top ratio',unit:': 1',min:1,   max:3,    step:0.01,default:2.6 },
        { key:'midW', label:'Mid (widest) width',unit:'mm', min:150, max:700,  step:5,   default:380,  group:'Profile' },
        { key:'botW', label:'Bottom width',      unit:'mm', min:60,  max:700,  step:5,   default:190 },
        { key:'zz',   label:'Facet depth',       unit:'%',  min:0,   max:14,   step:0.5, default:8 },
        { key:'mode', label:'Faceting', type:'choice', default:'diamond', group:'Faceting',
          options:[['diamond','Diamonds'],['tri','Triangles']] },
        { key:'n',    label:'Sides', type:'choice', default:6, options:[[4,'4'],[6,'6'],[8,'8']] },
        { key:'sheetThk', label:'Acrylic sheet', unit:'mm', min:2, max:10, step:0.5, default:3, group:'Material' },
        { key:'capClear', label:'Cap edge clearance', unit:'mm', min:0, max:3, step:0.1, default:0.5, group:'Bottom cap' },
        { key:'capHole',  label:'Cap wiring hole Ø',  unit:'mm', min:0, max:60, step:1, default:20 },
      ],
      build:(p,ctx)=>buildCrystal(p),
      transform:(p,ctx)=>({ z: ctx.base ? ctx.base.seatZ : 0 }),
      metrics:(out,p,ctx)=>crystalMetrics(out,p),
      cost:(out,p,ctx)=>crystalCost(out,p) },

    { id:'base', name:'Base (pedestal)', engine:'kernel', fab:'printed', dependsOn:['crystal'],
      render:{ styles:['pla','black','darkgrey','clay','metal','wire'], default:'pla' },
      exports:['step','stl'],
      materials:['pla','petg','abs'],
      params:[
        { key:'baseH',      label:'Base height',     unit:'mm', min:30, max:350, step:5, default:75, group:'Shell' },
        { key:'wall',       label:'Wall thickness',  unit:'mm', min:2,  max:20,  step:1, default:5 },
        { key:'socketDepth',label:'Collar height',   unit:'mm', min:0,  max:150, step:5, default:25 },
        { key:'ledgeDepth', label:'Ledge depth (recess)', unit:'mm', min:0, max:120, step:5, default:20 },
        { key:'flare',      label:'Base flare',      unit:'mm', min:0,  max:200, step:5, default:40 },
        { key:'clear',      label:'Socket clearance',unit:'mm', min:0,  max:2,   step:0.1,default:0.2 },
        { key:'ledgeW',     label:'Ledge width',     unit:'mm', min:3,  max:40,  step:1, default:30, group:'Support lip' },
        { key:'ledgeThk',   label:'Ledge thickness', unit:'mm', min:3,  max:15,  step:1, default:5 },
        { key:'ribThk', label:'Rib thickness', unit:'mm', min:0, max:8, step:0.5, default:4, group:'Ribs' },
      ],
      build:(p,ctx)=>buildBaseGeom(p,ctx),
      transform:(p,ctx)=>({ z:0 }),
      metrics:(out,p,ctx)=>baseMetrics(out,p,ctx),
      cost:(out,p,ctx)=>baseCost(out,p,ctx) },
  ],
};
})();
