/* Home hero and the inner pages' left strip — a TouchDesigner-style feedback loop in WebGL.
   Each frame re-reads the last frame, advects it along a noise flow field, fades it a little,
   and injects new light: drifting streaks + whatever the cursor draws. Black and white, with film grain. */
import * as THREE from 'three';

const canvas = document.getElementById('hero') || document.getElementById('side');
const strip = canvas?.id === 'side';
const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
if (!canvas || (strip && getComputedStyle(canvas).display === 'none')) await new Promise(() => {});   // phones: no strip — stop here quietly

// Without WebGL this throws and the canvas keeps its still image from site.css
const renderer = new THREE.WebGLRenderer({ canvas, antialias: false, powerPreference: 'high-performance' });
const dpr = Math.min(devicePixelRatio || 1, 1.5);
renderer.setPixelRatio(dpr);

const NOISE = /* glsl */`
  float hash(vec2 p){ p = fract(p*vec2(123.34, 456.21)); p += dot(p, p+45.32); return fract(p.x*p.y); }
  float noise(vec2 p){ vec2 i=floor(p), f=fract(p); vec2 u=f*f*(3.-2.*f);
    return mix(mix(hash(i),hash(i+vec2(1,0)),u.x), mix(hash(i+vec2(0,1)),hash(i+vec2(1,1)),u.x), u.y); }
  float fbm(vec2 p){ float v=0., a=.5; for(int i=0;i<5;i++){ v+=a*noise(p); p=p*2.03+17.1; a*=.5; } return v; }`;

const VERT = `varying vec2 vUv; void main(){ vUv=uv; gl_Position=vec4(position.xy,0.,1.); }`;

const simMat = new THREE.ShaderMaterial({
  uniforms: { prev: { value: null }, t: { value: 0 }, aspect: { value: 1 }, mouse: { value: new THREE.Vector2(.5, .5) }, power: { value: 0 } },
  vertexShader: VERT,
  fragmentShader: /* glsl */`
    precision highp float; varying vec2 vUv;
    uniform sampler2D prev; uniform float t, aspect, power; uniform vec2 mouse;
    ${NOISE}
    void main(){
      vec2 uv = vUv;
      float n = fbm(uv*2.6 + vec2(0., t*.04));
      vec2 flow = vec2(cos(n*6.2831), sin(n*6.2831))*.0014 + vec2(.0011, -.0007);
      vec3 last = texture2D(prev, uv - flow).rgb;

      // diagonal streaks: noise stretched along a rotated axis, drifting
      mat2 R = mat2(.89, -.45, .45, .89);
      vec2 q = R*(uv*vec2(aspect,1.));
      float s = smoothstep(.64, .92, fbm(q*vec2(2.2, 16.) + vec2(t*.22, 0.)));
      float cloud = smoothstep(.56, .86, fbm(uv*vec2(aspect,1.)*1.8 - vec2(t*.025, t*.01)));

      // cursor brush
      vec2 d = (uv - mouse)*vec2(aspect, 1.);
      float m = exp(-dot(d,d)/.0016) * power;

      vec3 c = last*.968 + vec3(s*.055 + cloud*.022 + m*.55);
      gl_FragColor = vec4(min(c, vec3(1.6)), 1.);
    }`
});

const viewMat = new THREE.ShaderMaterial({
  uniforms: { sim: { value: null }, t: { value: 0 }, res: { value: new THREE.Vector2(1, 1) } },
  vertexShader: VERT,
  fragmentShader: /* glsl */`
    precision highp float; varying vec2 vUv;
    uniform sampler2D sim; uniform float t; uniform vec2 res;
    float h(vec2 p){ return fract(sin(dot(p, vec2(12.9898,78.233)))*43758.5453); }
    void main(){
      float v = texture2D(sim, vUv).r;
      v = 1. - exp(-v*1.6);                       // soft tonemap
      v = pow(v, 1.15);
      float g = h(floor(vUv*res) + fract(t*7.)*91.);
      v += (g - .5)*.16;                          // film grain
      vec2 c = vUv - .5; v *= 1. - dot(c,c)*.9;   // vignette
      gl_FragColor = vec4(vec3(clamp(v, 0., 1.)), 1.);
    }`
});

