import { useEffect, useMemo, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import {
  BadgeCheck,
  Bookmark,
  Check,
  ChevronDown,
  ChevronUp,
  Copy,
  Globe,
  Heart,
  Link2,
  Loader2,
  MessageCircle,
  Music2,
  Pause,
  Play,
  Plus,
  Send,
  Share2,
  Upload,
  UsersRound,
  Video,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react';
import { GALLERY_PRESETS } from '../../constants/assets';
import type {
  CorexChatThread,
  CorexGroup,
  CorexReel,
  CorexUser,
} from '../../data/corexSocialData';
import { uploadCorexMedia } from '../../utils/mediaUpload';
import { CorexAvatar } from './CorexAvatar';

type ReelFilter = 'All' | CorexReel['category'];

const REEL_CATEGORIES: ReelFilter[] = ['All', 'For You', 'Design', 'Travel', 'Tech'];

export interface ShareReelPayload {
  reel: CorexReel;
  target: 'feed' | 'chat' | 'group';
  caption?: string;
  threadId?: string;
  groupId?: string;
}

interface CorexReelsViewProps {
  reels: CorexReel[];
  currentUser: CorexUser;
  users?: CorexUser[];
  chats?: Record<string, CorexChatThread>;
  groups?: CorexGroup[];
  doubleTapEnabled?: boolean;
  onToggleLike: (reelId: string) => void;
  onToggleSave: (reelId: string) => void;
  onAddComment: (reelId: string, text: string) => void;
  onShareReel: (payload: ShareReelPayload) => void;
  onCreateReel: (payload: {
    title: string;
    category: CorexReel['category'];
    posterUrl: string;
    videoUrl?: string;
    audioName: string;
  }) => void | Promise<void>;
  onViewProfile: (userId: string) => void;
}

function ReelCanvasStage({
  reel,
  playing,
  muted,
  onProgress,
}: {
  reel: CorexReel;
  playing: boolean;
  muted: boolean;
  onProgress: (pct: number) => void;
}) {
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [videoFailed, setVideoFailed] = useState(false);

  useEffect(() => {
    setVideoFailed(false);
  }, [reel.id, reel.videoUrl]);

  useEffect(() => {
    const vid = videoRef.current;
    if (!vid || !reel.videoUrl || videoFailed) return;
    vid.muted = muted;
    if (playing) vid.play().catch(() => {});
    else vid.pause();
  }, [playing, muted, reel.videoUrl, videoFailed]);

  useEffect(() => {
    if (reel.videoUrl && !videoFailed) return;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.src = reel.posterUrl;

    let rafId = 0;
    let t = 0;
    let last = performance.now();

    function draw(now: number) {
      if (!canvas || !ctx) return;
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;
      if (playing) t += dt;

      const pct = ((t % reel.durationSec) / reel.durationSec) * 100;
      onProgress(pct);

      const w = canvas.width;
      const h = canvas.height;
      ctx.clearRect(0, 0, w, h);

      if (img.complete && img.naturalWidth > 0) {
        const zoom = 1.06 + Math.sin(t * 0.4) * 0.045;
        const dw = w * zoom;
        const dh = h * zoom;
        ctx.drawImage(img, (w - dw) / 2, (h - dh) / 2, dw, dh);
      } else {
        const grad = ctx.createLinearGradient(0, 0, w, h);
        grad.addColorStop(0, reel.palette[0]);
        grad.addColorStop(1, reel.palette[2]);
        ctx.fillStyle = grad;
        ctx.fillRect(0, 0, w, h);
      }

      const overlay = ctx.createRadialGradient(
        w * (0.5 + Math.sin(t * 0.6) * 0.16),
        h * (0.4 + Math.cos(t * 0.5) * 0.12),
        10,
        w * 0.5,
        h * 0.5,
        w * 0.85
      );
      overlay.addColorStop(0, `${reel.palette[0]}33`);
      overlay.addColorStop(0.6, `${reel.palette[1]}22`);
      overlay.addColorStop(1, 'rgba(9,10,15,0.68)');
      ctx.fillStyle = overlay;
      ctx.fillRect(0, 0, w, h);

      ctx.strokeStyle = 'rgba(34, 211, 238, 0.24)';
      ctx.lineWidth = 2;
      for (let i = 0; i < 3; i++) {
        ctx.beginPath();
        for (let y = 0; y <= h; y += 16) {
          const x = w * (0.28 + i * 0.22) + Math.sin(y * 0.015 + t * 1.4 + i) * 24;
          if (y === 0) ctx.moveTo(x, y);
          else ctx.lineTo(x, y);
        }
        ctx.stroke();
      }

      if (playing) {
        rafId = requestAnimationFrame(draw);
      }
    }

    rafId = requestAnimationFrame(draw);
    return () => cancelAnimationFrame(rafId);
  }, [reel, playing, onProgress, videoFailed]);

  if (reel.videoUrl && !videoFailed) {
    return (
      <video
        ref={videoRef}
        src={reel.videoUrl}
        poster={reel.posterUrl}
        loop
        playsInline
        muted={muted}
        onError={() => setVideoFailed(true)}
        onTimeUpdate={(e) => {
          const v = e.currentTarget;
          if (v.duration) onProgress((v.currentTime / v.duration) * 100);
        }}
        className="w-full h-full object-cover"
      />
    );
  }

  return <canvas ref={canvasRef} width={540} height={960} className="w-full h-full object-cover" />;
}

export function CorexReelsView({
  reels,
  currentUser,
  users = [],
  chats = {},
  groups = [],
  doubleTapEnabled = true,
  onToggleLike,
  onToggleSave,
  onAddComment,
  onShareReel,
  onCreateReel,
  onViewProfile,
}: CorexReelsViewProps) {
  const [categoryFilter, setCategoryFilter] = useState<ReelFilter>('All');
  const [activeIndex, setActiveIndex] = useState(0);
  const [direction, setDirection] = useState<1 | -1>(1);
  const [playing, setPlaying] = useState(true);
  const [muted, setMuted] = useState(true);
  const [progress, setProgress] = useState(0);
  const [commentsOpen, setCommentsOpen] = useState(false);
  const [commentDraft, setCommentDraft] = useState('');
  const [heartPopKey, setHeartPopKey] = useState(0);
  const [shareToast, setShareToast] = useState<string | null>(null);
  const [shareOpen, setShareOpen] = useState(false);
  const [shareCaption, setShareCaption] = useState('');
  const [shareSearch, setShareSearch] = useState('');
  const [copiedLink, setCopiedLink] = useState(false);
  const [createOpen, setCreateOpen] = useState(false);

  const [newTitle, setNewTitle] = useState('');
  const [newCategory, setNewCategory] = useState<CorexReel['category']>('For You');
  const [newPoster, setNewPoster] = useState<string>(GALLERY_PRESETS[0].url);
  const [newVideoUrl, setNewVideoUrl] = useState('');
  const [newAudio, setNewAudio] = useState('Corex Original · Studio Mix');
  const [uploadingCover, setUploadingCover] = useState(false);
  const [uploadingVideo, setUploadingVideo] = useState(false);
  const [videoUploadProgress, setVideoUploadProgress] = useState<number | null>(null);
  const [publishingReel, setPublishingReel] = useState(false);
  const [createMediaError, setCreateMediaError] = useState<string | null>(null);

  const touchStartYRef = useRef<number | null>(null);
  const lastTapRef = useRef<number>(0);
  const tapTimerRef = useRef<number | null>(null);
  const wheelCooldownRef = useRef<number>(0);

  const visibleReels = useMemo(() => {
    if (categoryFilter === 'All') return reels;
    const filtered = reels.filter((r) => r.category === categoryFilter);
    return filtered.length > 0 ? filtered : reels;
  }, [reels, categoryFilter]);

  useEffect(() => {
    setActiveIndex(0);
    setProgress(0);
  }, [categoryFilter]);

  const safeIndex = Math.min(activeIndex, Math.max(0, visibleReels.length - 1));
  const activeReel = visibleReels[safeIndex] || reels[0];

  function goToReel(nextIdx: number) {
    if (nextIdx < 0 || nextIdx >= visibleReels.length || nextIdx === safeIndex) return;
    setDirection(nextIdx > safeIndex ? 1 : -1);
    setActiveIndex(nextIdx);
    setProgress(0);
    setCommentsOpen(false);
  }

  useEffect(() => {
    function onKey(e: KeyboardEvent) {
      if (e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement) return;
      if (e.key === 'ArrowDown') {
        e.preventDefault();
        goToReel(safeIndex + 1);
      } else if (e.key === 'ArrowUp') {
        e.preventDefault();
        goToReel(safeIndex - 1);
      } else if (e.key === ' ') {
        e.preventDefault();
        setPlaying((p) => !p);
      }
    }
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [safeIndex, visibleReels.length]);

  function triggerHeartBurst() {
    if (!activeReel) return;
    if (!activeReel.liked) onToggleLike(activeReel.id);
    setHeartPopKey((k) => k + 1);
  }

  function handleStageTap() {
    if (!doubleTapEnabled) {
      setPlaying((p) => !p);
      return;
    }
    const now = Date.now();
    if (now - lastTapRef.current < 270) {
      if (tapTimerRef.current) window.clearTimeout(tapTimerRef.current);
      lastTapRef.current = 0;
      triggerHeartBurst();
    } else {
      lastTapRef.current = now;
      tapTimerRef.current = window.setTimeout(() => {
        setPlaying((p) => !p);
      }, 240);
    }
  }

  function handleTouchStart(e: React.TouchEvent) {
    if (commentsOpen || shareOpen || createOpen) return;
    touchStartYRef.current = e.touches[0]?.clientY ?? null;
  }

  function handleTouchEnd(e: React.TouchEvent) {
    if (commentsOpen || shareOpen || createOpen || touchStartYRef.current === null) return;
    const endY = e.changedTouches[0]?.clientY;
    if (typeof endY !== 'number') return;
    const delta = touchStartYRef.current - endY;
    touchStartYRef.current = null;
    if (delta > 50) {
      goToReel(safeIndex + 1);
    } else if (delta < -50) {
      goToReel(safeIndex - 1);
    }
  }

  function handleWheel(e: React.WheelEvent) {
    if (commentsOpen || createOpen || shareOpen) return;
    const now = Date.now();
    if (now - wheelCooldownRef.current < 420) return;
    if (Math.abs(e.deltaY) < 28) return;
    wheelCooldownRef.current = now;
    if (e.deltaY > 0) goToReel(safeIndex + 1);
    else goToReel(safeIndex - 1);
  }

  async function handlePosterUpload(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    setCreateMediaError(null);
    setUploadingCover(true);
    try {
      const uploaded = await uploadCorexMedia(file, 'image');
      setNewPoster(uploaded.url);
    } catch (err) {
      setCreateMediaError(
        err instanceof Error ? err.message : 'Unable to upload cover image.'
      );
    } finally {
      setUploadingCover(false);
    }
  }

  async function handleVideoUpload(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    setCreateMediaError(null);
    setUploadingVideo(true);
    setVideoUploadProgress(0);
    try {
      const uploaded = await uploadCorexMedia(file, 'video', {
        onProgress: (pct) => setVideoUploadProgress(pct),
      });
      setNewVideoUrl(uploaded.url);
      setNewTitle((curr) => {
        if (curr.trim()) return curr;
        const cleanBase = file.name
          .replace(/\.[^/.]+$/, '')
          .replace(/[_-]+/g, ' ')
          .trim();
        return cleanBase ? cleanBase.slice(0, 120) : 'New Video Reel';
      });
    } catch (err) {
      setCreateMediaError(
        err instanceof Error ? err.message : 'Unable to upload video.'
      );
    } finally {
      setUploadingVideo(false);
      setVideoUploadProgress(null);
    }
  }

  function handleCommentSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!commentDraft.trim() || !activeReel) return;
    onAddComment(activeReel.id, commentDraft.trim());
    setCommentDraft('');
  }

  async function handleCreateSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (uploadingCover || uploadingVideo || publishingReel) return;
    const cleanVideo = newVideoUrl.trim();
    const resolvedTitle = newTitle.trim() || (cleanVideo ? 'New Video Reel' : '');
    if (!resolvedTitle) {
      setCreateMediaError('Please write a Reel caption or upload a video clip.');
      return;
    }

    setCreateMediaError(null);
    setPublishingReel(true);
    try {
      await onCreateReel({
        title: resolvedTitle,
        category: newCategory,
        posterUrl: newPoster || GALLERY_PRESETS[0].url,
        videoUrl: cleanVideo || undefined,
        audioName: newAudio.trim() || `${currentUser.name} · Original Audio`,
      });
      setCategoryFilter('All');
      setNewTitle('');
      setNewVideoUrl('');
      setCreateMediaError(null);
      setCreateOpen(false);
      setActiveIndex(0);
      setProgress(0);
      setPlaying(true);
      triggerShareToast('Reel published!');
    } catch (err) {
      setCreateMediaError(
        err instanceof Error ? err.message : 'Could not publish Reel. Please try again.'
      );
    } finally {
      setPublishingReel(false);
    }
  }

  function triggerShareToast(message: string) {
    setShareToast(message);
    window.setTimeout(() => {
      setShareToast((curr) => (curr === message ? null : curr));
    }, 2400);
  }

  const shareChatTargets = useMemo(() => {
    const q = shareSearch.trim().toLowerCase();
    const list: {
      id: string;
      label: string;
      sublabel: string;
      avatarUrl?: string;
      gradient: string;
    }[] = [];
    const seenIds = new Set<string>();

    Object.values(chats)
      .filter((t) => !t.archived)
      .forEach((thread) => {
        const peer =
          thread.kind !== 'group'
            ? users.find((u) => u.id === thread.userId)
            : undefined;
        const label =
          thread.nickname || thread.groupName || peer?.name || 'Conversation';
        const targetId = thread.id;
        seenIds.add(targetId);
        if (peer) seenIds.add(peer.id);
        list.push({
          id: targetId,
          label,
          sublabel:
            thread.kind === 'group'
              ? 'Group chat'
              : `${peer?.handle || 'Direct'} · ID: ${peer?.id || thread.userId}`,
          avatarUrl: thread.groupAvatarUrl || peer?.avatarUrl,
          gradient: peer?.avatarGradient || 'from-[#06B6D4] to-[#7C3AED]',
        });
      });

    users
      .filter((u) => u.id !== currentUser.id && !seenIds.has(u.id))
      .forEach((u) => {
        list.push({
          id: u.id,
          label: u.name,
          sublabel: `${u.handle} · ID: ${u.id}`,
          avatarUrl: u.avatarUrl,
          gradient: u.avatarGradient,
        });
      });

    if (!q) return list;
    return list.filter(
      (item) =>
        item.label.toLowerCase().includes(q) ||
        item.sublabel.toLowerCase().includes(q) ||
        item.id.toLowerCase().includes(q)
    );
  }, [chats, users, currentUser.id, shareSearch]);

  const joinedGroups = useMemo(
    () => groups.filter((g) => g.joined || g.membershipStatus === 'active'),
    [groups]
  );

  const addReelModal = createOpen ? (
    <div
      onClick={(e) => {
        if (e.target === e.currentTarget && !uploadingVideo && !publishingReel) {
          setCreateOpen(false);
        }
      }}
      className="fixed inset-0 z-50 bg-black/75 backdrop-blur-sm flex items-center justify-center p-4"
    >
      <div className="w-full max-w-md max-h-[90vh] rounded-2xl bg-[var(--cx-surface)] border border-[var(--cx-border)] shadow-2xl overflow-hidden flex flex-col">
        <div className="flex items-center justify-between px-4 py-3.5 border-b border-[var(--cx-border)] shrink-0">
          <div className="flex items-center gap-2">
            <Video className="w-4 h-4 text-[#22D3EE]" />
            <h3 className="font-display font-bold text-base text-[var(--cx-text)]">
              Add Reel
            </h3>
          </div>
          <button
            type="button"
            aria-label="Close Add Reel modal"
            onClick={() => setCreateOpen(false)}
            className="w-9 h-9 rounded-xl bg-[var(--cx-input-bg)] border border-[var(--cx-border)] flex items-center justify-center text-[var(--cx-text)] cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
        <form onSubmit={(e) => void handleCreateSubmit(e)} className="p-4 space-y-3.5 overflow-y-auto cx-scroll">
          <input
            type="text"
            value={newTitle}
            onChange={(e) => {
              setNewTitle(e.target.value);
              setCreateMediaError(null);
            }}
            placeholder="Reel caption or title..."
            className="w-full min-h-[42px] rounded-xl bg-[var(--cx-input-bg)] border border-[var(--cx-border)] focus:border-cyan-400/60 px-3.5 text-sm text-[var(--cx-text)] outline-none"
          />
          <div className="grid grid-cols-2 gap-2">
            <select
              value={newCategory}
              onChange={(e) => setNewCategory(e.target.value as CorexReel['category'])}
              className="min-h-[42px] rounded-xl bg-[var(--cx-input-bg)] border border-[var(--cx-border)] px-3 text-xs text-[var(--cx-text)] outline-none"
            >
              <option value="For You">For You</option>
              <option value="Design">Design</option>
              <option value="Travel">Travel</option>
              <option value="Tech">Tech</option>
            </select>
            <input
              type="text"
              value={newAudio}
              onChange={(e) => setNewAudio(e.target.value)}
              placeholder="Audio track name"
              className="min-h-[42px] rounded-xl bg-[var(--cx-input-bg)] border border-[var(--cx-border)] px-3 text-xs text-[var(--cx-text)] outline-none"
            />
          </div>

          <div className="space-y-1.5">
            <div className="flex items-center justify-between">
              <span className="text-xs text-[var(--cx-text-secondary)]">Cover Frame</span>
              <label className="inline-flex items-center gap-1 text-xs font-semibold text-[#22D3EE] hover:underline cursor-pointer">
                {uploadingCover ? (
                  <>
                    <Loader2 className="w-3.5 h-3.5 animate-spin" />
                    <span>Uploading...</span>
                  </>
                ) : (
                  <>
                    <Upload className="w-3.5 h-3.5" />
                    <span>Upload Cover</span>
                  </>
                )}
                <input
                  type="file"
                  accept="image/*"
                  disabled={uploadingCover || uploadingVideo || publishingReel}
                  onChange={(e) => void handlePosterUpload(e)}
                  className="sr-only"
                />
              </label>
            </div>
            <div className="grid grid-cols-6 gap-1.5">
              {GALLERY_PRESETS.map((p) => (
                <button
                  key={p.url}
                  type="button"
                  onClick={() => setNewPoster(p.url)}
                  className={`h-11 rounded-lg overflow-hidden border-2 cursor-pointer ${
                    newPoster === p.url ? 'border-[#22D3EE]' : 'border-transparent'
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

          <div className="space-y-2 rounded-xl bg-[var(--cx-input-bg)]/60 border border-[var(--cx-border)] p-3">
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs font-medium text-[var(--cx-text-secondary)] inline-flex items-center gap-1.5">
                <Video className="w-3.5 h-3.5 text-emerald-400" />
                <span>Video Clip (up to 1000 MB)</span>
              </span>
              <div className="flex items-center gap-2.5">
                {newVideoUrl && !uploadingVideo && (
                  <button
                    type="button"
                    onClick={() => setNewVideoUrl('')}
                    className="text-xs text-red-400 hover:underline cursor-pointer"
                  >
                    Clear
                  </button>
                )}
                <label className="inline-flex items-center gap-1 text-xs font-semibold text-emerald-300 hover:underline cursor-pointer">
                  {uploadingVideo ? (
                    <>
                      <Loader2 className="w-3.5 h-3.5 animate-spin" />
                      <span>
                        {videoUploadProgress !== null
                          ? `${videoUploadProgress}%`
                          : 'Uploading...'}
                      </span>
                    </>
                  ) : (
                    <>
                      <Upload className="w-3.5 h-3.5" />
                      <span>Upload Video</span>
                    </>
                  )}
                  <input
                    type="file"
                    accept="video/*,.mp4,.mov,.webm,.mkv,.m4v,.3gp"
                    disabled={uploadingVideo || uploadingCover || publishingReel}
                    onChange={(e) => void handleVideoUpload(e)}
                    className="sr-only"
                  />
                </label>
              </div>
            </div>

            {uploadingVideo && (
              <div className="space-y-1.5">
                <div className="flex items-center justify-between text-[11px] text-[#22D3EE]">
                  <span>Uploading video to Corex...</span>
                  <span className="tabular-nums font-semibold">
                    {videoUploadProgress !== null ? `${videoUploadProgress}%` : ''}
                  </span>
                </div>
                <div className="h-1.5 w-full rounded-full bg-white/10 overflow-hidden">
                  <div
                    className="h-full bg-gradient-to-r from-[#06B6D4] to-[#22D3EE] transition-[width] duration-150"
                    style={{ width: `${videoUploadProgress ?? 12}%` }}
                  />
                </div>
              </div>
            )}

            <input
              type="text"
              value={newVideoUrl}
              onChange={(e) => {
                setNewVideoUrl(e.target.value);
                setCreateMediaError(null);
              }}
              placeholder="Upload MP4/WebM/MOV/MKV (up to 1000MB) or paste video URL..."
              className="w-full min-h-[38px] rounded-lg bg-[var(--cx-surface)] border border-[var(--cx-border)] px-3 text-xs text-[var(--cx-text)] outline-none"
            />

            {newVideoUrl && !uploadingVideo && (
              <video
                src={newVideoUrl}
                controls
                playsInline
                muted
                preload="metadata"
                className="w-full max-h-40 rounded-lg bg-black border border-[var(--cx-border)] object-contain"
              />
            )}
          </div>

          {createMediaError && (
            <p className="text-xs text-red-400">{createMediaError}</p>
          )}

          <button
            type="submit"
            disabled={uploadingCover || uploadingVideo || publishingReel}
            className="w-full min-h-[44px] rounded-xl bg-gradient-to-r from-[#06B6D4] to-[#0891B2] hover:brightness-110 disabled:opacity-45 text-white text-sm font-semibold inline-flex items-center justify-center gap-2 cursor-pointer"
          >
            {publishingReel ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin" />
                <span>Publishing Reel...</span>
              </>
            ) : uploadingVideo ? (
              <span>
                Uploading Video
                {videoUploadProgress !== null ? ` (${videoUploadProgress}%)` : '...'}
              </span>
            ) : uploadingCover ? (
              <span>Uploading Cover...</span>
            ) : (
              <span>Publish Reel</span>
            )}
          </button>
        </form>
      </div>
    </div>
  ) : null;

  if (!activeReel) {
    return (
      <section className="relative w-full h-[calc(100dvh-7.5rem)] md:h-[calc(100dvh-4rem)] bg-[#05060A] flex flex-col items-center justify-center p-6 text-center space-y-4">
        <div className="w-16 h-16 rounded-2xl bg-[#06B6D4]/15 border border-cyan-400/35 flex items-center justify-center text-[#22D3EE]">
          <Video className="w-8 h-8" />
        </div>
        <div className="space-y-1">
          <h2 className="font-display font-bold text-lg text-white">No Reels yet</h2>
          <p className="text-xs text-slate-400 max-w-xs">
            Upload a video clip (up to 1000 MB) or create an animated reel to share with Corex.
          </p>
        </div>
        <button
          type="button"
          onClick={() => {
            setCreateMediaError(null);
            setCreateOpen(true);
          }}
          className="min-h-[42px] px-5 rounded-xl bg-gradient-to-r from-[#06B6D4] to-[#0891B2] hover:brightness-110 text-white text-sm font-semibold inline-flex items-center gap-2 shadow-lg cursor-pointer"
        >
          <Plus className="w-4 h-4" />
          <span>Add Reel</span>
        </button>
        {addReelModal}
      </section>
    );
  }

  return (
    <section
      onWheel={handleWheel}
      className="relative w-full h-[calc(100dvh-7.5rem)] md:h-[calc(100dvh-4rem)] bg-[#05060A] overflow-hidden flex flex-col items-center justify-center select-none"
    >
      {/* Blurred Ambient Frame Backdrop */}
      <img
        src={activeReel.posterUrl}
        alt=""
        aria-hidden="true"
        referrerPolicy="no-referrer"
        className="absolute inset-0 w-full h-full object-cover opacity-25 blur-3xl scale-110 pointer-events-none transition-all duration-500"
      />
      <div className="absolute inset-0 bg-[#090A0F]/65 pointer-events-none" />

      {/* Top Overlay Header: Category Filter Bar + Add Reel */}
      <div className="absolute top-3 inset-x-3 sm:inset-x-6 z-30 flex items-center justify-between gap-2.5 pointer-events-none">
        <div className="flex items-center gap-1.5 overflow-x-auto cx-scroll pointer-events-auto max-w-[calc(100%-118px)]">
          {REEL_CATEGORIES.map((cat) => {
            const active = categoryFilter === cat;
            return (
              <button
                key={cat}
                type="button"
                onClick={() => setCategoryFilter(cat)}
                className={`min-h-[34px] px-3 rounded-xl text-xs font-semibold whitespace-nowrap shrink-0 backdrop-blur-md border transition-colors cursor-pointer ${
                  active
                    ? 'bg-[#06B6D4]/25 border-cyan-400/60 text-white shadow-[0_0_16px_rgba(34,211,238,0.22)]'
                    : 'bg-black/45 border-white/15 text-white/75 hover:text-white'
                }`}
              >
                {cat}
              </button>
            );
          })}
        </div>

        <button
          type="button"
          onClick={() => setCreateOpen(true)}
          className="pointer-events-auto min-h-[36px] px-3.5 rounded-xl bg-gradient-to-r from-[#06B6D4] to-[#0891B2] hover:brightness-110 border border-cyan-300/40 text-white text-xs font-semibold inline-flex items-center gap-1.5 shadow-[0_6px_20px_rgba(6,182,212,0.35)] shrink-0 cursor-pointer"
        >
          <Plus className="w-4 h-4 stroke-[2.5]" />
          <span>Add Reel</span>
        </button>
      </div>

      {/* Main Full-Height Vertical Viewport Container */}
      <div className="relative z-10 w-full h-full flex items-center justify-center md:py-3 md:gap-5">
        {/* 9:16 Edge-to-Edge Mobile / Tall Cinema Frame on Desktop */}
        <div
          onTouchStart={handleTouchStart}
          onTouchEnd={handleTouchEnd}
          className="relative w-full h-full md:w-auto md:aspect-[9/16] md:max-w-[440px] md:h-full md:rounded-3xl overflow-hidden bg-[#05060A] md:border md:border-white/15 shadow-2xl"
        >
          <AnimatePresence mode="wait" initial={false}>
            <motion.div
              key={activeReel.id}
              initial={{ opacity: 0, y: direction > 0 ? 36 : -36 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: direction > 0 ? -36 : 36 }}
              transition={{ duration: 0.24, ease: [0.22, 1, 0.36, 1] }}
              onClick={handleStageTap}
              className="absolute inset-0 cursor-pointer"
            >
              <ReelCanvasStage
                reel={activeReel}
                playing={playing}
                muted={muted}
                onProgress={setProgress}
              />
            </motion.div>
          </AnimatePresence>

          <div className="absolute inset-0 bg-gradient-to-t from-black/85 via-transparent to-black/45 pointer-events-none" />

          {/* Audio & Play Mini Controls */}
          <div className="absolute top-14 right-3 z-20 flex items-center gap-2">
            <span className="px-2.5 py-1 rounded-full bg-black/50 backdrop-blur-md border border-white/15 text-[11px] font-semibold text-white/90 tabular-nums">
              {safeIndex + 1} / {visibleReels.length}
            </span>
            <button
              type="button"
              aria-label={playing ? 'Pause' : 'Play'}
              onClick={(e) => {
                e.stopPropagation();
                setPlaying((p) => !p);
              }}
              className="w-9 h-9 rounded-full bg-black/55 backdrop-blur-md border border-white/15 text-white flex items-center justify-center cursor-pointer"
            >
              {playing ? <Pause className="w-4 h-4" /> : <Play className="w-4 h-4 ml-0.5" />}
            </button>
            <button
              type="button"
              aria-label={muted ? 'Unmute' : 'Mute'}
              onClick={(e) => {
                e.stopPropagation();
                setMuted((m) => !m);
              }}
              className="w-9 h-9 rounded-full bg-black/55 backdrop-blur-md border border-white/15 text-white flex items-center justify-center cursor-pointer"
            >
              {muted ? <VolumeX className="w-4 h-4" /> : <Volume2 className="w-4 h-4" />}
            </button>
          </div>

          {/* Center Pause Overlay */}
          {!playing && (
            <div className="absolute inset-0 flex items-center justify-center pointer-events-none z-10">
              <div className="w-16 h-16 rounded-full bg-black/55 backdrop-blur-md border border-white/25 flex items-center justify-center text-white">
                <Play className="w-7 h-7 fill-white ml-1" />
              </div>
            </div>
          )}

          {/* Double-Tap Cyan Heart Burst */}
          <AnimatePresence>
            {heartPopKey > 0 && (
              <motion.div
                key={heartPopKey}
                initial={{ opacity: 0.95, scale: 0.5 }}
                animate={{ opacity: 0, scale: 1.45 }}
                exit={{ opacity: 0 }}
                transition={{ duration: 0.55, ease: [0.16, 1, 0.3, 1] }}
                className="absolute inset-0 flex items-center justify-center pointer-events-none z-20"
              >
                <Heart className="w-24 h-24 text-[#22D3EE] fill-[#22D3EE] drop-shadow-[0_0_24px_rgba(34,211,238,0.8)]" />
              </motion.div>
            )}
          </AnimatePresence>

          {/* Right Vertical Floating Action Rail */}
          <div className="absolute right-3 bottom-20 z-20 flex flex-col items-center gap-3.5">
            <button
              type="button"
              onClick={() => onToggleLike(activeReel.id)}
              className="flex flex-col items-center gap-1 text-white cursor-pointer"
            >
              <span
                className={`w-11 h-11 rounded-full flex items-center justify-center border backdrop-blur-md transition-colors ${
                  activeReel.liked
                    ? 'bg-[#22D3EE]/25 border-[#22D3EE] text-[#22D3EE]'
                    : 'bg-black/50 border-white/15 text-white hover:bg-black/70'
                }`}
              >
                <Heart className={`w-5 h-5 ${activeReel.liked ? 'fill-[#22D3EE]' : ''}`} />
              </span>
              <span className="text-[11px] font-semibold tabular-nums">
                {activeReel.likesCount.toLocaleString()}
              </span>
            </button>

            <button
              type="button"
              onClick={() => setCommentsOpen(true)}
              className="flex flex-col items-center gap-1 text-white cursor-pointer"
            >
              <span className="w-11 h-11 rounded-full bg-black/50 backdrop-blur-md border border-white/15 hover:bg-black/70 flex items-center justify-center">
                <MessageCircle className="w-5 h-5" />
              </span>
              <span className="text-[11px] font-semibold tabular-nums">
                {activeReel.comments.length}
              </span>
            </button>

            <button
              type="button"
              aria-label="Share reel"
              onClick={() => {
                setShareCaption('');
                setShareSearch('');
                setCopiedLink(false);
                setShareOpen(true);
              }}
              className="flex flex-col items-center gap-1 text-white cursor-pointer"
            >
              <span className="w-11 h-11 rounded-full bg-black/50 backdrop-blur-md border border-white/15 hover:bg-black/70 flex items-center justify-center">
                <Share2 className="w-5 h-5" />
              </span>
              <span className="text-[11px] font-semibold tabular-nums">
                {activeReel.sharesCount}
              </span>
            </button>

            <button
              type="button"
              aria-label="Save reel"
              onClick={() => onToggleSave(activeReel.id)}
              className="w-11 h-11 rounded-full bg-black/50 backdrop-blur-md border border-white/15 hover:bg-black/70 flex items-center justify-center text-white cursor-pointer"
            >
              <Bookmark
                className={`w-5 h-5 ${
                  activeReel.saved ? 'fill-[#22D3EE] text-[#22D3EE]' : ''
                }`}
              />
            </button>

            <button
              type="button"
              aria-label="Add Reel"
              onClick={() => setCreateOpen(true)}
              className="flex flex-col items-center gap-1 text-white cursor-pointer"
            >
              <span className="w-11 h-11 rounded-full bg-gradient-to-br from-[#06B6D4] to-[#0891B2] border border-cyan-300/60 shadow-[0_4px_16px_rgba(6,182,212,0.45)] flex items-center justify-center text-white hover:brightness-110 transition-all">
                <Plus className="w-5 h-5 stroke-[2.5]" />
              </span>
              <span className="text-[10px] font-semibold text-[#22D3EE]">Add</span>
            </button>
          </div>

          {/* Bottom Creator Info & Caption */}
          <div className="absolute left-4 right-16 bottom-6 z-20 space-y-2 text-white">
            {shareToast && (
              <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-xl bg-[#090A0F]/85 border border-cyan-400/40 text-xs font-semibold text-[#22D3EE] shadow-lg">
                <Check className="w-3.5 h-3.5" />
                <span>{shareToast}</span>
              </div>
            )}
            <button
              type="button"
              onClick={() => onViewProfile(activeReel.authorId)}
              className="flex items-center gap-2 cursor-pointer"
            >
              <CorexAvatar
                name={activeReel.authorName}
                gradient={activeReel.authorGradient}
                src={activeReel.authorAvatarUrl}
                size="sm"
                storyRing
              />
              <span className="text-sm font-semibold flex items-center gap-1">
                {activeReel.authorName}
                {activeReel.authorVerified && <BadgeCheck className="w-3.5 h-3.5 text-[#22D3EE]" />}
              </span>
              <span className="text-[11px] text-white/70 font-medium">
                · {activeReel.category}
              </span>
            </button>

            <p className="text-xs sm:text-sm text-white/95 line-clamp-2 leading-snug">
              {activeReel.title}
            </p>

            <div className="flex items-center gap-1.5 text-[11px] text-white/80">
              <Music2 className="w-3 h-3 text-[#22D3EE] shrink-0" />
              <span className="truncate">{activeReel.audioName}</span>
            </div>
          </div>

          {/* Bottom Progress Scrubber */}
          <div className="absolute bottom-0 inset-x-0 h-1 bg-white/20 z-20">
            <div
              className="h-full bg-gradient-to-r from-[#22D3EE] to-[#8B5CF6] transition-[width] duration-100"
              style={{ width: `${progress}%` }}
            />
          </div>

          {/* Slide-Up Comments Drawer */}
          {commentsOpen && (
            <div className="absolute inset-x-0 bottom-0 top-20 z-30 bg-[#10121A]/95 backdrop-blur-xl border-t border-white/15 rounded-t-3xl flex flex-col">
              <div className="px-4 py-3 border-b border-white/10 flex items-center justify-between">
                <span className="font-display font-semibold text-sm text-white">
                  Comments ({activeReel.comments.length})
                </span>
                <button
                  type="button"
                  onClick={() => setCommentsOpen(false)}
                  className="w-8 h-8 rounded-full bg-white/10 text-white flex items-center justify-center cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
              <div className="flex-1 overflow-y-auto cx-scroll p-3 space-y-2.5">
                {activeReel.comments.length === 0 ? (
                  <div className="py-10 text-center text-xs text-[#94A3B8]">
                    Be the first to comment on this reel.
                  </div>
                ) : (
                  activeReel.comments.map((c) => (
                    <div
                      key={c.id}
                      className="rounded-xl bg-[#090A0F] border border-white/[0.08] p-2.5"
                    >
                      <div className="text-xs font-semibold text-white">
                        {c.authorName}{' '}
                        <span className="font-normal text-[#94A3B8]">· {c.createdAtLabel}</span>
                      </div>
                      <p className="text-xs text-[#E2E8F0] mt-1">{c.text}</p>
                    </div>
                  ))
                )}
              </div>
              <form onSubmit={handleCommentSubmit} className="p-3 border-t border-white/10 flex gap-2">
                <input
                  type="text"
                  value={commentDraft}
                  onChange={(e) => setCommentDraft(e.target.value)}
                  placeholder="Add a comment..."
                  className="flex-1 min-h-[40px] rounded-full bg-[#090A0F] border border-white/15 px-3.5 text-xs text-white outline-none"
                />
                <button
                  type="submit"
                  className="min-h-[40px] min-w-[40px] rounded-full bg-[#06B6D4] text-[#090A0F] flex items-center justify-center cursor-pointer"
                >
                  <Send className="w-3.5 h-3.5" />
                </button>
              </form>
            </div>
          )}
        </div>

        {/* Desktop Up/Down Navigation Controls + Progress Dots */}
        <div className="hidden md:flex flex-col items-center gap-3">
          <button
            type="button"
            disabled={safeIndex === 0}
            aria-label="Previous reel"
            onClick={() => goToReel(safeIndex - 1)}
            className="w-11 h-11 rounded-full bg-[#10121A]/85 backdrop-blur-md border border-white/15 hover:border-cyan-400/60 text-white flex items-center justify-center disabled:opacity-30 cursor-pointer"
          >
            <ChevronUp className="w-5 h-5" />
          </button>

          <div className="flex flex-col items-center gap-1.5 py-1">
            {visibleReels.map((r, i) => (
              <button
                key={r.id}
                type="button"
                aria-label={`Jump to reel ${i + 1}`}
                onClick={() => goToReel(i)}
                className={`w-1.5 rounded-full transition-all cursor-pointer ${
                  i === safeIndex ? 'h-5 bg-[#22D3EE]' : 'h-1.5 bg-white/30 hover:bg-white/60'
                }`}
              />
            ))}
          </div>

          <button
            type="button"
            disabled={safeIndex >= visibleReels.length - 1}
            aria-label="Next reel"
            onClick={() => goToReel(safeIndex + 1)}
            className="w-11 h-11 rounded-full bg-[#10121A]/85 backdrop-blur-md border border-white/15 hover:border-cyan-400/60 text-white flex items-center justify-center disabled:opacity-30 cursor-pointer"
          >
            <ChevronDown className="w-5 h-5" />
          </button>
        </div>
      </div>

      {/* Share Reel Options Sheet Modal */}
      {shareOpen && (
        <div
          onClick={(e) => {
            if (e.target === e.currentTarget) setShareOpen(false);
          }}
          className="fixed inset-0 z-50 bg-black/75 backdrop-blur-sm flex items-center justify-center p-4"
        >
          <div className="w-full max-w-md rounded-2xl bg-[var(--cx-surface)] border border-[var(--cx-border)] shadow-2xl overflow-hidden flex flex-col max-h-[88vh]">
            <div className="flex items-center justify-between px-4 py-3.5 border-b border-[var(--cx-border)] shrink-0">
              <div className="flex items-center gap-2">
                <Share2 className="w-4 h-4 text-[#22D3EE]" />
                <h3 className="font-display font-bold text-base text-[var(--cx-text)]">
                  Share Reel
                </h3>
              </div>
              <button
                type="button"
                aria-label="Close share options"
                onClick={() => setShareOpen(false)}
                className="w-9 h-9 rounded-xl bg-[var(--cx-input-bg)] border border-[var(--cx-border)] flex items-center justify-center text-[var(--cx-text)] cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-4 space-y-4 overflow-y-auto cx-scroll">
              {/* Reel Preview Strip */}
              <div className="flex items-center gap-3 p-2.5 rounded-xl bg-[var(--cx-input-bg)] border border-[var(--cx-border)]">
                <img
                  src={activeReel.posterUrl}
                  alt={activeReel.title}
                  referrerPolicy="no-referrer"
                  className="w-12 h-16 rounded-lg object-cover shrink-0 border border-white/10"
                />
                <div className="min-w-0 flex-1">
                  <div className="text-xs font-semibold text-[var(--cx-text)] truncate">
                    {activeReel.authorName}
                  </div>
                  <p className="text-xs text-[var(--cx-text-secondary)] line-clamp-2 mt-0.5">
                    {activeReel.title}
                  </p>
                </div>
              </div>

              {/* Caption + Share to Feed + Copy Link */}
              <div className="space-y-2">
                <input
                  type="text"
                  value={shareCaption}
                  onChange={(e) => setShareCaption(e.target.value)}
                  maxLength={220}
                  placeholder="Say something about this reel (optional)..."
                  className="w-full min-h-[40px] rounded-xl bg-[var(--cx-input-bg)] border border-[var(--cx-border)] px-3.5 text-xs text-[var(--cx-text)] outline-none focus:border-cyan-400/60"
                />

                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      onShareReel({
                        reel: activeReel,
                        target: 'feed',
                        caption: shareCaption.trim() || undefined,
                      });
                      setShareOpen(false);
                      triggerShareToast('Shared to your News Feed');
                    }}
                    className="min-h-[42px] px-3 rounded-xl bg-gradient-to-r from-[#06B6D4] to-[#0891B2] hover:brightness-110 text-white text-xs font-semibold inline-flex items-center justify-center gap-1.5 cursor-pointer"
                  >
                    <Globe className="w-3.5 h-3.5" />
                    <span>Share to Feed</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      const shareUrl = `${window.location.origin}/?reel=${encodeURIComponent(activeReel.id)}`;
                      void navigator.clipboard?.writeText(shareUrl);
                      setCopiedLink(true);
                      triggerShareToast('Reel link copied');
                      window.setTimeout(() => setCopiedLink(false), 1800);
                    }}
                    className="min-h-[42px] px-3 rounded-xl bg-[var(--cx-input-bg)] hover:bg-[var(--cx-surface-hover)] border border-[var(--cx-border)] hover:border-cyan-400/40 text-xs font-semibold text-[var(--cx-text)] inline-flex items-center justify-center gap-1.5 cursor-pointer"
                  >
                    {copiedLink ? (
                      <>
                        <Check className="w-3.5 h-3.5 text-emerald-400" />
                        <span className="text-emerald-400">Copied Link</span>
                      </>
                    ) : (
                      <>
                        <Copy className="w-3.5 h-3.5 text-[#22D3EE]" />
                        <span>Copy Link</span>
                      </>
                    )}
                  </button>
                </div>
              </div>

              {/* Send in Messenger Chat */}
              <div className="space-y-2">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-semibold text-[var(--cx-text)] inline-flex items-center gap-1.5">
                    <Send className="w-3.5 h-3.5 text-[#22D3EE]" />
                    <span>Send in Messenger</span>
                  </span>
                  <input
                    type="text"
                    value={shareSearch}
                    onChange={(e) => setShareSearch(e.target.value)}
                    placeholder="Name, @handle, or ID..."
                    className="w-44 min-h-[30px] rounded-lg bg-[var(--cx-input-bg)] border border-[var(--cx-border)] px-2.5 text-[11px] text-[var(--cx-text)] outline-none focus:border-cyan-400/50"
                  />
                </div>

                {shareChatTargets.length === 0 &&
                !(shareSearch.trim().length >= 3 && /^[a-zA-Z0-9_-]{3,128}$/.test(shareSearch.trim())) ? (
                  <p className="text-xs text-[var(--cx-text-secondary)] py-2">
                    No matching contacts or IDs. Type a user ID above to send directly.
                  </p>
                ) : (
                  <div className="max-h-44 overflow-y-auto cx-scroll space-y-1 pr-0.5">
                    {shareChatTargets.map((target) => (
                      <div
                        key={target.id}
                        className="p-2 rounded-xl bg-[var(--cx-input-bg)]/60 border border-[var(--cx-border)] flex items-center justify-between gap-2.5"
                      >
                        <div className="flex items-center gap-2.5 min-w-0">
                          <CorexAvatar
                            name={target.label}
                            gradient={target.gradient}
                            src={target.avatarUrl}
                            size="sm"
                          />
                          <div className="min-w-0">
                            <div className="text-xs font-semibold text-[var(--cx-text)] truncate">
                              {target.label}
                            </div>
                            <div className="text-[11px] text-[var(--cx-text-secondary)] truncate">
                              {target.sublabel}
                            </div>
                          </div>
                        </div>
                        <button
                          type="button"
                          onClick={() => {
                            onShareReel({
                              reel: activeReel,
                              target: 'chat',
                              threadId: target.id,
                              caption: shareCaption.trim() || undefined,
                            });
                            setShareOpen(false);
                            triggerShareToast(`Sent to ${target.label}`);
                          }}
                          className="min-h-[32px] px-3 rounded-lg bg-[#06B6D4]/20 hover:bg-[#06B6D4]/30 border border-cyan-400/40 text-xs font-semibold text-[#22D3EE] shrink-0 cursor-pointer"
                        >
                          Send
                        </button>
                      </div>
                    ))}

                    {shareSearch.trim().length >= 3 &&
                      /^[a-zA-Z0-9_-]{3,128}$/.test(shareSearch.trim()) &&
                      !shareChatTargets.some((t) => t.id === shareSearch.trim()) && (
                        <div className="p-2 rounded-xl bg-[#06B6D4]/12 border border-cyan-400/35 flex items-center justify-between gap-2.5">
                          <div className="min-w-0">
                            <div className="text-xs font-semibold text-[#22D3EE] truncate">
                              User ID: {shareSearch.trim()}
                            </div>
                            <div className="text-[10px] text-[var(--cx-text-secondary)]">
                              Send video directly to this Messenger ID
                            </div>
                          </div>
                          <button
                            type="button"
                            onClick={() => {
                              const customId = shareSearch.trim();
                              onShareReel({
                                reel: activeReel,
                                target: 'chat',
                                threadId: customId,
                                caption: shareCaption.trim() || undefined,
                              });
                              setShareOpen(false);
                              triggerShareToast(`Sent to ID: ${customId}`);
                            }}
                            className="min-h-[32px] px-3 rounded-lg bg-[#06B6D4] hover:bg-[#22D3EE] text-[#090A0F] text-xs font-semibold shrink-0 cursor-pointer"
                          >
                            Send
                          </button>
                        </div>
                      )}
                  </div>
                )}
              </div>

              {/* Share to Community */}
              {joinedGroups.length > 0 && (
                <div className="space-y-2">
                  <span className="text-xs font-semibold text-[var(--cx-text)] inline-flex items-center gap-1.5">
                    <UsersRound className="w-3.5 h-3.5 text-[#22D3EE]" />
                    <span>Share to Community</span>
                  </span>
                  <div className="space-y-1.5 max-h-36 overflow-y-auto cx-scroll">
                    {joinedGroups.map((grp) => (
                      <div
                        key={grp.id}
                        className="p-2 rounded-xl bg-[var(--cx-input-bg)]/60 border border-[var(--cx-border)] flex items-center justify-between gap-2.5"
                      >
                        <div className="flex items-center gap-2.5 min-w-0">
                          <img
                            src={grp.coverUrl}
                            alt={grp.name}
                            referrerPolicy="no-referrer"
                            className="w-8 h-8 rounded-lg object-cover shrink-0 border border-white/10"
                          />
                          <div className="min-w-0">
                            <div className="text-xs font-semibold text-[var(--cx-text)] truncate">
                              {grp.name}
                            </div>
                            <div className="text-[11px] text-[var(--cx-text-secondary)] truncate">
                              {grp.category} · {grp.membersCount.toLocaleString()} members
                            </div>
                          </div>
                        </div>
                        <button
                          type="button"
                          onClick={() => {
                            onShareReel({
                              reel: activeReel,
                              target: 'group',
                              groupId: grp.id,
                              caption: shareCaption.trim() || undefined,
                            });
                            setShareOpen(false);
                            triggerShareToast(`Shared to ${grp.name}`);
                          }}
                          className="min-h-[32px] px-3 rounded-lg bg-[#8B5CF6]/20 hover:bg-[#8B5CF6]/30 border border-[#8B5CF6]/45 text-xs font-semibold text-white shrink-0 cursor-pointer"
                        >
                          Post
                        </button>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              <div className="pt-1 flex items-center justify-center gap-1.5 text-[11px] text-[var(--cx-text-secondary)]">
                <Link2 className="w-3 h-3 text-[#22D3EE]" />
                <span>Includes creator credit & cover preview automatically</span>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Add Reel Modal */}
      {addReelModal}
    </section>
  );
}
