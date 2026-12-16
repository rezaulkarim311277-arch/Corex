import { useEffect, useRef, useState } from 'react';
import { motion } from 'motion/react';
import { ChevronLeft, ChevronRight, Film, Image as ImageIcon, Play, Plus, Trash2, X } from 'lucide-react';
import { GALLERY_PRESETS, STORY_GRADIENTS, WATCH_REELS } from '../constants/assets';
import { createStory, deleteStory, formatRelativeTime } from '../services/fbService';
import type { ReelDoc, Story, UserProfile } from '../types';
import { Avatar } from './Avatar';

interface StoriesBarProps {
  currentUser: UserProfile;
  stories: Story[];
  reels: ReelDoc[];
  onViewProfile: (uid: string) => void;
  onOpenReel: (reelId?: string) => void;
}

export function StoriesBar({
  currentUser,
  stories,
  reels,
  onViewProfile,
  onOpenReel,
}: StoriesBarProps) {
  const [stripMode, setStripMode] = useState<'stories' | 'reels'>('stories');
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [viewerIndex, setViewerIndex] = useState<number | null>(null);
  const [mode, setMode] = useState<'photo' | 'text'>('photo');
  const [mediaUrl, setMediaUrl] = useState<string>(GALLERY_PRESETS[0].url);
  const [bgGradient, setBgGradient] = useState<string>(STORY_GRADIENTS[0]);
  const [caption, setCaption] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const stripScrollRef = useRef<HTMLDivElement>(null);

  const activeStory = viewerIndex !== null ? stories[viewerIndex] : null;

  function scrollStrip(direction: -1 | 1) {
    stripScrollRef.current?.scrollBy({ left: direction * 260, behavior: 'smooth' });
  }

  useEffect(() => {
    if (viewerIndex === null && !showCreateModal) return;
    function onKey(e: KeyboardEvent) {
      if (e.key === 'Escape') {
        setViewerIndex(null);
        setShowCreateModal(false);
      } else if (viewerIndex !== null && e.key === 'ArrowRight') {
        setViewerIndex((prev) => (prev !== null && prev < stories.length - 1 ? prev + 1 : null));
      } else if (viewerIndex !== null && e.key === 'ArrowLeft') {
        setViewerIndex((prev) => (prev !== null && prev > 0 ? prev - 1 : prev));
      }
    }
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [viewerIndex, showCreateModal, stories.length]);

  useEffect(() => {
    if (viewerIndex === null) return;
    const timer = setTimeout(() => {
      if (viewerIndex < stories.length - 1) {
        setViewerIndex(viewerIndex + 1);
      } else {
        setViewerIndex(null);
      }
    }, 6000);
    return () => clearTimeout(timer);
  }, [viewerIndex, stories.length]);

  async function handleCreateStory(e: React.FormEvent) {
    e.preventDefault();
    setSubmitting(true);
    try {
      await createStory(currentUser, {
        mediaUrl: mode === 'photo' ? mediaUrl : undefined,
        bgGradient: mode === 'text' ? bgGradient : undefined,
        caption,
      });
      setCaption('');
      setShowCreateModal(false);
    } finally {
      setSubmitting(false);
    }
  }

  const combinedReelPreviews = [
    ...reels.map((r) => ({
      id: r.id,
      posterUrl: r.posterUrl,
      title: r.title,
      authorName: r.authorName,
      viewsLabel: `${r.likesCount} likes`,
    })),
    ...WATCH_REELS.map((w) => ({
      id: w.id,
      posterUrl: w.posterUrl,
      title: w.title,
      authorName: w.creatorName,
      viewsLabel: w.viewsLabel,
    })),
  ];

  return (
    <>
      <div className="bg-white dark:bg-[#242526] rounded-xl shadow-[0_1px_2px_rgba(0,0,0,0.1)] border border-[#E4E6EB] dark:border-[#3E4042] p-3">
        {/* Facebook Stories / Reels Switcher Tabs */}
        <div className="grid grid-cols-2 gap-2 border-b border-[#E4E6EB] dark:border-[#3E4042] pb-2 mb-3">
          <button
            type="button"
            onClick={() => setStripMode('stories')}
            className={`relative py-2 rounded-lg text-sm font-semibold flex items-center justify-center gap-2 transition cursor-pointer ${
              stripMode === 'stories'
                ? 'text-[#1877F2]'
                : 'text-[#65676B] dark:text-[#B0B3B8] hover:bg-[#F2F3F5] dark:hover:bg-[#3A3B3C]'
            }`}
          >
            <ImageIcon className="w-4 h-4" />
            <span>Stories</span>
            {stripMode === 'stories' && (
              <motion.span
                layoutId="stories-reels-tab"
                transition={{ type: 'spring', stiffness: 460, damping: 34 }}
                className="absolute -bottom-2 left-3 right-3 h-[3px] bg-[#1877F2] rounded-t-full"
              />
            )}
          </button>
          <button
            type="button"
            onClick={() => setStripMode('reels')}
            className={`relative py-2 rounded-lg text-sm font-semibold flex items-center justify-center gap-2 transition cursor-pointer ${
              stripMode === 'reels'
                ? 'text-[#1877F2]'
                : 'text-[#65676B] dark:text-[#B0B3B8] hover:bg-[#F2F3F5] dark:hover:bg-[#3A3B3C]'
            }`}
          >
            <Film className="w-4 h-4" />
            <span>Reels</span>
            {stripMode === 'reels' && (
              <motion.span
                layoutId="stories-reels-tab"
                transition={{ type: 'spring', stiffness: 460, damping: 34 }}
                className="absolute -bottom-2 left-3 right-3 h-[3px] bg-[#1877F2] rounded-t-full"
              />
            )}
          </button>
        </div>

        <div className="relative group/strip">
          <button
            type="button"
            aria-label="Scroll left"
            onClick={() => scrollStrip(-1)}
            className="hidden md:flex opacity-0 group-hover/strip:opacity-100 transition-opacity absolute left-1.5 top-1/2 -translate-y-1/2 z-10 w-9 h-9 rounded-full bg-white/95 dark:bg-[#242526]/95 border border-[#E4E6EB] dark:border-[#3E4042] shadow-md items-center justify-center text-[#050505] dark:text-[#E4E6EB] hover:scale-105 cursor-pointer"
          >
            <ChevronLeft className="w-5 h-5" />
          </button>
          <button
            type="button"
            aria-label="Scroll right"
            onClick={() => scrollStrip(1)}
            className="hidden md:flex opacity-0 group-hover/strip:opacity-100 transition-opacity absolute right-1.5 top-1/2 -translate-y-1/2 z-10 w-9 h-9 rounded-full bg-white/95 dark:bg-[#242526]/95 border border-[#E4E6EB] dark:border-[#3E4042] shadow-md items-center justify-center text-[#050505] dark:text-[#E4E6EB] hover:scale-105 cursor-pointer"
          >
            <ChevronRight className="w-5 h-5" />
          </button>

        {stripMode === 'stories' ? (
          <div ref={stripScrollRef} className="flex gap-2.5 overflow-x-auto pb-1 fb-scroll scroll-smooth">
            {/* Create Story Card */}
            <button
              type="button"
              onClick={() => setShowCreateModal(true)}
              className="relative w-28 sm:w-[118px] h-48 rounded-xl overflow-hidden bg-white dark:bg-[#242526] border border-[#E4E6EB] dark:border-[#3E4042] shadow-sm shrink-0 flex flex-col group cursor-pointer text-left"
            >
              <div className="h-[70%] w-full overflow-hidden bg-[#E4E6EB] dark:bg-[#3A3B3C]">
                {currentUser.photoURL ? (
                  <img
                    src={currentUser.photoURL}
                    alt={currentUser.displayName}
                    referrerPolicy="no-referrer"
                    className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-200"
                  />
                ) : (
                  <div className="w-full h-full bg-gradient-to-br from-[#1877F2] to-[#0A52B5] flex items-center justify-center text-white font-display font-bold text-2xl">
                    {currentUser.displayName.slice(0, 2).toUpperCase()}
                  </div>
                )}
              </div>
              <div className="relative flex-1 bg-white dark:bg-[#242526] flex items-end justify-center pb-2.5 px-1.5">
                <span className="absolute -top-4 left-1/2 -translate-x-1/2 w-8 h-8 rounded-full bg-[#1877F2] text-white border-4 border-white dark:border-[#242526] flex items-center justify-center">
                  <Plus className="w-5 h-5" />
                </span>
                <span className="text-xs font-semibold text-[#050505] dark:text-[#E4E6EB] text-center leading-tight">
                  Create story
                </span>
              </div>
            </button>

            {/* Story Cards */}
            {stories.map((story, idx) => (
              <button
                key={story.id}
                type="button"
                onClick={() => setViewerIndex(idx)}
                className="relative w-28 sm:w-[118px] h-48 rounded-xl overflow-hidden shadow-sm shrink-0 group cursor-pointer text-left bg-[#18191A]"
                style={!story.mediaUrl && story.bgGradient ? { background: story.bgGradient } : undefined}
              >
                {story.mediaUrl ? (
                  <img
                    src={story.mediaUrl}
                    alt={story.caption || story.authorName}
                    referrerPolicy="no-referrer"
                    className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-200"
                  />
                ) : (
                  <div className="w-full h-full flex items-center justify-center p-2.5 text-center">
                    <span className="text-xs font-semibold text-white line-clamp-4">{story.caption}</span>
                  </div>
                )}
                <div className="absolute inset-0 bg-gradient-to-t from-black/75 via-black/15 to-black/25 pointer-events-none" />
                <div className="absolute top-2.5 left-2.5">
                  <Avatar src={story.authorPhoto} name={story.authorName} size="sm" ring />
                </div>
                <div className="absolute bottom-2.5 left-2.5 right-2.5 text-xs font-semibold text-white truncate">
                  {story.authorName}
                </div>
              </button>
            ))}
          </div>
        ) : (
          <div ref={stripScrollRef} className="flex gap-2.5 overflow-x-auto pb-1 fb-scroll scroll-smooth">
            {/* Create Reel Shortcut Card */}
            <button
              type="button"
              onClick={() => onOpenReel()}
              className="relative w-28 sm:w-[122px] h-48 rounded-xl overflow-hidden bg-gradient-to-br from-[#FF4D6D] via-[#FF6B6B] to-[#FF8E53] shadow-sm shrink-0 flex flex-col items-center justify-center gap-2 p-3 text-white group cursor-pointer"
            >
              <span className="w-11 h-11 rounded-full bg-white/25 flex items-center justify-center group-hover:scale-105 transition">
                <Film className="w-5 h-5" />
              </span>
              <span className="text-xs font-bold text-center leading-tight">
                Watch & Create Reels
              </span>
            </button>

            {combinedReelPreviews.map((r) => (
              <button
                key={r.id}
                type="button"
                onClick={() => onOpenReel(r.id)}
                className="relative w-28 sm:w-[122px] h-48 rounded-xl overflow-hidden shadow-sm shrink-0 group cursor-pointer text-left bg-black"
              >
                <img
                  src={r.posterUrl}
                  alt={r.title}
                  referrerPolicy="no-referrer"
                  className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-200"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/15 to-transparent" />
                <span className="absolute top-2 right-2 w-7 h-7 rounded-full bg-black/45 text-white flex items-center justify-center">
                  <Play className="w-3.5 h-3.5 fill-white translate-x-[1px]" />
                </span>
                <div className="absolute bottom-2 left-2 right-2 text-white">
                  <div className="text-[11px] font-semibold line-clamp-2 leading-tight">
                    {r.title}
                  </div>
                  <div className="text-[10px] text-white/75 mt-0.5 tabular-nums truncate">
                    {r.viewsLabel}
                  </div>
                </div>
              </button>
            ))}
          </div>
        )}
        </div>
      </div>

      {/* Create Story Modal */}
      {showCreateModal && (
        <div className="fixed inset-0 z-50 bg-black/65 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white dark:bg-[#242526] rounded-xl max-w-md w-full border border-[#E4E6EB] dark:border-[#3E4042] shadow-2xl overflow-hidden">
            <div className="flex items-center justify-between px-4 py-3 border-b border-[#E4E6EB] dark:border-[#3E4042]">
              <h3 className="font-display font-bold text-lg text-[#050505] dark:text-[#E4E6EB]">
                Create Story
              </h3>
              <button
                type="button"
                onClick={() => setShowCreateModal(false)}
                className="w-8 h-8 rounded-full bg-[#E4E6EB] dark:bg-[#3A3B3C] flex items-center justify-center cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleCreateStory} className="p-4 space-y-4">
              <div className="flex gap-2 p-1 bg-[#F0F2F5] dark:bg-[#3A3B3C] rounded-lg">
                <button
                  type="button"
                  onClick={() => setMode('photo')}
                  className={`flex-1 py-1.5 text-xs font-semibold rounded-md flex items-center justify-center gap-1.5 cursor-pointer ${
                    mode === 'photo'
                      ? 'bg-white dark:bg-[#242526] text-[#1877F2] shadow-sm'
                      : 'text-[#65676B] dark:text-[#B0B3B8]'
                  }`}
                >
                  <ImageIcon className="w-4 h-4" /> Photo Story
                </button>
                <button
                  type="button"
                  onClick={() => setMode('text')}
                  className={`flex-1 py-1.5 text-xs font-semibold rounded-md cursor-pointer ${
                    mode === 'text'
                      ? 'bg-white dark:bg-[#242526] text-[#1877F2] shadow-sm'
                      : 'text-[#65676B] dark:text-[#B0B3B8]'
                  }`}
                >
                  Aa Text Story
                </button>
              </div>

              {mode === 'photo' ? (
                <div className="space-y-2.5">
                  <label className="block text-xs font-semibold text-[#65676B] dark:text-[#B0B3B8]">
                    Choose Photo or Paste Image URL
                  </label>
                  <div className="grid grid-cols-3 gap-2">
                    {GALLERY_PRESETS.map((preset) => (
                      <button
                        key={preset.url}
                        type="button"
                        onClick={() => setMediaUrl(preset.url)}
                        className={`h-16 rounded-lg overflow-hidden border-2 cursor-pointer ${
                          mediaUrl === preset.url ? 'border-[#1877F2]' : 'border-transparent'
                        }`}
                      >
                        <img
                          src={preset.url}
                          alt={preset.label}
                          referrerPolicy="no-referrer"
                          className="w-full h-full object-cover"
                        />
                      </button>
                    ))}
                  </div>
                  <input
                    type="text"
                    value={mediaUrl}
                    onChange={(e) => setMediaUrl(e.target.value)}
                    maxLength={500}
                    placeholder="https://..."
                    className="w-full rounded-lg border border-[#CED0D4] dark:border-[#3E4042] bg-[#F0F2F5] dark:bg-[#3A3B3C] px-3 py-2 text-sm outline-none"
                  />
                </div>
              ) : (
                <div className="space-y-2.5">
                  <div
                    className="h-44 rounded-xl flex items-center justify-center p-4 text-center text-white font-display font-bold text-lg"
                    style={{ background: bgGradient }}
                  >
                    {caption || 'Start typing your story...'}
                  </div>
                  <div className="flex items-center gap-2">
                    {STORY_GRADIENTS.map((g) => (
                      <button
                        key={g}
                        type="button"
                        onClick={() => setBgGradient(g)}
                        style={{ background: g }}
                        className={`w-7 h-7 rounded-full cursor-pointer ${
                          bgGradient === g ? 'ring-2 ring-[#1877F2] ring-offset-2' : ''
                        }`}
                      />
                    ))}
                  </div>
                </div>
              )}

              <div>
                <input
                  type="text"
                  value={caption}
                  onChange={(e) => setCaption(e.target.value)}
                  maxLength={240}
                  required={mode === 'text'}
                  placeholder={mode === 'text' ? 'Write your story text...' : 'Add an optional caption...'}
                  className="w-full rounded-lg border border-[#CED0D4] dark:border-[#3E4042] bg-[#F0F2F5] dark:bg-[#3A3B3C] px-3 py-2.5 text-sm outline-none"
                />
              </div>

              <div className="flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setShowCreateModal(false)}
                  className="px-4 py-2 rounded-lg text-sm font-semibold text-[#65676B] hover:bg-[#F2F3F5] dark:hover:bg-[#3A3B3C] cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={submitting}
                  className="px-5 py-2 rounded-lg bg-[#1877F2] hover:bg-[#166FE5] text-white text-sm font-semibold cursor-pointer disabled:opacity-60"
                >
                  {submitting ? 'Sharing...' : 'Share to Story'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Fullscreen Story Viewer */}
      {activeStory && viewerIndex !== null && (
        <div className="fixed inset-0 z-50 bg-black/95 flex items-center justify-center p-4">
          <button
            type="button"
            onClick={() => setViewerIndex(null)}
            className="absolute top-4 right-4 w-10 h-10 rounded-full bg-white/15 hover:bg-white/25 text-white flex items-center justify-center cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>

          {viewerIndex > 0 && (
            <button
              type="button"
              onClick={() => setViewerIndex(viewerIndex - 1)}
              className="w-10 h-10 rounded-full bg-white/15 hover:bg-white/25 text-white flex items-center justify-center mr-3 cursor-pointer"
            >
              <ChevronLeft className="w-6 h-6" />
            </button>
          )}

          <div
            className="relative w-full max-w-sm h-[78vh] max-h-[680px] rounded-2xl overflow-hidden bg-[#242526] shadow-2xl flex flex-col justify-between"
            style={!activeStory.mediaUrl && activeStory.bgGradient ? { background: activeStory.bgGradient } : undefined}
          >
            {/* Progress bars */}
            <div className="relative z-10 p-3 space-y-2.5 bg-gradient-to-b from-black/60 to-transparent">
              <div className="flex gap-1">
                {stories.map((s, idx) => (
                  <div key={s.id} className="h-1 flex-1 rounded-full bg-white/30 overflow-hidden">
                    <div
                      className={`h-full bg-white transition-all duration-300 ${
                        idx < viewerIndex ? 'w-full' : idx === viewerIndex ? 'w-full opacity-90' : 'w-0'
                      }`}
                    />
                  </div>
                ))}
              </div>
              <div className="flex items-center justify-between">
                <button
                  type="button"
                  onClick={() => {
                    setViewerIndex(null);
                    onViewProfile(activeStory.authorId);
                  }}
                  className="flex items-center gap-2.5 text-left cursor-pointer"
                >
                  <Avatar src={activeStory.authorPhoto} name={activeStory.authorName} size="sm" />
                  <div>
                    <div className="text-sm font-semibold text-white">{activeStory.authorName}</div>
                    <div className="text-[11px] text-white/75">
                      {formatRelativeTime(activeStory.createdAt)}
                    </div>
                  </div>
                </button>
                {activeStory.authorId === currentUser.uid && (
                  <button
                    type="button"
                    onClick={async () => {
                      await deleteStory(activeStory.id);
                      setViewerIndex(null);
                    }}
                    className="p-1.5 rounded-full bg-black/40 hover:bg-red-600 text-white cursor-pointer"
                    title="Delete story"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                )}
              </div>
            </div>

            {activeStory.mediaUrl ? (
              <img
                src={activeStory.mediaUrl}
                alt={activeStory.caption || activeStory.authorName}
                referrerPolicy="no-referrer"
                className="absolute inset-0 w-full h-full object-cover"
              />
            ) : (
              <div className="relative z-10 flex-1 flex items-center justify-center p-6 text-center">
                <p className="font-display font-bold text-2xl text-white leading-snug">
                  {activeStory.caption}
                </p>
              </div>
            )}

            {activeStory.mediaUrl && activeStory.caption && (
              <div className="relative z-10 p-4 bg-gradient-to-t from-black/80 via-black/40 to-transparent text-white text-sm text-center">
                {activeStory.caption}
              </div>
            )}
          </div>

          {viewerIndex < stories.length - 1 && (
            <button
              type="button"
              onClick={() => setViewerIndex(viewerIndex + 1)}
              className="w-10 h-10 rounded-full bg-white/15 hover:bg-white/25 text-white flex items-center justify-center ml-3 cursor-pointer"
            >
              <ChevronRight className="w-6 h-6" />
            </button>
          )}
        </div>
      )}
    </>
  );
}
