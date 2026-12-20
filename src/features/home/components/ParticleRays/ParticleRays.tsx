"use client";

// Adapted from React Bits "Particle Rays" (MIT) — https://reactbits.dev/backgrounds/particle-rays
// Inspired by the Raycast Agents hero — https://www.raycast.com/agents
// Homepage adaptation: dual horizon emitters, dark center, fine ray dust,
// constrained-device particle caps and hero-surface-only pointer interaction.
import { useEffect, useRef, useState, type CSSProperties } from "react";

export interface ParticleRaysProps {
  color: string;
  particleColor: string;
  intensity?: number;
  spread?: number;
  length?: number;
  originX?: number;
  emitterOffset?: number;
  horizon?: number;
  angle?: number;
  rayCount?: number;
  particleCount?: number;
  particleSize?: number;
  speed?: number;
  sparkle?: number;
  hoverRadius?: number;
  rippleStrength?: number;
  rippleSpeed?: number;
  intro?: boolean;
  introDuration?: number;
  lightMode?: boolean;
  onReady?: () => void;
  className?: string;
  style?: CSSProperties;
}

const MAX_WAVES = 6;

const field = `#version 300 es
precision highp float;
uniform vec2 resolution;
uniform float aspect;
uniform vec2 sourceL;
uniform vec2 sourceR;
uniform float horizonY;
uniform float time;
uniform float reveal;
uniform float rays;
uniform float spread;
uniform float speed;
uniform float intensity;
uniform vec3 tint;
uniform vec4 pointer;
uniform vec4 waves[${MAX_WAVES}];
uniform int waveCount;
uniform bool light;

float bell(float x) { return exp(-x * x); }
float hash(float n) {
  vec3 v = fract(vec3(n) * vec3(.1031, .11369, .13787));
  v += dot(v, v.yzx + 19.19);
  return fract((v.x + v.y) * v.z);
}

// One side of the horizon fan. Rays leave the emitter only outward, leaving
// the headline band in the middle of the hero predominantly black.
float rayField(vec2 p, vec2 src, float side) {
  vec2 d = p - src;
  float r = length(d);
  float theta = atan(d.x, d.y);
  float outward = theta * side;
  float maxA = 1.98 * spread;
  float range = max(.05, maxA - .18);
  float fan = smoothstep(.025, .13, outward) * (1. - smoothstep(maxA - .22, maxA, outward));

  float x = ((outward - .10) / range) * rays;
  float slit = floor(x + .5);
  float seed = hash(slit + (side < 0. ? 17. : 71.));
  float shift = .12 * sin(time * .17 + seed * 37.) + .05 * sin(time * .29 + slit * 2.1);
  float dslit = x - slit - shift;
  float width = .034 + .044 * seed;
  float core = bell(dslit / width);
  float shoulder = .07 * bell((dslit - .17) / (.05 + .06 * seed));
  float flutter = .62 + .38 * sin(time * (.34 + seed * .27) + seed * 61.);

  float near = exp(-r * 2.25);
  float far = exp(-r * .52);
  float radial = .72 * near + .28 * far;
  radial *= smoothstep(.009, .055, r);
  return (core * .48 + shoulder) * flutter * (.52 + .48 * seed) * fan * radial;
}
`;

const screenVertex = `#version 300 es
void main() {
  vec2 p = vec2(gl_VertexID == 1 ? 3. : -1., gl_VertexID == 2 ? 3. : -1.);
  gl_Position = vec4(p, 0., 1.);
}`;

