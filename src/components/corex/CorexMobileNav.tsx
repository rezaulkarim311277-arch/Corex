import { Compass, Layers, Sliders, Terminal } from 'lucide-react';
import {
  COREX_ACCENTS,
  type CorexAccentKey,
  type CorexTab,
} from '../../config/corexConfig';

interface CorexMobileNavProps {
  activeTab: CorexTab;
  accent: CorexAccentKey;
  onSelectTab: (tab: CorexTab) => void;
}

const MOBILE_TABS: { id: CorexTab; label: string; icon: typeof Compass }[] = [
  { id: 'overview', label: 'Overview', icon: Compass },
  { id: 'capabilities', label: 'Features', icon: Layers },
  { id: 'workspace', label: 'Studio', icon: Terminal },
  { id: 'customize', label: 'Customize', icon: Sliders },
];

export function CorexMobileNav({
  activeTab,
  accent,
  onSelectTab,
}: CorexMobileNavProps) {
  const palette = COREX_ACCENTS[accent];

  return (
    <nav
      aria-label="Mobile Navigation"
      className="md:hidden fixed bottom-0 left-0 right-0 z-40 h-14 bg-[#090A0F]/90 backdrop-blur-md border-t border-white/[0.08] grid grid-cols-4 items-center px-1"
    >
      {MOBILE_TABS.map((item) => {
        const Icon = item.icon;
        const active = activeTab === item.id;
        return (
          <button
            key={item.id}
            type="button"
            onClick={() => onSelectTab(item.id)}
            className={`min-h-[44px] flex flex-col items-center justify-center gap-0.5 transition-colors cursor-pointer ${
              active ? 'text-white' : 'text-[#94A3B8]'
            }`}
          >
            <Icon
              className="w-5 h-5"
              style={active ? { color: palette.primaryHex } : undefined}
            />
            <span className="text-[10px] font-medium tracking-tight leading-none">
              {item.label}
            </span>
          </button>
        );
      })}
    </nav>
  );
}
