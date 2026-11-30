/**
 * Procedural textures & materials for the 3D Svartalfheim world (no image assets).
 */
import * as THREE from 'three';
import { fbm, vnoise, rand } from './noise';

function makeCanvas(size: number): [HTMLCanvasElement, CanvasRenderingContext2D] {
  const c = document.createElement('canvas');
  c.width = size;
  c.height = size;
  return [c, c.getContext('2d')!];
}

/** Dressed dwarven ashlar masonry: staggered blocks, mortar joints, chisel bevels & grain. */
function* makeMasonryCanvas(): Generator<void, HTMLCanvasElement> {
  const S = 512;
  const [c, ctx] = makeCanvas(S);
  const img = ctx.createImageData(S, S);
  const rows = 8;
  const rowH = S / rows;
  const blockOf = new Int16Array(S * rows);
  const edgeDist = new Float32Array(S * rows);
  for (let r = 0; r < rows; r++) {
    const edges: number[] = [];
    let x = Math.floor(rand(r * 7.3) * 90);
    while (x < S + 200) { edges.push(x); x += 70 + Math.floor(rand(r * 13.1 + x) * 90); }
    for (let px = 0; px < S; px++) {
      let id = 0;
      let dist = 999;
      const p = px < edges[0] ? px + S : px;
      for (let i = 0; i < edges.length; i++) {
        const e = edges[i] % S;
        const dd = Math.min(Math.abs(px - e), S - Math.abs(px - e));
        if (dd < dist) dist = dd;
        if (edges[i] <= p) id = i;
      }
      blockOf[r * S + px] = id;
      edgeDist[r * S + px] = dist;
    }
  }
  for (let y = 0; y < S; y++) {
    if ((y & 15) === 15) yield;
    const r = Math.floor(y / rowH);
    const ly = y - r * rowH;
    const yd = Math.min(ly, rowH - ly);
    for (let x = 0; x < S; x++) {
      const id = blockOf[r * S + x];
      const xd = edgeDist[r * S + x];
      const d = Math.min(xd, yd);
      const tone = 0.72 + rand(r * 31.7 + id * 5.3) * 0.24;
      const grain = fbm(x / 34, y / 34, 4, 5, 512 / 34) * 0.09 + vnoise(x / 2.6, y / 2.6, 9) * 0.035;
      let v: number;
      if (d < 2.6) {
        v = 0.36 + grain * 0.5;
      } else {
        v = tone + grain;
        if (d < 7) {
          const bevel = (7 - d) / 7;
          const lit = yd === d ? (ly < rowH * 0.5 ? 0.07 : -0.11) : -0.05;
          v += lit * bevel;
        }
        if (vnoise(x / 9, y / 9, 17) > 0.72) v -= 0.08;
      }
      const i4 = (y * S + x) * 4;
      const g = Math.max(0, Math.min(255, v * 255));
      img.data[i4] = g;
      img.data[i4 + 1] = g * 0.985;
      img.data[i4 + 2] = g * 0.96;
      img.data[i4 + 3] = 255;
    }
  }
  ctx.putImageData(img, 0, 0);
  return c;
}

/** Natural cavern rock: layered fbm, mineral flecks & hairline cracks. */
function* makeRockCanvas(): Generator<void, HTMLCanvasElement> {
  // 256² tile (4× cheaper than 512²); UVs sample it at twice the rate so on-screen detail is unchanged
  const S = 256;
  const [c, ctx] = makeCanvas(S);
  const img = ctx.createImageData(S, S);
  for (let y = 0; y < S; y++) {
    if ((y & 31) === 31) yield;
    for (let x = 0; x < S; x++) {
      let v = 0.78 + fbm(x / 32, y / 32, 5, 101, 8) * 0.22 + fbm(x / 8, y / 8, 3, 103, 32) * 0.08;
      v += vnoise(x / 1.4, y / 1.4, 107) * 0.04;
      const fleck = vnoise(x / 1.6, y / 1.6, 109);
      if (fleck > 0.82) v += 0.12;
      const i4 = (y * S + x) * 4;
      const g = Math.max(0, Math.min(255, v * 235));
      img.data[i4] = g;
      img.data[i4 + 1] = g * 0.98;
      img.data[i4 + 2] = g * 0.95;
      img.data[i4 + 3] = 255;
    }
  }
  ctx.putImageData(img, 0, 0);
  ctx.strokeStyle = 'rgba(20, 16, 14, 0.55)';
  for (let k = 0; k < 26; k++) {
    let x = rand(k * 3.1) * S;
    let y = rand(k * 5.7) * S;
    let a = rand(k * 9.9) * Math.PI * 2;
    ctx.lineWidth = 0.5 + rand(k * 2.2) * 0.8;
    ctx.beginPath();
    ctx.moveTo(x, y);
    for (let s = 0; s < 14; s++) {
      a += (rand(k * 31 + s) - 0.5) * 1.1;
      x += Math.cos(a) * 4.5;
      y += Math.sin(a) * 4.5;
      ctx.lineTo(x, y);
    }
    ctx.stroke();
  }
  return c;
}