const dustVertex =
  field +
  `
uniform float lengthScale;
uniform float pointSize;
uniform float dpr;
uniform float sparkle;
uniform float clock;
uniform vec3 dustColor;
out vec3 vInk;
out float vAlpha;

float twinkleAt(float t, float seed) {
  return .5 + .5 * sin(t * (1.1 + 1.8 * seed) + seed * 21.);
}

void main() {
  float id = float(gl_VertexID) + 1.;
  float side = hash(id * 1.37 + 4.1) > .5 ? 1. : -1.;
  vec2 src = side > 0. ? sourceR : sourceL;
  float seed = hash(id * 1.73 + 19.);
  float seed2 = hash(id + 317.);
  float seed3 = hash(id + 877.);

  float maxA = 1.98 * spread;
  float range = max(.05, maxA - .18);
  float stepAngle = range / max(1., rays);
  float rayIndex = floor(hash(id + 9.1) * rays);
  float raySeed = hash(rayIndex + 41. + (side < 0. ? 5. : 29.));
  float shift = .12 * sin(time * .17 + raySeed * 37.) + .05 * sin(time * .29 + rayIndex * 2.1);
  float jitterScale = seed3 < .16 ? 2.4 : .28;
  float angle = .10 + (rayIndex + (seed2 - .5) * jitterScale) * stepAngle + shift * stepAngle;
  angle = clamp(angle, .04, maxA - .03);

  float maxR = .94 * lengthScale;
  float baseR = pow(hash(id + 771.), .9) * maxR;
  float flow = time * (.006 + .009 * max(speed, .1)) * (.4 + .9 * seed);
  float r = mod(baseR + flow, maxR) + .012;
  float cycleFade = smoothstep(0., .055, r) * (1. - smoothstep(maxR - .16, maxR, r));

  float theta = angle + .012 * sin(time * .25 + seed * 13.);
  vec2 dir = vec2(side * sin(theta), cos(theta));
  vec2 pos = src + dir * r;

  float flash = 0.;
  vec2 displacement = vec2(0.);
  for (int i = 0; i < waveCount; i++) {
    vec2 delta = pos - waves[i].xy;
    float wr = max(length(delta), .0001);
    float age = waves[i].z;
    float front = .018 + age * .58;
    float wavefront = bell((wr - front) / .04) * exp(-age * 1.5) * waves[i].w;
    displacement += delta / wr * wavefront * .045;
    flash += wavefront;
  }
  pos += displacement;

  vec2 pointerDelta = pos - pointer.xy;
  float pointerDist = max(length(pointerDelta), .0001);
  float pointerFalloff = pointer.w * exp(-(pointerDist * pointerDist) / max(.0001, pointer.z * pointer.z));
  pos += pointerDelta / pointerDist * (pointerFalloff * .016);

  float revealMask = smoothstep(0., .15, reveal * 1.67 - r * .72 - seed * .1);
  float near = exp(-r * 2.2);
  float far = exp(-r * .5);
  float radial = .14 + .72 * near + .32 * far;
  float twinkle = twinkleAt(time, seed);
  float flicker = .5 + .5 * sin(clock * (11. + seed2 * 18.) + seed * 31.);
  float power = radial * (.30 + .70 * seed * seed + .28 * pow(seed3, 10.));
  power *= (.48 + .52 * twinkle) * smoothstep(.008, .05, r) * cycleFade * revealMask;
  power *= .58 + .75 * bell((pos.y - horizonY) / .105);
  power *= 1. - .46 * smoothstep(.62, 1.04, pos.y);
  power *= 1. + .95 * pointerFalloff * pow(flicker, 2.) + .85 * flash;
  power *= intensity * (light ? .58 : 1.35);

  vec3 color = mix(tint, dustColor, .22 * seed2);
  color = mix(color, vec3(1., .84, .84), clamp(.16 * seed3 + .36 * pointerFalloff + .3 * flash, 0., .7));
  if (light) color = mix(dustColor, tint, .55);
  vInk = color;
  vAlpha = clamp(power, 0., 1.);

  gl_Position = vec4((pos.x / aspect) * 2. - 1., pos.y * 2. - 1., 0., 1.);
  gl_PointSize = max(1., pointSize * dpr * (.72 + 1.55 * pow(seed2, 3.)) * (1. + .8 * pointerFalloff));
}`;

const dustFragment = `#version 300 es
precision highp float;
in vec3 vInk;
in float vAlpha;
uniform bool light;
out vec4 fragColor;
void main() {
  float d = length(gl_PointCoord - .5) * 2.;
  if (d > 1.) discard;
  float soft = exp(-d * d * 3.8) * (1. - smoothstep(.72, 1., d));
  float alpha = vAlpha * soft;
  if (alpha < .003) discard;
  vec3 color = light ? vInk : mix(vInk * vInk, vInk, soft);
  fragColor = vec4(color * alpha, alpha);
}`;

type UniformMap = Record<string, WebGLUniformLocation | null>;

interface ProgramHandle {
  program: WebGLProgram;
  u: UniformMap;
}

interface PendingProgram {
  isComplete: () => boolean;
  finalize: () => ProgramHandle | null;
  dispose: () => void;
}

interface ParallelShaderCompile {
  COMPLETION_STATUS_KHR: number;
}

