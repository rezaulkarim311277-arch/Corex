import { useEffect, useRef, useState } from 'react';
import { motion } from 'motion/react';
import {
  Bell,
  Film,
  Home,
  MessageCircle,
  Search,
  User,
  Users,
  UsersRound,
} from 'lucide-react';
import type { CorexNotification, CorexUser, SocialTab } from '../../data/corexSocialData';
import type { CloudSyncStatus } from '../../services/corexRealtime';
import { AnimatedAppTitle } from '../AnimatedAppTitle';
import { CorexAvatar } from './CorexAvatar';

interface CorexSocialHeaderProps {
  activeTab: SocialTab;
  onSelectTab: (tab: SocialTab, profileUserId?: string, groupId?: string) => void;
  onOpenSearch: () => void;
  onOpenMessenger: () => void;
  unreadChatsCount: number;
  notifications: CorexNotification[];
  onMarkNotificationRead: (id: string) => void;
  onMarkAllNotificationsRead: () => void;
  pendingRequestsCount: number;
  titleActive: boolean;
  titleRevealKey: number;
  onReplaySplash: () => void;
  onReplayHeader: () => void;
  syncStatus?: CloudSyncStatus;
  isLiveMode?: boolean;
  currentUser?: CorexUser;
  onOpenAuth?: () => void;
}

const DESKTOP_TABS: { id: SocialTab; label: string; icon: typeof Home }[] = [
  { id: 'home', label: 'Home', icon: Home },
  { id: 'friends', label: 'Friends', icon: Users },
  { id: 'reels', label: 'Reels', icon: Film },
  { id: 'groups', label: 'Groups', icon: UsersRound },
  { id: 'profile', label: 'Profile', icon: User },
];