/** Overlapping slate / copper roof shingles. */
function makeShingleCanvas(): HTMLCanvasElement {
  const S = 256;
  const [c, ctx] = makeCanvas(S);
  const rowH = 22;
  ctx.fillStyle = '#4a4a4a';
  ctx.fillRect(0, 0, S, S);
  for (let r = 0; r * rowH < S + rowH; r++) {
    let x = -Math.floor(rand(r * 4.4) * 30);
    while (x < S) {
      const w = 22 + Math.floor(rand(r * 17 + x) * 18);
      const tone = 150 + Math.floor(rand(r * 7 + x * 3) * 70);
      const g = ctx.createLinearGradient(0, r * rowH, 0, r * rowH + rowH);
      g.addColorStop(0, `rgb(${tone * 0.7},${tone * 0.7},${tone * 0.7})`);
      g.addColorStop(0.75, `rgb(${tone},${tone},${tone})`);
      g.addColorStop(1, `rgb(${tone * 0.45},${tone * 0.45},${tone * 0.45})`);
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.roundRect(x + 1, r * rowH, w - 2, rowH + 4, [0, 0, 6, 6]);
      ctx.fill();
      x += w;
    }
  }
  return c;
}

/** Weathered timber planks with grain. */
function* makePlankCanvas(): Generator<void, HTMLCanvasElement> {
  const S = 256;
  const [c, ctx] = makeCanvas(S);
  const img = ctx.createImageData(S, S);
  const planks: number[] = [];
  for (let x = 0; x < S; x += 26 + Math.floor(rand(x) * 22)) planks.push(x);
  for (let y = 0; y < S; y++) {
    if ((y & 15) === 15) yield;
    for (let x = 0; x < S; x++) {
      let pi = 0;
      for (let i = 0; i < planks.length; i++) if (x >= planks[i]) pi = i;
      const gap = Math.min(Math.abs(x - planks[pi]), Math.abs(x - (planks[pi + 1] ?? S)));
      const grain = fbm(x / 3.5 + pi * 9, y / 60, 4, 201) * 0.22 + vnoise(x / 1.5, y / 9, 203) * 0.06;
      let v = 0.7 + rand(pi * 3.3) * 0.18 + grain;
      if (gap < 1.6) v = 0.25;
      const i4 = (y * S + x) * 4;
      const g = Math.max(0, Math.min(255, v * 255));
      img.data[i4] = g;
      img.data[i4 + 1] = g * 0.97;
      img.data[i4 + 2] = g * 0.93;
      img.data[i4 + 3] = 255;
    }
  }
  ctx.putImageData(img, 0, 0);
  return c;
}

function tex(canvas: HTMLCanvasElement, color: boolean): THREE.CanvasTexture {
  const t = new THREE.CanvasTexture(canvas);
  t.wrapS = THREE.RepeatWrapping;
  t.wrapT = THREE.RepeatWrapping;
  t.anisotropy = 8;
  t.colorSpace = color ? THREE.SRGBColorSpace : THREE.NoColorSpace;
  t.needsUpdate = true;
  return t;
}

export interface WorldTextures {
  masonry: THREE.Texture; masonryBump: THREE.Texture;
  rock: THREE.Texture; rockBump: THREE.Texture;
  shingle: THREE.Texture; shingleBump: THREE.Texture;
  plank: THREE.Texture; plankBump: THREE.Texture;
}