function beginProgram(
  gl: WebGL2RenderingContext,
  vertex: string,
  fragment: string,
  parallel: ParallelShaderCompile | null,
): PendingProgram | null {
  const program = gl.createProgram();
  if (!program) return null;
  for (const [type, source] of [
    [gl.VERTEX_SHADER, vertex],
    [gl.FRAGMENT_SHADER, fragment],
  ] as const) {
    const shader = gl.createShader(type);
    if (!shader) {
      gl.deleteProgram(program);
      return null;
    }
    gl.shaderSource(shader, source);
    gl.compileShader(shader);
    gl.attachShader(program, shader);
    gl.deleteShader(shader);
  }
  gl.linkProgram(program);
  return {
    isComplete: () =>
      parallel ? Boolean(gl.getProgramParameter(program, parallel.COMPLETION_STATUS_KHR)) : true,
    finalize: () => {
      if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
        gl.deleteProgram(program);
        return null;
      }
      const u: UniformMap = {};
      const count = gl.getProgramParameter(program, gl.ACTIVE_UNIFORMS);
      for (let i = 0; i < count; i++) {
        const info = gl.getActiveUniform(program, i);
        if (!info) continue;
        const name = info.name;
        u[name.replace("[0]", "")] = gl.getUniformLocation(program, name);
      }
      return { program, u };
    },
    dispose: () => gl.deleteProgram(program),
  };
}

