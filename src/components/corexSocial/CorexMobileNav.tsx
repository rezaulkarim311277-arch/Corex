import { Film, Home, User, Users, UsersRound } from 'lucide-react';
import type { SocialTab } from '../../data/corexSocialData';

interface CorexMobileNavProps {
  activeTab: SocialTab;
  onSelectTab: (tab: SocialTab) => void;
  pendingRequestsCount: number;
}

const MOBILE_TABS: { id: SocialTab; label: string; icon: typeof Home }[] = [
  { id: 'home', label: 'Home', icon: Home },
  { id: 'friends', label: 'Friends', icon: Users },
  { id: 'reels', label: 'Reels', icon: Film },
  { id: 'groups', label: 'Groups', icon: UsersRound },
  { id: 'profile', label: 'Profile', icon: User },
];

export function CorexMobileNav({
  activeTab,
  onSelectTab,
  pendingRequestsCount,
}: CorexMobileNavProps) {
  return (
    <nav
      aria-label="Mobile Navigation"
      className="md:hidden fixed bottom-0 left-0 right-0 z-40 h-14 bg-[var(--cx-bg-glass)] backdrop-blur-md border-t border-[var(--cx-border)] grid grid-cols-5 items-center px-1"
    >
      {MOBILE_TABS.map((item) => {
        const Icon = item.icon;
        const active = activeTab === item.id;
        const badge = item.id === 'friends' ? pendingRequestsCount : 0;

        return (
          <button
            key={item.id}
            type="button"
            onClick={() => onSelectTab(item.id)}
            className={`relative min-h-[44px] flex flex-col items-center justify-center gap-0.5 transition-colors cursor-pointer ${
              active ? 'text-[#22D3EE]' : 'text-[var(--cx-text-secondary)]'
            }`}
          >
            <div className="relative">
              <Icon className="w-5 h-5" strokeWidth={active ? 2.3 : 1.9} />
              {badge > 0 && (
                <span className="absolute -top-1 -right-2 min-w-[15px] h-[15px] px-1 rounded-full bg-[#06B6D4] text-[#090A0F] text-[9px] font-bold flex items-center justify-center tabular-nums">
                  {badge}
                </span>
              )}
            </div>
            <span className="text-[10px] font-medium tracking-tight leading-none">
              {item.label}
            </span>
          </button>
        );
      })}
    </nav>
  );
}
