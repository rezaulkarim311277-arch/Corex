import { useCallback, useEffect, useRef, useState } from 'react';

interface SplashScreenProps {
  appName?: string;
  tagline?: string;
  onComplete: () => void;
}

const VERTEX_SHADER_SOURCE = `
  attribute vec2 a_position;
  void main() {
    gl_Position = vec4(a_position, 0.0, 1.0);
  }
`;

const FRAGMENT_SHADER_SOURCE = `
  precision highp float;

  uniform vec2 u_resolution;
  uniform float u_time;
  uniform float u_part;
  uniform float u_fade;

  // Hash & smooth value noise
  float hash(vec2 p) {
    p = fract(p * vec2(123.34, 456.21));
    p += dot(p, p + 45.32);
    return fract(p.x * p.y);
  }

  float noise(vec2 p) {
    vec2 i = floor(p);
    vec2 f = fract(p);
    vec2 u = f * f * (3.0 - 2.0 * f);
    float a = hash(i);
    float b = hash(i + vec2(1.0, 0.0));
    float c = hash(i + vec2(0.0, 1.0));
    float d = hash(i + vec2(1.0, 1.0));
    return mix(mix(a, b, u.x), mix(c, d, u.x), u.y);
  }

  // 5-octave rotated FBM for organic fluid smoke filaments
  float fbm(vec2 p) {
    float v = 0.0;
    float a = 0.5;
    mat2 rot = mat2(0.80, -0.60, 0.60, 0.80);
    for (int i = 0; i < 5; i++) {
      v += a * noise(p);
      p = rot * p * 2.04 + vec2(13.1, 7.7);
      a *= 0.5;
    }
    return v;
  }

  // Domain-warped volumetric mist density
  float mistDensity(vec2 uv, float t, float part) {
    // Gentle outward parting displacement from center
    float centerDist = length(uv * vec2(0.75, 1.35));
    vec2 pushDir = normalize(uv + vec2(0.0001, 0.0001));
    vec2 partedUv = uv - pushDir * part * 0.42 * exp(-centerDist * 1.15);

    vec2 q = vec2(
      fbm(partedUv * 1.65 + vec2(t * 0.11, -t * 0.07)),
      fbm(partedUv * 1.65 + vec2(-t * 0.08 + 5.2, t * 0.09 + 1.3))
    );

    vec2 r = vec2(
      fbm(partedUv * 2.15 + 1.45 * q + vec2(1.7, 9.2) + t * 0.09),
      fbm(partedUv * 2.15 + 1.45 * q + vec2(8.3, 2.8) - t * 0.08)
    );

    float base = fbm(partedUv * 1.85 + 1.55 * r + vec2(0.0, -t * 0.12));

    // Soft center clearing as smoke parts smoothly around the emerging title
    float clearingMask = smoothstep(0.05, 0.88, centerDist + (1.0 - part) * 0.72);
    float veil = mix(1.0, clearingMask, part * 0.84);

    // Vignette attenuation toward outer edges while preserving curling wisps
    float edgeVignette = smoothstep(1.65, 0.25, length(uv * vec2(0.85, 1.0)));
    return clamp(base * veil * (0.45 + 0.55 * edgeVignette), 0.0, 1.0);
  }

  void main() {
    vec2 uv = (gl_FragCoord.xy - 0.5 * u_resolution.xy) / min(u_resolution.x, u_resolution.y);

    float t = u_time;
    float d = mistDensity(uv, t, u_part);

    // Directional gradient for subtle dark-studio rim lighting
    float eps = 0.018;
    float dx = mistDensity(uv + vec2(eps, 0.0), t, u_part) - d;
    float dy = mistDensity(uv + vec2(0.0, eps), t, u_part) - d;
    vec3 normal = normalize(vec3(-dx * 6.5, -dy * 6.5, 1.0));

    // Cool overhead/side studio rim lights
    vec3 rimDir1 = normalize(vec3(0.65, 0.75, 0.35));
    vec3 rimDir2 = normalize(vec3(-0.75, -0.35, 0.45));
    float rim1 = pow(max(dot(normal, rimDir1), 0.0), 2.4);
    float rim2 = pow(max(dot(normal, rimDir2), 0.0), 3.0);

    // Matte obsidian charcoal base (#090A0F)
    vec3 bg = vec3(0.0353, 0.0392, 0.0588);

    // Volumetric smoke scattering palette: obsidian shadow -> slate mist -> subtle cyan & violet studio rim light
    vec3 shadowSmoke = vec3(0.062, 0.070, 0.102);
    vec3 midSmoke = vec3(0.165, 0.192, 0.258);
    vec3 cyanRim = vec3(0.133, 0.827, 0.933);
    vec3 violetRim = vec3(0.545, 0.361, 0.965);
    vec3 silverRim = vec3(0.76, 0.84, 0.94);

    float densityCurve = smoothstep(0.15, 0.82, d);
    vec3 smokeColor = mix(shadowSmoke, midSmoke, densityCurve);
    smokeColor += silverRim * rim1 * densityCurve * 0.34;
    smokeColor += cyanRim * rim1 * densityCurve * 0.17;
    smokeColor += violetRim * rim2 * densityCurve * 0.22;

    // Subtle cyan-violet studio backlight behind the parting center
    float centerGlow = exp(-dot(uv * vec2(0.85, 1.45), uv * vec2(0.85, 1.45)) * 2.5);
    vec3 studioHalo = mix(vec3(0.08, 0.38, 0.48), vec3(0.28, 0.16, 0.52), 0.45) * centerGlow * (0.24 + 0.38 * u_part) * (1.0 - d * 0.35);

    vec3 col = mix(bg, smokeColor, clamp(densityCurve * 0.93, 0.0, 0.94)) + studioHalo;

    // Subtle filmic grain to prevent dark gradient banding
    float grain = (hash(gl_FragCoord.xy + fract(t * 17.0)) - 0.5) * 0.011;
    col = clamp(col + grain, 0.0, 1.0);

    gl_FragColor = vec4(col, u_fade);
  }
`;