function rgb(hex: string) {
  const raw = hex.replace(/^#/, "");
  const value = parseInt(raw.length === 3 ? raw.replace(/./g, "$&$&") : raw, 16);
  return [((value >> 16) & 255) / 255, ((value >> 8) & 255) / 255, (value & 255) / 255];
}

const INTERACTIVE_SELECTOR =
  'a, button, input, textarea, select, label, form, nav, [role="button"], [role="menu"], [data-home-no-ray-interaction]';

function isInteractiveTarget(target: EventTarget | null) {
  return target instanceof Element && Boolean(target.closest(INTERACTIVE_SELECTOR));
}

export function ParticleRays({
  color,
  particleColor,
  intensity = 1,
  spread = 1,
  length = 1,
  originX = 0.5,
  emitterOffset = 0.192,
  horizon = 0.52,
  angle = 0,
  rayCount = 24,
  particleCount = 14000,
  particleSize = 1,
  speed = 1,
  sparkle = 1,
  hoverRadius = 0.16,
  rippleStrength = 1,
  rippleSpeed = 1,
  intro = true,
  introDuration = 1.6,
  lightMode = false,
  onReady,
  className = "",
  style,
}: ParticleRaysProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const wakeRef = useRef<(() => void) | null>(null);
  const onReadyRef = useRef(onReady);
  const [generation, setGeneration] = useState(0);
  const settings = {
    color: rgb(color),
    particleColor: rgb(particleColor),
    intensity,
    spread,
    length,
    originX,
    emitterOffset,
    horizon,
    angle: (angle * Math.PI) / 180,
    rayCount,
    particleCount,
    particleSize,
    speed,
    sparkle,
    hoverRadius,
    rippleStrength,
    rippleSpeed,
    intro,
    introDuration,
    lightMode,
  };
  const current = useRef(settings);

  useEffect(() => {
    current.current = settings;
    onReadyRef.current = onReady;
    wakeRef.current?.();
  });

  useEffect(() => {
    const canvas = canvasRef.current;
    const gl = canvas?.getContext("webgl2", {
      alpha: true,
      antialias: false,
      depth: false,
      stencil: false,
      premultipliedAlpha: true,
    });
    if (!gl || !canvas) return;

    const parallelExtension =
      typeof gl.getExtension === "function"
        ? (gl.getExtension(
            "KHR_parallel_shader_compile",
          ) as unknown as ParallelShaderCompile | null)
        : null;
    const beamInit = beginProgram(
      gl,
      screenVertex,
      field +
        `
out vec4 fragColor;
void main() {
  vec2 p = vec2(gl_FragCoord.x / resolution.y, gl_FragCoord.y / resolution.y);
  float revealAmount = clamp(reveal, 0., 1.);
  float horizonFade = smoothstep(0., .26, revealAmount);
  float ripple = 0.;
  vec2 q = p;
  for (int i = 0; i < waveCount; i++) {
    vec2 delta = p - waves[i].xy;
    float r = max(length(delta), .0001);
    float age = waves[i].z;
    float front = .018 + age * .58;
    float strength = waves[i].w * exp(-age * 1.45);
    ripple += bell((r - front) / .028) * strength;
    q += delta / r * (.012 * strength * bell((r - front + .04) / .07) * exp(-r * 1.4));
  }
  vec2 pd = q - pointer.xy;
  float pdist = max(length(pd), .0001);
  float pointerFalloff = pointer.w * exp(-(pdist * pdist) / max(.0001, pointer.z * pointer.z));
  q += pd / pdist * (.009 * pointerFalloff);
  vec2 dL = q - sourceL;
  vec2 dR = q - sourceR;
  float rL = length(dL);
  float rR = length(dR);
  float reachL = smoothstep(-.08, .55, revealAmount * 1.72 - rL * .98);
  float reachR = smoothstep(-.08, .55, revealAmount * 1.72 - rR * .98);
  float beamEnergy = rayField(q, sourceL, -1.) * reachL + rayField(q, sourceR, 1.) * reachR;
  float hy = p.y - horizonY;
  float line = bell(hy / .0017);
  float softGlow = bell(hy / .009);
  float emitterL = bell((p.x - sourceL.x) / .24);
  float emitterR = bell((p.x - sourceR.x) / .24);
  float centerFalloff = bell((p.x - aspect * .5) / (.34 * aspect));
  float across = .30 + .37 * emitterL + .37 * emitterR + .10 * centerFalloff;
  float edgeFade = smoothstep(0., .15 * aspect, p.x) * (1. - smoothstep(.85 * aspect, aspect, p.x));
  float horizon = (line * .82 + softGlow * .22) * across * horizonFade * edgeFade;
  float hotL = exp(-rL * 18.) + .18 * bell(hy / .014) * bell((p.x - sourceL.x) / .028);
  float hotR = exp(-rR * 18.) + .18 * bell(hy / .014) * bell((p.x - sourceR.x) / .028);
  float hot = (hotL + hotR) * horizonFade;
  float hotBand = exp(-max(p.y - horizonY, 0.) * 24.) * (emitterL + emitterR) * .15 * horizonFade;
  float centerMask = 1. - .72 * bell((p.x - aspect * .5) / (.17 * aspect)) *
                     smoothstep(horizonY + .035, horizonY + .2, p.y);
  float topCalm = 1. - .42 * smoothstep(.62, 1.04, p.y);
  float energy = (beamEnergy * .82 * centerMask + horizon * .88 + hot * .7 + hotBand) * intensity * topCalm;
  energy += ripple * (.24 + .25 * horizon) * intensity;
  energy *= 1. + .22 * pointerFalloff;
  float chromaMix = clamp(hot * .65 + smoothstep(.55, 1.25, energy) * .5, 0., .78);
  vec3 chroma = mix(tint, vec3(1., .84, .82), chromaMix);
  vec3 rgb = energy * chroma;
  float grain = fract(52.982 * fract(dot(gl_FragCoord.xy, vec2(.06711056, .00583715)))) - .5;
  rgb = max(vec3(0.), rgb + grain * min(energy, .004));
  if (light) {
    float alpha = min(.5, energy * .44);
    rgb = mix(tint, vec3(1.), chromaMix * .25) * alpha;
    fragColor = vec4(rgb, alpha);
    return;
  }
  float alpha = clamp(max(max(rgb.r, rgb.g), rgb.b), 0., 1.);
  fragColor = vec4(rgb, alpha);
}`,
      parallelExtension,
    );
    const dustInit = beginProgram(gl, dustVertex, dustFragment, parallelExtension);
    if (!beamInit || !dustInit) {
      beamInit?.dispose();
      dustInit?.dispose();
      return;
    }

    const activate = (beam: ProgramHandle, dust: ProgramHandle) => {
      onReadyRef.current?.();
      const motion = window.matchMedia("(prefers-reduced-motion: reduce)");
      const surface = canvas.closest<HTMLElement>("[data-home-hero]") ?? canvas.parentElement;
      const pointer = { x: 0, y: 0, targetX: 0, targetY: 0, active: false, strength: 0 };
      const waves = new Float32Array(MAX_WAVES * 4);
      let waveCount = 0;
      let visible = true;
      let contextLost = false;
      let resizePending = true;
      let raf = 0;
      let last = 0;
      let time = 0;
      let clock = 0;
      let reveal = current.current.intro && !motion.matches ? 0 : 1;

      const ripple = (x: number, y: number, strength: number) => {
        if (!surface || strength <= 0 || motion.matches) return;
        if (waveCount === MAX_WAVES) {
          waves.copyWithin(0, 4);
          waveCount--;
        }
        waves.set([x, y, 0, strength], waveCount++ * 4);
      };

      const frame = (now: number) => {
        raf = 0;
        if (!visible || document.hidden || contextLost) return;
        if (resizePending) {
          const w = canvas.clientWidth;
          const h = canvas.clientHeight;
          if (!w || !h) return;
          const ratio = Math.min(window.devicePixelRatio || 1, 2, Math.sqrt(2800000 / (w * h)));
          canvas.width = Math.max(1, Math.round(w * ratio));
          canvas.height = Math.max(1, Math.round(h * ratio));
          gl.viewport(0, 0, canvas.width, canvas.height);
          resizePending = false;
        }
        const s = current.current;
        const aspect = canvas.width / canvas.height;
        const horizonY = 1 - Math.max(0.05, Math.min(0.95, s.horizon));
        const centerX = s.originX * aspect;
        const sourceOffset = s.emitterOffset * aspect;
        const sourceLeft: [number, number] = [centerX - sourceOffset, horizonY];
        const sourceRight: [number, number] = [centerX + sourceOffset, horizonY];
        const spread = Math.max(0.1, s.spread);
        const lengthScale = Math.max(0.2, s.length);
        const dt = Math.min(0.05, Math.max(0, (now - last) / 1000));
        last = now;
        const hovering = pointer.active && s.sparkle > 0 && s.hoverRadius > 0;
        if (motion.matches) {
          reveal = 1;
          waveCount = 0;
          pointer.strength = 0;
        } else {
          clock += dt;
          time += dt * Math.max(s.speed, 0);
          const follow = 1 - Math.exp(-dt * 22);
          pointer.x += (pointer.targetX - pointer.x) * follow;
          pointer.y += (pointer.targetY - pointer.y) * follow;
          const target = hovering ? s.sparkle : 0;
          pointer.strength +=
            (target - pointer.strength) * (1 - Math.exp(-dt * (target ? 18 : 10)));
          for (let i = 0; i < waveCount; i++)
            waves[i * 4 + 2] += dt * Math.max(0.01, s.rippleSpeed);
          while (waveCount && waves[2] > 1.65) {
            waves.copyWithin(0, 4);
            waveCount--;
          }
          const previous = reveal;
          reveal = s.intro ? Math.min(1, reveal + dt / Math.max(0.1, s.introDuration)) : 1;
          if (s.intro && previous < 0.4 && reveal >= 0.4) {
            ripple(sourceLeft[0], horizonY + 0.02, s.rippleStrength);
          }
        }

        const bind = ({ program, u }: ProgramHandle) => {
          gl.useProgram(program);
          gl.uniform2f(u.resolution, canvas.width, canvas.height);
          gl.uniform1f(u.aspect, aspect);
          gl.uniform2f(u.sourceL, sourceLeft[0], sourceLeft[1]);
          gl.uniform2f(u.sourceR, sourceRight[0], sourceRight[1]);
          gl.uniform1f(u.horizonY, horizonY);
          gl.uniform1f(u.time, time);
          gl.uniform1f(u.reveal, reveal);
          gl.uniform1f(u.rays, Math.max(1, s.rayCount));
          gl.uniform1f(u.spread, spread);
          gl.uniform1f(u.intensity, Math.max(0, s.intensity));
          gl.uniform3fv(u.tint, s.color);
          gl.uniform1i(u.light, Number(s.lightMode));
          gl.uniform1i(u.waveCount, waveCount);
          if (waveCount) gl.uniform4fv(u.waves, waves);
          gl.uniform4f(
            u.pointer,
            pointer.x * aspect,
            pointer.y,
            Math.max(0.0001, s.hoverRadius),
            pointer.strength,
          );
        };

        gl.disable(gl.BLEND);
        bind(beam);
        gl.drawArrays(gl.TRIANGLES, 0, 3);
        if (s.particleCount > 0 && s.particleSize > 0) {
          gl.enable(gl.BLEND);
          gl.blendFunc(gl.ONE, s.lightMode ? gl.ONE_MINUS_SRC_ALPHA : gl.ONE);
          bind(dust);
          gl.uniform3fv(dust.u.dustColor, s.particleColor);
          gl.uniform1f(dust.u.lengthScale, lengthScale);
          gl.uniform1f(dust.u.pointSize, s.particleSize);
          gl.uniform1f(dust.u.dpr, canvas.width / Math.max(1, canvas.clientWidth));
          gl.uniform1f(dust.u.sparkle, s.sparkle);
          gl.uniform1f(dust.u.clock, clock);
          const constrained = canvas.clientWidth < 640 || (navigator.hardwareConcurrency ?? 8) <= 4;
          const maxParticles = constrained ? 6000 : 14000;
          gl.drawArrays(gl.POINTS, 0, Math.min(maxParticles, Math.floor(s.particleCount)));
        }
        if (
          !motion.matches &&
          (s.speed > 0 || reveal < 1 || waveCount || hovering || pointer.strength > 0.001)
        ) {
          raf = requestAnimationFrame(frame);
        }
      };

      const wake = () => {
        if (raf || !visible || document.hidden || contextLost) return;
        last = performance.now();
        raf = requestAnimationFrame(frame);
      };
      wakeRef.current = wake;
      const resize = () => {
        resizePending = true;
        wake();
      };
      const leave = () => {
        pointer.active = false;
      };
      const move = (event: PointerEvent) => {
        if (!surface || !visible || motion.matches) return;
        if (isInteractiveTarget(event.target)) {
          leave();
          return;
        }
        if (event.pointerType === "touch" && event.type === "pointermove") return;
        const rect = canvas.getBoundingClientRect();
        if (!rect.width || !rect.height) return;
        const x = (event.clientX - rect.left) / rect.width;
        const yFromTop = (event.clientY - rect.top) / rect.height;
        if (!(x >= 0 && x <= 1 && yFromTop >= 0 && yFromTop <= 1)) return leave();
        const y = 1 - yFromTop;
        if (!pointer.active) {
          pointer.x = x;
          pointer.y = y;
        }
        pointer.targetX = x;
        pointer.targetY = y;
        pointer.active = true;
        if (event.type === "pointerdown" && event.button === 0 && event.pointerType !== "touch") {
          const canvasAspect = rect.width / Math.max(1, rect.height);
          ripple(x * canvasAspect, y, current.current.rippleStrength);
        }
        wake();
      };
      const release = (event: PointerEvent) => {
        if (event.pointerType !== "mouse") leave();
      };
      const lost = (event: Event) => {
        event.preventDefault();
        contextLost = true;
        cancelAnimationFrame(raf);
        raf = 0;
      };
      const restored = () => setGeneration((n) => n + 1);
      const observer = new ResizeObserver(resize);
      observer.observe(canvas);
      const intersection = new IntersectionObserver((entries) => {
        visible = entries.some((entry) => entry.isIntersecting);
        if (!visible) leave();
        wake();
      });
      intersection.observe(canvas);

      const events = new AbortController();
      const options = { passive: true, signal: events.signal };
      surface?.addEventListener("pointermove", move, options);
      surface?.addEventListener("pointerdown", move, options);
      surface?.addEventListener("pointerup", release, options);
      surface?.addEventListener("pointercancel", leave, options);
      surface?.addEventListener("pointerleave", leave, options);
      window.addEventListener("blur", leave, options);
      window.addEventListener("scroll", leave, options);
      document.documentElement.addEventListener("pointerleave", leave, options);
      document.addEventListener("visibilitychange", wake, options);
      motion.addEventListener("change", wake, options);
      canvas.addEventListener("webglcontextlost", lost, { signal: events.signal });
      canvas.addEventListener("webglcontextrestored", restored, options);
      wake();

      return () => {
        wakeRef.current = null;
        events.abort();
        observer.disconnect();
        intersection.disconnect();
        cancelAnimationFrame(raf);
        if (!contextLost) {
          gl.deleteProgram(beam.program);
          gl.deleteProgram(dust.program);
        }
      };
    };

    let disposed = false;
    let initFrame = 0;
    let activeCleanup: (() => void) | null = null;

    const waitForPrograms = () => {
      if (disposed) return;
      if (!beamInit.isComplete() || !dustInit.isComplete()) {
        initFrame = requestAnimationFrame(waitForPrograms);
        return;
      }
      const beam = beamInit.finalize();
      const dust = dustInit.finalize();
      if (!beam || !dust) {
        if (beam) gl.deleteProgram(beam.program);
        if (dust) gl.deleteProgram(dust.program);
        return;
      }
      activeCleanup = activate(beam, dust);
    };

    waitForPrograms();

    return () => {
      disposed = true;
      if (initFrame) cancelAnimationFrame(initFrame);
      if (activeCleanup) {
        activeCleanup();
      } else {
        beamInit.dispose();
        dustInit.dispose();
      }
    };
  }, [generation]);

  return (
    <canvas
      ref={canvasRef}
      className={`pointer-events-none block h-full w-full ${className}`}
      style={style}
      aria-hidden="true"
      data-particle-rays="true"
    />
  );
}
