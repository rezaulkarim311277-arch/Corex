import { useEffect, useState } from 'react';
import { Globe, Image as ImageIcon, Lock, Smile, Users, Video, X } from 'lucide-react';
import { FEELINGS, GALLERY_PRESETS } from '../constants/assets';
import { createPost } from '../services/fbService';
import { MAX_LENGTHS, type PostVisibility, type UserProfile } from '../types';
import { Avatar } from './Avatar';

interface CreatePostBoxProps {
  currentUser: UserProfile;
  groupContext?: { id: string; name: string };
  onViewProfile: (uid: string) => void;
}

export function CreatePostBox({ currentUser, groupContext, onViewProfile }: CreatePostBoxProps) {
  const [open, setOpen] = useState(false);
  const [content, setContent] = useState('');
  const [mediaType, setMediaType] = useState<'none' | 'image' | 'video'>('none');
  const [mediaUrl, setMediaUrl] = useState('');
  const [feeling, setFeeling] = useState('');
  const [visibility, setVisibility] = useState<PostVisibility>('public');
  const [showFeelings, setShowFeelings] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  const firstName = currentUser.displayName.split(' ')[0] || 'Friend';

  useEffect(() => {
    if (!open) return;
    function onKey(e: KeyboardEvent) {
      if (e.key === 'Escape') setOpen(false);
    }
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open]);

  function openComposer(initialMedia: 'none' | 'image' | 'video' = 'none', openFeeling = false) {
    setMediaType(initialMedia);
    if (initialMedia === 'image' && !mediaUrl) {
      setMediaUrl(GALLERY_PRESETS[3].url);
    }
    setShowFeelings(openFeeling);
    setOpen(true);
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!content.trim() && mediaType === 'none') return;
    setSubmitting(true);
    try {
      await createPost(currentUser, {
        content,
        mediaType: mediaUrl.trim() ? mediaType : 'none',
        mediaUrl: mediaUrl.trim() || undefined,
        feeling: feeling || undefined,
        visibility,
        groupId: groupContext?.id,
        groupName: groupContext?.name,
      });
      setContent('');
      setMediaUrl('');
      setMediaType('none');
      setFeeling('');
      setOpen(false);
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <>
      <div className="bg-white dark:bg-[#242526] rounded-xl shadow-[0_1px_2px_rgba(0,0,0,0.1)] border border-[#E4E6EB] dark:border-[#3E4042] p-3 sm:p-4">
        <div className="flex items-center gap-2.5">
          <button
            type="button"
            onClick={() => onViewProfile(currentUser.uid)}
            className="cursor-pointer shrink-0"
          >
            <Avatar src={currentUser.photoURL} name={currentUser.displayName} size="md" />
          </button>
          <button
            type="button"
            onClick={() => openComposer('none', false)}
            className="flex-1 text-left bg-[#F0F2F5] dark:bg-[#3A3B3C] hover:bg-[#E4E6EB] dark:hover:bg-[#4E4F50] text-[#65676B] dark:text-[#B0B3B8] rounded-full px-4 py-2.5 text-sm sm:text-[15px] transition-colors cursor-pointer truncate"
          >
            {groupContext
              ? `Write something in ${groupContext.name}...`
              : `What's on your mind, ${firstName}?`}
          </button>
        </div>

        <div className="mt-3 pt-2.5 border-t border-[#E4E6EB] dark:border-[#3E4042] grid grid-cols-3 gap-1">
          <button
            type="button"
            onClick={() => openComposer('video', false)}
            className="flex items-center justify-center gap-2 py-2 rounded-lg hover:bg-[#F2F3F5] dark:hover:bg-[#3A3B3C] text-xs sm:text-sm font-semibold text-[#65676B] dark:text-[#B0B3B8] transition-colors cursor-pointer"
          >
            <Video className="w-5 h-5 text-[#F3425F]" />
            <span className="truncate">Live video</span>
          </button>
          <button
            type="button"
            onClick={() => openComposer('image', false)}
            className="flex items-center justify-center gap-2 py-2 rounded-lg hover:bg-[#F2F3F5] dark:hover:bg-[#3A3B3C] text-xs sm:text-sm font-semibold text-[#65676B] dark:text-[#B0B3B8] transition-colors cursor-pointer"
          >
            <ImageIcon className="w-5 h-5 text-[#45BD62]" />
            <span className="truncate">Photo/video</span>
          </button>
          <button
            type="button"
            onClick={() => openComposer('none', true)}
            className="flex items-center justify-center gap-2 py-2 rounded-lg hover:bg-[#F2F3F5] dark:hover:bg-[#3A3B3C] text-xs sm:text-sm font-semibold text-[#65676B] dark:text-[#B0B3B8] transition-colors cursor-pointer"
          >
            <Smile className="w-5 h-5 text-[#F7B928]" />
            <span className="truncate">Feeling/activity</span>
          </button>
        </div>
      </div>

      {/* Create Post Modal */}
      {open && (
        <div
          onClick={(e) => {
            if (e.target === e.currentTarget) setOpen(false);
          }}
          className="fixed inset-0 z-50 bg-black/65 backdrop-blur-sm flex items-center justify-center p-4"
        >
          <div className="bg-white dark:bg-[#242526] rounded-xl max-w-lg w-full border border-[#E4E6EB] dark:border-[#3E4042] shadow-2xl overflow-hidden">
            <div className="relative flex items-center justify-center px-4 py-3.5 border-b border-[#E4E6EB] dark:border-[#3E4042]">
              <h3 className="font-display font-bold text-lg text-[#050505] dark:text-[#E4E6EB]">
                Create post
              </h3>
              <button
                type="button"
                onClick={() => setOpen(false)}
                className="absolute right-3 w-9 h-9 rounded-full bg-[#E4E6EB] dark:bg-[#3A3B3C] flex items-center justify-center cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSubmit} className="p-4 space-y-3.5 max-h-[82vh] overflow-y-auto fb-scroll">
              <div className="flex items-center gap-3">
                <Avatar src={currentUser.photoURL} name={currentUser.displayName} size="md" />
                <div>
                  <div className="text-sm font-semibold text-[#050505] dark:text-[#E4E6EB]">
                    {currentUser.displayName}
                    {feeling ? <span className="font-normal text-[#65676B]"> is feeling {feeling}</span> : null}
                  </div>
                  <div className="mt-1 inline-flex items-center gap-1 bg-[#E4E6EB] dark:bg-[#3A3B3C] rounded-md px-2 py-0.5">
                    {visibility === 'public' && <Globe className="w-3 h-3" />}
                    {visibility === 'friends' && <Users className="w-3 h-3" />}
                    {visibility === 'only_me' && <Lock className="w-3 h-3" />}
                    <select
                      value={visibility}
                      onChange={(e) => setVisibility(e.target.value as PostVisibility)}
                      className="bg-transparent text-xs font-semibold outline-none cursor-pointer"
                    >
                      <option value="public">Public</option>
                      <option value="friends">Friends</option>
                      <option value="only_me">Only me</option>
                    </select>
                  </div>
                </div>
              </div>

              <textarea
                rows={4}
                value={content}
                onChange={(e) => setContent(e.target.value)}
                maxLength={MAX_LENGTHS.POST_CONTENT}
                placeholder={`What's on your mind, ${firstName}?`}
                className="w-full bg-transparent text-base sm:text-lg text-[#050505] dark:text-[#E4E6EB] placeholder-[#65676B] dark:placeholder-[#B0B3B8] outline-none resize-none"
              />

              {mediaType === 'image' && (
                <div className="rounded-xl border border-[#CED0D4] dark:border-[#3E4042] p-3 space-y-2.5">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-semibold text-[#65676B] dark:text-[#B0B3B8]">
                      Select Photo or Paste Image URL
                    </span>
                    <button
                      type="button"
                      onClick={() => {
                        setMediaType('none');
                        setMediaUrl('');
                      }}
                      className="text-xs text-[#65676B] hover:text-[#050505] cursor-pointer"
                    >
                      Remove
                    </button>
                  </div>
                  <div className="grid grid-cols-6 gap-1.5">
                    {GALLERY_PRESETS.map((p) => (
                      <button
                        key={p.url}
                        type="button"
                        onClick={() => setMediaUrl(p.url)}
                        className={`h-12 rounded-lg overflow-hidden border-2 cursor-pointer ${
                          mediaUrl === p.url ? 'border-[#1877F2]' : 'border-transparent'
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
                    onChange={(e) => setMediaUrl(e.target.value)}
                    maxLength={MAX_LENGTHS.URL}
                    placeholder="https://example.com/photo.jpg"
                    className="w-full rounded-lg bg-[#F0F2F5] dark:bg-[#3A3B3C] px-3 py-2 text-xs outline-none"
                  />
                  {mediaUrl && (
                    <img
                      src={mediaUrl}
                      alt="Preview"
                      referrerPolicy="no-referrer"
                      className="w-full max-h-56 object-cover rounded-lg"
                    />
                  )}
                </div>
              )}

              {mediaType === 'video' && (
                <div className="rounded-xl border border-[#CED0D4] dark:border-[#3E4042] p-3 space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-semibold text-[#65676B] dark:text-[#B0B3B8]">
                      Video URL (MP4 / WebM)
                    </span>
                    <button
                      type="button"
                      onClick={() => {
                        setMediaType('none');
                        setMediaUrl('');
                      }}
                      className="text-xs text-[#65676B] hover:text-[#050505] cursor-pointer"
                    >
                      Remove
                    </button>
                  </div>
                  <input
                    type="url"
                    value={mediaUrl}
                    onChange={(e) => setMediaUrl(e.target.value)}
                    maxLength={MAX_LENGTHS.URL}
                    placeholder="Paste direct .mp4 video URL..."
                    className="w-full rounded-lg bg-[#F0F2F5] dark:bg-[#3A3B3C] px-3 py-2 text-xs outline-none"
                  />
                </div>
              )}

              {showFeelings && (
                <div className="rounded-xl border border-[#CED0D4] dark:border-[#3E4042] p-3">
                  <div className="text-xs font-semibold text-[#65676B] dark:text-[#B0B3B8] mb-2">
                    How are you feeling?
                  </div>
                  <div className="flex flex-wrap gap-1.5">
                    {FEELINGS.map((f) => (
                      <button
                        key={f}
                        type="button"
                        onClick={() => setFeeling(feeling === f ? '' : f)}
                        className={`px-2.5 py-1 rounded-lg text-xs font-medium cursor-pointer border ${
                          feeling === f
                            ? 'bg-[#E7F3FF] border-[#1877F2] text-[#1877F2] dark:bg-[#263951]'
                            : 'border-[#E4E6EB] dark:border-[#3E4042] hover:bg-[#F2F3F5] dark:hover:bg-[#3A3B3C]'
                        }`}
                      >
                        {f}
                      </button>
                    ))}
                  </div>
                </div>
              )}

              <div className="flex items-center justify-between rounded-xl border border-[#CED0D4] dark:border-[#3E4042] px-3.5 py-2.5">
                <span className="text-sm font-semibold text-[#050505] dark:text-[#E4E6EB]">
                  Add to your post
                </span>
                <div className="flex items-center gap-1">
                  <button
                    type="button"
                    onClick={() => {
                      setMediaType('image');
                      if (!mediaUrl) setMediaUrl(GALLERY_PRESETS[0].url);
                    }}
                    className="p-2 rounded-full hover:bg-[#F2F3F5] dark:hover:bg-[#3A3B3C] text-[#45BD62] cursor-pointer"
                    title="Photo"
                  >
                    <ImageIcon className="w-5 h-5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => setMediaType('video')}
                    className="p-2 rounded-full hover:bg-[#F2F3F5] dark:hover:bg-[#3A3B3C] text-[#F3425F] cursor-pointer"
                    title="Video"
                  >
                    <Video className="w-5 h-5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => setShowFeelings(!showFeelings)}
                    className="p-2 rounded-full hover:bg-[#F2F3F5] dark:hover:bg-[#3A3B3C] text-[#F7B928] cursor-pointer"
                    title="Feeling"
                  >
                    <Smile className="w-5 h-5" />
                  </button>
                </div>
              </div>

              <button
                type="submit"
                disabled={submitting || (!content.trim() && mediaType === 'none')}
                className="w-full py-2.5 rounded-lg bg-[#1877F2] hover:bg-[#166FE5] text-white font-semibold text-sm transition-colors cursor-pointer disabled:opacity-50"
              >
                {submitting ? 'Posting...' : 'Post'}
              </button>
            </form>
          </div>
        </div>
      )}
    </>
  );
}