const scene = new THREE.Scene(), cam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
const quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), simMat);
scene.add(quad);

let A, B;
const makeRT = (w, h) => new THREE.WebGLRenderTarget(w, h, { type: THREE.HalfFloatType, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter, depthBuffer: false });
function resize() {
  const r = canvas.getBoundingClientRect(), w = Math.max(2, r.width), h = Math.max(2, r.height);
  renderer.setSize(w, h, false);
  const sw = Math.max(2, Math.round(w * dpr * .5)), sh = Math.max(2, Math.round(h * dpr * .5));
  A?.dispose(); B?.dispose(); A = makeRT(sw, sh); B = makeRT(sw, sh);
  simMat.uniforms.aspect.value = w / h;
  viewMat.uniforms.res.value.set(w * dpr, h * dpr);
}
resize();
// Rebuild once the window settles; a phone's address bar sliding away is not worth restarting for.
let seen = [innerWidth, innerHeight], settle = 0;
addEventListener('resize', () => {
  clearTimeout(settle);
  settle = setTimeout(() => {
    if (innerWidth === seen[0] && Math.abs(innerHeight - seen[1]) < 120) return;
    seen = [innerWidth, innerHeight]; resize(); if (!still) warm();
  }, 150);
});

// pointer: brush strength follows speed; an idle "ghost" keeps the image alive
const target = new THREE.Vector2(.5, .5), last = new THREE.Vector2(.5, .5);
let speed = 0, idle = 0;
addEventListener('pointermove', e => {
  const r = canvas.getBoundingClientRect();
  if (e.clientX < r.left || e.clientX > r.right) return;           // strip: only react when the cursor is over it
  target.set((e.clientX - r.left) / r.width, 1 - (e.clientY - r.top) / r.height); idle = 0;
}, { passive: true });
let kick = 0;                                                      // scrolling the page stirs the strip
addEventListener('scroll', () => { kick = Math.min(1, kick + .08); }, { passive: true });

// The loop builds up from black, so run it ahead before the first picture is shown.
const WARM = 90;
function warm() {
  quad.material = simMat; simMat.uniforms.power.value = 0;
  for (let i = 0; i < WARM; i++) {
    simMat.uniforms.t.value = i / 60; simMat.uniforms.prev.value = A.texture;
    renderer.setRenderTarget(B); renderer.render(scene, cam); [A, B] = [B, A];
  }
  renderer.setRenderTarget(null);
}
if (!still) warm();
canvas.addEventListener('webglcontextrestored', () => { resize(); warm(); });

const t0 = performance.now() - WARM * 1000 / 60;
function frame(now) {
  const t = (now - t0) / 1000;
  idle += 1 / 60;
  if (idle > 2.5) target.set(.5 + Math.sin(t * .31) * .28, .5 + Math.sin(t * .47 + 1) * .22);
  const m = simMat.uniforms.mouse.value;
  m.lerp(target, .25);
  speed = speed * .85 + m.distanceTo(last) * 60 * .15; last.copy(m);
  kick *= .94;
  simMat.uniforms.power.value = Math.min(speed * (idle > 2.5 ? .25 + kick * 2 : 1), 1.2);
  simMat.uniforms.t.value = t;

  quad.material = simMat; simMat.uniforms.prev.value = A.texture;
  renderer.setRenderTarget(B); renderer.render(scene, cam);
  [A, B] = [B, A];
  quad.material = viewMat; viewMat.uniforms.sim.value = A.texture; viewMat.uniforms.t.value = t;
  renderer.setRenderTarget(null); renderer.render(scene, cam);
}

if (still) { for (let i = 0; i < 240; i++) frame(t0 + i * 16); }
else {
  // Bio: site.js sets data-strip-pause while the 3D camera is in use, so the two WebGL scenes never compete
  const loop = now => { if (!document.hidden && document.body.dataset.stripPause !== '1') frame(now); requestAnimationFrame(loop); };
  requestAnimationFrame(loop);
}
