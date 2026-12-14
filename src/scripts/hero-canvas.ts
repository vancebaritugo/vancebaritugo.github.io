/**
 * Animated hero backdrop — a domain-warped fbm noise field rendered as a
 * full-screen shader on a single triangle.
 *
 * Cheap by construction: one draw call, no geometry, no textures. It is also
 * entirely optional — every failure path (no WebGL, reduced motion, a shader
 * compile error) leaves the CSS gradient underneath visible, so the hero never
 * depends on this succeeding.
 */
import { Renderer, Program, Mesh, Triangle, Vec2, Vec3 } from 'ogl';

const vertex = /* glsl */ `
  attribute vec2 uv;
  attribute vec2 position;
  varying vec2 vUv;

  void main() {
    vUv = uv;
    gl_Position = vec4(position, 0.0, 1.0);
  }
`;

const fragment = /* glsl */ `
  precision highp float;

  uniform float uTime;
  uniform vec2 uResolution;
  uniform vec2 uMouse;
  uniform vec3 uColor1;
  uniform vec3 uColor2;
  uniform vec3 uColor3;
  uniform float uAlpha;
  varying vec2 vUv;

  vec2 hash(vec2 p) {
    p = vec2(dot(p, vec2(127.1, 311.7)), dot(p, vec2(269.5, 183.3)));
    return -1.0 + 2.0 * fract(sin(p) * 43758.5453123);
  }

  // Simplex-style gradient noise (Inigo Quilez).
  float noise(vec2 p) {
    const float K1 = 0.366025404;
    const float K2 = 0.211324865;
    vec2 i = floor(p + (p.x + p.y) * K1);
    vec2 a = p - i + (i.x + i.y) * K2;
    float m = step(a.y, a.x);
    vec2 o = vec2(m, 1.0 - m);
    vec2 b = a - o + K2;
    vec2 c = a - 1.0 + 2.0 * K2;
    vec3 h = max(0.5 - vec3(dot(a, a), dot(b, b), dot(c, c)), 0.0);
    vec3 n = h * h * h * h * vec3(dot(a, hash(i)), dot(b, hash(i + o)), dot(c, hash(i + 1.0)));
    return dot(n, vec3(70.0));
  }

  float fbm(vec2 p) {
    float value = 0.0;
    float amplitude = 0.5;
    for (int i = 0; i < 5; i++) {
      value += amplitude * noise(p);
      p *= 2.02;
      amplitude *= 0.5;
    }
    return value;
  }

  void main() {
    // Correct for aspect ratio so the field is not stretched on wide viewports.
    vec2 uv = vUv;
    vec2 p = (uv - 0.5) * vec2(uResolution.x / max(uResolution.y, 1.0), 1.0);

    float t = uTime * 0.045;

    // Pull the field gently toward the pointer.
    vec2 m = (uMouse - 0.5) * vec2(uResolution.x / max(uResolution.y, 1.0), 1.0);
    p += (m - p) * 0.06;

    // Two rounds of domain warping give the slow, liquid drift.
    vec2 q = vec2(fbm(p + vec2(0.0, t)), fbm(p + vec2(5.2, 1.3) - t));
    vec2 r = vec2(
      fbm(p + 3.0 * q + vec2(1.7, 9.2) + t * 0.6),
      fbm(p + 3.0 * q + vec2(8.3, 2.8) - t * 0.4)
    );
    float f = fbm(p + 2.4 * r);

    float band = smoothstep(-0.45, 0.75, f);
    vec3 color = mix(uColor1, uColor2, clamp(length(r) * 0.9, 0.0, 1.0));
    color = mix(uColor3, color, band);

    // Radial falloff keeps the effect a backdrop rather than a wall of colour.
    float vignette = smoothstep(1.25, 0.15, length((uv - 0.5) * vec2(1.35, 1.0)) * 1.6);

    gl_FragColor = vec4(color, band * vignette * uAlpha);
  }
`;

