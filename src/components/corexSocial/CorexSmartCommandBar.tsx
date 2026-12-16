import { useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import {
  BarChart3,
  Eye,
  MessageCircle,
  Moon,
  PenLine,
  Play,
  SlidersHorizontal,
  Sparkles,
  Sun,
  Wifi,
  WifiOff,
  X,
} from 'lucide-react';

export type HomeFeedFilter = 'for_you' | 'trending' | 'polls' | 'media';

interface CorexSmartCommandBarProps {
  themeMode: 'dark' | 'light';
  selfOnline: boolean;
  zenMode: boolean;
  homeFilter: HomeFeedFilter;
  unreadChatsCount: number;
  onQuickPost: () => void;
  onQuickPoll: () => void;
  onOpenMessenger: () => void;
  onToggleTheme: () => void;
  onTogglePresence: () => void;
  onToggleZenMode: () => void;
  onChangeHomeFilter: (filter: HomeFeedFilter) => void;
  onReplaySplash: () => void;
  onOpenSmartLab: () => void;
  onOpenAiAssistant: () => void;
}

const HOME_FILTER_OPTIONS: { id: HomeFeedFilter; label: string }[] = [
  { id: 'for_you', label: 'For You' },
  { id: 'trending', label: 'Trending' },
  { id: 'polls', label: 'Polls' },
  { id: 'media', label: 'Media' },
];

export function CorexSmartCommandBar({
  themeMode,
  selfOnline,
  zenMode,
  homeFilter,
  unreadChatsCount,
  onQuickPost,
  onQuickPoll,
  onOpenMessenger,
  onToggleTheme,
  onTogglePresence,
  onToggleZenMode,
  onChangeHomeFilter,
  onReplaySplash,
  onOpenSmartLab,
  onOpenAiAssistant,
}: CorexSmartCommandBarProps) {
  const [controlsOpen, setControlsOpen] = useState(false);
  const containerRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (!controlsOpen) return;
    function handleOutside(e: MouseEvent) {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setControlsOpen(false);
      }
    }
    function handleEsc(e: KeyboardEvent) {
      if (e.key === 'Escape') setControlsOpen(false);
    }
    document.addEventListener('mousedown', handleOutside);
    window.addEventListener('keydown', handleEsc);
    return () => {
      document.removeEventListener('mousedown', handleOutside);
      window.removeEventListener('keydown', handleEsc);
    };
  }, [controlsOpen]);

  return (
    <div
      ref={containerRef}
      className="fixed bottom-[72px] md:bottom-5 left-1/2 -translate-x-1/2 z-30 w-[calc(100%-1.5rem)] max-w-md pointer-events-none flex flex-col items-center gap-2"
    >
      <AnimatePresence>
        {controlsOpen && (
          <motion.div
            initial={{ opacity: 0, y: 12, scale: 0.96 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 10, scale: 0.96 }}
            transition={{ duration: 0.18, ease: [0.22, 1, 0.36, 1] }}
            role="dialog"
            aria-label="Smart Controls Drawer"
            className="pointer-events-auto w-full rounded-2xl bg-[var(--cx-surface)]/95 backdrop-blur-xl border border-cyan-400/25 shadow-[0_16px_48px_rgba(0,0,0,0.55)] p-3.5 space-y-3"
          >
            <div className="flex items-center justify-between border-b border-[var(--cx-border)] pb-2">
              <div className="flex items-center gap-2">
                <SlidersHorizontal className="w-4 h-4 text-[#22D3EE]" />
                <span className="font-display font-bold text-xs uppercase tracking-wider text-[var(--cx-text)]">
                  Smart Controls
                </span>
              </div>
              <button
                type="button"
                onClick={() => setControlsOpen(false)}
                aria-label="Close Smart Controls"
                className="w-7 h-7 rounded-lg bg-[var(--cx-input-bg)] border border-[var(--cx-border)] flex items-center justify-center text-[var(--cx-text-secondary)] hover:text-[var(--cx-text)] cursor-pointer"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            </div>

            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={onToggleTheme}
                className="min-h-[38px] px-3 rounded-xl bg-[var(--cx-input-bg)] border border-[var(--cx-border)] hover:border-cyan-400/40 flex items-center justify-between text-xs font-semibold text-[var(--cx-text)] cursor-pointer"
              >
                <span className="inline-flex items-center gap-2">
                  {themeMode === 'dark' ? (
                    <Moon className="w-3.5 h-3.5 text-[#22D3EE]" />
                  ) : (
                    <Sun className="w-3.5 h-3.5 text-amber-400" />
                  )}
                  <span>Theme</span>
                </span>
                <span className="text-[11px] text-[#22D3EE] capitalize">{themeMode}</span>
              </button>

              <button
                type="button"
                onClick={onTogglePresence}
                className="min-h-[38px] px-3 rounded-xl bg-[var(--cx-input-bg)] border border-[var(--cx-border)] hover:border-cyan-400/40 flex items-center justify-between text-xs font-semibold text-[var(--cx-text)] cursor-pointer"
              >
                <span className="inline-flex items-center gap-2">
                  {selfOnline ? (
                    <Wifi className="w-3.5 h-3.5 text-emerald-400" />
                  ) : (
                    <WifiOff className="w-3.5 h-3.5 text-amber-400" />
                  )}
                  <span>Status</span>
                </span>
                <span
                  className={`text-[11px] ${selfOnline ? 'text-emerald-400' : 'text-amber-400'}`}
                >
                  {selfOnline ? 'Active' : 'Away'}
                </span>
              </button>
            </div>

            <div className="space-y-1.5">
              <div className="text-[11px] font-semibold uppercase tracking-wider text-[var(--cx-text-secondary)]">
                Home Discovery Mode
              </div>
              <div className="grid grid-cols-4 gap-1 p-1 rounded-xl bg-[var(--cx-input-bg)] border border-[var(--cx-border)]">
                {HOME_FILTER_OPTIONS.map((opt) => (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => onChangeHomeFilter(opt.id)}
                    className={`min-h-[30px] px-1.5 rounded-lg text-[11px] font-semibold transition-colors cursor-pointer ${
                      homeFilter === opt.id
                        ? 'bg-[#06B6D4]/20 text-[#22D3EE]'
                        : 'text-[var(--cx-text-secondary)] hover:text-[var(--cx-text)]'
                    }`}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>
            </div>

            <div className="grid grid-cols-2 gap-2 pt-0.5">
              <button
                type="button"
                onClick={() => {
                  onToggleZenMode();
                  setControlsOpen(false);
                }}
                className={`min-h-[36px] px-2.5 rounded-xl border text-xs font-semibold inline-flex items-center justify-center gap-1.5 cursor-pointer ${
                  zenMode
                    ? 'bg-[#06B6D4]/20 border-cyan-400/40 text-[#22D3EE]'
                    : 'bg-[var(--cx-input-bg)] border-[var(--cx-border)] text-[var(--cx-text)] hover:border-cyan-400/35'
                }`}
              >
                <Eye className="w-3.5 h-3.5" />
                <span>{zenMode ? 'Exit Zen' : 'Zen Focus'}</span>
              </button>

              <button
                type="button"
                onClick={() => {
                  setControlsOpen(false);
                  onReplaySplash();
                }}
                className="min-h-[36px] px-2.5 rounded-xl bg-[var(--cx-input-bg)] border border-[var(--cx-border)] hover:border-cyan-400/35 text-xs font-semibold text-[var(--cx-text)] inline-flex items-center justify-center gap-1.5 cursor-pointer"
              >
                <Play className="w-3.5 h-3.5 text-[#22D3EE]" />
                <span>Intro</span>
              </button>

              <button
                type="button"
                onClick={() => {
                  setControlsOpen(false);
                  onOpenAiAssistant();
                }}
                className="min-h-[36px] px-2.5 rounded-xl bg-[#06B6D4]/15 border border-cyan-400/35 hover:bg-[#06B6D4]/25 text-xs font-semibold text-[#22D3EE] inline-flex items-center justify-center gap-1.5 cursor-pointer"
              >
                <Sparkles className="w-3.5 h-3.5" />
                <span>Corex AI</span>
              </button>

              <button
                type="button"
                onClick={() => {
                  setControlsOpen(false);
                  onOpenSmartLab();
                }}
                className="min-h-[36px] px-2.5 rounded-xl bg-[var(--cx-input-bg)] border border-[var(--cx-border)] hover:border-cyan-400/35 text-xs font-semibold text-[var(--cx-text)] inline-flex items-center justify-center gap-1.5 cursor-pointer"
              >
                <SlidersHorizontal className="w-3.5 h-3.5 text-[#22D3EE]" />
                <span>Smart Lab</span>
              </button>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Glassmorphic Floating Smart Command Bar */}
      <div
        role="toolbar"
        aria-label="Corex Quick Command Bar"
        className="pointer-events-auto inline-flex items-center gap-1 p-1.5 rounded-2xl bg-[#10121A]/85 backdrop-blur-xl border border-cyan-400/25 shadow-[0_8px_32px_rgba(6,182,212,0.16)]"
      >
        <button
          type="button"
          onClick={onQuickPost}
          className="min-h-[36px] px-2.5 sm:px-3 rounded-xl hover:bg-white/[0.08] text-xs font-semibold text-white inline-flex items-center gap-1.5 transition-colors cursor-pointer"
        >
          <PenLine className="w-3.5 h-3.5 text-[#22D3EE]" />
          <span>Post</span>
        </button>

        <button
          type="button"
          onClick={onQuickPoll}
          className="min-h-[36px] px-2.5 sm:px-3 rounded-xl hover:bg-white/[0.08] text-xs font-semibold text-white inline-flex items-center gap-1.5 transition-colors cursor-pointer"
        >
          <BarChart3 className="w-3.5 h-3.5 text-[#22D3EE]" />
          <span>Poll</span>
        </button>

        <button
          type="button"
          onClick={onOpenMessenger}
          className="relative min-h-[36px] px-2.5 sm:px-3 rounded-xl hover:bg-white/[0.08] text-xs font-semibold text-white inline-flex items-center gap-1.5 transition-colors cursor-pointer"
        >
          <MessageCircle className="w-3.5 h-3.5 text-[#22D3EE]" />
          <span>Chat</span>
          {unreadChatsCount > 0 && (
            <span className="min-w-[16px] h-4 px-1 rounded-md bg-[#06B6D4] text-[#090A0F] text-[10px] font-bold flex items-center justify-center tabular-nums">
              {unreadChatsCount > 9 ? '9+' : unreadChatsCount}
            </span>
          )}
        </button>

        <button
          type="button"
          onClick={onToggleZenMode}
          aria-pressed={zenMode}
          className={`min-h-[36px] px-2.5 sm:px-3 rounded-xl text-xs font-semibold inline-flex items-center gap-1.5 transition-colors cursor-pointer ${
            zenMode
              ? 'bg-[#06B6D4]/25 text-[#22D3EE] border border-cyan-400/35'
              : 'hover:bg-white/[0.08] text-white'
          }`}
        >
          <Eye className="w-3.5 h-3.5 text-[#22D3EE]" />
          <span>Zen</span>
        </button>

        <div className="w-px h-5 bg-white/10 mx-0.5" aria-hidden="true" />

        <button
          type="button"
          onClick={() => setControlsOpen((v) => !v)}
          aria-expanded={controlsOpen}
          aria-label="Open Smart Controls"
          className={`min-h-[36px] px-2.5 sm:px-3 rounded-xl text-xs font-semibold inline-flex items-center gap-1.5 transition-colors cursor-pointer ${
            controlsOpen
              ? 'bg-[#06B6D4] text-[#090A0F]'
              : 'bg-white/[0.06] hover:bg-white/[0.12] text-[#22D3EE]'
          }`}
        >
          <SlidersHorizontal className="w-3.5 h-3.5" />
          <span className="hidden sm:inline">Controls</span>
        </button>
      </div>
    </div>
  );
}
