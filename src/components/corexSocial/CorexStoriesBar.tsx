import { useEffect, useMemo, useRef, useState } from 'react';
import {
  AlignCenter,
  AlignLeft,
  AlignRight,
  BadgeCheck,
  Check,
  ChevronLeft,
  ChevronRight,
  Copy,
  Film,
  Globe,
  Image as ImageIcon,
  Loader2,
  MoreHorizontal,
  Pause,
  Play,
  Plus,
  Send,
  Sparkles,
  Trash2,
  Type,
  Upload,
  Users,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';
import { GALLERY_PRESETS, STORY_GRADIENTS } from '../../constants/assets';
import type { CorexStory, CorexUser } from '../../data/corexSocialData';
import type { StoryFontStyle, StoryPrivacy, StoryTextAlign } from '../../types';
import { inferVideoMimeType, isVideoMediaUrl, uploadCorexMedia } from '../../utils/mediaUpload';
import { CorexAvatar } from './CorexAvatar';

export interface CreateStoryPayload {
  mediaUrl?: string;
  mediaType?: 'none' | 'image' | 'video';
  bgGradient?: string;
  caption: string;
  fontStyle?: StoryFontStyle;
  textAlign?: StoryTextAlign;
  sticker?: string;
  privacy?: StoryPrivacy;
}

interface CorexStoriesBarProps {
  currentUser: CorexUser;
  stories: CorexStory[];
  onAddStory: (payload: CreateStoryPayload) => void;
  onReplyToStory: (story: CorexStory, text: string) => void;
  onReactStory?: (storyId: string, emoji: string) => void;
  onDeleteStory?: (storyId: string) => void;
  onViewProfile: (userId: string) => void;
}

interface StoryAuthorGroup {
  authorId: string;
  authorName: string;
  authorVerified: boolean;
  authorGradient: string;
  authorAvatarUrl?: string;
  stories: CorexStory[];
  hasUnseen: boolean;
}

interface FloatingReaction {
  id: string;
  emoji: string;
  offsetX: number;
}

const SEEN_STORAGE_KEY = 'corex_seen_stories_v1';
const MUTED_STORAGE_KEY = 'corex_muted_stories_v1';

const STORY_BG_PRESETS = [
  'linear-gradient(135deg, #090A0F 0%, #0891B2 55%, #6D28D9 100%)',
  ...STORY_GRADIENTS,
  'linear-gradient(135deg, #0F172A 0%, #EC4899 55%, #8B5CF6 100%)',
];

const STORY_FONT_OPTIONS: Array<{ id: StoryFontStyle; label: string; className: string }> = [
  { id: 'display', label: 'Modern', className: 'font-display font-bold tracking-tight' },
  { id: 'serif', label: 'Classic', className: 'font-serif font-semibold italic' },
  { id: 'mono', label: 'Studio', className: 'font-mono font-bold tracking-wide' },
  {
    id: 'neon',
    label: 'Neon',
    className: 'font-display font-extrabold tracking-wide text-[#67E8F9] drop-shadow-[0_0_16px_rgba(34,211,238,0.85)]',
  },
];

const STORY_STICKERS = ['', '✨ Vibe', '🔥 Lit', '📍 Live', '🎵 Jamming', '☕ Chill', '💡 Idea'] as const;

const STORY_PRIVACY_OPTIONS: Array<{
  id: StoryPrivacy;
  label: string;
  desc: string;
}> = [
  { id: 'public', label: 'Public', desc: 'Anyone on Corex' },
  { id: 'friends', label: 'Friends', desc: 'Only your friends' },
  { id: 'close_friends', label: 'Close Friends', desc: 'Inner circle only' },
];

const STORY_QUICK_REACTIONS = ['👍', '❤️', '😂', '😮', '😢', '😡'] as const;

function readIdList(key: string): string[] {
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed.filter((x) => typeof x === 'string') : [];
  } catch {
    return [];
  }
}

function getFontClass(fontStyle?: StoryFontStyle): string {
  return (
    STORY_FONT_OPTIONS.find((f) => f.id === fontStyle)?.className ||
    STORY_FONT_OPTIONS[0].className
  );
}

function getAlignClass(align?: StoryTextAlign): string {
  if (align === 'left') return 'text-left items-start';
  if (align === 'right') return 'text-right items-end';
  return 'text-center items-center';
}

function getPrivacyLabel(privacy?: StoryPrivacy): string {
  if (privacy === 'close_friends') return 'Close Friends';
  if (privacy === 'friends') return 'Friends';
  return 'Public';
}