/** Generates all procedural textures, yielding between row bands so the page never stalls. */
export function* createTexturesSteps(): Generator<void, WorldTextures> {
  const m = yield* makeMasonryCanvas();
  const r = yield* makeRockCanvas();
  const s = makeShingleCanvas();
  yield;
  const p = yield* makePlankCanvas();
  return {
    masonry: tex(m, true), masonryBump: tex(m, false),
    rock: tex(r, true), rockBump: tex(r, false),
    shingle: tex(s, true), shingleBump: tex(s, false),
    plank: tex(p, true), plankBump: tex(p, false)
  };
}

const hdr = (r: number, g: number, b: number) => new THREE.Color().setRGB(r, g, b, THREE.LinearSRGBColorSpace);

export type MatKey =
  | 'stone' | 'stoneDark' | 'basalt' | 'slate' | 'copper' | 'shingle' | 'wood' | 'woodDark'
  | 'iron' | 'gold' | 'brick' | 'cloth' | 'rock' | 'window' | 'fire' | 'tunnel' | 'lamp'
  | 'crystalCyan' | 'crystalViolet' | 'crystalGold' | 'mushViolet' | 'mushCyan' | 'stem' | 'rune' | 'ember';

export function createMaterials(t: WorldTextures): Record<MatKey, THREE.Material> {
  const std = (o: THREE.MeshStandardMaterialParameters) => new THREE.MeshStandardMaterial(o);
  return {
    stone: std({ color: '#c8bcac', map: t.masonry, bumpMap: t.masonryBump, bumpScale: 2.2, roughness: 0.9 }),
    stoneDark: std({ color: '#7c7168', map: t.masonry, bumpMap: t.masonryBump, bumpScale: 2.2, roughness: 0.92 }),
    basalt: std({ color: '#55504c', map: t.rock, bumpMap: t.rockBump, bumpScale: 2.5, roughness: 0.85 }),
    slate: std({ color: '#55607a', map: t.shingle, bumpMap: t.shingleBump, bumpScale: 2.0, roughness: 0.62, metalness: 0.1 }),
    copper: std({ color: '#5fa892', map: t.shingle, bumpMap: t.shingleBump, bumpScale: 1.8, roughness: 0.5, metalness: 0.45 }),
    shingle: std({ color: '#8a5634', map: t.shingle, bumpMap: t.shingleBump, bumpScale: 2.0, roughness: 0.85 }),
    wood: std({ color: '#93633d', map: t.plank, bumpMap: t.plankBump, bumpScale: 1.5, roughness: 0.82 }),
    woodDark: std({ color: '#5c3b22', map: t.plank, bumpMap: t.plankBump, bumpScale: 1.5, roughness: 0.85 }),
    iron: std({ color: '#4a4b50', roughness: 0.38, metalness: 0.85 }),
    gold: std({ color: '#ffc861', roughness: 0.25, metalness: 1.0, emissive: '#4a2c00', emissiveIntensity: 0.6 }),
    brick: std({ color: '#a8553a', map: t.masonry, bumpMap: t.masonryBump, bumpScale: 2.2, roughness: 0.9 }),
    cloth: std({ color: '#c2a57a', roughness: 1.0, side: THREE.DoubleSide }),
    rock: std({ color: '#7f756b', map: t.rock, bumpMap: t.rockBump, bumpScale: 3.0, roughness: 0.95 }),
    window: new THREE.MeshBasicMaterial({ color: hdr(2.3, 1.15, 0.32) }),
    fire: new THREE.MeshBasicMaterial({ color: hdr(6.0, 2.1, 0.35) }),
    tunnel: new THREE.MeshBasicMaterial({ color: '#050302' }),
    lamp: new THREE.MeshBasicMaterial({ color: hdr(5.0, 3.0, 1.1) }),
    crystalCyan: std({ color: '#7fdcf0', emissive: '#1aa6d8', emissiveIntensity: 1.2, roughness: 0.15, metalness: 0.2 }),
    crystalViolet: std({ color: '#c9a2f5', emissive: '#8a3ee8', emissiveIntensity: 1.4, roughness: 0.15, metalness: 0.2 }),
    crystalGold: std({ color: '#ffd98a', emissive: '#e8960e', emissiveIntensity: 1.1, roughness: 0.2, metalness: 0.4 }),
    mushViolet: std({ color: '#b98ae6', emissive: '#7a2fe0', emissiveIntensity: 0.75, roughness: 0.55 }),
    mushCyan: std({ color: '#62b9cc', emissive: '#139fd0', emissiveIntensity: 0.75, roughness: 0.55 }),
    stem: std({ color: '#cbbfae', emissive: '#1e1830', emissiveIntensity: 0.3, roughness: 0.8 }),
    rune: new THREE.MeshBasicMaterial({ color: hdr(2.4, 0.95, 4.6) }),
    ember: new THREE.MeshBasicMaterial({ color: hdr(4.0, 1.2, 0.2) })
  };
}

