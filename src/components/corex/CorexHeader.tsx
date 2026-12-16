import { motion } from 'motion/react';
import {
  COREX_ACCENTS,
  COREX_NAV_ITEMS,
  type CorexAccentKey,
  type CorexTab,
} from '../../config/corexConfig';
import { AnimatedAppTitle } from '../AnimatedAppTitle';

interface CorexHeaderProps {
  appName: string;
  accent: CorexAccentKey;
  activeTab: CorexTab;
  onSelectTab: (tab: CorexTab) => void;
  onPrimaryAction: () => void;
  titleActive: boolean;
  titleRevealKey: number;
}

export function CorexHeader({
  appName,
  accent,
  activeTab,
  onSelectTab,
  onPrimaryAction,
  titleActive,
  titleRevealKey,
}: CorexHeaderProps) {
  const palette = COREX_ACCENTS[accent];

  return (
    <header className="sticky top-0 z-40 h-12 md:h-16 bg-[#090A0F]/85 backdrop-blur-md border-b border-white/[0.08]">
      <div className="max-w-[1280px] mx-auto h-full px-4 sm:px-6 flex items-center justify-between gap-8">
        {/* Zone 1: Single-line Brand Emblem + Animated Title */}
        <button
          type="button"
          onClick={() => onSelectTab('overview')}
          className="flex items-center gap-2.5 whitespace-nowrap shrink-0 cursor-pointer min-h-[44px] pr-1"
          aria-label={`${appName} Home`}
        >
          <svg
            width="28"
            height="28"
            viewBox="0 0 28 28"
            fill="none"
            aria-hidden="true"
            className="shrink-0"
          >
            <rect
              x="1.5"
              y="1.5"
              width="25"
              height="25"
              rx="7"
              fill="#10121A"
              stroke="rgba(255,255,255,0.14)"
            />
            <path
              d="M9.5 9.5L14 14L9.5 18.5M14.5 9.5L19 14L14.5 18.5"
              stroke={palette.primaryHex}
              strokeWidth="2.1"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          </svg>
          <AnimatedAppTitle
            text={appName}
            active={titleActive}
            revealKey={titleRevealKey}
            accent={accent}
          />
        </button>

        {/* Zone 2: 4 Single-line Navigation Links */}
        <nav
          aria-label="Primary"
          className="hidden md:flex items-center gap-7 text-sm font-medium"
        >
          {COREX_NAV_ITEMS.map((item) => {
            const isActive = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => onSelectTab(item.id)}
                className={`relative py-2 whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                  isActive ? 'text-white' : 'text-[#94A3B8] hover:text-white'
                }`}
              >
                {item.label}
                {isActive && (
                  <motion.span
                    layoutId="corex-nav-underline"
                    transition={{ type: 'spring', stiffness: 440, damping: 32 }}
                    className="absolute left-0 right-0 -bottom-0.5 h-[2px] rounded-full"
                    style={{
                      background: `linear-gradient(90deg, ${palette.primaryHex}, ${palette.secondaryHex})`,
                    }}
                  />
                )}
              </button>
            );
          })}
        </nav>

        {/* Zone 3: Single Primary Action */}
        <div className="flex items-center shrink-0">
          <button
            type="button"
            onClick={onPrimaryAction}
            className={`px-4 py-2 min-h-[40px] rounded-lg text-xs sm:text-sm font-semibold text-white whitespace-nowrap shrink-0 transition-all active:scale-[0.98] cursor-pointer shadow-sm ${palette.buttonBg}`}
          >
            Launch Studio
          </button>
        </div>
      </div>
    </header>
  );
}
