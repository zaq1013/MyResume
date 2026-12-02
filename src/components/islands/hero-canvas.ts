import { Mesh, Program, Renderer, Triangle } from 'ogl';

const vertex = /* glsl */ `
attribute vec2 uv;
attribute vec2 position;
varying vec2 vUv;
void main() { vUv = uv; gl_Position = vec4(position, 0.0, 1.0); }
`;

/**
 * Procedural routed block. Two metal layers: horizontal tracks and vertical
 * tracks on one pitch, each cut into hashed segments, with vias where both
 * layers are present. Signals travel along tracks; metal lights up near the
 * cursor; routing keeps out of the text block on the left.
 */
const fragment = /* glsl */ `
precision highp float;
varying vec2 vUv;
uniform vec2 uRes;
uniform vec2 uMouse;
uniform float uTime;
uniform float uScroll;
uniform vec3 uGold;
uniform vec3 uCopper;
uniform vec3 uSignal;

float hash(vec2 p) {
  p = fract(p * vec2(123.34, 456.21));
  p += dot(p, p + 45.32);
  return fract(p.x * p.y);
}

// Is the wire present at position a along track id? Segments have hashed lengths.
float wire(float a, float id, float seed) {
  float len = 5.0 + floor(hash(vec2(id, seed)) * 9.0);
  float off = hash(vec2(id, seed + 3.0)) * len;
  float seg = floor((a + off) / len);
  return step(0.42, hash(vec2(seg, id + seed * 7.0)));
}

float pulse(float a, float id, float seed) {
  float speed = 3.0 + hash(vec2(id, seed + 9.0)) * 7.0;
  float period = 46.0 + hash(vec2(id, seed + 5.0)) * 50.0;
  float dir = hash(vec2(id, seed + 1.0)) < 0.5 ? -1.0 : 1.0;
  float d = mod(dir * a - uTime * speed + hash(vec2(id, seed + 2.0)) * period, period);
  return exp(-d * 0.55) * step(0.55, hash(vec2(id, seed + 8.0)));
}

void main() {
  float pitch = 22.0;
  vec2 px = vUv * uRes;
  px.y += uScroll * 0.25;
  vec2 g = px / pitch;
  vec2 cell = floor(g);
  vec2 f = fract(g) - 0.5;
  float aa = 1.2 / pitch;

  float hOn = wire(cell.x, cell.y, 1.0);
  float vOn = wire(cell.y, cell.x, 2.0) * step(0.5, hash(vec2(cell.x, 77.0)));
  float h = hOn * (1.0 - smoothstep(0.075, 0.075 + aa, abs(f.y)));
  float v = vOn * (1.0 - smoothstep(0.055, 0.055 + aa, abs(f.x)));

  float viaOn = hOn * vOn * step(0.72, hash(cell + 11.0));
  float box = max(abs(f.x), abs(f.y));
  float via = viaOn * (1.0 - smoothstep(0.2, 0.2 + aa, box));

  float m = distance(vUv * uRes, uMouse);
  float near = exp(-m * m / (2.0 * 130.0 * 130.0));
  float keep = smoothstep(0.66, 0.86, vUv.x);
  // The cursor can still light metal inside the keep-out, faintly.
  float vis = max(keep, near * 0.35);

  float ph = pulse(g.x, cell.y, 1.0) * h;
  float pv = pulse(g.y, cell.x, 2.0) * v;

  vec3 col = mix(uCopper, uGold, clamp(near * 1.4 + via, 0.0, 1.0));
  float a = max(h * 0.34, max(v * 0.22, via * 0.75));
  a *= 1.0 + near * 1.9;
  float sig = clamp(ph + pv, 0.0, 1.0);
  col = mix(col, uSignal, sig);
  a = clamp(max(a, sig * 0.95) * vis, 0.0, 1.0);
  gl_FragColor = vec4(col * a, a);
}
`;

function cssColor(name: string): [number, number, number] {
  const hex = getComputedStyle(document.documentElement).getPropertyValue(name).trim().slice(1);
  const n = parseInt(hex, 16);
  return [((n >> 16) & 255) / 255, ((n >> 8) & 255) / 255, (n & 255) / 255];
}

export function mountHero(host: HTMLElement, fallback: Element | null): void {
  const renderer = new Renderer({
    alpha: true,
    premultipliedAlpha: true,
    dpr: Math.min(devicePixelRatio, 1.5),
  });
  const gl = renderer.gl;
  gl.clearColor(0, 0, 0, 0);
  const canvas = gl.canvas as HTMLCanvasElement;
  canvas.setAttribute('aria-hidden', 'true');
  host.append(canvas);

  const uniforms = {
    uRes: { value: [1, 1] },
    uMouse: { value: [-9999, -9999] },
    uTime: { value: 0 },
    uScroll: { value: 0 },
    uGold: { value: cssColor('--c-gold') },
    uCopper: { value: cssColor('--c-copper') },
    uSignal: { value: cssColor('--c-signal') },
  };
  const program = new Program(gl, { vertex, fragment, uniforms, transparent: true, depthTest: false });
  const mesh = new Mesh(gl, { geometry: new Triangle(gl), program });

  const resize = () => {
    renderer.setSize(host.clientWidth, host.clientHeight);
    uniforms.uRes.value = [host.clientWidth, host.clientHeight];
  };
  new ResizeObserver(resize).observe(host);
  resize();

  const target = [-9999, -9999];
  addEventListener(
    'pointermove',
    (e) => {
      const r = host.getBoundingClientRect();
      target[0] = e.clientX - r.left;
      target[1] = r.height - (e.clientY - r.top);
    },
    { passive: true },
  );

  new MutationObserver(() => {
    uniforms.uGold.value = cssColor('--c-gold');
    uniforms.uCopper.value = cssColor('--c-copper');
    uniforms.uSignal.value = cssColor('--c-signal');
  }).observe(document.documentElement, { attributeFilter: ['data-theme'] });

  let raf = 0;
  const frame = (t: number) => {
    raf = requestAnimationFrame(frame);
    const m = uniforms.uMouse.value as number[];
    // Jump on first move, then ease.
    const k = m[0]! < -5000 ? 1 : 0.12;
    uniforms.uMouse.value = [m[0]! + (target[0]! - m[0]!) * k, m[1]! + (target[1]! - m[1]!) * k];
    uniforms.uTime.value = t / 1000;
    uniforms.uScroll.value = scrollY;
    renderer.render({ scene: mesh });
  };
  // Render only while the hero is on screen.
  new IntersectionObserver(([e]) => {
    cancelAnimationFrame(raf);
    if (e?.isIntersecting) raf = requestAnimationFrame(frame);
  }).observe(host);

  canvas.addEventListener('webglcontextlost', () => {
    cancelAnimationFrame(raf);
    canvas.remove();
    fallback?.classList.remove('is-replaced');
  });
  fallback?.classList.add('is-replaced');
}
