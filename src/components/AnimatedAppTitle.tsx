import { motion, useReducedMotion } from 'motion/react';
import { COREX_ACCENTS, type CorexAccentKey } from '../config/corexConfig';

interface AnimatedAppTitleProps {
  text?: string;
  active?: boolean;
  revealKey?: number | string;
  accent?: CorexAccentKey;
  size?: 'header' | 'hero';
  className?: string;
}

export function AnimatedAppTitle({
  text = 'Corex',
  active = true,
  revealKey = 0,
  accent = 'cyan-violet',
  size = 'header',
  className = '',
}: AnimatedAppTitleProps) {
  const prefersReducedMotion = useReducedMotion();
  const palette = COREX_ACCENTS[accent];

  const textStyleClass =
    size === 'hero'
      ? 'text-5xl sm:text-6xl font-extrabold tracking-tight leading-none'
      : 'text-[22px] sm:text-[24px] font-extrabold tracking-tight leading-none';
  const gradientTextClass = `bg-gradient-to-r ${palette.gradientText} bg-clip-text text-transparent`;

  if (prefersReducedMotion) {
    return (
      <span
        className={`relative inline-flex items-center font-display whitespace-nowrap shrink-0 select-none ${textStyleClass} ${gradientTextClass} ${className}`}
      >
        {text}
      </span>
    );
  }

  return (
    <span
      className={`relative inline-flex items-center font-display whitespace-nowrap shrink-0 select-none ${className}`}
    >
      {/* Subtle electric cyan/violet glow pulse behind the letters */}
      <motion.span
        key={`glow-${revealKey}`}
        aria-hidden="true"
        initial={{ opacity: 0, scale: 0.85 }}
        animate={
          active
            ? {
                opacity: [0, 0.78, 0.25, 0],
                scale: [0.85, 1.15, 1.02, 0.96],
              }
            : { opacity: 0, scale: 0.85 }
        }
        transition={{
          duration: 0.68,
          times: [0, 0.36, 0.74, 1],
          ease: 'easeOut',
        }}
        className="absolute -inset-x-2 -inset-y-1 rounded-full blur-md pointer-events-none"
        style={{
          background: `radial-gradient(circle, ${palette.glowRgba} 0%, rgba(139, 92, 246, 0.24) 50%, transparent 75%)`,
          willChange: 'transform, opacity',
        }}
      />

      {/* Elastic slide-and-impact reveal (1.15x -> 1.0x within 0.68s, zero layout shift) */}
      <motion.span
        key={`title-${revealKey}`}
        initial={{ opacity: 0, x: -22, y: -6, scale: 1.15 }}
        animate={
          active
            ? {
                opacity: [0, 1, 1, 1],
                x: [-22, 3, -1, 0],
                y: [-6, 1.5, -0.5, 0],
                scale: [1.15, 0.97, 1.012, 1],
              }
            : { opacity: 0, x: -22, y: -6, scale: 1.15 }
        }
        transition={{
          duration: 0.66,
          times: [0, 0.54, 0.78, 1],
          ease: [0.22, 1, 0.36, 1],
        }}
        style={{ willChange: 'transform, opacity' }}
        className={`relative inline-block ${textStyleClass} ${gradientTextClass}`}
      >
        {text}

        {/* Single metallic light shimmer sweeping across glyphs within 0.7s */}
        {active && (
          <span
            key={`shimmer-${revealKey}`}
            aria-hidden="true"
            className={`absolute inset-0 pointer-events-none ${textStyleClass} animate-title-shimmer`}
          >
            {text}
          </span>
        )}
      </motion.span>
    </span>
  );
}