const NOISE_GLSL = /* glsl */ `
vec3 mod289(vec3 x){return x-floor(x*(1.0/289.0))*289.0;}
vec2 mod289(vec2 x){return x-floor(x*(1.0/289.0))*289.0;}
vec3 permute(vec3 x){return mod289(((x*34.0)+1.0)*x);}
float snoise(vec2 v){
  const vec4 C=vec4(0.211324865405187,0.366025403784439,-0.577350269189626,0.024390243902439);
  vec2 i=floor(v+dot(v,C.yy)); vec2 x0=v-i+dot(i,C.xx);
  vec2 i1=(x0.x>x0.y)?vec2(1.0,0.0):vec2(0.0,1.0);
  vec4 x12=x0.xyxy+C.xxzz; x12.xy-=i1; i=mod289(i);
  vec3 p=permute(permute(i.y+vec3(0.0,i1.y,1.0))+i.x+vec3(0.0,i1.x,1.0));
  vec3 m=max(0.5-vec3(dot(x0,x0),dot(x12.xy,x12.xy),dot(x12.zw,x12.zw)),0.0); m=m*m; m=m*m;
  vec3 x=2.0*fract(p*C.www)-1.0; vec3 h=abs(x)-0.5; vec3 ox=floor(x+0.5); vec3 a0=x-ox;
  m*=1.79284291400159-0.85373472095314*(a0*a0+h*h);
  vec3 g; g.x=a0.x*x0.x+h.x*x0.y; g.yz=a0.yz*x12.xz+h.yz*x12.yw;
  return 130.0*dot(m,g);
}`;

const RIBBON_VERT = /* glsl */ `
varying vec2 vUv;
#include <fog_pars_vertex>
void main(){
  vUv = uv;
  vec4 mvPosition = modelViewMatrix * vec4(position, 1.0);
  gl_Position = projectionMatrix * mvPosition;
  #include <fog_vertex>
}`;

export function createWaterMaterial(opts: { speed: number; alongScale: number; foam: number; streak: number }): THREE.ShaderMaterial {
  return new THREE.ShaderMaterial({
    uniforms: THREE.UniformsUtils.merge([
      THREE.UniformsLib.fog,
      {
        uTime: { value: 0 },
        uSpeed: { value: opts.speed },
        uAlong: { value: opts.alongScale },
        uFoamAmt: { value: opts.foam },
        uStreak: { value: opts.streak },
        uGlow: { value: 1 },
        uFadeIn: { value: 0 },
        uDeep: { value: new THREE.Color('#06303d') },
        uShallow: { value: new THREE.Color('#1fb9c9') },
        uFoam: { value: new THREE.Color('#d9fbff') }
      }
    ]),
    vertexShader: RIBBON_VERT,
    fragmentShader: /* glsl */ `
      uniform float uTime, uSpeed, uAlong, uFoamAmt, uStreak, uGlow, uFadeIn;
      uniform vec3 uDeep, uShallow, uFoam;
      varying vec2 vUv;
      #include <fog_pars_fragment>
      ${NOISE_GLSL}
      void main(){
        float across = vUv.x;
        float along = vUv.y * uAlong;
        float edge = 1.0 - abs(across * 2.0 - 1.0);
        float t = uTime * uSpeed;
        float n1 = snoise(vec2(across * 2.4, along * 0.32 - t * 0.5));
        float n2 = snoise(vec2(across * 4.0 + 3.1, along * 0.45 - t * 0.9));
        float s1 = snoise(vec2(across * 6.0, along * 0.12 - t * 0.6));
        float streak = smoothstep(0.55, 0.98, s1 * 0.7 + n2 * 0.3);
        float depth = smoothstep(0.0, 0.9, edge);
        vec3 col = mix(uShallow, uDeep, clamp(depth * 0.85 + n1 * 0.14, 0.0, 1.0));
        float foam = (1.0 - smoothstep(0.0, 0.14 + n2 * 0.05, edge)) * uFoamAmt;
        float sparkle = pow(max(0.0, snoise(vec2(across * 18.0, along * 1.1 - t * 1.4))), 12.0) * 2.0;
        col += uFoam * (streak * uStreak * 0.22 + foam * 0.4 + sparkle);
        col *= uGlow;
        float a = smoothstep(0.0, 0.2, edge) * 0.92;
        if (uFadeIn > 0.0) a *= smoothstep(0.0, uFadeIn, vUv.y);
        gl_FragColor = vec4(col, a);
        #include <fog_fragment>
      }`,
    transparent: true,
    depthWrite: false,
    fog: true
  });
}

