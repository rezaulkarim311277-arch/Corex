import { useEffect, useRef, useState } from 'react';
import { ArrowRight, Play, Sliders } from 'lucide-react';
import {
  COREX_ACCENTS,
  COREX_HERO_CONTENT,
  type CorexAccentKey,
} from '../../config/corexConfig';

interface CorexHeroProps {
  tagline: string;
  accent: CorexAccentKey;
  onOpenWorkspace: () => void;
  onReplaySplash: () => void;
}

type EngineMode = 'Flow' | 'Compute' | 'Sync';

export function CorexHero({
  tagline,
  accent,
  onOpenWorkspace,
  onReplaySplash,
}: CorexHeroProps) {
  const palette = COREX_ACCENTS[accent];
  const [engineMode, setEngineMode] = useState<EngineMode>('Flow');
  const [velocity, setVelocity] = useState(1.1);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  // Smooth 60fps interactive dark-studio waveform canvas
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    let rafId = 0;

    function syncSize() {
      if (!canvas) return;
      const rect = canvas.getBoundingClientRect();
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const w = Math.max(240, Math.floor(rect.width * dpr));
      const h = Math.max(180, Math.floor(rect.height * dpr));
      if (canvas.width !== w || canvas.height !== h) {
        canvas.width = w;
        canvas.height = h;
      }
    }

    syncSize();
    window.addEventListener('resize', syncSize);

    const start = performance.now();

    function draw(now: number) {
      if (!canvas || !ctx) return;
      const w = canvas.width;
      const h = canvas.height;
      const t = prefersReducedMotion ? 1.2 : ((now - start) / 1000) * velocity;

      ctx.clearRect(0, 0, w, h);

      // Subtle architectural grid lines
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.04)';
      ctx.lineWidth = 1;
      const step = Math.max(28, Math.floor(w / 10));
      for (let x = step; x < w; x += step) {
        ctx.beginPath();
        ctx.moveTo(x, 0);
        ctx.lineTo(x, h);
        ctx.stroke();
      }
      for (let y = step; y < h; y += step) {
        ctx.beginPath();
        ctx.moveTo(0, y);
        ctx.lineTo(w, y);
        ctx.stroke();
      }

      const freqScale = engineMode === 'Compute' ? 0.022 : engineMode === 'Sync' ? 0.015 : 0.011;
      const layers = [
        { amp: h * 0.14, speed: 1.15, phase: 0, color: palette.primaryHex, alpha: 0.9, width: 2.2 },
        { amp: h * 0.11, speed: -0.85, phase: 1.6, color: palette.secondaryHex, alpha: 0.72, width: 1.8 },
        { amp: h * 0.08, speed: 0.65, phase: 3.1, color: '#E2E8F0', alpha: 0.35, width: 1.2 },
      ];

      for (let l = 0; l < layers.length; l++) {
        const layer = layers[l];
        ctx.beginPath();
        ctx.strokeStyle = layer.color;
        ctx.globalAlpha = layer.alpha;
        ctx.lineWidth = layer.width;

        for (let x = 0; x <= w; x += 4) {
          const norm = x / w;
          const envelope = Math.sin(norm * Math.PI);
          const waveA = Math.sin(x * freqScale + t * layer.speed + layer.phase);
          const waveB =
            engineMode === 'Compute'
              ? Math.cos(x * freqScale * 1.9 - t * 1.4) * 0.45
              : Math.sin(x * freqScale * 0.55 + t * 0.7) * 0.35;
          const y = h * 0.5 + (waveA + waveB) * layer.amp * envelope;

          if (x === 0) ctx.moveTo(x, y);
          else ctx.lineTo(x, y);
        }
        ctx.stroke();
      }
      ctx.globalAlpha = 1;

      if (!prefersReducedMotion) {
        rafId = requestAnimationFrame(draw);
      }
    }

    rafId = requestAnimationFrame(draw);
    return () => {
      cancelAnimationFrame(rafId);
      window.removeEventListener('resize', syncSize);
    };
  }, [engineMode, velocity, palette.primaryHex, palette.secondaryHex]);

  return (
    <section className="max-w-[1280px] mx-auto px-4 sm:px-6 pt-8 sm:pt-14 pb-10 sm:pb-16">
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-10 items-stretch">
        {/* Left Dominant Focal Statement */}
        <div className="lg:col-span-6 flex flex-col justify-between space-y-6">
          <div className="space-y-4">
            <div className="text-xs sm:text-sm font-medium text-[#94A3B8] tracking-wide">
              <span>{COREX_HERO_CONTENT.kicker}</span>
              <span className="mx-2 text-white/25" aria-hidden="true">
                ·
              </span>
              <span style={{ color: palette.primaryHex }}>{tagline}</span>
            </div>

            <h1
              className="font-display font-bold tracking-tight text-white leading-[1.06] text-balance"
              style={{ fontSize: 'clamp(2.25rem, 4.4vw, 3.75rem)' }}
            >
              {COREX_HERO_CONTENT.headline}
            </h1>

            <p className="text-base sm:text-[17px] text-[#94A3B8] leading-relaxed max-w-xl">
              {COREX_HERO_CONTENT.description}
            </p>

            <div className="pt-2 flex flex-wrap items-center gap-3">
              <button
                type="button"
                onClick={onOpenWorkspace}
                className={`min-h-[44px] px-5 py-2.5 rounded-xl text-sm font-semibold text-white inline-flex items-center gap-2 transition-all active:scale-[0.98] cursor-pointer whitespace-nowrap shrink-0 ${palette.buttonBg}`}
              >
                <span>{COREX_HERO_CONTENT.primaryCta}</span>
                <ArrowRight className="w-4 h-4" />
              </button>

              <button
                type="button"
                onClick={onReplaySplash}
                className="min-h-[44px] px-4 py-2.5 rounded-xl border border-white/[0.12] bg-[#10121A] hover:bg-[#171A26] text-sm font-medium text-[#E2E8F0] inline-flex items-center gap-2 transition-colors cursor-pointer whitespace-nowrap shrink-0"
              >
                <Play className="w-3.5 h-3.5" style={{ color: palette.primaryHex }} />
                <span>{COREX_HERO_CONTENT.secondaryCta}</span>
              </button>
            </div>
          </div>

          {/* Clean Unboxed Metrics Strip */}
          <div className="pt-6 border-t border-white/[0.08] grid grid-cols-3 gap-4">
            {COREX_HERO_CONTENT.metrics.map((metric) => (
              <div key={metric.label}>
                <div className="font-mono-num text-xl sm:text-2xl font-semibold text-white">
                  {metric.value}
                </div>
                <div className="text-xs text-[#94A3B8] mt-0.5">{metric.label}</div>
              </div>
            ))}
          </div>
        </div>

        {/* Right Interactive Studio Canvas */}
        <div className="lg:col-span-6 flex">
          <div className="w-full rounded-2xl bg-[#10121A] border border-white/[0.08] p-5 sm:p-6 flex flex-col justify-between gap-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h2 className="font-display font-semibold text-base text-white">
                  Signal & Motion Surface
                </h2>
                <p className="text-xs text-[#94A3B8] mt-0.5">
                  Interactive 60fps canvas preview · Switch modes or tune cadence
                </p>
              </div>

              <div className="flex items-center gap-1 p-1 rounded-xl bg-[#090A0F] border border-white/[0.06]">
                {(['Flow', 'Compute', 'Sync'] as EngineMode[]).map((mode) => (
                  <button
                    key={mode}
                    type="button"
                    onClick={() => setEngineMode(mode)}
                    className={`min-h-[36px] px-3 py-1 rounded-lg text-xs font-medium transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                      engineMode === mode
                        ? 'bg-[#171A26] text-white border border-white/[0.1]'
                        : 'text-[#94A3B8] hover:text-white'
                    }`}
                  >
                    {mode}
                  </button>
                ))}
              </div>
            </div>

            <div className="relative flex-1 min-h-[210px] sm:min-h-[250px] rounded-xl bg-[#090A0F] border border-white/[0.06] overflow-hidden">
              <canvas ref={canvasRef} className="w-full h-full block" />
              <div className="absolute inset-0 pointer-events-none bg-[radial-gradient(circle_at_center,transparent_45%,rgba(9,10,15,0.75)_100%)]" />
            </div>

            <div className="flex items-center justify-between gap-4 pt-1">
              <label
                htmlFor="corex-cadence"
                className="flex items-center gap-2 text-xs font-medium text-[#94A3B8] whitespace-nowrap"
              >
                <Sliders className="w-3.5 h-3.5" style={{ color: palette.primaryHex }} />
                <span>Cadence</span>
              </label>
              <input
                id="corex-cadence"
                type="range"
                min="0.4"
                max="2.2"
                step="0.1"
                value={velocity}
                onChange={(e) => setVelocity(Number(e.target.value))}
                className="flex-1 accent-cyan-400 cursor-pointer"
              />
              <span className="font-mono-num text-xs text-white w-12 text-right">
                {velocity.toFixed(1)}x
              </span>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
