'use strict';
/* ===================== IRON MERIDIAN · remaster: real surfaces, dressed people, living light =====================
   1 · SURFACE DETAIL. Most big things (walls, decks, containers, pitches, rock) were one flat colour. Every fixed,
       untextured surface now gets its detail from the shader, worked out from its place in the world: blotches of age,
       fine grain, rain streaks and panel seams on walls; blades, clumps and wear on grass; layers and cracks on cliffs.
       It also bends the light a little, so surfaces look rough or seamed. No textures to download, and it fades out
       with distance so it costs little far away. Moving things are left alone (the pattern would slide over them).
   2 · CIVILIANS were a peg with a ball on top. They now have legs, shoes, a jacket, hands, a neck, a face and hair.
   3 · TOWER LIGHTS follow the clock: glass mirrors the sky by day, rooms light up at dusk.
   4 · The sea and the clouds take their colours from the hour and the weather. */

/* ---------- 1 · surface detail ---------- */
{
  const C = T.ShaderChunk;
  C.roughnessmap_pars_fragment += `
#ifdef SURF
float sfH(vec2 p){ vec3 q=fract(vec3(p.xyx)*.1031); q+=dot(q,q.yzx+33.33); return fract((q.x+q.y)*q.z); }
float sfN(vec2 p){ vec2 i=floor(p), f=fract(p); f=f*f*(3.-2.*f); return mix(mix(sfH(i),sfH(i+vec2(1.,0.)),f.x),mix(sfH(i+vec2(0.,1.)),sfH(i+vec2(1.,1.)),f.x),f.y); }
float sfBump=0., sfRough=0., sfNear=0., sfSteep=0.;
#endif`;
  C.color_fragment += `
#ifdef SURF
{
  float sd=length(vViewPosition), mid=1.-smoothstep(140.,380.,sd); sfNear=1.-smoothstep(18.,60.,sd);
  mat3 vr=mat3(viewMatrix); vec3 w=cameraPosition-vViewPosition*vr, gx=cross(dFdx(vViewPosition),dFdy(vViewPosition)); float gln=length(gx); vec3 gn=gln>1e-12?(gx/gln)*vr:vec3(0.,1.,0.), an=abs(gn);
  vec2 p=an.y>.7?w.xz:(an.x>an.z?w.zy:w.xy);
  vec3 dc=diffuseColor.rgb; float mx=max(dc.r,dc.b), green=smoothstep(1.12,1.45,dc.g/max(mx,.002));
  float big=sfN(p*.11)*.6+sfN(p*.37+7.)*.4-.5;
  #if SURF == 3
    gn=normalize(vNormal)*vr; an=abs(gn);
    /* the ground: grass where it is green, bare rock where it is steep */
    float st=smoothstep(.8,.62,an.y+(sfN(w.xz*.2)-.5)*.12); sfSteep=st;
    float clump=sfN(w.xz*1.3)*.6+sfN(w.xz*3.7)*.4, blade=mix(.5,sfN(w.xz*vec2(17.,13.)),sfNear);
    { float gy=smoothstep(.9,1.12,dc.g/max(dc.r,.002)); dc=mix(dc*1.12,vec3(.62,1.,.36)*dot(dc,vec3(.3,.55,.15))*(1.75+big*.5),gy*.8); green=max(green,gy); } /* soil that leans green carries real grass */
    vec3 flat_=dc*(1.+big*.55)*(1.+(clump-.5)*.35*mid); flat_=mix(flat_,flat_*vec3(1.05,1.22,.72)*(.72+blade*.62),green*(1.-st)*.9);
    if(st>.01){ vec2 q=an.x>an.z?w.zy:w.xy; float warp=sfN(q*vec2(.02,.03))*2.4, lay=sfN(vec2(q.x*.012,q.y*.3+warp)), thin=sfN(vec2(q.x*.05+3.,q.y*1.1+warp*2.)), rill=sfN(vec2(q.x*.42+warp,q.y*.035)), gr=mix(.5,sfN(q*2.6),mid);
      vec3 rock=mix(vec3(.20,.15,.115),vec3(.46,.35,.25),lay); rock=mix(rock,vec3(.33,.31,.30),smoothstep(.45,.8,sfN(q*.03+20.))*.65); rock*=(.8+thin*.3)*(.82+gr*.36)*(1.-smoothstep(.5,.95,rill)*.3);
      flat_=mix(flat_,rock,st); sfBump+=st*(lay*.3+thin*.16-smoothstep(.5,.85,rill)*.4+gr*.12)*mid; }
    diffuseColor.rgb=flat_; sfBump+=(1.-st)*(clump*.05+blade*.03)*mid; sfRough=.05;
  #elif SURF == 2
    if(green>.5&&an.y>.7){ /* turf: mown bands, clumps, blades, worn patches */
      float band=step(.5,fract(w.x/7.))*2.-1., blade=mix(.5,sfN(w.xz*vec2(23.,17.)),sfNear), clump=sfN(w.xz*1.7), worn=smoothstep(.66,.84,sfN(w.xz*.21+3.));
      dc*=(1.+band*.09)*(.7+blade*.6)*(.86+clump*.28)*(1.+big*.3); dc=mix(dc,vec3(.20,.17,.09)*(.7+blade*.6),worn*.45); sfBump+=blade*.05+clump*.04; diffuseColor.rgb=dc;
    } else {
      float grain=mix(.5,sfN(p*9.),sfNear), pits=mix(.5,sfN(p*31.),sfNear); dc*=(1.+big*.34)*(1.+(grain-.5)*.16)*(1.+(pits-.5)*.1);
      if(an.y<.7){ float run=sfN(vec2(p.x*1.5,p.y*.11+3.))*sfN(vec2(p.x*.31,p.y*.05)); dc*=1.-smoothstep(.22,.6,run)*.3*mid; /* rain streaks */ }
      vec2 cell=an.y<.7?vec2(3.6,2.8):vec2(4.2), g=abs(fract(p/cell+.5)-.5)*cell, fw=fwidth(p)*.9+.018; float seam=(1.-min(smoothstep(0.,fw.x,g.x),smoothstep(0.,fw.y,g.y)))*(1.-smoothstep(45.,130.,sd)); if(an.y>.7) seam*=1.-smoothstep(.12,.3,(max(mx,dc.g)-min(dc.r,min(dc.g,dc.b)))/max(max(mx,dc.g),.002)); /* paving has joints, earth does not */
      dc*=(1.-seam*.42)*(.95+.1*sfH(floor(p/cell+.5))); sfBump+=grain*.018+pits*.008-seam*.03; sfRough=big*.22+(grain-.5)*.15+seam*.2; diffuseColor.rgb=dc;
    }
  #elif SURF == 4
    { float a=sfN(p*.9), b=sfN(p*3.1+4.), c=mix(.5,sfN(p*11.),sfNear); dc*=(.68+a*.4)*(.8+b*.34)*(.86+c*.26); float moss=smoothstep(.55,.95,gn.y)*smoothstep(.42,.7,sfN(p*.6+9.)); dc=mix(dc,vec3(.13,.19,.07)*(.7+c*.6),moss*.75); diffuseColor.rgb=dc; sfBump+=(a*.16+b*.07+c*.02)*mid; sfRough=.05; } /* boulders: rough, pitted, mossy on top */
  #elif SURF == 5
    if(green>.4){ float cl=sfN(p*2.7)*.55+sfN(p*6.1+3.)*.45, lf=mix(.5,sfN(p*17.),sfNear); dc*=(.55+cl*.8)*(.82+lf*.36)*(1.+big*.3); dc=mix(dc,dc*vec3(1.35,1.1,.6),smoothstep(.6,.85,sfN(p*.9+11.))*.5); sfBump+=cl*.05*mid; diffuseColor.rgb=dc; } /* leaves: clumps of light and dark, a few turning */
    else { diffuseColor.rgb=dc*(1.+big*.3)*(1.+(mix(.5,sfN(p*7.),sfNear)-.5)*.24); sfRough=big*.15; }
  #else
    diffuseColor.rgb*=(1.+big*.3)*(1.+(mix(.5,sfN(p*7.),sfNear)-.5)*.2); sfRough=big*.15;
  #endif
}
#endif`;
  C.roughnessmap_fragment += `
#ifdef SURF
roughnessFactor=clamp(roughnessFactor+sfRough,.06,1.);
#endif`;
  C.normal_fragment_maps += `
#ifdef SURF
{ if(sfSteep>.01) normal=normalize(mix(normal,nonPerturbedNormal,sfSteep)); /* the ground's own bump map is smeared on cliffs */
  vec3 sx=dFdx(-vViewPosition), sy=dFdy(-vViewPosition), r1=cross(sy,normal), r2=cross(normal,sx); float dt=dot(sx,r1)*(gl_FrontFacing?1.:-1.);
  vec3 gd=sign(dt)*(dFdx(sfBump)*r1+dFdy(sfBump)*r2)/max(abs(dt),1e-12); if(abs(dt)>1e-11) normal=normalize(normal-clamp(gd,vec3(-.9),vec3(.9))); }
#endif`;
}
const REMASTER = { n: 0, lit: new Set(), moved: new Set(), v: new Map() };
function remasterMark(inst2) {
  const moving = new Set(), add = o => o.traverse(c => { if (c.material) for (const m of [].concat(c.material)) moving.add(m); });
  for (const e of ENTS) if (e.obj) add(e.obj); for (const c of CIV) add(c.m); for (const t in SQT.cars) if (SQT.cars[t].obj) add(SQT.cars[t].obj);
  const mark = (m, k) => { if (!m.defines) m.defines = {}; if (m.defines.SURF) return; m.defines.SURF = k; m.needsUpdate = true; REMASTER.n++; };
  mark(terrain.material, 3); for (const t of SCN.tiles) mark(t.m.material, 5); if (TREE_CROWNS) mark(TREE_CROWNS.material, 5); scene.updateMatrixWorld(true);
  /* instanced things that are rewritten as they move: crowds, robots, cargo, debris. The rest (containers, crates, trees) stand still */
  const INST_MOVING = new Set([CIVM, RESM, WS.cargo, orbDebris, CARS, ...REMASTER.moved]); scene.traverse(o => { if (o.isInstancedMesh && o.count === 0) INST_MOVING.add(o); });
  scene.traverse(o => {
    if (!o.isMesh || !o.geometry) return; const inst = o.isInstancedMesh;
    for (const m of [].concat(o.material)) {
      if (!m || !m.isMeshStandardMaterial) continue;
      if (m.emissiveMap === facadeLit || m.emissiveMap === glassPair.lit) { if (m.userData.dayLit === undefined) { m.userData.dayLit = m.emissiveIntensity; REMASTER.lit.add(m); } m.envMapIntensity = 1.25; m.roughness = Math.min(m.roughness, 0.42); }
      if (moving.has(m) || m.transparent || m.fog === false || m.normalMap && m !== terrain.material && !m.map) continue;
      if (!o.geometry.boundingSphere) o.geometry.computeBoundingSphere();
      if (o.isSkinnedMesh || inst && (!inst2 || INST_MOVING.has(o))) continue;
      let sc = o.matrixWorld.getMaxScaleOnAxis(); if (inst) { let k = 0; for (let i = 0; i < Math.min(o.count, 12); i++) { o.getMatrixAt(i, _m); k = Math.max(k, _m.getMaxScaleOnAxis()); } sc *= k; }
      if (/Dodeca|Icosa/.test(o.geometry.type) && !(m.color.g > m.color.r * 1.08)) mark(m, 4); else if (m.map) mark(m, 1); else if (o.geometry.boundingSphere && o.geometry.boundingSphere.radius * sc > 1.6) mark(m, 2);
    }
  });
}
/* what is instanced and rewritten while the game runs (crowds, robots, debris) moves, so it is left plain: watch the first seconds, then mark */
{ let t = 0, done = false; const _uw = updateWorld;
  updateWorld = function (dt) { _uw(dt); if (done) return; t += dt;
    if (!REMASTER.v.size) scene.traverse(o => { if (o.isInstancedMesh) REMASTER.v.set(o, o.instanceMatrix.version); });
    else if (t > 1.5) { done = true; for (const [o, v] of REMASTER.v) if (o.instanceMatrix.version > v + 1) REMASTER.moved.add(o); remasterMark(true); } }; }
