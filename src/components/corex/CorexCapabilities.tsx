import { Layers, ShieldCheck, Smartphone, Zap } from 'lucide-react';
import {
  COREX_ACCENTS,
  COREX_CAPABILITIES,
  type CorexAccentKey,
} from '../../config/corexConfig';

interface CorexCapabilitiesProps {
  accent: CorexAccentKey;
}

const CAPABILITY_ICONS: Record<string, typeof Zap> = {
  'adaptive-workflows': Zap,
  'compositor-motion': Layers,
  'responsive-shell': Smartphone,
  'custom-architecture': ShieldCheck,
};

export function CorexCapabilities({ accent }: CorexCapabilitiesProps) {
  const palette = COREX_ACCENTS[accent];

  return (
    <section className="max-w-[1280px] mx-auto px-4 sm:px-6 py-10 sm:py-14 border-t border-white/[0.06]">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-8">
        <div>
          <div className="text-xs font-medium text-[#94A3B8]">Core Capabilities</div>
          <h2 className="font-display font-bold text-2xl sm:text-3xl tracking-tight text-white mt-1 text-balance">
            Engineered for speed, structured for growth.
          </h2>
        </div>
        <p className="text-sm text-[#94A3B8] max-w-md">
          Clean asymmetric modules separated by generous breathing room and restrained cyan/violet contrast.
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-4 sm:gap-5">
        {COREX_CAPABILITIES.map((cap) => {
          const Icon = CAPABILITY_ICONS[cap.id] || Zap;
          const highlightColor =
            cap.accent === 'cyan' ? palette.primaryHex : palette.secondaryHex;

          return (
            <article
              key={cap.id}
              className={`rounded-2xl bg-[#10121A] border border-white/[0.08] hover:border-white/[0.16] p-6 flex flex-col justify-between gap-6 transition-colors ${
                cap.span === 'wide' ? 'md:col-span-2' : 'md:col-span-1'
              }`}
            >
              <div className="space-y-3">
                <div className="flex items-center justify-between gap-3">
                  <div className="flex items-center gap-2 text-xs text-[#94A3B8]">
                    <span className="font-mono-num text-white/70">{cap.index}</span>
                    <span aria-hidden="true">·</span>
                    <span>{cap.category}</span>
                  </div>
                  <div
                    className="w-9 h-9 rounded-xl bg-[#090A0F] border border-white/[0.08] flex items-center justify-center shrink-0"
                    style={{ color: highlightColor }}
                  >
                    <Icon className="w-4 h-4" />
                  </div>
                </div>

                <h3 className="font-display font-semibold text-lg sm:text-xl text-white">
                  {cap.title}
                </h3>
                <p className="text-sm text-[#94A3B8] leading-relaxed max-w-xl">{cap.summary}</p>
              </div>

              <div className="pt-4 border-t border-white/[0.06] flex items-baseline gap-2">
                <span
                  className="font-mono-num text-2xl font-semibold"
                  style={{ color: highlightColor }}
                >
                  {cap.metricValue}
                </span>
                <span className="text-xs text-[#94A3B8]">{cap.metricUnit}</span>
              </div>
            </article>
          );
        })}
      </div>
    </section>
  );
}