function readPalette(): { c1: Vec3; c2: Vec3; c3: Vec3; alpha: number } {
  const styles = getComputedStyle(document.documentElement);
  const triple = (name: string, fallback: [number, number, number]): Vec3 => {
    const parts = styles.getPropertyValue(name).trim().split(/\s+/).map(Number);
    return parts.length === 3 && parts.every((n) => Number.isFinite(n))
      ? new Vec3(parts[0], parts[1], parts[2])
      : new Vec3(...fallback);
  };
  const alpha = Number(styles.getPropertyValue('--webgl-alpha'));
  return {
    c1: triple('--webgl-c1', [0.49, 0.36, 0.98]),
    c2: triple('--webgl-c2', [0.24, 0.83, 0.86]),
    c3: triple('--webgl-c3', [0.06, 0.07, 0.1]),
    alpha: Number.isFinite(alpha) ? alpha : 0.85,
  };
}

/**
 * Probe for a usable WebGL context before handing the job to OGL.
 *
 * OGL does not throw when context creation fails — it logs its own
 * `console.error` and returns a renderer whose `gl` is undefined, which then
 * crashes on first use. Probing here keeps the failure silent and lets the CSS
 * gradient stand in, which is what should happen on a machine where WebGL is
 * blocklisted, disabled, or unavailable in a headless run.
 */
function hasWebGL(): boolean {
  try {
    const probe = document.createElement('canvas');
    return Boolean(
      probe.getContext('webgl2') ??
      probe.getContext('webgl') ??
      probe.getContext('experimental-webgl'),
    );
  } catch {
    return false;
  }
}