remasterMark(false);

/* ---------- 2 · civilians ---------- */
{
  const parts = [], put = (g, hex) => { if (g.index) g = g.toNonIndexed(); const n = g.attributes.position.count, a = new Float32Array(n * 3), c = new T.Color(hex); for (let i = 0; i < n; i++) a.set([c.r, c.g, c.b], i * 3); g.setAttribute('color', new T.BufferAttribute(a, 3)); parts.push(g); };
  const cap = (r, len, x, y, z, rx = 0, rz = 0, sx = 1, sz = 1) => new T.CapsuleGeometry(r, len, 3, 8).scale(sx, 1, sz).rotateX(rx).rotateZ(rz).translate(x, y, z);
  const SKIN = 0xb98262, HAIR = 0x2a1d16, COAT = 0xd9d6cc, SHIRT = 0x6f8596, JEAN = 0x34425a, SHOE = 0x1d1c1f;
  for (const s of [-1, 1]) {
    put(cap(0.083, 0.34, s * 0.1, 0.64, 0, 0, s * 0.02), JEAN); put(cap(0.066, 0.32, s * 0.108, 0.27, -0.01), JEAN);              /* thigh, shin */
    put(new T.SphereGeometry(0.085, 8, 6).scale(0.85, 0.62, 1.55).translate(s * 0.11, 0.05, 0.05), SHOE);
    put(cap(0.062, 0.26, s * 0.262, 1.22, 0, 0, s * 0.16), COAT); put(cap(0.052, 0.22, s * 0.3, 0.96, 0.05, -0.32, s * 0.03), COAT); /* sleeves */
    put(new T.SphereGeometry(0.052, 7, 6).scale(0.8, 1.25, 1).translate(s * 0.305, 0.8, 0.1), SKIN);
    put(new T.SphereGeometry(0.017, 6, 5).translate(s * 0.042, 1.655, 0.112), 0x17120f); put(new T.SphereGeometry(0.026, 6, 5).scale(0.5, 1.1, 0.8).translate(s * 0.122, 1.63, 0), SKIN); /* eyes, ears */
  }
  put(lathe([[0.02, 0.8], [0.17, 0.82], [0.185, 0.95], [0.165, 1.1], [0.2, 1.3], [0.185, 1.4], [0.1, 1.46], [0.02, 1.47]], 12).scale(1.12, 1, 0.74), COAT);          /* jacket */
  put(lathe([[0.075, 1.12], [0.085, 1.3], [0.05, 1.44]], 8, 0, Math.PI).rotateY(-Math.PI / 2).scale(1, 1, 0.5).translate(0, 0, 0.115), SHIRT); /* shirt front */
  put(new T.CylinderGeometry(0.05, 0.06, 0.12, 8).translate(0, 1.49, 0), SKIN);
  put(new T.SphereGeometry(0.125, 12, 10).scale(0.92, 1.14, 1).translate(0, 1.64, 0.005), SKIN);
  put(new T.SphereGeometry(0.02, 6, 5).scale(0.8, 1.3, 1).translate(0, 1.63, 0.13), SKIN);
  put(new T.SphereGeometry(0.137, 12, 8, 0, 6.2832, 0, 1.75).scale(0.95, 1.1, 1.02).rotateX(-0.42).translate(0, 1.665, -0.014), HAIR);
  const g = mergeGeos(parts), n = g.attributes.position.count, col = new Float32Array(n * 3); let o = 0; for (const p of parts) { col.set(p.attributes.color.array, o); o += p.attributes.color.array.length; }
  g.setAttribute('color', new T.BufferAttribute(col, 3));
  CIVM.geometry = RESM.geometry = g; CIVM.material.vertexColors = true; CIVM.material.needsUpdate = true;
  /* everyone in different clothes: the coat and trousers take a colour from who they are, faces stay faces */
  CIVM.material.onBeforeCompile = sh => {
    sh.vertexShader = sh.vertexShader.replace('#include <color_vertex>', `#include <color_vertex>
#ifdef USE_INSTANCING
 { float id=float(gl_InstanceID), a=fract(id*.618034), b=fract(id*.381966+.3); float skin=step(.12,color.r-color.b);
   vec3 cloth=.55+.45*cos(6.2832*(a+vec3(0.,.33,.67))); vColor.rgb*=mix(color.b>color.r+.03?vec3(.5+b*1.6):mix(vec3(1.),cloth*1.1,.6),vec3(mix(.42,1.2,b)),skin); }
#endif`);
  };
  CIVM.material.customProgramCacheKey = () => 'im-civ';
}

