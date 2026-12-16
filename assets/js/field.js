/* TouchDesigner page — an instanced particle field (think Point SOP → noise → instancing, in the browser).
   Points morph between three shapes, swirl through a noise field, and scatter away from the cursor. */
import * as THREE from 'three';

const box = document.getElementById('field'), canvas = document.getElementById('fieldc');
if (box && canvas) {
  const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const small = matchMedia('(max-width: 760px)').matches;
  const N = small ? 45000 : 110000;

  const renderer = new THREE.WebGLRenderer({ canvas, antialias: false, alpha: false });
  const dpr = Math.min(devicePixelRatio || 1, 1.75);
  renderer.setPixelRatio(dpr);
  renderer.setClearColor(0x000000, 1);

  const scene = new THREE.Scene();
  const cam = new THREE.PerspectiveCamera(38, 1, .1, 50); cam.position.z = 4.4;

  const geo = new THREE.BufferGeometry();
  const rnd = new Float32Array(N * 3);
  for (let i = 0; i < rnd.length; i++) rnd[i] = Math.random();
  geo.setAttribute('position', new THREE.BufferAttribute(new Float32Array(N * 3), 3)); // unused, shapes come from aR
  geo.setAttribute('aR', new THREE.BufferAttribute(rnd, 3));

  const mat = new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
    uniforms: { t: { value: 0 }, a: { value: 0 }, b: { value: 0 }, mixv: { value: 1 }, mouse: { value: new THREE.Vector2(9, 9) }, push: { value: 0 }, size: { value: 2.8 * dpr }, aspect: { value: 1 } },
    vertexShader: /* glsl */`
      attribute vec3 aR;
      uniform float t, a, b, mixv, push, size, aspect; uniform vec2 mouse;
      varying float vTone; varying float vBlue;
      const float TAU = 6.2831853;
      vec3 shape(float m){
        if (m < .5) {                                   // sphere shell
          float th = aR.x*TAU, ph = acos(2.*aR.y - 1.), r = 1. + (aR.z - .5)*.12;
          return r*vec3(sin(ph)*cos(th), cos(ph), sin(ph)*sin(th));
        } else if (m < 1.5) {                           // torus ring
          float u = aR.x*TAU, v = aR.y*TAU, rr = .28*sqrt(aR.z), R = 1.15;
          return vec3((R + rr*cos(v))*cos(u), rr*sin(v)*.7, (R + rr*cos(v))*sin(u));
        }
        float x = (aR.x - .5)*3.4, z = (aR.y - .5)*2.2;  // wave sheet
        return vec3(x, sin(x*2.6 + t*.9)*.18 + cos(z*3.4 - t*1.2)*.14 + (aR.z - .5)*.03, z);
      }
      void main(){
        float e = mixv*mixv*(3. - 2.*mixv);
        vec3 p = mix(shape(a), shape(b), e);
        // swirl through a cheap trigonometric noise field
        vec3 q = p*1.7 + vec3(0., t*.15, 0.);
        p += .07*vec3(sin(q.y*2.1 + t*.6)*cos(q.z*1.7), sin(q.z*2.3 - t*.5)*cos(q.x*1.9), sin(q.x*2.0 + t*.4)*cos(q.y*2.2));
        vec4 mv = modelViewMatrix*vec4(p, 1.);
        gl_Position = projectionMatrix*mv;
        // scatter away from the cursor, in screen space
        vec2 ndc = gl_Position.xy/gl_Position.w;
        vec2 d = (ndc - mouse)*vec2(aspect, 1.);
        float f = exp(-dot(d, d)*14.)*push;
        gl_Position.xy += normalize(d + 1e-5)*f*.16*gl_Position.w;
        gl_PointSize = size*(.55 + aR.z*.9)/gl_Position.w*2.2;
        vTone = .35 + .65*(1. - smoothstep(3., 6., -mv.z)) + f*.3;
        vBlue = step(.86, fract(aR.x*7.31 + aR.y*3.7));
      }`,
    fragmentShader: /* glsl */`
      varying float vTone; varying float vBlue;
      void main(){
        vec2 c = gl_PointCoord - .5; float r = dot(c, c);
        if (r > .25) discard;
        float a = (1. - r*4.)*.75*vTone;
        vec3 col = mix(vec3(.92, .93, .95), vec3(.28, .42, 1.), vBlue*.85);
        gl_FragColor = vec4(col*a, a);
      }`
  });
  const pts = new THREE.Points(geo, mat);
  pts.frustumCulled = false;
  const rig = new THREE.Group(); rig.add(pts); scene.add(rig);

  // size
  const fit = () => { const w = box.clientWidth, h = box.clientHeight; renderer.setSize(w, h, false); cam.aspect = w / h; cam.position.z = w / h < 1 ? 6 : 4.4; cam.updateProjectionMatrix(); mat.uniforms.aspect.value = w / h; };
  const ro = new ResizeObserver(fit); ro.observe(box); fit();

  // interaction: drag to orbit, hover to disturb
  let rx = .35, ry = 0, vx = 0, vy = .0015, drag = null, hover = false;
  const mouseT = new THREE.Vector2(9, 9);
  box.addEventListener('pointerdown', e => { if (e.target.closest('button')) return; drag = { x: e.clientX, y: e.clientY }; box.setPointerCapture(e.pointerId); });
  box.addEventListener('pointerup', () => { drag = null; });
  box.addEventListener('pointerleave', () => { hover = false; mouseT.set(9, 9); });
  box.addEventListener('pointermove', e => {
    const r = box.getBoundingClientRect(); hover = true;
    mouseT.set(((e.clientX - r.left) / r.width) * 2 - 1, -(((e.clientY - r.top) / r.height) * 2 - 1));
    if (drag) { vy = (e.clientX - drag.x) * .0009; vx = (e.clientY - drag.y) * .0009; drag = { x: e.clientX, y: e.clientY }; }
  });

  // shape buttons
  const modes = document.getElementById('modes');
  let cur = 0;
  modes?.addEventListener('click', e => {
    const btn = e.target.closest('[data-m]'); if (!btn) return;
    const m = +btn.dataset.m; if (m === cur) return;
    modes.querySelectorAll('button').forEach(x => x.setAttribute('aria-pressed', x === btn));
    mat.uniforms.a.value = cur; mat.uniforms.b.value = m; mat.uniforms.mixv.value = 0; cur = m;
    if (still) { mat.uniforms.mixv.value = 1; draw(performance.now()); }
  });

  // render only while visible
  let visible = true;
  const io = new IntersectionObserver(([en]) => { visible = en.isIntersecting; }, { threshold: 0 }); io.observe(box);

  const t0 = performance.now();
  function draw(now) {
    const t = (now - t0) / 1000, U = mat.uniforms;
    U.t.value = t;
    if (U.mixv.value < 1) U.mixv.value = Math.min(1, U.mixv.value + 1 / 80);
    U.mouse.value.lerp(mouseT, .2);
    U.push.value += ((hover ? 1 : 0) - U.push.value) * .08;
    if (!drag) { vx *= .94; vy = vy * .96 + .0015 * .04; }
    rx = Math.max(-1.2, Math.min(1.2, rx + vx)); ry += vy;
    rig.rotation.set(rx, ry, 0);
    renderer.render(scene, cam);
  }
  if (still) draw(t0 + 4000);
  else { const loop = now => { if (visible && !document.hidden) draw(now); requestAnimationFrame(loop); }; requestAnimationFrame(loop); }
}