function easeOutCubic(x: number): number {
  return 1 - Math.pow(1 - Math.min(Math.max(x, 0), 1), 3);
}

function easeInOutQuart(x: number): number {
  const t = Math.min(Math.max(x, 0), 1);
  return t < 0.5 ? 8 * t * t * t * t : 1 - Math.pow(-2 * t + 2, 4) / 2;
}

export function SplashScreen({
  appName = 'Corex',
  tagline = 'Smart. Fast. Built for Impact.',
  onComplete,
}: SplashScreenProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const completedRef = useRef(false);
  const skipStartRef = useRef<number | null>(null);
  const onCompleteRef = useRef(onComplete);
  onCompleteRef.current = onComplete;

  const [exiting, setExiting] = useState(false);
  const [phaseState, setPhaseState] = useState({
    titleProgress: 0,
    taglineProgress: 0,
    fadeOpacity: 1,
  });

  const handleSkip = useCallback(() => {
    if (completedRef.current || skipStartRef.current !== null) return;
    skipStartRef.current = performance.now();
    setExiting(true);
  }, []);

  useEffect(() => {
    function onKeyDown(e: KeyboardEvent) {
      if (e.key === 'Escape') {
        handleSkip();
      }
    }
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [handleSkip]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const totalDuration = prefersReducedMotion ? 1100 : 2800; // Exact 2.8s entry sequence

    // Initialize WebGL shader or fallback to layered 2D canvas mist
    let gl: WebGLRenderingContext | null = null;
    let program: WebGLProgram | null = null;
    let uResLoc: WebGLUniformLocation | null = null;
    let uTimeLoc: WebGLUniformLocation | null = null;
    let uPartLoc: WebGLUniformLocation | null = null;
    let uFadeLoc: WebGLUniformLocation | null = null;

    try {
      gl = canvas.getContext('webgl', {
        alpha: true,
        antialias: false,
        powerPreference: 'high-performance',
      });
      if (gl) {
        const vs = gl.createShader(gl.VERTEX_SHADER);
        const fs = gl.createShader(gl.FRAGMENT_SHADER);
        if (vs && fs) {
          gl.shaderSource(vs, VERTEX_SHADER_SOURCE);
          gl.compileShader(vs);
          gl.shaderSource(fs, FRAGMENT_SHADER_SOURCE);
          gl.compileShader(fs);

          if (
            gl.getShaderParameter(vs, gl.COMPILE_STATUS) &&
            gl.getShaderParameter(fs, gl.COMPILE_STATUS)
          ) {
            program = gl.createProgram();
            if (program) {
              gl.attachShader(program, vs);
              gl.attachShader(program, fs);
              gl.linkProgram(program);
              if (gl.getProgramParameter(program, gl.LINK_STATUS)) {
                gl.useProgram(program);
                const buffer = gl.createBuffer();
                gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
                gl.bufferData(
                  gl.ARRAY_BUFFER,
                  new Float32Array([-1, -1, 1, -1, -1, 1, -1, 1, 1, -1, 1, 1]),
                  gl.STATIC_DRAW
                );
                const posLoc = gl.getAttribLocation(program, 'a_position');
                gl.enableVertexAttribArray(posLoc);
                gl.vertexAttribPointer(posLoc, 2, gl.FLOAT, false, 0, 0);

                uResLoc = gl.getUniformLocation(program, 'u_resolution');
                uTimeLoc = gl.getUniformLocation(program, 'u_time');
                uPartLoc = gl.getUniformLocation(program, 'u_part');
                uFadeLoc = gl.getUniformLocation(program, 'u_fade');
              } else {
                program = null;
              }
            }
          }
        }
      }
    } catch {
      gl = null;
      program = null;
    }

    const ctx2d = !program ? canvas.getContext('2d') : null;

    function resizeCanvas() {
      if (!canvas) return;
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const w = Math.floor(window.innerWidth * dpr);
      const h = Math.floor(window.innerHeight * dpr);
      if (canvas.width !== w || canvas.height !== h) {
        canvas.width = w;
        canvas.height = h;
      }
      if (gl && program) {
        gl.viewport(0, 0, w, h);
      }
    }

    resizeCanvas();
    window.addEventListener('resize', resizeCanvas);

    const startTime = performance.now();
    let rafId = 0;

    function draw2DFallback(
      ctx: CanvasRenderingContext2D,
      elapsedSec: number,
      part: number,
      fade: number
    ) {
      const w = ctx.canvas.width;
      const h = ctx.canvas.height;
      ctx.clearRect(0, 0, w, h);
      ctx.globalAlpha = fade;
      ctx.fillStyle = '#090A0F';
      ctx.fillRect(0, 0, w, h);

      // Soft cyan & violet studio mist layers parting outward
      const spread = part * w * 0.25;
      const plumes = [
        { x: w * 0.35 - spread, y: h * 0.48, r: w * 0.38, c: '34, 211, 238', a: 0.14 },
        { x: w * 0.65 + spread, y: h * 0.52, r: w * 0.4, c: '139, 92, 246', a: 0.16 },
        { x: w * 0.5, y: h * 0.42 - part * h * 0.14, r: w * 0.34, c: '148, 163, 184', a: 0.15 },
      ];

      for (let i = 0; i < plumes.length; i++) {
        const p = plumes[i];
        const driftX = Math.sin(elapsedSec * 0.8 + i * 1.9) * w * 0.025;
        const driftY = Math.cos(elapsedSec * 0.6 + i * 2.3) * h * 0.02;
        const grad = ctx.createRadialGradient(
          p.x + driftX,
          p.y + driftY,
          0,
          p.x + driftX,
          p.y + driftY,
          p.r
        );
        grad.addColorStop(0, `rgba(${p.c}, ${p.a * (1 - part * 0.45)})`);
        grad.addColorStop(0.55, `rgba(30, 41, 59, ${p.a * 0.55})`);
        grad.addColorStop(1, 'rgba(9, 10, 15, 0)');
        ctx.fillStyle = grad;
        ctx.fillRect(0, 0, w, h);
      }
      ctx.globalAlpha = 1;
    }

    function tick(now: number) {
      if (completedRef.current) return;

      const elapsed = now - startTime;
      const elapsedSec = elapsed / 1000;

      // Smoke parting progress (0.36s -> 1.98s)
      const partRaw = prefersReducedMotion ? 1 : (elapsed - 360) / 1620;
      const part = easeInOutQuart(partRaw);

      // Wordmark materialization (0.48s -> 1.50s)
      const titleRaw = prefersReducedMotion ? (elapsed - 80) / 400 : (elapsed - 480) / 1020;
      const titleProgress = easeOutCubic(titleRaw);

      // Tagline fade-in (1.06s -> 1.96s)
      const taglineRaw = prefersReducedMotion ? (elapsed - 160) / 400 : (elapsed - 1060) / 900;
      const taglineProgress = easeOutCubic(taglineRaw);

      // Smooth fade-out into Home Screen (2.26s -> 2.80s) or fast Skip fade (250ms)
      let fadeOpacity = 1;
      if (skipStartRef.current !== null) {
        const skipElapsed = now - skipStartRef.current;
        fadeOpacity = Math.max(0, 1 - easeOutCubic(skipElapsed / 250));
      } else {
        const fadeStart = prefersReducedMotion ? 700 : 2260;
        const fadeLen = totalDuration - fadeStart;
        if (elapsed >= fadeStart) {
          fadeOpacity = Math.max(0, 1 - easeInOutQuart((elapsed - fadeStart) / fadeLen));
        }
      }

      if (gl && program && uResLoc && uTimeLoc && uPartLoc && uFadeLoc) {
        gl.useProgram(program);
        gl.uniform2f(uResLoc, canvas!.width, canvas!.height);
        gl.uniform1f(uTimeLoc, prefersReducedMotion ? 1.2 : elapsedSec);
        gl.uniform1f(uPartLoc, part);
        gl.uniform1f(uFadeLoc, fadeOpacity);
        gl.drawArrays(gl.TRIANGLES, 0, 6);
      } else if (ctx2d) {
        draw2DFallback(ctx2d, elapsedSec, part, fadeOpacity);
      }

      setPhaseState({ titleProgress, taglineProgress, fadeOpacity });

      const doneByTime = elapsed >= totalDuration;
      const doneBySkip = skipStartRef.current !== null && fadeOpacity <= 0.005;

      if (doneByTime || doneBySkip) {
        completedRef.current = true;
        onCompleteRef.current();
        return;
      }

      rafId = requestAnimationFrame(tick);
    }

    rafId = requestAnimationFrame(tick);

    return () => {
      cancelAnimationFrame(rafId);
      window.removeEventListener('resize', resizeCanvas);
    };
  }, []);

  const { titleProgress, taglineProgress, fadeOpacity } = phaseState;
  const titleScale = 0.92 + 0.08 * titleProgress;
  const titleBlur = (1 - titleProgress) * 9;
  const titleTracking = 0.22 - 0.19 * titleProgress; // em

  const taglineTranslateY = (1 - taglineProgress) * 10;
  const taglineBlur = (1 - taglineProgress) * 4;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={`${appName} entry animation`}
      style={{ opacity: fadeOpacity }}
      className="fixed inset-0 z-[100] bg-[#090A0F] overflow-hidden select-none flex items-center justify-center"
    >
      {/* 60fps Volumetric Smoke WebGL Canvas */}
      <canvas
        ref={canvasRef}
        className="absolute inset-0 w-full h-full pointer-events-none"
        aria-hidden="true"
      />

      {/* Subtle studio vignette framing */}
      <div
        aria-hidden="true"
        className="absolute inset-0 pointer-events-none bg-[radial-gradient(ellipse_at_center,transparent_38%,rgba(5,6,10,0.78)_100%)]"
      />

      {/* Center Typographic Reveal */}
      <div
        className="relative z-10 px-6 text-center max-w-3xl mx-auto"
        style={{
          transform: exiting ? 'scale(1.02)' : 'scale(1)',
          transition: 'transform 260ms cubic-bezier(0.16, 1, 0.3, 1)',
        }}
      >
        <h1
          className="font-display font-bold tracking-tight text-white leading-none"
          style={{
            fontSize: 'clamp(2.65rem, 6.5vw, 5rem)',
            opacity: titleProgress,
            transform: `scale(${titleScale.toFixed(4)})`,
            filter: `blur(${titleBlur.toFixed(2)}px)`,
            letterSpacing: `${titleTracking.toFixed(4)}em`,
            textShadow:
              '0 0 28px rgba(255, 255, 255, 0.2), 0 0 56px rgba(34, 211, 238, 0.22), 0 0 88px rgba(139, 92, 246, 0.16)',
            willChange: 'transform, opacity, filter',
          }}
        >
          {appName}
        </h1>

        <p
          className="mt-4 sm:mt-5 font-normal text-[#E2E8F0] max-w-xl mx-auto text-balance"
          style={{
            fontSize: 'clamp(0.95rem, 1.5vw, 1.15rem)',
            letterSpacing: '0.04em',
            opacity: taglineProgress * 0.86,
            transform: `translateY(${taglineTranslateY.toFixed(2)}px)`,
            filter: `blur(${taglineBlur.toFixed(2)}px)`,
            willChange: 'transform, opacity, filter',
          }}
        >
          {tagline}
        </p>
      </div>

      {/* Minimalist Skip Control */}
      <button
        type="button"
        onClick={handleSkip}
        className="absolute bottom-6 right-6 z-20 min-h-[44px] min-w-[72px] px-4 py-2 rounded-lg border border-white/15 bg-white/[0.04] hover:bg-white/[0.1] text-xs font-medium tracking-wide text-white/75 hover:text-white backdrop-blur-sm transition-colors cursor-pointer whitespace-nowrap shrink-0"
      >
        Skip
      </button>
    </div>
  );
}
