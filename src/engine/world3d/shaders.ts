import * as THREE from 'three'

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
}`

const RIBBON_VERT = /* glsl */ `
varying vec2 vUv;
#include <fog_pars_vertex>
void main(){
  vUv = uv;
  vec4 mvPosition = modelViewMatrix * vec4(position, 1.0);
  gl_Position = projectionMatrix * mvPosition;
  #include <fog_vertex>
}`

export function createWaterMaterial(opts: {
  speed: number
  alongScale: number
  foam: number
  streak: number
}): THREE.ShaderMaterial {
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
        uFoam: { value: new THREE.Color('#d9fbff') },
      },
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
    fog: true,
  })
}

export function createLavaMaterial(): THREE.ShaderMaterial {
  return new THREE.ShaderMaterial({
    uniforms: THREE.UniformsUtils.merge([
      THREE.UniformsLib.fog,
      { uTime: { value: 0 }, uHeat: { value: 1 } },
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
    fog: true,
  })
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
    blending: additive ? THREE.AdditiveBlending : THREE.NormalBlending,
  })
}