export function CorexSocialHeader({
  activeTab,
  onSelectTab,
  onOpenSearch,
  onOpenMessenger,
  unreadChatsCount,
  notifications,
  onMarkNotificationRead,
  onMarkAllNotificationsRead,
  pendingRequestsCount,
  titleActive,
  titleRevealKey,
  onReplaySplash,
  onReplayHeader,
  syncStatus = 'local',
  isLiveMode = false,
  currentUser,
  onOpenAuth,
}: CorexSocialHeaderProps) {
  const [notifsOpen, setNotifsOpen] = useState(false);
  const notifContainerRef = useRef<HTMLDivElement>(null);
  const longPressTimerRef = useRef<number | null>(null);
  const didLongPressRef = useRef(false);

  const unreadNotifsCount = notifications.filter((n) => !n.read).length;

  useEffect(() => {
    if (!notifsOpen) return;
    function onOutside(e: MouseEvent) {
      if (notifContainerRef.current && !notifContainerRef.current.contains(e.target as Node)) {
        setNotifsOpen(false);
      }
    }
    function onKey(e: KeyboardEvent) {
      if (e.key === 'Escape') setNotifsOpen(false);
    }
    document.addEventListener('mousedown', onOutside);
    window.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('mousedown', onOutside);
      window.removeEventListener('keydown', onKey);
    };
  }, [notifsOpen]);

  function handleBrandPointerDown() {
    didLongPressRef.current = false;
    longPressTimerRef.current = window.setTimeout(() => {
      didLongPressRef.current = true;
      onReplaySplash();
    }, 480);
  }

  function handleBrandPointerUpOrLeave() {
    if (longPressTimerRef.current !== null) {
      clearTimeout(longPressTimerRef.current);
      longPressTimerRef.current = null;
    }
  }

  function handleBrandClick() {
    if (didLongPressRef.current) {
      didLongPressRef.current = false;
      return;
    }
    onSelectTab('home');
    onReplayHeader();
  }

  return (
    <header className="sticky top-0 z-40 h-12 md:h-16 bg-[var(--cx-bg-glass)] backdrop-blur-md border-b border-[var(--cx-border)]">
      <div className="max-w-[1280px] mx-auto h-full px-3 sm:px-6 flex items-center justify-between gap-4 sm:gap-6">
        {/* Left: Corex Geometric Mark + Animated Title (Tap = Home, Hold = Replay Intro) */}
        <button
          type="button"
          onPointerDown={handleBrandPointerDown}
          onPointerUp={handleBrandPointerUpOrLeave}
          onPointerLeave={handleBrandPointerUpOrLeave}
          onPointerCancel={handleBrandPointerUpOrLeave}
          onClick={handleBrandClick}
          title="Tap for Home · Hold to Replay Intro"
          aria-label="Corex Home (Hold to replay intro)"
          className="flex items-center gap-2.5 whitespace-nowrap shrink-0 cursor-pointer min-h-[44px] pr-1"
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
              stroke="#22D3EE"
              strokeWidth="2.1"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          </svg>
          <AnimatedAppTitle
            text="Corex"
            active={titleActive}
            revealKey={titleRevealKey}
            accent="cyan-violet"
          />
        </button>

        {/* Center: Desktop Navigation Tabs */}
        <nav
          aria-label="Primary"
          className="hidden md:flex items-center gap-6 lg:gap-7 text-sm font-medium h-full"
        >
          {DESKTOP_TABS.map((tab) => {
            const Icon = tab.icon;
            const isActive = activeTab === tab.id;
            const badge = tab.id === 'friends' ? pendingRequestsCount : 0;

            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => onSelectTab(tab.id)}
                className={`relative h-full px-1 flex items-center gap-2 whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                  isActive
                    ? 'text-[#22D3EE]'
                    : 'text-[var(--cx-text-secondary)] hover:text-[var(--cx-text)]'
                }`}
              >
                <Icon className="w-4 h-4" />
                <span>{tab.label}</span>
                {badge > 0 && (
                  <span className="min-w-[18px] h-[18px] px-1 rounded-full bg-[#06B6D4] text-[#090A0F] text-[10px] font-bold flex items-center justify-center tabular-nums">
                    {badge}
                  </span>
                )}
                {isActive && (
                  <motion.span
                    layoutId="corex-social-nav"
                    transition={{ type: 'spring', stiffness: 450, damping: 32 }}
                    className="absolute left-0 right-0 bottom-0 h-[2px] rounded-full bg-gradient-to-r from-[#22D3EE] to-[#8B5CF6]"
                  />
                )}
              </button>
            );
          })}
        </nav>

        {/* Right: Sync Indicator + Sleek Dark-Bordered Action Icon Buttons */}
        <div ref={notifContainerRef} className="flex items-center gap-2 shrink-0 relative">
          {onOpenAuth && (
            <button
              type="button"
              onClick={() => {
                if (isLiveMode && currentUser) {
                  onSelectTab('profile', currentUser.id);
                } else {
                  onOpenAuth();
                }
              }}
              title={
                syncStatus === 'synced'
                  ? 'Live · Cloud Firestore Sync active'
                  : syncStatus === 'connecting'
                  ? 'Connecting to Cloud Sync...'
                  : syncStatus === 'error'
                  ? 'Sync warning — click to review'
                  : 'Local Preview — Click to Sign in for Live Sync'
              }
              className={`min-h-[36px] px-2.5 rounded-xl border text-[11px] font-semibold inline-flex items-center gap-1.5 transition-colors cursor-pointer ${
                isLiveMode
                  ? 'bg-[var(--cx-surface)] border-cyan-400/35 hover:border-cyan-400/60 text-[var(--cx-text)]'
                  : 'bg-[#06B6D4]/15 border-cyan-400/40 hover:bg-[#06B6D4]/25 text-[#22D3EE]'
              }`}
            >
              <span
                className={`w-2 h-2 rounded-full shrink-0 ${
                  syncStatus === 'synced'
                    ? 'bg-emerald-400 shadow-[0_0_8px_rgba(52,211,153,0.7)]'
                    : syncStatus === 'connecting'
                    ? 'bg-[#22D3EE] animate-pulse'
                    : syncStatus === 'error'
                    ? 'bg-red-400'
                    : 'bg-amber-400'
                }`}
              />
              <span className="hidden sm:inline">
                {syncStatus === 'synced'
                  ? 'Live Sync'
                  : syncStatus === 'connecting'
                  ? 'Syncing'
                  : syncStatus === 'error'
                  ? 'Sync Issue'
                  : 'Sign In'}
              </span>
            </button>
          )}

          <button
            type="button"
            onClick={onOpenSearch}
            aria-label="Search Corex"
            title="Search (/)"
            className="min-h-[40px] min-w-[40px] rounded-xl bg-[var(--cx-surface)] border border-[var(--cx-border)] hover:border-cyan-400/50 text-[var(--cx-text)] flex items-center justify-center transition-colors cursor-pointer"
          >
            <Search className="w-4 h-4" />
          </button>

          <button
            type="button"
            onClick={onOpenMessenger}
            aria-label="Messages"
            title="Direct Messages"
            className="relative min-h-[40px] min-w-[40px] rounded-xl bg-[var(--cx-surface)] border border-[var(--cx-border)] hover:border-cyan-400/50 text-[var(--cx-text)] flex items-center justify-center transition-colors cursor-pointer"
          >
            <MessageCircle className="w-4 h-4" />
            {unreadChatsCount > 0 && (
              <span className="absolute -top-1.5 -right-1.5 min-w-[18px] h-[18px] px-1 rounded-full bg-[#06B6D4] text-[#090A0F] text-[10px] font-bold flex items-center justify-center tabular-nums shadow-sm">
                {unreadChatsCount}
              </span>
            )}
          </button>

          <button
            type="button"
            onClick={() => setNotifsOpen(!notifsOpen)}
            aria-label="Notifications"
            title="Notifications"
            className={`relative min-h-[40px] min-w-[40px] rounded-xl border flex items-center justify-center transition-colors cursor-pointer ${
              notifsOpen
                ? 'bg-[#06B6D4]/15 border-cyan-400/60 text-[#22D3EE]'
                : 'bg-[var(--cx-surface)] border-[var(--cx-border)] hover:border-cyan-400/50 text-[var(--cx-text)]'
            }`}
          >
            <Bell className="w-4 h-4" />
            {unreadNotifsCount > 0 && (
              <span className="absolute -top-1.5 -right-1.5 min-w-[18px] h-[18px] px-1 rounded-full bg-[#8B5CF6] text-white text-[10px] font-bold flex items-center justify-center tabular-nums shadow-sm">
                {unreadNotifsCount}
              </span>
            )}
          </button>

          {/* Notifications Dropdown */}
          {notifsOpen && (
            <div className="absolute right-0 top-12 w-80 sm:w-96 rounded-2xl bg-[var(--cx-surface)] border border-[var(--cx-border)] shadow-2xl p-3 z-50 max-h-[75vh] flex flex-col">
              <div className="flex items-center justify-between px-1 pb-2.5 border-b border-[var(--cx-border)]">
                <h3 className="font-display font-semibold text-sm text-[var(--cx-text)]">
                  Notifications
                </h3>
                {unreadNotifsCount > 0 && (
                  <button
                    type="button"
                    onClick={onMarkAllNotificationsRead}
                    className="text-xs font-medium text-[#22D3EE] hover:underline cursor-pointer"
                  >
                    Mark all read
                  </button>
                )}
              </div>

              <div className="mt-2 space-y-1 overflow-y-auto cx-scroll">
                {notifications.length === 0 ? (
                  <div className="py-8 text-center text-xs text-[var(--cx-text-secondary)]">
                    You are all caught up.
                  </div>
                ) : (
                  notifications.map((n) => (
                    <button
                      key={n.id}
                      type="button"
                      onClick={() => {
                        onMarkNotificationRead(n.id);
                        onSelectTab(n.targetTab, undefined, n.targetGroupId);
                        setNotifsOpen(false);
                      }}
                      className={`w-full flex items-start gap-3 p-2.5 rounded-xl text-left transition-colors cursor-pointer ${
                        n.read
                          ? 'hover:bg-[var(--cx-surface-hover)]'
                          : 'bg-[#06B6D4]/10 hover:bg-[#06B6D4]/15'
                      }`}
                    >
                      <CorexAvatar name={n.actorName} gradient={n.actorGradient} size="sm" />
                      <div className="flex-1 min-w-0">
                        <p className="text-xs sm:text-sm text-[var(--cx-text)] leading-snug">
                          <span className="font-semibold">{n.actorName}</span> {n.text}
                        </p>
                        <span className="text-[11px] text-[#22D3EE] mt-0.5 block">
                          {n.createdAtLabel}
                        </span>
                      </div>
                      {!n.read && (
                        <span className="w-2 h-2 rounded-full bg-[#22D3EE] mt-2 shrink-0" />
                      )}
                    </button>
                  ))
                )}
              </div>
            </div>
          )}
        </div>
      </div>
    </header>
  );
}
