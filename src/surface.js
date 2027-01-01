// Callisto: old dark dust full of craters, bright frost on every rim, and spires of ice that are slowly falling apart.
import * as THREE from 'three';
import { terrain, PROPS, CRATERS, fbm } from './world.js';
import { rng } from './materials.js';
const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
// One tiling sheet, drawn once on the graphics card: height, slope in both directions, and a second noise for patches of colour
function sheet(r, size) {
  const t = new THREE.WebGLRenderTarget(size, size, { depthBuffer: false, generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter, wrapS: THREE.RepeatWrapping, wrapT: THREE.RepeatWrapping, anisotropy: 8 }), m = new THREE.ShaderMaterial({ depthTest: false, vertexShader: 'varying vec2 u;void main(){u=uv;gl_Position=vec4(position.xy,0.,1.);}', fragmentShader: `varying vec2 u;
    vec2 R(vec2 p){vec3 q=fract(p.xyx*vec3(.1031,.1030,.0973));q+=dot(q,q.yzx+33.33);return fract((q.xx+q.yz)*q.zy);}
    float n(vec2 p,float P){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(R(mod(i,P)).x,R(mod(i+vec2(1,0),P)).x,f.x),mix(R(mod(i+vec2(0,1),P)).x,R(mod(i+1.,P)).x,f.x),f.y);}
    float fb(vec2 p,float P){float a=.5,s=0.;for(int i=0;i<6;i++){s+=a*n(p,P);p=p*2.+17.;P*=2.;a*=.5;}return s;}
    float pit(vec2 p,float P,float k){vec2 i=floor(p),f=fract(p);float h=0.;for(int y=-1;y<2;y++)for(int x=-1;x<2;x++){vec2 g=vec2(x,y),c=mod(i+g,P),a=R(c+k),b=R(c+k+41.);if(b.x>.62)continue;float r=.12+.34*b.y*b.y,t=length(g+.2+a*.6-f)/r;h+=(t<1.?(t*t-1.)*.55:0.)*r+exp(-(t-1.)*(t-1.)*16.)*.24*r*(1.-.4*a.y);}return h;}
    float H(vec2 p){vec2 w=p+(vec2(fb(p*6.+3.,6.),fb(p*6.+40.,6.))-.5)*.02;return pit(w*4.,4.,3.)*.55+pit(w*9.,9.,11.)*.3+pit(w*21.,21.,23.)*.14+fb(p*12.,12.)*.1+fb(p*48.,48.)*.045;}
    void main(){float e=1./1024.,h=H(u);gl_FragColor=vec4(h*1.6+.5,(H(u+vec2(e,0.))-h)/e*.07+.5,(H(u+vec2(0.,e))-h)/e*.07+.5,fb(u*5.+9.,5.));}` });
  const q = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), m), c = new THREE.Camera(); q.frustumCulled = false; r.setRenderTarget(t); r.render(q, c); r.setRenderTarget(null); m.dispose(); return t.texture;
}
function material(map, low, ice) {
  const m = new THREE.MeshStandardMaterial({ color: '#fff', roughness: .96, metalness: 0, envMapIntensity: .5 });
  m.onBeforeCompile = s => {
    s.uniforms.sh = { value: map }; s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 wp,wn;').replace('#include <begin_vertex>', '#include <begin_vertex>\nwp=(modelMatrix*vec4(position,1.)).xyz;wn=normalize(mat3(modelMatrix)*normal);');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>
      varying vec3 wp,wn;uniform sampler2D sh;float frost,glint;vec3 bump;
      void tap(vec2 p,float k,out vec4 t){t=texture2D(sh,p);t.yz=(t.yz-.5)*k;}`)
      .replace('#include <map_fragment>', `vec3 N0=normalize(wn),W=pow(abs(N0),vec3(4.));W/=W.x+W.y+W.z;vec4 A=vec4(0.),B=vec4(0.),q;bump=vec3(0.);float far=length(wp-cameraPosition);
      if(W.y>.03){tap(wp.xz/11.,1.,q);A+=q*W.y;bump+=vec3(q.y,0.,q.z)*W.y;${low ? '' : 'tap(vec2(wp.x*.8+wp.z*.6,wp.z*.8-wp.x*.6)/2.7,.55*smoothstep(26.,5.,far),q);B+=q*W.y;bump+=vec3(q.y*.8-q.z*.6,0.,q.y*.6+q.z*.8)*W.y;'}}
      if(W.x>.03){tap(wp.zy/vec2(7.,15.),1.1,q);A+=q*W.x;bump+=vec3(0.,q.z*.6,q.y)*W.x;}
      if(W.z>.03){tap(wp.xy/vec2(7.,15.),1.1,q);A+=q*W.z;bump+=vec3(q.y,q.z*.6,0.)*W.z;}
      vec4 C=texture2D(sh,wp.xz/83.+.31);float pat=C.a*.65+A.a*.35,rim=smoothstep(.5,.66,A.r),up=N0.y;
      frost=${ice ? 'smoothstep(.95,.35,up+ (A.a-.5)*.9+.12)*smoothstep(-.4,1.6,wp.y+A.a*1.6)' : 'max(smoothstep(.5,.7,pat+rim*.16+(A.r-.5)*.25),rim*.55*smoothstep(.4,.6,pat))+smoothstep(.9,.72,up)*.4'};frost=clamp(frost,0.,1.);
      vec3 dust=mix(vec3(.085,.066,.055),vec3(.21,.175,.15),smoothstep(.28,.75,A.a*.6+C.a*.5));dust*=.72+A.r*.56;dust=mix(dust,vec3(.26,.15,.095),smoothstep(.56,.74,C.a)*.35);
      vec3 snow=mix(vec3(.50,.53,.58),vec3(.86,.89,.93),A.a*.7+${low ? '.2' : 'B.r*.4'});${ice ? 'snow=mix(vec3(.15,.29,.38),vec3(.60,.76,.86),clamp(A.a*1.1-.12+rim*.5,0.,1.));' : ''}diffuseColor.rgb=mix(dust,snow,frost*.92);diffuseColor.rgb*=mix(1.,.55+A.r*.9,.6);
      glint=frost*step(.985,fract(sin(dot(floor(wp.xz*90.)+floor(wp.y*90.),vec2(12.9898,78.233)))*43758.5453))*smoothstep(14.,2.,far);`)
      .replace('#include <roughnessmap_fragment>', `float roughnessFactor=mix(.98,${ice ? '.3' : '.55'},frost);`)
      .replace('#include <normal_fragment_maps>', `bump-=dot(bump,N0)*N0;normal=normalize((viewMatrix*vec4(normalize(N0-bump*${ice ? '1.1' : '1.5'}),0.)).xyz);`)
      .replace('#include <opaque_fragment>', `outgoingLight+=glint*reflectedLight.directDiffuse*6.;${ice ? 'float edge=1.-abs(dot(normal,normalize(vViewPosition)));outgoingLight+=vec3(.03,.10,.15)*frost*(edge*edge*1.5+.25+smoothstep(0.,5.,wp.y)*.35);' : ''}\n#include <opaque_fragment>`);
  }; m.customProgramCacheKey = () => 'moon' + (ice ? 1 : 0) + (low ? 1 : 0); return m;
}
// Keep the vertices dense where people walk and wide where nobody comes
function land(cx, w, d, nx, nz, drop) {
  const g = new THREE.PlaneGeometry(w, d, nx, nz).rotateX(-Math.PI / 2), p = g.attributes.position; for (let i = 0; i < p.count; i++) { const x = p.getX(i) + cx, z = p.getZ(i); p.setXYZ(i, x, terrain(x, z) - (drop ? drop(x, z) : 0), z); } g.computeVertexNormals(); return g;
}
function shard(h, r, n) { // a leaning splinter of ice with flat broken faces
  const g = new THREE.CylinderGeometry(r * .1, r, h, n, 5), q = g.attributes.position, ph = rng() * 9, tw = (rng() - .5) * 1.2; for (let i = 0; i < q.count; i++) { const y = q.getY(i) / h + .5, a = Math.atan2(q.getZ(i), q.getX(i)), j = Math.hypot(q.getX(i), q.getZ(i)), k = j * (1 + .28 * Math.sin(Math.round(a * n / 6.283) * 2.4 + ph) + .2 * Math.sin(y * 7 + a * 2 + ph)) * (1 - y * .15), b = a + tw * y; q.setXYZ(i, Math.cos(b) * k + y * y * r * .5 * Math.sin(ph), q.getY(i), Math.sin(b) * k); } const f = g.toNonIndexed(); f.computeVertexNormals(); return f.translate(0, h / 2, 0);
}
function stone() { const g = new THREE.IcosahedronGeometry(1, 1), q = g.attributes.position, s = rng() * 20, v = V(); for (let i = 0; i < q.count; i++) { v.fromBufferAttribute(q, i); const k = .72 + fbm(v.x * 1.3 + s, v.y * 1.3 + v.z * 1.1 + s, 3) * .8; q.setXYZ(i, v.x * k, v.y * k * .72, v.z * k); } const f = g.index ? g.toNonIndexed() : g; f.computeVertexNormals(); return f; }
export function surface(V3, G) {
  const low = V3.low, map = sheet(V3.r, low ? 512 : 1024), soil = V3.M.soil = material(map, low, 0), ice = V3.M.spire = material(map, low, 1), add = (g, m, cast) => { const o = new THREE.Mesh(g, m); o.receiveShadow = true; o.castShadow = !!cast; G.add(o); return o; };
  const n = low ? 110 : 210; add(land(228, 96, 96, n, n), soil); add(land(228, 620, 620, low ? 90 : 150, low ? 90 : 150, (x, z) => Math.abs(x - 228) < 45 && Math.abs(z) < 45 ? 2.2 : 0), soil);
  const spot = (g, x, y, z, s = 1) => g.applyMatrix4(new THREE.Matrix4().makeRotationFromEuler(new THREE.Euler((rng() - .5) * .34, rng() * 6.28, (rng() - .5) * .34)).scale(V(s, s, s)).setPosition(x, y, z)), parts = [];
  for (const p of PROPS) if (p.k === 'ice') { const R = Math.max(p.w, p.d); for (let i = 0; i < 8; i++) { const a = i * 2.4 + rng(), k = i ? .35 + rng() * .5 : 0, x = p.x + Math.cos(a) * p.w * k, z = p.z + Math.sin(a) * p.d * k; parts.push(spot(shard(p.h * (i ? .25 + rng() * .5 : 1.25), R * (i ? .18 + rng() * .2 : .42), 7), x, terrain(x, z) - .25, z)); } }
  for (let i = 0; i < (low ? 16 : 34); i++) { const a = rng() * 6.28, d = 50 + rng() * 110, x = 228 + Math.cos(a) * d, z = Math.sin(a) * d, h = 4 + rng() ** 2 * 17; for (let j = 0; j < 4; j++) { const X = x + (rng() - .5) * h * .5, Z = z + (rng() - .5) * h * .5; parts.push(spot(shard(h * (j ? .3 + rng() * .4 : 1), h * (.13 + rng() * .1), 7), X, terrain(X, Z) - .8, Z)); } }
  const P = [], N = []; for (const g of parts) { P.push(...g.attributes.position.array); N.push(...g.attributes.normal.array); } const S = new THREE.BufferGeometry(); S.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); S.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); add(S, ice, 1);
  // stones: many small ones underfoot, a few big ones where nobody can walk
  const RP = [], RN = [], kinds = [0, 1, 2, 3].map(stone), m4 = new THREE.Matrix4(), v = V(), rock = (x, z, s) => { const g = kinds[rng() * 4 | 0]; m4.makeRotationFromEuler(new THREE.Euler(rng() * .6, rng() * 6.28, rng() * .6)).scale(V(s, s, s)).setPosition(x, terrain(x, z) + s * .12, z); const a = g.attributes.position, b = g.attributes.normal; for (let i = 0; i < a.count; i++) { v.fromBufferAttribute(a, i).applyMatrix4(m4); RP.push(v.x, v.y, v.z); v.fromBufferAttribute(b, i).transformDirection(m4); RN.push(v.x, v.y, v.z); } };
  for (let i = 0; i < (low ? 130 : 330); i++) rock(196 + rng() * 66, -36 + rng() * 72, .035 + rng() ** 4 * .24); for (const [x, z, r] of CRATERS) for (let i = 0; i < r * 6; i++) { const a = rng() * 6.28, d = r * (1 + rng() * .5); rock(x + Math.cos(a) * d, z + Math.sin(a) * d, .05 + rng() ** 2 * .2); } for (let i = 0; i < (low ? 40 : 90); i++) { const a = rng() * 6.28, d = 37 + rng() * 60; rock(228 + Math.cos(a) * d, Math.sin(a) * d, .4 + rng() ** 2 * 2.4); }
  const K = new THREE.BufferGeometry(); K.setAttribute('position', new THREE.Float32BufferAttribute(RP, 3)); K.setAttribute('normal', new THREE.Float32BufferAttribute(RN, 3)); add(K, soil, 1);
  // tracks that were there before anybody landed
  for (let i = 0; i < 17; i++) { const x = 231 + i * 1.05, z = 20.4 - i * 1.15 + Math.sin(i * .8) * .4, q = new THREE.Mesh(new THREE.PlaneGeometry(.5, .72).rotateX(-Math.PI / 2), V3.M.blob); q.position.set(x + (i % 2 ? .22 : -.22), terrain(x, z) + .03, z + (i % 2 ? .2 : -.2)); q.rotation.y = -.75; G.add(q); }
  // frost thrown up by the vent falls straight back, there is no air to carry it
  const c = low ? 160 : 420, sd = new Float32Array(c * 3); for (let i = 0; i < c * 3; i++) sd[i] = rng(); const fg = new THREE.BufferGeometry(); fg.setAttribute('position', new THREE.BufferAttribute(sd, 3)); const f = new THREE.Points(fg, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { t: { value: 0 }, px: V3.motes?.material.uniforms.px || { value: 2 } }, vertexShader: 'uniform float t,px;varying float a;void main(){float T=4.6,l=mod(t+position.x*T,T),b=.55+.45*sin(t*.5+1.);float v=3.1*(.55+.45*position.y)*(.7+.3*b),q=position.z*6.2832,o=.12+.34*position.y*position.y;vec3 p=vec3(cos(q)*o*l,max(0.,v*l-.68*l*l),sin(q)*o*l);a=smoothstep(0.,.3,l)*smoothstep(T,T-1.4,l)*(.35+.65*b);vec4 m=modelViewMatrix*vec4(p,1.);gl_PointSize=px*(3.+l*3.2)/max(.6,-m.z*.34);gl_Position=projectionMatrix*m;}', fragmentShader: 'varying float a;void main(){float d=length(gl_PointCoord-.5);gl_FragColor=vec4(vec3(.72,.76,.82),a*smoothstep(.5,.05,d)*.34);}' })); f.position.set(222, .7, -26); f.frustumCulled = false; G.add(f); V3.vent = f;
}
