import { useEffect, useMemo, useRef, useState } from 'react';
import {
  Bookmark,
  Check,
  ChevronDown,
  ChevronUp,
  Film,
  Heart,
  MessageCircle,
  Music,
  Pause,
  Play,
  Plus,
  Send,
  Share2,
  ThumbsUp,
  Trash2,
  Tv,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react';
import { collection, limit, onSnapshot, query, where } from 'firebase/firestore';
import { GALLERY_PRESETS, MESSENGER_NOTE_SONGS, WATCH_REELS } from '../constants/assets';
import { db, handleFirestoreError, OperationType } from '../firebase';
import {
  addReelComment,
  createReel,
  deleteReel,
  formatRelativeTime,
  shareReelToFeed,
  toggleReelLike,
} from '../services/fbService';
import type { Post, ReelCategory, ReelComment, ReelDoc, UserProfile } from '../types';
import { Avatar } from './Avatar';
import { PostCard } from './PostCard';

interface WatchViewProps {
  currentUser: UserProfile;
  reels: ReelDoc[];
  videoPosts: Post[];
  savedIds: Set<string>;
  initialReelId?: string | null;
  onViewProfile: (uid: string) => void;
}

export interface UnifiedReel {
  id: string;
  authorId: string;
  authorName: string;
  authorPhoto: string;
  title: string;
  category: ReelCategory;
  posterUrl: string;
  videoUrl?: string;
  audioTitle: string;
  durationSec: number;
  likesCount: number;
  commentsCount: number;
  sharesCount: number;
  viewsLabel?: string;
  palette: [string, string, string];
  isCurated: boolean;
}

function formatCompact(num: number): string {
  if (num >= 1000000) return `${(num / 1000000).toFixed(1)}M`;
  if (num >= 1000) return `${(num / 1000).toFixed(1)}K`;
  return String(num);
}

function ReelMediaStage({
  reel,
  playing,
  muted,
  onTogglePlay,
  onDoubleTapLike,
  onProgress,
}: {
  reel: UnifiedReel;
  playing: boolean;
  muted: boolean;
  onTogglePlay: () => void;
  onDoubleTapLike: () => void;
  onProgress: (pct: number) => void;
}) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const videoRef = useRef<HTMLVideoElement>(null);
  const lastTapRef = useRef<number>(0);

  // Real <video> sync if videoUrl exists
  useEffect(() => {
    const vid = videoRef.current;
    if (!vid || !reel.videoUrl) return;
    vid.muted = muted;
    if (playing) {
      vid.play().catch(() => {});
    } else {
      vid.pause();
    }
  }, [playing, muted, reel.id, reel.videoUrl]);

  // High-FPS animated 9:16 canvas for photo/curated reels
  useEffect(() => {
    if (reel.videoUrl) return;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const img = new Image();
    img.src = reel.posterUrl;
    let rafId = 0;
    let lastTime = performance.now();
    let elapsed = 0;

    function drawFrame(now: number) {
      if (!ctx || !canvas) return;
      const dt = (now - lastTime) / 1000;
      lastTime = now;

      if (playing) {
        elapsed = (elapsed + dt) % reel.durationSec;
        onProgress((elapsed / reel.durationSec) * 100);
      }

      const w = canvas.width;
      const h = canvas.height;
      ctx.clearRect(0, 0, w, h);

      if (img.complete && img.naturalWidth > 0) {
        // Cover scaling for vertical 9:16 canvas
        const scaleBase = Math.max(w / img.naturalWidth, h / img.naturalHeight);
        const zoom = 1 + Math.sin((elapsed / reel.durationSec) * Math.PI * 2) * 0.05 + 0.05;
        const dw = img.naturalWidth * scaleBase * zoom;
        const dh = img.naturalHeight * scaleBase * zoom;
        const dx = (w - dw) / 2 + Math.cos(elapsed * 0.7) * 14;
        const dy = (h - dh) / 2 + Math.sin(elapsed * 0.5) * 10;
        ctx.drawImage(img, dx, dy, dw, dh);
      } else {
        const grad = ctx.createLinearGradient(0, 0, w, h);
        grad.addColorStop(0, reel.palette[0]);
        grad.addColorStop(0.5, reel.palette[1]);
        grad.addColorStop(1, reel.palette[2]);
        ctx.fillStyle = grad;
        ctx.fillRect(0, 0, w, h);
      }

      // Top & bottom Facebook Reels legibility scrims
      const topScrim = ctx.createLinearGradient(0, 0, 0, h * 0.25);
      topScrim.addColorStop(0, 'rgba(0,0,0,0.45)');
      topScrim.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = topScrim;
      ctx.fillRect(0, 0, w, h * 0.25);

      const botScrim = ctx.createLinearGradient(0, h * 0.55, 0, h);
      botScrim.addColorStop(0, 'rgba(0,0,0,0)');
      botScrim.addColorStop(1, 'rgba(0,0,0,0.78)');
      ctx.fillStyle = botScrim;
      ctx.fillRect(0, h * 0.55, w, h * 0.45);

      // Subtle animated sparkles when playing
      if (playing) {
        ctx.save();
        ctx.globalAlpha = 0.28;
        ctx.fillStyle = '#FFFFFF';
        for (let i = 0; i < 14; i++) {
          const px = ((i * 53 + elapsed * 28) % (w + 30)) - 15;
          const py = h * 0.18 + Math.sin(elapsed * 1.4 + i) * 65 + (i % 4) * 95;
          ctx.beginPath();
          ctx.arc(px, py, 1.5 + (i % 3), 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.restore();
        rafId = requestAnimationFrame(drawFrame);
      }
    }

    img.onload = () => drawFrame(performance.now());
    drawFrame(performance.now());
    if (playing) {
      rafId = requestAnimationFrame(drawFrame);
    }

    return () => cancelAnimationFrame(rafId);
  }, [playing, reel.id, reel.posterUrl, reel.durationSec, reel.videoUrl]);

  function handleTap() {
    const now = Date.now();
    if (now - lastTapRef.current < 260) {
      onDoubleTapLike();
    } else {
      onTogglePlay();
    }
    lastTapRef.current = now;
  }

  return (
    <div onClick={handleTap} className="absolute inset-0 w-full h-full cursor-pointer select-none">
      {reel.videoUrl ? (
        <video
          ref={videoRef}
          src={reel.videoUrl}
          poster={reel.posterUrl}
          playsInline
          loop
          muted={muted}
          onTimeUpdate={(e) => {
            const v = e.currentTarget;
            if (v.duration > 0) onProgress((v.currentTime / v.duration) * 100);
          }}
          className="w-full h-full object-cover"
        />
      ) : (
        <canvas ref={canvasRef} width={540} height={960} className="w-full h-full object-cover" />
      )}
    </div>
  );
}

export function WatchView({
  currentUser,
  reels,
  videoPosts,
  savedIds,
  initialReelId,
  onViewProfile,
}: WatchViewProps) {
  const [viewMode, setViewMode] = useState<'reels' | 'videos'>('reels');
  const [category, setCategory] = useState<'All' | ReelCategory>('All');
  const [activeIndex, setActiveIndex] = useState(0);
  const [playing, setPlaying] = useState(true);
  const [muted, setMuted] = useState(true);
  const [progress, setProgress] = useState(0);
  const [doubleTapHeart, setDoubleTapHeart] = useState(false);
  const [shareToast, setShareToast] = useState<string | null>(null);

  // Interactive Reels states
  const [commentsOpen, setCommentsOpen] = useState(false);
  const [commentText, setCommentText] = useState('');
  const [reelComments, setReelComments] = useState<ReelComment[]>([]);
  const [curatedCommentsMap, setCuratedCommentsMap] = useState<Record<string, ReelComment[]>>({});
  const [likedIds, setLikedIds] = useState<Record<string, boolean>>({});
  const [curatedLikeDelta, setCuratedLikeDelta] = useState<Record<string, number>>({});
  const [followedCreators, setFollowedCreators] = useState<Record<string, boolean>>({});
  const [savedReels, setSavedReels] = useState<Record<string, boolean>>({});

  // Create Reel Modal
  const [createOpen, setCreateOpen] = useState(false);
  const [newTitle, setNewTitle] = useState('');
  const [newCategory, setNewCategory] = useState<ReelCategory>('For You');
  const [newPosterUrl, setNewPosterUrl] = useState<string>(GALLERY_PRESETS[0].url);
  const [newVideoUrl, setNewVideoUrl] = useState('');
  const [newAudioTitle, setNewAudioTitle] = useState<string>(MESSENGER_NOTE_SONGS[0]);
  const [newDuration, setNewDuration] = useState(25);
  const [submittingReel, setSubmittingReel] = useState(false);

  const unifiedReels: UnifiedReel[] = useMemo(() => {
    const dbReels: UnifiedReel[] = reels.map((r) => ({
      id: r.id,
      authorId: r.authorId,
      authorName: r.authorName,
      authorPhoto: r.authorPhoto,
      title: r.title,
      category: r.category,
      posterUrl: r.posterUrl,
      videoUrl: r.videoUrl,
      audioTitle: r.audioTitle,
      durationSec: r.durationSec,
      likesCount: r.likesCount,
      commentsCount: r.commentsCount,
      sharesCount: r.sharesCount,
      palette: ['#1877F2', '#0A52B5', '#090D16'],
      isCurated: false,
    }));

    const starterReels: UnifiedReel[] = WATCH_REELS.map((w) => ({
      id: w.id,
      authorId: w.id,
      authorName: w.creatorName,
      authorPhoto: w.posterUrl,
      title: w.title,
      category: w.category,
      posterUrl: w.posterUrl,
      audioTitle: `Original audio · ${w.creatorName}`,
      durationSec: w.durationSec,
      likesCount: w.likes + (curatedLikeDelta[w.id] || 0),
      commentsCount: w.comments + (curatedCommentsMap[w.id]?.length || 0),
      sharesCount: 120,
      viewsLabel: w.viewsLabel,
      palette: w.palette,
      isCurated: true,
    }));

    const combined = [...dbReels, ...starterReels];
    if (category === 'All') return combined;
    return combined.filter((r) => r.category === category);
  }, [reels, category, curatedLikeDelta, curatedCommentsMap]);

  // Jump to initialReelId if navigated from Home Reels strip
  useEffect(() => {
    if (!initialReelId || unifiedReels.length === 0) return;
    const idx = unifiedReels.findIndex((r) => r.id === initialReelId);
    if (idx >= 0) {
      setActiveIndex(idx);
      setViewMode('reels');
    }
  }, [initialReelId, unifiedReels.length]);

  useEffect(() => {
    if (activeIndex >= unifiedReels.length && unifiedReels.length > 0) {
      setActiveIndex(0);
    }
  }, [unifiedReels.length, activeIndex]);

  const activeReel = unifiedReels[activeIndex] || null;

  // Subscribe to comments & own like state when viewing a Firestore Reel
  useEffect(() => {
    if (!activeReel || activeReel.isCurated) {
      setReelComments([]);
      return;
    }

    const qComments = query(
      collection(db, 'reels', activeReel.id, 'comments'),
      where('reelId', '==', activeReel.id),
      limit(60)
    );
    const unsubComments = onSnapshot(
      qComments,
      (snap) => {
        const list = snap.docs.map((d) => ({ id: d.id, ...d.data() } as ReelComment));
        list.sort((a, b) => (b.createdAt?.toMillis?.() ?? 0) - (a.createdAt?.toMillis?.() ?? 0));
        setReelComments(list);
      },
      (err) => handleFirestoreError(err, OperationType.LIST, `reels/${activeReel.id}/comments`)
    );

    const qLikes = query(
      collection(db, 'reels', activeReel.id, 'likes'),
      where('reelId', '==', activeReel.id),
      limit(60)
    );
    const unsubLikes = onSnapshot(
      qLikes,
      (snap) => {
        const hasMine = snap.docs.some((d) => d.id === currentUser.uid);
        setLikedIds((prev) => ({ ...prev, [activeReel.id]: hasMine }));
      },
      () => {}
    );

    return () => {
      unsubComments();
      unsubLikes();
    };
  }, [activeReel?.id, activeReel?.isCurated, currentUser.uid]);

  // Keyboard ArrowUp/ArrowDown Reels navigation
  useEffect(() => {
    if (viewMode !== 'reels' || createOpen) return;
    function onKeyDown(e: KeyboardEvent) {
      const tag = (e.target as HTMLElement)?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA') return;
      if (e.key === 'ArrowDown' && activeIndex < unifiedReels.length - 1) {
        e.preventDefault();
        setActiveIndex((i) => i + 1);
        setProgress(0);
      } else if (e.key === 'ArrowUp' && activeIndex > 0) {
        e.preventDefault();
        setActiveIndex((i) => i - 1);
        setProgress(0);
      }
    }
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [viewMode, activeIndex, unifiedReels.length, createOpen]);

  async function handleToggleLike(reel: UnifiedReel, forceLike = false) {
    const currentlyLiked = Boolean(likedIds[reel.id]);
    if (forceLike && currentlyLiked) return;

    if (reel.isCurated) {
      setLikedIds((prev) => ({ ...prev, [reel.id]: !currentlyLiked }));
      setCuratedLikeDelta((prev) => ({
        ...prev,
        [reel.id]: (prev[reel.id] || 0) + (currentlyLiked ? -1 : 1),
      }));
    } else {
      await toggleReelLike(reel.id, currentUser.uid, currentlyLiked);
    }
  }

  function handleDoubleTapLike() {
    if (!activeReel) return;
    setDoubleTapHeart(true);
    window.setTimeout(() => setDoubleTapHeart(false), 700);
    handleToggleLike(activeReel, true);
  }

  async function handleSendComment(e: React.FormEvent) {
    e.preventDefault();
    if (!activeReel || !commentText.trim()) return;
    const val = commentText.trim();
    setCommentText('');

    if (activeReel.isCurated) {
      const localCmt: ReelComment = {
        id: `local_${Date.now()}`,
        reelId: activeReel.id,
        authorId: currentUser.uid,
        authorName: currentUser.displayName,
        authorPhoto: currentUser.photoURL,
        text: val,
      };
      setCuratedCommentsMap((prev) => ({
        ...prev,
        [activeReel.id]: [localCmt, ...(prev[activeReel.id] || [])],
      }));
    } else {
      await addReelComment(activeReel.id, currentUser, val);
    }
  }

  async function handleShareReel(reel: UnifiedReel) {
    await shareReelToFeed(
      {
        id: reel.id,
        authorName: reel.authorName,
        title: reel.title,
        posterUrl: reel.posterUrl,
        videoUrl: reel.videoUrl,
        isCurated: reel.isCurated,
      },
      currentUser
    );
    setShareToast('Reel shared to your News Feed!');
    window.setTimeout(() => setShareToast(null), 2600);
  }

  async function handlePublishReel(e: React.FormEvent) {
    e.preventDefault();
    if (!newTitle.trim() || submittingReel) return;
    setSubmittingReel(true);
    try {
      const rid = await createReel(currentUser, {
        title: newTitle.trim(),
        category: newCategory,
        posterUrl: newPosterUrl.trim() || GALLERY_PRESETS[0].url,
        videoUrl: newVideoUrl.trim() || undefined,
        audioTitle: newAudioTitle.trim() || `Original audio · ${currentUser.displayName}`,
        durationSec: newDuration,
      });
      setCreateOpen(false);
      setNewTitle('');
      setNewVideoUrl('');
      setCategory('All');
      setViewMode('reels');
      if (rid) setActiveIndex(0);
    } finally {
      setSubmittingReel(false);
    }
  }

  const displayedComments = activeReel?.isCurated
    ? curatedCommentsMap[activeReel.id] || []
    : reelComments;

  return (
    <div className="min-h-[calc(100vh-3.5rem)] bg-[#F0F2F5] dark:bg-[#18191A]">
      {/* Top Facebook Watch & Reels Bar */}
      <div className="bg-white dark:bg-[#242526] border-b border-[#E4E6EB] dark:border-[#3E4042] px-3 sm:px-6 py-2.5">
        <div className="max-w-6xl mx-auto flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setViewMode('reels')}
              className={`flex items-center gap-2 px-4 py-2 rounded-full text-sm font-semibold transition cursor-pointer ${
                viewMode === 'reels'
                  ? 'bg-[#E7F3FF] dark:bg-[#263951] text-[#1877F2]'
                  : 'text-[#65676B] dark:text-[#B0B3B8] hover:bg-[#F2F3F5] dark:hover:bg-[#3A3B3C]'
              }`}
            >
              <Film className="w-4 h-4" />
              <span>Reels</span>
            </button>
            <button
              type="button"
              onClick={() => setViewMode('videos')}
              className={`flex items-center gap-2 px-4 py-2 rounded-full text-sm font-semibold transition cursor-pointer ${
                viewMode === 'videos'
                  ? 'bg-[#E7F3FF] dark:bg-[#263951] text-[#1877F2]'
                  : 'text-[#65676B] dark:text-[#B0B3B8] hover:bg-[#F2F3F5] dark:hover:bg-[#3A3B3C]'
              }`}
            >
              <Tv className="w-4 h-4" />
              <span>Video Feed</span>
            </button>
          </div>

          <div className="flex items-center gap-2 flex-wrap">
            {viewMode === 'reels' &&
              (['All', 'For You', 'Travel', 'Tech', 'Music', 'Comedy'] as const).map((cat) => (
                <button
                  key={cat}
                  type="button"
                  onClick={() => {
                    setCategory(cat);
                    setActiveIndex(0);
                  }}
                  className={`px-3 py-1.5 rounded-full text-xs font-semibold cursor-pointer ${
                    category === cat
                      ? 'bg-[#1877F2] text-white'
                      : 'bg-[#F0F2F5] dark:bg-[#3A3B3C] text-[#050505] dark:text-[#E4E6EB] hover:brightness-95'
                  }`}
                >
                  {cat}
                </button>
              ))}

            <button
              type="button"
              onClick={() => setCreateOpen(true)}
              className="flex items-center gap-1.5 px-3.5 py-1.5 rounded-full bg-gradient-to-r from-[#FF4D6D] to-[#FF758F] hover:brightness-105 text-white text-xs font-semibold shadow-sm cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              <span>Create reel</span>
            </button>
          </div>
        </div>
      </div>

      {/* FACEBOOK REELS VERTICAL 9:16 THEATER */}
      {viewMode === 'reels' && (
        <div className="bg-[#0B0C0E] min-h-[calc(100vh-7.5rem)] py-4 px-2 sm:px-6 flex items-center justify-center relative">
          {shareToast && (
            <div className="fixed top-20 left-1/2 -translate-x-1/2 z-50 px-4 py-2 rounded-full bg-emerald-600 text-white text-xs font-semibold shadow-xl flex items-center gap-1.5">
              <Check className="w-4 h-4" />
              <span>{shareToast}</span>
            </div>
          )}

          {!activeReel ? (
            <div className="text-center text-white/80 space-y-3 p-8">
              <Film className="w-12 h-12 mx-auto text-white/50" />
              <div className="font-display font-bold text-lg">No Reels in this category</div>
              <button
                type="button"
                onClick={() => setCategory('All')}
                className="px-4 py-2 rounded-full bg-[#1877F2] text-white text-xs font-semibold cursor-pointer"
              >
                Show All Reels
              </button>
            </div>
          ) : (
            <div className="flex items-center justify-center gap-4 w-full max-w-5xl">
              {/* Left Prev/Next Controls on Desktop */}
              <div className="hidden md:flex flex-col items-center gap-3">
                <button
                  type="button"
                  disabled={activeIndex === 0}
                  onClick={() => {
                    setActiveIndex((i) => Math.max(0, i - 1));
                    setProgress(0);
                  }}
                  title="Previous Reel (Arrow Up)"
                  className="w-11 h-11 rounded-full bg-white/15 hover:bg-white/25 disabled:opacity-30 text-white flex items-center justify-center cursor-pointer transition"
                >
                  <ChevronUp className="w-6 h-6" />
                </button>
                <span className="text-[11px] font-semibold text-white/60 tabular-nums">
                  {activeIndex + 1} / {unifiedReels.length}
                </span>
                <button
                  type="button"
                  disabled={activeIndex >= unifiedReels.length - 1}
                  onClick={() => {
                    setActiveIndex((i) => Math.min(unifiedReels.length - 1, i + 1));
                    setProgress(0);
                  }}
                  title="Next Reel (Arrow Down)"
                  className="w-11 h-11 rounded-full bg-white/15 hover:bg-white/25 disabled:opacity-30 text-white flex items-center justify-center cursor-pointer transition"
                >
                  <ChevronDown className="w-6 h-6" />
                </button>
              </div>

              {/* Main 9:16 Vertical Facebook Reel Frame */}
              <div className="relative h-[calc(100vh-9.5rem)] min-h-[520px] max-h-[760px] aspect-[9/16] max-w-full rounded-2xl overflow-hidden bg-black shadow-[0_20px_60px_rgba(0,0,0,0.75)] ring-1 ring-white/10">
                <ReelMediaStage
                  reel={activeReel}
                  playing={playing}
                  muted={muted}
                  onTogglePlay={() => setPlaying((p) => !p)}
                  onDoubleTapLike={handleDoubleTapLike}
                  onProgress={setProgress}
                />

                {/* Top Controls Overlay */}
                <div className="absolute top-0 inset-x-0 z-20 p-3.5 flex items-center justify-between pointer-events-none">
                  <span className="px-2.5 py-1 rounded-full bg-black/45 backdrop-blur-sm text-white text-xs font-bold tracking-wide">
                    Reels · {activeReel.category}
                  </span>
                  <div className="flex items-center gap-2 pointer-events-auto">
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        setPlaying((p) => !p);
                      }}
                      className="w-9 h-9 rounded-full bg-black/50 hover:bg-black/75 text-white flex items-center justify-center cursor-pointer"
                    >
                      {playing ? <Pause className="w-4 h-4" /> : <Play className="w-4 h-4 translate-x-[1px]" />}
                    </button>
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        setMuted((m) => !m);
                      }}
                      className="w-9 h-9 rounded-full bg-black/50 hover:bg-black/75 text-white flex items-center justify-center cursor-pointer"
                    >
                      {muted ? <VolumeX className="w-4 h-4" /> : <Volume2 className="w-4 h-4" />}
                    </button>
                  </div>
                </div>

                {/* Paused Center Icon */}
                {!playing && (
                  <button
                    type="button"
                    onClick={() => setPlaying(true)}
                    className="absolute inset-0 m-auto z-20 w-16 h-16 rounded-full bg-black/60 text-white flex items-center justify-center cursor-pointer"
                  >
                    <Play className="w-8 h-8 fill-white translate-x-0.5" />
                  </button>
                )}

                {/* Double-Tap Burst Heart */}
                {doubleTapHeart && (
                  <div className="absolute inset-0 m-auto z-30 flex items-center justify-center pointer-events-none animate-ping">
                    <Heart className="w-24 h-24 fill-[#F33E58] text-[#F33E58]" />
                  </div>
                )}

                {/* Right-Side Vertical Floating Action Stack (Facebook Style) */}
                <div className="absolute right-2.5 bottom-20 z-20 flex flex-col items-center gap-4 text-white">
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      handleToggleLike(activeReel);
                    }}
                    className="flex flex-col items-center gap-1 cursor-pointer group"
                  >
                    <span
                      className={`w-11 h-11 rounded-full flex items-center justify-center transition ${
                        likedIds[activeReel.id]
                          ? 'bg-[#1877F2] text-white'
                          : 'bg-black/45 group-hover:bg-black/70 text-white'
                      }`}
                    >
                      <ThumbsUp className="w-5 h-5" />
                    </span>
                    <span className="text-xs font-semibold tabular-nums drop-shadow">
                      {formatCompact(activeReel.likesCount)}
                    </span>
                  </button>

                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      setCommentsOpen((o) => !o);
                    }}
                    className="flex flex-col items-center gap-1 cursor-pointer group"
                  >
                    <span className="w-11 h-11 rounded-full bg-black/45 group-hover:bg-black/70 flex items-center justify-center">
                      <MessageCircle className="w-5 h-5" />
                    </span>
                    <span className="text-xs font-semibold tabular-nums drop-shadow">
                      {formatCompact(activeReel.commentsCount)}
                    </span>
                  </button>

                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      handleShareReel(activeReel);
                    }}
                    className="flex flex-col items-center gap-1 cursor-pointer group"
                  >
                    <span className="w-11 h-11 rounded-full bg-black/45 group-hover:bg-black/70 flex items-center justify-center">
                      <Share2 className="w-5 h-5" />
                    </span>
                    <span className="text-xs font-semibold tabular-nums drop-shadow">
                      {formatCompact(activeReel.sharesCount)}
                    </span>
                  </button>

                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      setSavedReels((prev) => ({
                        ...prev,
                        [activeReel.id]: !prev[activeReel.id],
                      }));
                    }}
                    className="flex flex-col items-center gap-1 cursor-pointer group"
                  >
                    <span
                      className={`w-11 h-11 rounded-full flex items-center justify-center transition ${
                        savedReels[activeReel.id]
                          ? 'bg-amber-500 text-white'
                          : 'bg-black/45 group-hover:bg-black/70 text-white'
                      }`}
                    >
                      <Bookmark className="w-5 h-5" />
                    </span>
                    <span className="text-[11px] font-semibold drop-shadow">
                      {savedReels[activeReel.id] ? 'Saved' : 'Save'}
                    </span>
                  </button>

                  {!activeReel.isCurated && activeReel.authorId === currentUser.uid && (
                    <button
                      type="button"
                      onClick={async (e) => {
                        e.stopPropagation();
                        await deleteReel(activeReel.id);
                        setActiveIndex(0);
                      }}
                      title="Delete Reel"
                      className="w-10 h-10 rounded-full bg-black/45 hover:bg-rose-600 flex items-center justify-center cursor-pointer"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  )}
                </div>

                {/* Mobile Next/Prev Overlay Pills */}
                <div className="md:hidden absolute right-2.5 top-16 z-20 flex flex-col gap-1.5">
                  <button
                    type="button"
                    disabled={activeIndex === 0}
                    onClick={(e) => {
                      e.stopPropagation();
                      setActiveIndex((i) => Math.max(0, i - 1));
                    }}
                    className="w-8 h-8 rounded-full bg-black/50 disabled:opacity-30 text-white flex items-center justify-center cursor-pointer"
                  >
                    <ChevronUp className="w-4 h-4" />
                  </button>
                  <button
                    type="button"
                    disabled={activeIndex >= unifiedReels.length - 1}
                    onClick={(e) => {
                      e.stopPropagation();
                      setActiveIndex((i) => Math.min(unifiedReels.length - 1, i + 1));
                    }}
                    className="w-8 h-8 rounded-full bg-black/50 disabled:opacity-30 text-white flex items-center justify-center cursor-pointer"
                  >
                    <ChevronDown className="w-4 h-4" />
                  </button>
                </div>

                {/* Bottom-Left Creator & Audio Track Info */}
                <div className="absolute bottom-4 left-3.5 right-16 z-20 text-white space-y-2 pointer-events-none">
                  <div className="flex items-center gap-2 pointer-events-auto">
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        if (!activeReel.isCurated) onViewProfile(activeReel.authorId);
                      }}
                      className="flex items-center gap-2 cursor-pointer"
                    >
                      <Avatar
                        src={activeReel.authorPhoto}
                        name={activeReel.authorName}
                        size="sm"
                        ring
                      />
                      <span className="font-semibold text-sm drop-shadow">
                        {activeReel.authorName}
                      </span>
                    </button>
                    {activeReel.authorId !== currentUser.uid && (
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          setFollowedCreators((prev) => ({
                            ...prev,
                            [activeReel.authorId]: !prev[activeReel.authorId],
                          }));
                        }}
                        className={`px-2.5 py-0.5 rounded-full text-xs font-semibold border cursor-pointer transition ${
                          followedCreators[activeReel.authorId]
                            ? 'bg-white text-black border-white'
                            : 'bg-transparent text-white border-white/70 hover:bg-white/15'
                        }`}
                      >
                        {followedCreators[activeReel.authorId] ? 'Following' : 'Follow'}
                      </button>
                    )}
                  </div>

                  <p className="text-sm leading-snug line-clamp-2 drop-shadow">
                    {activeReel.title}
                  </p>

                  <div className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-black/45 backdrop-blur-sm text-xs max-w-full">
                    <Music className="w-3.5 h-3.5 shrink-0" />
                    <span className="truncate">{activeReel.audioTitle}</span>
                  </div>
                </div>

                {/* Bottom Progress Scrubber */}
                <div className="absolute bottom-0 inset-x-0 h-1 bg-white/25 z-20">
                  <div
                    className="h-full bg-white transition-all duration-100"
                    style={{ width: `${Math.min(100, Math.max(0, progress))}%` }}
                  />
                </div>
              </div>

              {/* Slide-Out Facebook Reels Comments Drawer */}
              {commentsOpen && (
                <div className="fixed inset-x-0 bottom-12 md:static md:inset-auto z-40 w-full md:w-80 lg:w-96 h-[60vh] md:h-[calc(100vh-9.5rem)] md:max-h-[760px] bg-white dark:bg-[#242526] rounded-t-2xl md:rounded-2xl border border-[#E4E6EB] dark:border-[#3E4042] flex flex-col shadow-2xl">
                  <div className="px-4 py-3 border-b border-[#E4E6EB] dark:border-[#3E4042] flex items-center justify-between">
                    <h3 className="font-display font-bold text-base text-[#050505] dark:text-[#E4E6EB]">
                      Comments ({activeReel.commentsCount})
                    </h3>
                    <button
                      type="button"
                      onClick={() => setCommentsOpen(false)}
                      className="w-8 h-8 rounded-full bg-[#F0F2F5] dark:bg-[#3A3B3C] flex items-center justify-center cursor-pointer"
                    >
                      <X className="w-4 h-4" />
                    </button>
                  </div>

                  <div className="flex-1 overflow-y-auto fb-scroll p-3.5 space-y-3">
                    {displayedComments.length === 0 ? (
                      <div className="py-10 text-center text-xs text-[#65676B] dark:text-[#B0B3B8]">
                        No comments yet. Be the first to comment on this Reel!
                      </div>
                    ) : (
                      displayedComments.map((c) => (
                        <div key={c.id} className="flex items-start gap-2.5">
                          <Avatar src={c.authorPhoto} name={c.authorName} size="sm" />
                          <div className="flex-1 bg-[#F0F2F5] dark:bg-[#3A3B3C] rounded-2xl px-3 py-2">
                            <div className="text-xs font-semibold text-[#050505] dark:text-[#E4E6EB]">
                              {c.authorName}
                            </div>
                            <div className="text-sm text-[#050505] dark:text-[#E4E6EB]">
                              {c.text}
                            </div>
                          </div>
                          <span className="text-[10px] text-[#65676B] pt-2 shrink-0">
                            {c.createdAt ? formatRelativeTime(c.createdAt) : 'Just now'}
                          </span>
                        </div>
                      ))
                    )}
                  </div>

                  <form
                    onSubmit={handleSendComment}
                    className="p-3 border-t border-[#E4E6EB] dark:border-[#3E4042] flex items-center gap-2"
                  >
                    <Avatar src={currentUser.photoURL} name={currentUser.displayName} size="sm" />
                    <input
                      type="text"
                      value={commentText}
                      onChange={(e) => setCommentText(e.target.value)}
                      maxLength={500}
                      placeholder="Add a comment..."
                      className="flex-1 rounded-full bg-[#F0F2F5] dark:bg-[#3A3B3C] px-3.5 py-2 text-sm outline-none text-[#050505] dark:text-[#E4E6EB]"
                    />
                    <button
                      type="submit"
                      disabled={!commentText.trim()}
                      className="w-9 h-9 rounded-full bg-[#1877F2] text-white flex items-center justify-center disabled:opacity-40 cursor-pointer"
                    >
                      <Send className="w-4 h-4" />
                    </button>
                  </form>
                </div>
              )}
            </div>
          )}
        </div>
      )}

      {/* LANDSCAPE VIDEO FEED TAB */}
      {viewMode === 'videos' && (
        <div className="max-w-3xl mx-auto px-3 sm:px-4 py-5 space-y-4">
          {videoPosts.length === 0 ? (
            <div className="bg-white dark:bg-[#242526] rounded-xl border border-[#E4E6EB] dark:border-[#3E4042] p-10 text-center space-y-3">
              <Tv className="w-10 h-10 mx-auto text-[#1877F2]" />
              <div className="font-display font-bold text-lg text-[#050505] dark:text-[#E4E6EB]">
                No Community Video Posts Yet
              </div>
              <p className="text-sm text-[#65676B] dark:text-[#B0B3B8]">
                Switch back to Reels above or post a video URL from the News Feed!
              </p>
            </div>
          ) : (
            videoPosts.map((post) => (
              <PostCard
                key={post.id}
                post={post}
                currentUser={currentUser}
                isSaved={savedIds.has(post.id)}
                onViewProfile={onViewProfile}
              />
            ))
          )}
        </div>
      )}

      {/* CREATE REEL MODAL */}
      {createOpen && (
        <div className="fixed inset-0 z-50 bg-black/70 flex items-center justify-center p-4">
          <div className="w-full max-w-lg bg-white dark:bg-[#242526] rounded-2xl shadow-2xl border border-[#E4E6EB] dark:border-[#3E4042] overflow-hidden">
            <div className="px-4 py-3 border-b border-[#E4E6EB] dark:border-[#3E4042] flex items-center justify-between">
              <h3 className="font-display font-bold text-lg text-[#050505] dark:text-[#E4E6EB]">
                Create Facebook Reel
              </h3>
              <button
                type="button"
                onClick={() => setCreateOpen(false)}
                className="w-8 h-8 rounded-full bg-[#F0F2F5] dark:bg-[#3A3B3C] flex items-center justify-center cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handlePublishReel} className="p-4 space-y-3.5 max-h-[82vh] overflow-y-auto fb-scroll">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="aspect-[9/16] max-h-64 mx-auto w-36 rounded-xl overflow-hidden bg-black relative border border-[#E4E6EB] dark:border-[#3E4042]">
                  <img
                    src={newPosterUrl}
                    alt="Reel cover"
                    referrerPolicy="no-referrer"
                    className="w-full h-full object-cover"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-black/75 via-transparent to-transparent" />
                  <div className="absolute bottom-2 left-2 right-2 text-white text-[11px] line-clamp-2 font-medium">
                    {newTitle || 'Your Reel caption...'}
                  </div>
                </div>

                <div className="space-y-2.5">
                  <div>
                    <label className="text-xs font-semibold text-[#65676B] dark:text-[#B0B3B8]">
                      Caption & Hashtags
                    </label>
                    <textarea
                      rows={3}
                      required
                      maxLength={200}
                      value={newTitle}
                      onChange={(e) => setNewTitle(e.target.value)}
                      placeholder="Describe your Reel... #reels #trending"
                      className="mt-1 w-full rounded-lg bg-[#F0F2F5] dark:bg-[#3A3B3C] px-3 py-2 text-sm outline-none text-[#050505] dark:text-[#E4E6EB]"
                    />
                  </div>

                  <div>
                    <label className="text-xs font-semibold text-[#65676B] dark:text-[#B0B3B8]">
                      Category
                    </label>
                    <select
                      value={newCategory}
                      onChange={(e) => setNewCategory(e.target.value as ReelCategory)}
                      className="mt-1 w-full rounded-lg bg-[#F0F2F5] dark:bg-[#3A3B3C] px-3 py-2 text-sm outline-none text-[#050505] dark:text-[#E4E6EB]"
                    >
                      {(['For You', 'Travel', 'Tech', 'Music', 'Comedy', 'Lifestyle'] as const).map(
                        (c) => (
                          <option key={c} value={c}>
                            {c}
                          </option>
                        )
                      )}
                    </select>
                  </div>

                  <div>
                    <label className="text-xs font-semibold text-[#65676B] dark:text-[#B0B3B8]">
                      Audio Track
                    </label>
                    <select
                      value={newAudioTitle}
                      onChange={(e) => setNewAudioTitle(e.target.value)}
                      className="mt-1 w-full rounded-lg bg-[#F0F2F5] dark:bg-[#3A3B3C] px-3 py-2 text-xs outline-none text-[#050505] dark:text-[#E4E6EB]"
                    >
                      <option value={`Original audio · ${currentUser.displayName}`}>
                        Original audio · {currentUser.displayName}
                      </option>
                      {MESSENGER_NOTE_SONGS.map((s) => (
                        <option key={s} value={s}>
                          🎵 {s}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>
              </div>

              <div>
                <label className="text-xs font-semibold text-[#65676B] dark:text-[#B0B3B8]">
                  Choose Cover Visual
                </label>
                <div className="grid grid-cols-6 gap-1.5 mt-1">
                  {GALLERY_PRESETS.map((p) => (
                    <button
                      key={p.url}
                      type="button"
                      onClick={() => setNewPosterUrl(p.url)}
                      className={`h-12 rounded-lg overflow-hidden border-2 cursor-pointer ${
                        newPosterUrl === p.url ? 'border-[#1877F2]' : 'border-transparent'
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
              </div>

              <div className="grid grid-cols-3 gap-2">
                <div className="col-span-2">
                  <label className="text-xs font-semibold text-[#65676B] dark:text-[#B0B3B8]">
                    Direct MP4 Video URL (Optional)
                  </label>
                  <input
                    type="url"
                    value={newVideoUrl}
                    onChange={(e) => setNewVideoUrl(e.target.value)}
                    maxLength={500}
                    placeholder="https://.../reel.mp4"
                    className="mt-1 w-full rounded-lg bg-[#F0F2F5] dark:bg-[#3A3B3C] px-3 py-2 text-xs outline-none text-[#050505] dark:text-[#E4E6EB]"
                  />
                </div>
                <div>
                  <label className="text-xs font-semibold text-[#65676B] dark:text-[#B0B3B8]">
                    Length
                  </label>
                  <select
                    value={newDuration}
                    onChange={(e) => setNewDuration(Number(e.target.value))}
                    className="mt-1 w-full rounded-lg bg-[#F0F2F5] dark:bg-[#3A3B3C] px-2.5 py-2 text-xs outline-none text-[#050505] dark:text-[#E4E6EB]"
                  >
                    <option value={15}>15s</option>
                    <option value={25}>25s</option>
                    <option value={45}>45s</option>
                    <option value={60}>60s</option>
                  </select>
                </div>
              </div>

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setCreateOpen(false)}
                  className="px-4 py-2 rounded-lg bg-[#E4E6EB] dark:bg-[#3A3B3C] text-xs font-semibold cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={submittingReel || !newTitle.trim()}
                  className="px-5 py-2 rounded-lg bg-[#1877F2] hover:bg-[#166FE5] text-white text-xs font-semibold disabled:opacity-50 cursor-pointer"
                >
                  {submittingReel ? 'Publishing...' : 'Share Reel'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