export function initHeroCanvas(): void {
  const host = document.querySelector<HTMLElement>('[data-hero-canvas]');
  if (!host) return;

  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)');
  if (reduced.matches) return;

  if (!hasWebGL()) return;

  let renderer: Renderer;
  try {
    renderer = new Renderer({
      alpha: true,
      antialias: false,
      // The field is deliberately soft and low-frequency, so rendering at
      // full 2x costs 4x the fragment work for no perceptible gain.
      dpr: Math.min(window.devicePixelRatio || 1, 1.5),
      powerPreference: 'low-power',
    });
  } catch {
    return;
  }

  const gl = renderer.gl;
  // Belt and braces: a context can still be lost between the probe and here.
  if (!gl) return;

  gl.clearColor(0, 0, 0, 0);
  gl.canvas.setAttribute('aria-hidden', 'true');
  (gl.canvas as HTMLCanvasElement).style.cssText =
    'position:absolute;inset:0;width:100%;height:100%;display:block;';
  host.appendChild(gl.canvas);

  const palette = readPalette();
  const program = new Program(gl, {
    vertex,
    fragment,
    transparent: true,
    uniforms: {
      uTime: { value: 0 },
      uResolution: { value: new Vec2(1, 1) },
      uMouse: { value: new Vec2(0.5, 0.5) },
      uColor1: { value: palette.c1 },
      uColor2: { value: palette.c2 },
      uColor3: { value: palette.c3 },
      uAlpha: { value: palette.alpha },
    },
  });

  const mesh = new Mesh(gl, { geometry: new Triangle(gl), program });

  const resize = () => {
    const { clientWidth, clientHeight } = host;
    if (!clientWidth || !clientHeight) return;
    renderer.setSize(clientWidth, clientHeight);
    program.uniforms.uResolution.value.set(clientWidth, clientHeight);
  };
  resize();

  const resizeObserver = new ResizeObserver(resize);
  resizeObserver.observe(host);

  // Pointer position is eased rather than applied directly, so the field
  // trails the cursor instead of snapping to it.
  const target = new Vec2(0.5, 0.5);
  const onPointerMove = (event: PointerEvent) => {
    const rect = host.getBoundingClientRect();
    target.set(
      (event.clientX - rect.left) / Math.max(rect.width, 1),
      1 - (event.clientY - rect.top) / Math.max(rect.height, 1),
    );
  };
  window.addEventListener('pointermove', onPointerMove, { passive: true });

  // Theme and accent changes are eased in the render loop rather than
  // snapped: an instant swap of the field's colours and opacity reads as the
  // lights flickering, and it would also happen out of step with the page's
  // own colour transition. The field keeps animating throughout.
  const PALETTE_FADE_MS = 420;
  const u = program.uniforms;
  let fadeFrom = {
    c1: u.uColor1.value.clone(),
    c2: u.uColor2.value.clone(),
    c3: u.uColor3.value.clone(),
    alpha: u.uAlpha.value as number,
  };
  let fadeTo = readPalette();
  let fadeStart = -Infinity;

  const blendPalette = (now: number) => {
    const k = Math.min(Math.max((now - fadeStart) / PALETTE_FADE_MS, 0), 1);
    const e = k < 0.5 ? 2 * k * k : 1 - (-2 * k + 2) ** 2 / 2; // ease-in-out
    const mixInto = (out: Vec3, a: Vec3, b: Vec3) =>
      out.set(a[0] + (b[0] - a[0]) * e, a[1] + (b[1] - a[1]) * e, a[2] + (b[2] - a[2]) * e);
    mixInto(u.uColor1.value, fadeFrom.c1, fadeTo.c1);
    mixInto(u.uColor2.value, fadeFrom.c2, fadeTo.c2);
    mixInto(u.uColor3.value, fadeFrom.c3, fadeTo.c3);
    u.uAlpha.value = fadeFrom.alpha + (fadeTo.alpha - fadeFrom.alpha) * e;
  };

  const repaint = () => {
    // Start from what is on screen now, so a second toggle mid-fade is smooth.
    fadeFrom = {
      c1: u.uColor1.value.clone(),
      c2: u.uColor2.value.clone(),
      c3: u.uColor3.value.clone(),
      alpha: u.uAlpha.value as number,
    };
    fadeTo = readPalette();
    fadeStart = performance.now();
    // Not drawing (off-screen or hidden tab): settle at once.
    if (!frame) blendPalette(Infinity);
  };
  document.addEventListener('themechange', repaint);
  // Fired by the cheat-code easter egg, which swaps the accent palette.
  document.addEventListener('accentchange', repaint);

  // Three independent reasons to stop drawing: scrolled out of view, tab
  // hidden, or the visitor switched on reduced motion mid-session.
  let onScreen = true;
  let frame = 0;
  let last = performance.now();
  let elapsed = 0;

  const loop = (now: number) => {
    frame = requestAnimationFrame(loop);
    const delta = Math.min((now - last) / 1000, 0.05);
    last = now;
    if (!onScreen || document.hidden) return;

    elapsed += delta;
    const mouse = program.uniforms.uMouse.value as Vec2;
    mouse.x += (target.x - mouse.x) * 0.045;
    mouse.y += (target.y - mouse.y) * 0.045;
    program.uniforms.uTime.value = elapsed;
    blendPalette(now);
    renderer.render({ scene: mesh });
  };

  const start = () => {
    if (frame) return;
    last = performance.now();
    frame = requestAnimationFrame(loop);
  };
  const stop = () => {
    cancelAnimationFrame(frame);
    frame = 0;
  };

  const visibility = new IntersectionObserver(
    ([entry]) => {
      onScreen = entry.isIntersecting;
      if (onScreen) start();
      else stop();
    },
    { threshold: 0 },
  );
  visibility.observe(host);

  reduced.addEventListener('change', (event) => {
    if (event.matches) {
      stop();
      gl.canvas.remove();
    } else {
      start();
    }
  });

  start();

  // Astro's view transitions swap the document without a reload, so tear the
  // GPU context down explicitly or it leaks across navigations.
  document.addEventListener(
    'astro:before-swap',
    () => {
      stop();
      resizeObserver.disconnect();
      visibility.disconnect();
      window.removeEventListener('pointermove', onPointerMove);
      gl.getExtension('WEBGL_lose_context')?.loseContext();
    },
    { once: true },
  );
}