export function CorexStoriesBar({
  currentUser,
  stories,
  onAddStory,
  onReplyToStory,
  onReactStory,
  onDeleteStory,
  onViewProfile,
}: CorexStoriesBarProps) {
  const scrollRef = useRef<HTMLDivElement>(null);
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const swipeStartRef = useRef<{ x: number; y: number } | null>(null);
  const elapsedRef = useRef<number>(0);

  const [seenIds, setSeenIds] = useState<string[]>(() => readIdList(SEEN_STORAGE_KEY));
  const [mutedAuthorIds, setMutedAuthorIds] = useState<string[]>(() =>
    readIdList(MUTED_STORAGE_KEY)
  );

  // Active viewer position: group index + segment index within that author's stories
  const [viewerGroupIndex, setViewerGroupIndex] = useState<number | null>(null);
  const [viewerSegmentIndex, setViewerSegmentIndex] = useState<number>(0);
  const [progress, setProgress] = useState(0);

  // Viewer controls
  const [manualPaused, setManualPaused] = useState(false);
  const [holdPaused, setHoldPaused] = useState(false);
  const [hoverPaused, setHoverPaused] = useState(false);
  const [replyFocused, setReplyFocused] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const [soundMuted, setSoundMuted] = useState(false);
  const [viewerToast, setViewerToast] = useState<string | null>(null);
  const [floatingReactions, setFloatingReactions] = useState<FloatingReaction[]>([]);

  const [replyText, setReplyText] = useState('');
  const [replySent, setReplySent] = useState(false);

  // Creator Modal State
  const [createOpen, setCreateOpen] = useState(false);
  const [storyMode, setStoryMode] = useState<'photo' | 'text'>('photo');
  const [mediaUrl, setMediaUrl] = useState<string>(GALLERY_PRESETS[0].url);
  const [mediaType, setMediaType] = useState<'image' | 'video'>('image');
  const [uploadingMedia, setUploadingMedia] = useState(false);
  const [mediaError, setMediaError] = useState<string | null>(null);
  const [bgGradient, setBgGradient] = useState<string>(STORY_BG_PRESETS[0]);
  const [fontStyle, setFontStyle] = useState<StoryFontStyle>('display');
  const [textAlign, setTextAlign] = useState<StoryTextAlign>('center');
  const [sticker, setSticker] = useState<string>('');
  const [privacy, setPrivacy] = useState<StoryPrivacy>('friends');
  const [caption, setCaption] = useState('');

  // Persist seen / muted lists cleanly
  useEffect(() => {
    try {
      localStorage.setItem(SEEN_STORAGE_KEY, JSON.stringify(seenIds.slice(-150)));
    } catch {
      // ignore storage errors
    }
  }, [seenIds]);

  useEffect(() => {
    try {
      localStorage.setItem(MUTED_STORAGE_KEY, JSON.stringify(mutedAuthorIds.slice(-80)));
    } catch {
      // ignore storage errors
    }
  }, [mutedAuthorIds]);

  // Group stories by author, putting self stories first, then unseen groups, then seen groups
  const authorGroups = useMemo<StoryAuthorGroup[]>(() => {
    const seenSet = new Set(seenIds);
    const mutedSet = new Set(mutedAuthorIds);
    const map = new Map<string, StoryAuthorGroup>();

    stories.forEach((st) => {
      if (mutedSet.has(st.authorId) && st.authorId !== currentUser.id) return;
      const existing = map.get(st.authorId);
      const isSeen = seenSet.has(st.id) || Boolean(st.viewed) || st.authorId === currentUser.id;
      if (existing) {
        existing.stories.push(st);
        if (!isSeen) existing.hasUnseen = true;
      } else {
        map.set(st.authorId, {
          authorId: st.authorId,
          authorName: st.authorName,
          authorVerified: st.authorVerified,
          authorGradient: st.authorGradient,
          authorAvatarUrl: st.authorAvatarUrl,
          stories: [st],
          hasUnseen: !isSeen,
        });
      }
    });

    const list = Array.from(map.values());
    list.sort((a, b) => {
      if (a.authorId === currentUser.id && b.authorId !== currentUser.id) return -1;
      if (b.authorId === currentUser.id && a.authorId !== currentUser.id) return 1;
      if (a.hasUnseen !== b.hasUnseen) return a.hasUnseen ? -1 : 1;
      return 0;
    });
    return list;
  }, [stories, seenIds, mutedAuthorIds, currentUser.id]);

  const activeGroup =
    viewerGroupIndex !== null && authorGroups[viewerGroupIndex]
      ? authorGroups[viewerGroupIndex]
      : null;

  const activeStory =
    activeGroup && activeGroup.stories[viewerSegmentIndex]
      ? activeGroup.stories[viewerSegmentIndex]
      : null;

  const isPaused = manualPaused || holdPaused || hoverPaused || replyFocused || menuOpen;

  function showToast(msg: string) {
    setViewerToast(msg);
    window.setTimeout(() => {
      setViewerToast((curr) => (curr === msg ? null : curr));
    }, 2000);
  }

  function markStorySeen(storyId: string) {
    setSeenIds((prev) => (prev.includes(storyId) ? prev : [...prev, storyId]));
  }

  function openAuthorStoryGroup(groupIdx: number) {
    const group = authorGroups[groupIdx];
    if (!group) return;
    const seenSet = new Set(seenIds);
    const firstUnseenIdx = group.stories.findIndex((s) => !seenSet.has(s.id));
    elapsedRef.current = 0;
    setProgress(0);
    setManualPaused(false);
    setMenuOpen(false);
    setViewerGroupIndex(groupIdx);
    setViewerSegmentIndex(firstUnseenIdx >= 0 ? firstUnseenIdx : 0);
  }

  function closeViewer() {
    setViewerGroupIndex(null);
    setViewerSegmentIndex(0);
    setProgress(0);
    elapsedRef.current = 0;
    setManualPaused(false);
    setHoldPaused(false);
    setHoverPaused(false);
    setMenuOpen(false);
  }

  function goToNextSegment() {
    if (viewerGroupIndex === null || !activeGroup) return;
    elapsedRef.current = 0;
    setProgress(0);
    setMenuOpen(false);
    if (viewerSegmentIndex < activeGroup.stories.length - 1) {
      setViewerSegmentIndex(viewerSegmentIndex + 1);
    } else if (viewerGroupIndex < authorGroups.length - 1) {
      setViewerGroupIndex(viewerGroupIndex + 1);
      setViewerSegmentIndex(0);
    } else {
      closeViewer();
    }
  }

  function goToPrevSegment() {
    if (viewerGroupIndex === null || !activeGroup) return;
    elapsedRef.current = 0;
    setProgress(0);
    setMenuOpen(false);
    if (viewerSegmentIndex > 0) {
      setViewerSegmentIndex(viewerSegmentIndex - 1);
    } else if (viewerGroupIndex > 0) {
      const prevGroup = authorGroups[viewerGroupIndex - 1];
      setViewerGroupIndex(viewerGroupIndex - 1);
      setViewerSegmentIndex(Math.max(0, prevGroup.stories.length - 1));
    } else {
      setViewerSegmentIndex(0);
    }
  }

  // Mark active segment as seen whenever it opens/advances
  useEffect(() => {
    if (activeStory) {
      markStorySeen(activeStory.id);
    }
  }, [activeStory?.id]);

  // Reset elapsed timer when changing story
  useEffect(() => {
    elapsedRef.current = 0;
    setProgress(0);
  }, [viewerGroupIndex, viewerSegmentIndex]);

  // Sync HTML5 video play/pause & mute state
  useEffect(() => {
    const vid = videoRef.current;
    if (!vid) return;
    vid.muted = soundMuted;
    if (isPaused) {
      vid.pause();
    } else {
      void vid.play().catch(() => {});
    }
  }, [isPaused, soundMuted, activeStory?.id]);

  // Smooth 60fps progress bar supporting pause/resume
  useEffect(() => {
    if (!activeStory || viewerGroupIndex === null) return;
    if (isPaused) return;

    const duration = activeStory.mediaType === 'video' ? 10000 : 5800;
    let lastTs = performance.now();
    let rafId = 0;

    function tick(now: number) {
      const delta = now - lastTs;
      lastTs = now;
      elapsedRef.current = Math.min(duration, elapsedRef.current + delta);
      const pct = Math.min(100, (elapsedRef.current / duration) * 100);
      setProgress(pct);
      if (pct >= 100) {
        goToNextSegment();
        return;
      }
      rafId = requestAnimationFrame(tick);
    }

    rafId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafId);
  }, [activeStory?.id, viewerGroupIndex, viewerSegmentIndex, isPaused, authorGroups.length]);

  useEffect(() => {
    if (viewerGroupIndex === null && !createOpen) return;
    function onKey(e: KeyboardEvent) {
      if (e.key === 'Escape') {
        if (menuOpen) setMenuOpen(false);
        else {
          closeViewer();
          setCreateOpen(false);
        }
      } else if (viewerGroupIndex !== null && !replyFocused) {
        if (e.key === 'ArrowRight') goToNextSegment();
        else if (e.key === 'ArrowLeft') goToPrevSegment();
        else if (e.key === ' ') {
          e.preventDefault();
          setManualPaused((p) => !p);
        }
      }
    }
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [viewerGroupIndex, viewerSegmentIndex, createOpen, menuOpen, replyFocused, authorGroups.length]);

  function scrollStories(dir: -1 | 1) {
    scrollRef.current?.scrollBy({ left: dir * 240, behavior: 'smooth' });
  }

  async function handleFileUpload(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    setMediaError(null);
    setUploadingMedia(true);
    const kind = inferVideoMimeType(file) ? 'video' : 'image';
    try {
      const uploaded = await uploadCorexMedia(file, kind);
      setMediaUrl(uploaded.url);
      setMediaType(kind);
    } catch (err) {
      setMediaError(err instanceof Error ? err.message : 'Unable to upload story media.');
    } finally {
      setUploadingMedia(false);
    }
  }

  function handleCreateSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (uploadingMedia) return;
    const isPhotoOrVideo = storyMode === 'photo';
    const resolvedType: 'none' | 'image' | 'video' = isPhotoOrVideo
      ? mediaType === 'video' || isVideoMediaUrl(mediaUrl)
        ? 'video'
        : 'image'
      : 'none';

    onAddStory({
      mediaUrl: isPhotoOrVideo ? mediaUrl.trim() || GALLERY_PRESETS[0].url : undefined,
      mediaType: resolvedType,
      bgGradient: storyMode === 'text' ? bgGradient : undefined,
      caption: caption.trim() || (storyMode === 'text' ? 'Sharing a moment on Corex' : ''),
      fontStyle,
      textAlign,
      sticker: sticker || undefined,
      privacy,
    });

    setCaption('');
    setSticker('');
    setMediaError(null);
    setCreateOpen(false);
  }

  function handleSendStoryReply(e: React.FormEvent) {
    e.preventDefault();
    if (!activeStory || !replyText.trim()) return;
    onReplyToStory(activeStory, replyText.trim());
    setReplyText('');
    setReplySent(true);
    window.setTimeout(() => setReplySent(false), 1800);
  }

  function handleQuickReaction(emoji: string) {
    if (!activeStory) return;
    const id = `fx-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
    const offsetX = Math.round((Math.random() - 0.5) * 90);
    setFloatingReactions((prev) => [...prev.slice(-8), { id, emoji, offsetX }]);
    window.setTimeout(() => {
      setFloatingReactions((prev) => prev.filter((item) => item.id !== id));
    }, 1150);

    onReactStory?.(activeStory.id, emoji);
  }

  function handleMuteAuthor(authorId: string, authorName: string) {
    setMutedAuthorIds((prev) => (prev.includes(authorId) ? prev : [...prev, authorId]));
    setMenuOpen(false);
    closeViewer();
    showToast(`Muted ${authorName.split(' ')[0]}'s stories`);
  }

  function handleCopyStoryLink(storyId: string) {
    const url = `${window.location.origin}/?story=${encodeURIComponent(storyId)}`;
    void navigator.clipboard?.writeText(url).catch(() => {});
    setMenuOpen(false);
    showToast('Story link copied');
  }

  function handleDeleteActiveStory(storyId: string) {
    setMenuOpen(false);
    onDeleteStory?.(storyId);
    if (activeGroup && activeGroup.stories.length > 1) {
      if (viewerSegmentIndex >= activeGroup.stories.length - 1) {
        setViewerSegmentIndex(Math.max(0, activeGroup.stories.length - 2));
      }
    } else {
      closeViewer();
    }
  }

  // Aggregate reaction counts for activeStory
  const activeReactionSummary = useMemo(() => {
    const map = activeStory?.reactions || {};
    const counts = new Map<string, number>();
    Object.values(map).forEach((emoji) => {
      counts.set(emoji, (counts.get(emoji) || 0) + 1);
    });
    return {
      myEmoji: map[currentUser.id] || null,
      entries: Array.from(counts.entries()).sort((a, b) => b[1] - a[1]),
      total: Object.keys(map).length,
    };
  }, [activeStory?.reactions, currentUser.id]);

  return (
    <>
      <section
        aria-label="Stories"
        className="rounded-2xl bg-[var(--cx-surface)] border border-[var(--cx-border)] p-3 sm:p-4 relative group/stories"
      >
        {mutedAuthorIds.length > 0 && (
          <div className="flex items-center justify-end mb-2">
            <button
              type="button"
              onClick={() => setMutedAuthorIds([])}
              className="text-[11px] font-medium text-[#22D3EE] hover:underline cursor-pointer"
            >
              Restore {mutedAuthorIds.length} muted {mutedAuthorIds.length === 1 ? 'story' : 'stories'}
            </button>
          </div>
        )}

        <button
          type="button"
          aria-label="Previous stories"
          onClick={() => scrollStories(-1)}
          className="hidden md:flex opacity-0 group-hover/stories:opacity-100 transition-opacity absolute left-2 top-1/2 -translate-y-1/2 z-10 w-9 h-9 rounded-full bg-[#090A0F]/90 border border-white/[0.14] text-white items-center justify-center shadow-lg cursor-pointer"
        >
          <ChevronLeft className="w-4 h-4" />
        </button>
        <button
          type="button"
          aria-label="Next stories"
          onClick={() => scrollStories(1)}
          className="hidden md:flex opacity-0 group-hover/stories:opacity-100 transition-opacity absolute right-2 top-1/2 -translate-y-1/2 z-10 w-9 h-9 rounded-full bg-[#090A0F]/90 border border-white/[0.14] text-white items-center justify-center shadow-lg cursor-pointer"
        >
          <ChevronRight className="w-4 h-4" />
        </button>

        <div ref={scrollRef} className="flex gap-2.5 overflow-x-auto pb-1 cx-scroll scroll-smooth">
          {/* Create Story Card */}
          <button
            type="button"
            onClick={() => setCreateOpen(true)}
            className="relative w-28 sm:w-[116px] h-44 rounded-xl overflow-hidden bg-[var(--cx-input-bg)] border border-[var(--cx-border)] hover:border-cyan-400/50 shrink-0 flex flex-col group cursor-pointer text-left transition-colors"
          >
            <div className="h-[66%] w-full overflow-hidden flex items-center justify-center bg-gradient-to-br from-[#06B6D4]/25 via-[#10121A] to-[#8B5CF6]/25">
              <CorexAvatar
                name={currentUser.name}
                gradient={currentUser.avatarGradient}
                src={currentUser.avatarUrl}
                size="lg"
              />
            </div>
            <div className="relative flex-1 bg-[var(--cx-surface)] flex items-end justify-center pb-2.5 px-1.5">
              <span className="absolute -top-4 left-1/2 -translate-x-1/2 w-8 h-8 rounded-full bg-[#06B6D4] text-[#090A0F] border-[3px] border-[var(--cx-surface)] flex items-center justify-center shadow-[0_0_12px_rgba(34,211,238,0.45)] group-hover:scale-105 transition-transform">
                <Plus className="w-4 h-4 stroke-[2.6]" />
              </span>
              <span className="text-xs font-semibold text-[var(--cx-text)] text-center leading-tight">
                Add to Story
              </span>
            </div>
          </button>

          {/* Grouped Stories by Author */}
          {authorGroups.map((group, idx) => {
            const coverStory = group.stories[0];
            const isVideo =
              coverStory.mediaType === 'video' || isVideoMediaUrl(coverStory.mediaUrl);
            return (
              <button
                key={group.authorId}
                type="button"
                onClick={() => openAuthorStoryGroup(idx)}
                className={`relative w-28 sm:w-[116px] h-44 rounded-xl overflow-hidden shrink-0 group cursor-pointer text-left bg-[#090A0F] border transition-colors ${
                  group.hasUnseen
                    ? 'border-cyan-400/50 hover:border-[#22D3EE]'
                    : 'border-[var(--cx-border)] hover:border-white/30'
                }`}
                style={
                  !coverStory.mediaUrl && coverStory.bgGradient
                    ? { background: coverStory.bgGradient }
                    : undefined
                }
              >
                {coverStory.mediaUrl ? (
                  isVideo ? (
                    <video
                      src={coverStory.mediaUrl}
                      muted
                      playsInline
                      className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                    />
                  ) : (
                    <img
                      src={coverStory.mediaUrl}
                      alt={coverStory.caption || group.authorName}
                      referrerPolicy="no-referrer"
                      className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                    />
                  )
                ) : (
                  <div
                    className={`w-full h-full flex flex-col justify-center p-2.5 ${getAlignClass(
                      coverStory.textAlign
                    )}`}
                  >
                    {coverStory.sticker && (
                      <span className="mb-1 px-1.5 py-0.5 rounded-md bg-black/35 text-[9px] font-semibold text-white">
                        {coverStory.sticker}
                      </span>
                    )}
                    <span
                      className={`text-xs text-white line-clamp-4 leading-snug ${getFontClass(
                        coverStory.fontStyle
                      )}`}
                    >
                      {coverStory.caption}
                    </span>
                  </div>
                )}

                <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/15 to-black/25 pointer-events-none" />

                <div
                  className={`absolute top-2 left-2 rounded-full ${
                    group.hasUnseen
                      ? 'ring-2 ring-[#22D3EE] shadow-[0_0_12px_rgba(34,211,238,0.45)]'
                      : 'ring-2 ring-white/30 opacity-90'
                  }`}
                >
                  <CorexAvatar
                    name={group.authorName}
                    gradient={group.authorGradient}
                    src={group.authorAvatarUrl}
                    size="sm"
                  />
                </div>

                {group.stories.length > 1 && (
                  <span className="absolute top-2 right-2 px-1.5 py-0.5 rounded-md bg-black/65 border border-white/15 text-[10px] font-bold text-white tabular-nums">
                    {group.stories.length}
                  </span>
                )}

                <div className="absolute bottom-2.5 left-2.5 right-2.5 text-xs font-semibold text-white truncate">
                  {group.authorId === currentUser.id ? 'Your Story' : group.authorName}
                </div>
              </button>
            );
          })}
        </div>
      </section>

      {/* Create Story Modal */}
      {createOpen && (
        <div
          onClick={(e) => {
            if (e.target === e.currentTarget) setCreateOpen(false);
          }}
          className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-3 sm:p-4 overflow-y-auto"
        >
          <div className="w-full max-w-md rounded-2xl bg-[var(--cx-surface)] border border-[var(--cx-border)] shadow-2xl overflow-hidden my-auto">
            <div className="flex items-center justify-between px-4 py-3 border-b border-[var(--cx-border)]">
              <div className="flex items-center gap-2">
                <Sparkles className="w-4 h-4 text-[#22D3EE]" />
                <h3 className="font-display font-bold text-base text-[var(--cx-text)]">
                  Create Story
                </h3>
              </div>
              <button
                type="button"
                aria-label="Close"
                onClick={() => setCreateOpen(false)}
                className="min-h-[36px] min-w-[36px] rounded-xl bg-[var(--cx-input-bg)] border border-[var(--cx-border)] flex items-center justify-center text-[var(--cx-text)] cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleCreateSubmit} className="p-4 space-y-3.5 max-h-[82vh] overflow-y-auto cx-scroll">
              {/* Mode Switcher */}
              <div className="grid grid-cols-2 gap-1 p-1 rounded-xl bg-[var(--cx-input-bg)] border border-[var(--cx-border)]">
                <button
                  type="button"
                  onClick={() => setStoryMode('photo')}
                  className={`min-h-[38px] rounded-lg text-xs font-semibold flex items-center justify-center gap-1.5 cursor-pointer ${
                    storyMode === 'photo'
                      ? 'bg-[#06B6D4]/20 text-[#22D3EE] border border-cyan-400/30'
                      : 'text-[var(--cx-text-secondary)]'
                  }`}
                >
                  <ImageIcon className="w-4 h-4" />
                  Photo / Video
                </button>
                <button
                  type="button"
                  onClick={() => setStoryMode('text')}
                  className={`min-h-[38px] rounded-lg text-xs font-semibold flex items-center justify-center gap-1.5 cursor-pointer ${
                    storyMode === 'text'
                      ? 'bg-[#06B6D4]/20 text-[#22D3EE] border border-cyan-400/30'
                      : 'text-[var(--cx-text-secondary)]'
                  }`}
                >
                  <Type className="w-4 h-4" />
                  Text Story
                </button>
              </div>

              {storyMode === 'photo' ? (
                <div className="space-y-2.5">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-medium text-[var(--cx-text-secondary)]">
                      Preset, upload photo/video, or paste URL
                    </span>
                    <label className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#22D3EE] hover:underline cursor-pointer">
                      {uploadingMedia ? (
                        <>
                          <Loader2 className="w-3.5 h-3.5 animate-spin" />
                          <span>Uploading...</span>
                        </>
                      ) : (
                        <>
                          <Upload className="w-3.5 h-3.5" />
                          <span>Upload Media</span>
                        </>
                      )}
                      <input
                        type="file"
                        accept="image/*,video/mp4,video/webm,video/quicktime"
                        disabled={uploadingMedia}
                        onChange={(e) => void handleFileUpload(e)}
                        className="sr-only"
                      />
                    </label>
                  </div>

                  <div className="grid grid-cols-6 gap-1.5">
                    {GALLERY_PRESETS.map((p) => (
                      <button
                        key={p.url}
                        type="button"
                        onClick={() => {
                          setMediaUrl(p.url);
                          setMediaType('image');
                          setMediaError(null);
                        }}
                        className={`h-11 rounded-lg overflow-hidden border-2 cursor-pointer ${
                          mediaUrl === p.url ? 'border-[#22D3EE]' : 'border-transparent'
                        }`}
                      >
                        <img
                          src={p.url}
                          alt={p.label}
                          referrerPolicy="no-referrer"
                          className="w-full h-full object-cover"
                        />
                      </button>
                    ))}
                  </div>

                  <input
                    type="text"
                    value={mediaUrl}
                    onChange={(e) => {
                      const val = e.target.value;
                      setMediaUrl(val);
                      setMediaType(isVideoMediaUrl(val) ? 'video' : 'image');
                      setMediaError(null);
                    }}
                    placeholder="https://example.com/story.jpg or .mp4"
                    className="w-full min-h-[38px] rounded-xl bg-[var(--cx-input-bg)] border border-[var(--cx-border)] px-3 text-xs text-[var(--cx-text)] outline-none focus:border-cyan-400/50"
                  />

                  {mediaError && <p className="text-xs text-red-400">{mediaError}</p>}

                  {/* Live Photo/Video Preview */}
                  <div className="h-52 rounded-xl overflow-hidden border border-[var(--cx-border)] relative bg-black flex items-center justify-center">
                    {mediaType === 'video' || isVideoMediaUrl(mediaUrl) ? (
                      <video
                        src={mediaUrl}
                        autoPlay
                        loop
                        muted
                        playsInline
                        className="w-full h-full object-cover"
                      />
                    ) : (
                      <img
                        src={mediaUrl}
                        alt="Story preview"
                        referrerPolicy="no-referrer"
                        className="w-full h-full object-cover"
                      />
                    )}
                    {sticker && (
                      <span className="absolute top-3 left-3 px-2.5 py-1 rounded-full bg-black/65 border border-white/15 text-xs font-semibold text-white">
                        {sticker}
                      </span>
                    )}
                    {(mediaType === 'video' || isVideoMediaUrl(mediaUrl)) && (
                      <span className="absolute top-3 right-3 px-2 py-0.5 rounded-full bg-black/65 border border-white/15 text-[10px] font-semibold text-[#22D3EE] inline-flex items-center gap-1">
                        <Film className="w-3 h-3" /> Video
                      </span>
                    )}
                    {caption && (
                      <div
                        className={`absolute inset-x-0 bottom-0 p-3 bg-gradient-to-t from-black/85 to-transparent text-sm text-white flex flex-col ${getAlignClass(
                          textAlign
                        )}`}
                      >
                        <span className={getFontClass(fontStyle)}>{caption}</span>
                      </div>
                    )}
                  </div>
                </div>
              ) : (
                <div className="space-y-3">
                  {/* Live Text Story Preview */}
                  <div
                    className={`h-52 rounded-xl p-5 flex flex-col justify-center relative border border-white/10 ${getAlignClass(
                      textAlign
                    )}`}
                    style={{ background: bgGradient }}
                  >
                    {sticker && (
                      <span className="mb-2 px-2.5 py-1 rounded-full bg-black/40 border border-white/15 text-xs font-semibold text-white">
                        {sticker}
                      </span>
                    )}
                    <p
                      className={`text-lg text-white leading-snug break-words w-full ${getFontClass(
                        fontStyle
                      )}`}
                    >
                      {caption || 'Type your story highlight below...'}
                    </p>
                  </div>

                  {/* Gradient Presets */}
                  <div className="flex items-center gap-2 overflow-x-auto pb-1 cx-scroll">
                    {STORY_BG_PRESETS.map((g) => (
                      <button
                        key={g}
                        type="button"
                        onClick={() => setBgGradient(g)}
                        aria-label="Select gradient"
                        className={`w-7 h-7 rounded-full border-2 shrink-0 cursor-pointer transition-transform ${
                          bgGradient === g ? 'border-[#22D3EE] scale-110' : 'border-white/10'
                        }`}
                        style={{ background: g }}
                      />
                    ))}
                  </div>
                </div>
              )}

              {/* Typography & Alignment Controls */}
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-1">
                  {STORY_FONT_OPTIONS.map((f) => (
                    <button
                      key={f.id}
                      type="button"
                      onClick={() => setFontStyle(f.id)}
                      className={`min-h-[30px] px-2.5 rounded-lg text-[11px] font-semibold border cursor-pointer transition-colors ${
                        fontStyle === f.id
                          ? 'bg-[#06B6D4]/20 text-[#22D3EE] border-cyan-400/40'
                          : 'bg-[var(--cx-input-bg)] text-[var(--cx-text-secondary)] border-[var(--cx-border)]'
                      }`}
                    >
                      {f.label}
                    </button>
                  ))}
                </div>

                <div className="flex items-center gap-1 bg-[var(--cx-input-bg)] border border-[var(--cx-border)] rounded-lg p-0.5">
                  {(
                    [
                      { id: 'left' as const, Icon: AlignLeft },
                      { id: 'center' as const, Icon: AlignCenter },
                      { id: 'right' as const, Icon: AlignRight },
                    ] as const
                  ).map(({ id, Icon }) => (
                    <button
                      key={id}
                      type="button"
                      aria-label={`Align ${id}`}
                      onClick={() => setTextAlign(id)}
                      className={`w-7 h-7 rounded-md flex items-center justify-center cursor-pointer ${
                        textAlign === id
                          ? 'bg-[#06B6D4]/20 text-[#22D3EE]'
                          : 'text-[var(--cx-text-secondary)]'
                      }`}
                    >
                      <Icon className="w-3.5 h-3.5" />
                    </button>
                  ))}
                </div>
              </div>

              {/* Sticker / Mood Tags */}
              <div className="flex items-center gap-1.5 overflow-x-auto pb-0.5 cx-scroll">
                {STORY_STICKERS.map((stk) => {
                  const active = sticker === stk;
                  return (
                    <button
                      key={stk || 'none'}
                      type="button"
                      onClick={() => setSticker(stk)}
                      className={`min-h-[28px] px-2.5 rounded-full text-[11px] font-medium whitespace-nowrap border cursor-pointer transition-colors ${
                        active
                          ? 'bg-[#06B6D4]/20 text-[#22D3EE] border-cyan-400/40'
                          : 'bg-[var(--cx-input-bg)] text-[var(--cx-text-secondary)] border-[var(--cx-border)]'
                      }`}
                    >
                      {stk || 'No sticker'}
                    </button>
                  );
                })}
              </div>

              <input
                type="text"
                value={caption}
                onChange={(e) => setCaption(e.target.value)}
                maxLength={140}
                placeholder={
                  storyMode === 'text' ? 'Write something inspiring...' : 'Add a caption overlay...'
                }
                className="w-full min-h-[42px] rounded-xl bg-[var(--cx-input-bg)] border border-[var(--cx-border)] px-3.5 text-sm text-[var(--cx-text)] placeholder-[var(--cx-text-secondary)] outline-none focus:border-cyan-400/50"
              />

              {/* Audience Selector */}
              <div className="grid grid-cols-3 gap-1.5">
                {STORY_PRIVACY_OPTIONS.map((opt) => {
                  const active = privacy === opt.id;
                  return (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() => setPrivacy(opt.id)}
                      className={`p-2 rounded-xl border text-left cursor-pointer transition-colors ${
                        active
                          ? 'bg-[#06B6D4]/15 border-cyan-400/45 text-[#22D3EE]'
                          : 'bg-[var(--cx-input-bg)] border-[var(--cx-border)] text-[var(--cx-text-secondary)]'
                      }`}
                    >
                      <div className="text-[11px] font-semibold flex items-center justify-between">
                        <span>{opt.label}</span>
                        {active && <Check className="w-3 h-3" />}
                      </div>
                      <div className="text-[10px] opacity-75 truncate">{opt.desc}</div>
                    </button>
                  );
                })}
              </div>

              <div className="flex items-center justify-between text-[11px] text-[var(--cx-text-secondary)] px-0.5">
                <span>Stories stay live for 24 hours</span>
                <span className="text-[#22D3EE] font-medium">24h auto-expire</span>
              </div>

              <button
                type="submit"
                disabled={uploadingMedia}
                className="w-full min-h-[44px] rounded-xl bg-gradient-to-r from-[#06B6D4] to-[#0891B2] hover:brightness-110 disabled:opacity-45 text-white font-semibold text-sm cursor-pointer transition-all"
              >
                {uploadingMedia ? 'Uploading Story Media...' : 'Share to Story'}
              </button>
            </form>
          </div>
        </div>
      )}

      {/* Full-Screen 9:16 Story Viewer */}
      {activeStory && activeGroup && viewerGroupIndex !== null && (
        <div
          onClick={(e) => {
            if (e.target === e.currentTarget) closeViewer();
          }}
          className="fixed inset-0 z-50 bg-[#05060A]/95 backdrop-blur-md flex items-center justify-center p-2 sm:p-6"
        >
          {/* Close Button */}
          <button
            type="button"
            aria-label="Close story"
            onClick={closeViewer}
            className="absolute top-4 right-4 z-30 min-h-[42px] min-w-[42px] rounded-full bg-white/10 hover:bg-white/20 text-white flex items-center justify-center cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>

          {/* Desktop Prev / Next Author Arrows */}
          {viewerGroupIndex > 0 && (
            <button
              type="button"
              aria-label="Previous user story"
              onClick={() => {
                setViewerGroupIndex(viewerGroupIndex - 1);
                setViewerSegmentIndex(0);
              }}
              className="hidden md:flex absolute left-6 top-1/2 -translate-y-1/2 z-20 w-11 h-11 rounded-full bg-white/10 hover:bg-white/20 border border-white/15 text-white items-center justify-center cursor-pointer"
            >
              <ChevronLeft className="w-5 h-5" />
            </button>
          )}

          {viewerGroupIndex < authorGroups.length - 1 && (
            <button
              type="button"
              aria-label="Next user story"
              onClick={() => {
                setViewerGroupIndex(viewerGroupIndex + 1);
                setViewerSegmentIndex(0);
              }}
              className="hidden md:flex absolute right-6 top-1/2 -translate-y-1/2 z-20 w-11 h-11 rounded-full bg-white/10 hover:bg-white/20 border border-white/15 text-white items-center justify-center cursor-pointer"
            >
              <ChevronRight className="w-5 h-5" />
            </button>
          )}

          {/* 9:16 Story Stage */}
          <div
            onMouseEnter={() => setHoverPaused(true)}
            onMouseLeave={() => {
              setHoverPaused(false);
              setHoldPaused(false);
            }}
            onPointerDown={(e) => {
              swipeStartRef.current = { x: e.clientX, y: e.clientY };
            }}
            onPointerUp={(e) => {
              if (!swipeStartRef.current) return;
              const dx = e.clientX - swipeStartRef.current.x;
              const dy = e.clientY - swipeStartRef.current.y;
              swipeStartRef.current = null;
              if (Math.abs(dx) > 52 && Math.abs(dx) > Math.abs(dy) * 1.2) {
                if (dx < 0) goToNextSegment();
                else goToPrevSegment();
              } else if (dy > 90 && Math.abs(dy) > Math.abs(dx) * 1.5) {
                closeViewer();
              }
            }}
            className="relative w-full max-w-[410px] aspect-[9/16] max-h-[90vh] rounded-2xl overflow-hidden bg-[#10121A] border border-white/[0.14] shadow-2xl flex flex-col justify-between select-none"
          >
            {/* Background Media / Text */}
            {activeStory.mediaUrl ? (
              activeStory.mediaType === 'video' || isVideoMediaUrl(activeStory.mediaUrl) ? (
                <video
                  ref={videoRef}
                  src={activeStory.mediaUrl}
                  autoPlay
                  loop
                  playsInline
                  muted={soundMuted}
                  className="absolute inset-0 w-full h-full object-cover"
                />
              ) : (
                <img
                  src={activeStory.mediaUrl}
                  alt={activeStory.caption || activeStory.authorName}
                  referrerPolicy="no-referrer"
                  className="absolute inset-0 w-full h-full object-cover"
                />
              )
            ) : (
              <div
                className={`absolute inset-0 flex flex-col justify-center p-8 ${getAlignClass(
                  activeStory.textAlign
                )}`}
                style={{
                  background:
                    activeStory.bgGradient ||
                    'linear-gradient(135deg, #090A0F 0%, #0891B2 55%, #6D28D9 100%)',
                }}
              >
                {activeStory.sticker && (
                  <span className="mb-3 px-3 py-1 rounded-full bg-black/40 border border-white/15 text-xs font-semibold text-white">
                    {activeStory.sticker}
                  </span>
                )}
                <p
                  className={`text-2xl text-white leading-snug break-words w-full ${getFontClass(
                    activeStory.fontStyle
                  )}`}
                >
                  {activeStory.caption}
                </p>
              </div>
            )}

            <div className="absolute inset-0 bg-gradient-to-b from-black/75 via-transparent to-black/85 pointer-events-none" />

            {/* Multi-Segment Progress Bars + Header Controls */}
            <div className="relative z-20 p-3.5 space-y-3">
              <div
                className="grid gap-1"
                style={{
                  gridTemplateColumns: `repeat(${activeGroup.stories.length}, minmax(0, 1fr))`,
                }}
              >
                {activeGroup.stories.map((st, idx) => (
                  <button
                    key={st.id}
                    type="button"
                    aria-label={`Story segment ${idx + 1}`}
                    onClick={() => {
                      elapsedRef.current = 0;
                      setProgress(0);
                      setViewerSegmentIndex(idx);
                    }}
                    className="h-1.5 rounded-full bg-white/25 overflow-hidden cursor-pointer"
                  >
                    <div
                      className="h-full bg-[#22D3EE]"
                      style={{
                        width:
                          idx < viewerSegmentIndex
                            ? '100%'
                            : idx === viewerSegmentIndex
                            ? `${progress}%`
                            : '0%',
                      }}
                    />
                  </button>
                ))}
              </div>

              <div className="flex items-center justify-between gap-2">
                <button
                  type="button"
                  onClick={() => {
                    onViewProfile(activeStory.authorId);
                    closeViewer();
                  }}
                  className="flex items-center gap-2.5 text-left min-w-0 cursor-pointer"
                >
                  <CorexAvatar
                    name={activeStory.authorName}
                    gradient={activeStory.authorGradient}
                    src={activeStory.authorAvatarUrl}
                    size="sm"
                    storyRing
                  />
                  <div className="min-w-0">
                    <div className="flex items-center gap-1 text-sm font-semibold text-white truncate">
                      <span className="truncate">{activeStory.authorName}</span>
                      {activeStory.authorVerified && (
                        <BadgeCheck className="w-3.5 h-3.5 text-[#22D3EE] shrink-0" />
                      )}
                    </div>
                    <div className="flex items-center gap-1.5 text-[11px] text-white/75">
                      <span>{activeStory.createdAtLabel}</span>
                      <span>·</span>
                      <span className="inline-flex items-center gap-0.5">
                        {activeStory.privacy === 'friends' ||
                        activeStory.privacy === 'close_friends' ? (
                          <Users className="w-3 h-3" />
                        ) : (
                          <Globe className="w-3 h-3" />
                        )}
                        {getPrivacyLabel(activeStory.privacy)}
                      </span>
                    </div>
                  </div>
                </button>

                <div className="flex items-center gap-1 relative shrink-0">
                  <button
                    type="button"
                    aria-label={manualPaused ? 'Play story' : 'Pause story'}
                    onClick={() => setManualPaused((p) => !p)}
                    className="w-8 h-8 rounded-full bg-black/45 hover:bg-black/65 border border-white/15 text-white flex items-center justify-center cursor-pointer"
                  >
                    {manualPaused ? <Play className="w-3.5 h-3.5" /> : <Pause className="w-3.5 h-3.5" />}
                  </button>

                  <button
                    type="button"
                    aria-label={soundMuted ? 'Unmute audio' : 'Mute audio'}
                    onClick={() => setSoundMuted((m) => !m)}
                    className="w-8 h-8 rounded-full bg-black/45 hover:bg-black/65 border border-white/15 text-white flex items-center justify-center cursor-pointer"
                  >
                    {soundMuted ? (
                      <VolumeX className="w-3.5 h-3.5" />
                    ) : (
                      <Volume2 className="w-3.5 h-3.5" />
                    )}
                  </button>

                  <button
                    type="button"
                    aria-label="Story options"
                    onClick={() => setMenuOpen((o) => !o)}
                    className="w-8 h-8 rounded-full bg-black/45 hover:bg-black/65 border border-white/15 text-white flex items-center justify-center cursor-pointer"
                  >
                    <MoreHorizontal className="w-4 h-4" />
                  </button>

                  {menuOpen && (
                    <div className="absolute right-0 top-10 w-48 rounded-xl bg-[#10121A] border border-white/15 shadow-2xl p-1.5 space-y-1 z-30">
                      <button
                        type="button"
                        onClick={() => handleCopyStoryLink(activeStory.id)}
                        className="w-full min-h-[34px] px-2.5 rounded-lg hover:bg-white/10 text-xs text-white flex items-center gap-2 cursor-pointer"
                      >
                        <Copy className="w-3.5 h-3.5 text-[#22D3EE]" />
                        Copy story link
                      </button>

                      {activeStory.authorId === currentUser.id ? (
                        onDeleteStory && (
                          <button
                            type="button"
                            onClick={() => handleDeleteActiveStory(activeStory.id)}
                            className="w-full min-h-[34px] px-2.5 rounded-lg hover:bg-red-500/15 text-xs text-red-400 flex items-center gap-2 cursor-pointer"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                            Delete my story
                          </button>
                        )
                      ) : (
                        <button
                          type="button"
                          onClick={() =>
                            handleMuteAuthor(activeStory.authorId, activeStory.authorName)
                          }
                          className="w-full min-h-[34px] px-2.5 rounded-lg hover:bg-white/10 text-xs text-amber-300 flex items-center gap-2 cursor-pointer"
                        >
                          <VolumeX className="w-3.5 h-3.5" />
                          Mute {activeStory.authorName.split(' ')[0]}'s stories
                        </button>
                      )}
                    </div>
                  )}
                </div>
              </div>

              {isPaused && !menuOpen && (
                <div className="flex justify-center">
                  <span className="px-2.5 py-0.5 rounded-full bg-black/55 border border-white/15 text-[10px] font-medium text-white/80">
                    Paused
                  </span>
                </div>
              )}
            </div>

            {/* Tap Left / Right Navigation + Hold-to-Pause */}
            <div
              onPointerDown={() => setHoldPaused(true)}
              onPointerUp={() => setHoldPaused(false)}
              onPointerCancel={() => setHoldPaused(false)}
              className="relative z-10 flex-1 grid grid-cols-2"
            >
              <button
                type="button"
                aria-label="Previous story"
                onClick={goToPrevSegment}
                className="h-full w-full cursor-pointer"
              />
              <button
                type="button"
                aria-label="Next story"
                onClick={goToNextSegment}
                className="h-full w-full cursor-pointer"
              />
            </div>

            {/* Floating Emoji Particle Animations */}
            <div className="pointer-events-none absolute inset-x-0 bottom-24 flex justify-center z-20">
              <AnimatePresence>
                {floatingReactions.map((fx) => (
                  <motion.span
                    key={fx.id}
                    initial={{ opacity: 0, y: 10, x: fx.offsetX, scale: 0.6 }}
                    animate={{ opacity: [0, 1, 1, 0], y: -150, scale: [0.8, 1.35, 1.1] }}
                    exit={{ opacity: 0 }}
                    transition={{ duration: 1.1, ease: 'easeOut' }}
                    className="absolute text-3xl drop-shadow-[0_4px_12px_rgba(0,0,0,0.65)]"
                  >
                    {fx.emoji}
                  </motion.span>
                ))}
              </AnimatePresence>
            </div>

            {/* Caption, Stickers, Quick Emoji Reactions & Direct Story Reply */}
            <div className="relative z-20 p-3.5 space-y-2.5">
              {activeStory.mediaUrl && (activeStory.sticker || activeStory.caption) && (
                <div className={`flex flex-col gap-1.5 ${getAlignClass(activeStory.textAlign)}`}>
                  {activeStory.sticker && (
                    <span className="px-2.5 py-0.5 rounded-full bg-black/60 border border-white/15 text-xs font-semibold text-white">
                      {activeStory.sticker}
                    </span>
                  )}
                  {activeStory.caption && (
                    <p
                      className={`text-sm text-white drop-shadow w-full ${getFontClass(
                        activeStory.fontStyle
                      )}`}
                    >
                      {activeStory.caption}
                    </p>
                  )}
                </div>
              )}

              {/* Aggregated Reaction Summary Pills */}
              {activeReactionSummary.total > 0 && (
                <div className="flex items-center justify-center gap-1.5 flex-wrap">
                  {activeReactionSummary.entries.slice(0, 4).map(([emoji, count]) => (
                    <span
                      key={emoji}
                      className="px-2 py-0.5 rounded-full bg-black/55 border border-white/15 text-[11px] font-semibold text-white inline-flex items-center gap-1"
                    >
                      <span>{emoji}</span>
                      <span className="tabular-nums">{count}</span>
                    </span>
                  ))}
                </div>
              )}

              {/* Quick Emoji Reactions Bar */}
              <div className="flex items-center justify-between gap-1 px-2 py-1.5 rounded-full bg-black/50 border border-white/15 backdrop-blur-sm">
                {STORY_QUICK_REACTIONS.map((emoji) => {
                  const selected = activeReactionSummary.myEmoji === emoji;
                  return (
                    <button
                      key={emoji}
                      type="button"
                      onClick={() => handleQuickReaction(emoji)}
                      aria-label={`React ${emoji}`}
                      className={`w-9 h-9 rounded-full flex items-center justify-center text-lg transition-transform hover:scale-125 cursor-pointer ${
                        selected ? 'bg-[#06B6D4]/30 ring-1 ring-[#22D3EE] scale-110' : ''
                      }`}
                    >
                      {emoji}
                    </button>
                  );
                })}
              </div>

              {/* Direct Reply Bar */}
              {activeStory.authorId !== currentUser.id && (
                <form onSubmit={handleSendStoryReply} className="flex items-center gap-2">
                  <input
                    type="text"
                    value={replyText}
                    onFocus={() => setReplyFocused(true)}
                    onBlur={() => setReplyFocused(false)}
                    onChange={(e) => setReplyText(e.target.value)}
                    placeholder={`Reply to ${activeStory.authorName.split(' ')[0]}'s story...`}
                    className="flex-1 min-h-[40px] rounded-full bg-black/55 border border-white/20 px-4 text-xs text-white placeholder-white/60 outline-none focus:border-[#22D3EE]"
                  />
                  <button
                    type="submit"
                    aria-label="Send story reply"
                    className="min-h-[40px] min-w-[40px] rounded-full bg-[#06B6D4] text-[#090A0F] flex items-center justify-center cursor-pointer"
                  >
                    <Send className="w-4 h-4" />
                  </button>
                </form>
              )}

              {(replySent || viewerToast) && (
                <div className="text-center text-[11px] text-[#22D3EE] font-medium">
                  {viewerToast || 'Reply sent to Messenger'}
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </>
  );
}