/* ---------- 3, 4 · lights, sea and cloud follow the hour ---------- */
{
  const _usm = updateSkyMood, c = new T.Color(); let t = 0;
  updateSkyMood = function (dt) {
    _usm(dt); const n = skyU.night.value;
    let wet = 0; try { wet = /rain|storm|snow/.test(WEATHER.state) ? 0.8 * (WEATHER.k === undefined ? 1 : WEATHER.k) : 0; } catch (e) { /* no weather */ }
    cloudU.dark.value += (Math.min(1, Math.max(NATURE.dark, wet, WX.k * 0.5)) - cloudU.dark.value) * Math.min(1, dt * 0.6);
    waterU.skyCol.value.copy(skyU.horizon.value).lerp(c.copy(skyU.zenith.value), 0.4);
    if ((t -= dt) < 0) { t = 0.5; const k = 0.1 + 0.9 * smooth(0.02, 0.55, n + (1 - smooth(0.1, 0.35, SUN_DIR.y)) * 0.6); for (const m of REMASTER.lit) m.emissiveIntensity = m.userData.dayLit * k; }
  };
}

/* ---------- 5 · a clear middle of the screen on phones ---------- */
{
  const st = document.createElement('style');
  st.textContent = `#status .hpb{position:relative;overflow:hidden} /* the damage trail stays inside the bar */
@media (pointer:coarse){
 #top{display:none!important}
 #pool{top:calc(36px + env(safe-area-inset-top,0px))!important;bottom:auto!important;width:min(300px,42vw)!important}
 #pool .pbar{height:6px!important} #pool .pn{font-size:9px!important;margin-top:2px!important;text-shadow:0 1px 3px #000}
 #pool .pcat{font-size:9px!important;max-width:42vw!important}
 #banner{top:27%!important;padding:6px 0!important} #banner .t{font-size:22px!important}
 #capture{left:calc(142px + env(safe-area-inset-left,0px))!important;right:auto!important;bottom:calc(10px + env(safe-area-inset-bottom,0px))!important;top:auto!important;width:190px!important;transform:none!important;background:rgba(8,10,14,.6)!important;padding:5px 10px!important;box-sizing:border-box}
 #capture b{font-size:12px!important;letter-spacing:.1em!important;white-space:nowrap} #capture .cbar{height:5px!important;margin-top:4px!important}
 #touch:not(.flying) #tDown{display:none!important}
 #touch.flying #tBuild{display:none!important} /* DIVE takes its place in the air */
 #hint{top:calc(76px + env(safe-area-inset-top,0px))!important}
 #status{background:rgba(8,10,14,.62)!important;color:var(--ink)}
}`;
  document.head.appendChild(st);
}

/* ---------- 6 · safety net ----------
   The frame-rate governor (fun.js) lowers resolution first. If a phone is at its lowest resolution and still slow for
   eight seconds running, the surface detail on everything but the ground is switched off for the rest of the session. */
{
  let slow = 0, off = false; const _uw = updateWorld;
  updateWorld = function (dt) {
    _uw(dt); if (off || GAME.state !== 'play' || document.hidden) return;
    slow = PERF.ema > 26 && PERF.pr < 0.76 ? slow + dt : Math.max(0, slow - dt * 2);
    if (slow > 8) { off = true; REMASTER.lite = true; scene.traverse(o => { if (o.material) for (const m of [].concat(o.material)) if (m && m.defines && m.defines.SURF && m !== terrain.material) { delete m.defines.SURF; m.needsUpdate = true; } }); }
  };
}