export function createLavaMaterial(): THREE.ShaderMaterial {
  return new THREE.ShaderMaterial({
    uniforms: THREE.UniformsUtils.merge([
      THREE.UniformsLib.fog,
      { uTime: { value: 0 }, uHeat: { value: 1 } }
    ]),
    vertexShader: RIBBON_VERT,
    fragmentShader: /* glsl */ `
      uniform float uTime, uHeat;
      varying vec2 vUv;
      #include <fog_pars_fragment>
      ${NOISE_GLSL}
      void main(){
        float across = vUv.x;
        float along = vUv.y;
        float edge = 1.0 - abs(across * 2.0 - 1.0);
        float t = uTime;
        float n = snoise(vec2(across * 3.0, along * 0.7 - t * 0.22));
        float crust = smoothstep(0.15, 0.7, snoise(vec2(across * 7.0 + 2.0, along * 1.6 - t * 0.1)));
        vec3 hot = vec3(3.4, 1.15, 0.18);
        vec3 warm = vec3(1.25, 0.26, 0.04);
        vec3 col = mix(hot, warm, smoothstep(-0.4, 0.8, n));
        col = mix(col, vec3(0.06, 0.025, 0.02), crust * (0.85 - edge * 0.35));
        col *= uHeat * (0.85 + 0.15 * sin(t * 2.3 + along));
        float a = smoothstep(0.0, 0.25, edge);
        gl_FragColor = vec4(col, a);
        #include <fog_fragment>
      }`,
    transparent: true,
    depthWrite: false,
    fog: true
  });
}

export function createParticleMaterial(additive: boolean): THREE.ShaderMaterial {
  return new THREE.ShaderMaterial({
    uniforms: { uScale: { value: 16 }, uTime: { value: 0 }, uAlphaMul: { value: 1 } },
    vertexShader: /* glsl */ `
      attribute float aSize;
      attribute float aAlpha;
      attribute float aPhase;
      attribute vec3 aColor;
      uniform float uScale;
      uniform float uTime;
      uniform float uAlphaMul;
      varying float vAlpha;
      varying vec3 vColor;
      void main(){
        vec4 mv = modelViewMatrix * vec4(position, 1.0);
        gl_Position = projectionMatrix * mv;
        float flick = aPhase > 0.0 ? (0.78 + 0.14 * sin(uTime * 8.3 + aPhase * 6.28) + 0.08 * sin(uTime * 15.1 + aPhase * 17.0)) : 1.0;
        gl_PointSize = aSize * uScale * mix(1.0, flick, 0.5);
        vAlpha = aAlpha * flick * uAlphaMul;
        vColor = aColor;
      }`,
    fragmentShader: /* glsl */ `
      varying float vAlpha;
      varying vec3 vColor;
      void main(){
        vec2 c = gl_PointCoord - 0.5;
        float d = length(c) * 2.0;
        if (d > 1.0) discard;
        float a = 1.0 - d;
        a = ${additive ? 'a * a * (0.6 + 0.4 * a)' : 'smoothstep(0.0, 1.0, a) * 0.85'};
        gl_FragColor = vec4(vColor, a * vAlpha);
      }`,
    transparent: true,
    depthWrite: false,
    blending: additive ? THREE.AdditiveBlending : THREE.NormalBlending
  });
}
