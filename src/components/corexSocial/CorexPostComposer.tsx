import { useEffect, useRef, useState } from 'react';
import {
  BarChart3,
  Globe,
  Hash,
  Image as ImageIcon,
  Loader2,
  Plus,
  Smile,
  Upload,
  Users,
  Video,
  X,
} from 'lucide-react';
import { FEELINGS, GALLERY_PRESETS } from '../../constants/assets';
import type { CommunityPostTopic, CorexUser } from '../../data/corexSocialData';
import { isVideoMediaUrl, uploadCorexMedia } from '../../utils/mediaUpload';
import { CorexAvatar } from './CorexAvatar';

const COMMUNITY_TOPICS: CommunityPostTopic[] = ['Discussion', 'Announcements', 'Q&A', 'Resources'];

export interface ComposerFocusSignal {
  mode: 'post' | 'poll';
  nonce: number;
  draftText?: string;
  draftFeeling?: string;
  draftPollOptions?: string[];
}

interface CorexPostComposerProps {
  currentUser: CorexUser;
  groupName?: string;
  focusSignal?: ComposerFocusSignal | null;
  onPublishPost: (payload: {
    content: string;
    mediaUrl?: string;
    mediaType?: 'image' | 'video';
    feeling?: string;
    privacy: 'public' | 'friends';
    topic?: CommunityPostTopic;
    poll?: { question: string; options: string[] };
  }) => void;
  onViewProfile: (userId: string) => void;
}

export function CorexPostComposer({
  currentUser,
  groupName,
  focusSignal,
  onPublishPost,
  onViewProfile,
}: CorexPostComposerProps) {
  const [content, setContent] = useState('');
  const [mediaMode, setMediaMode] = useState<'none' | 'image' | 'video'>('none');
  const [mediaUrl, setMediaUrl] = useState('');
  const [uploadingMedia, setUploadingMedia] = useState(false);
  const [uploadProgress, setUploadProgress] = useState<number | null>(null);
  const [mediaError, setMediaError] = useState<string | null>(null);
  const [feelingOpen, setFeelingOpen] = useState(false);
  const [feeling, setFeeling] = useState('');
  const [pollOpen, setPollOpen] = useState(false);
  const [pollOptions, setPollOptions] = useState(['', '']);
  const [privacy, setPrivacy] = useState<'public' | 'friends'>('public');
  const [topic, setTopic] = useState<CommunityPostTopic>('Discussion');

  const formRef = useRef<HTMLFormElement | null>(null);
  const textareaRef = useRef<HTMLTextAreaElement | null>(null);

  useEffect(() => {
    if (!focusSignal) return;
    if (focusSignal.mode === 'poll') {
      setPollOpen(true);
      if (focusSignal.draftPollOptions && focusSignal.draftPollOptions.length >= 2) {
        setPollOptions(focusSignal.draftPollOptions.slice(0, 4));
      }
    } else if (focusSignal.draftText) {
      setPollOpen(false);
    }
    if (focusSignal.draftText !== undefined) {
      setContent(focusSignal.draftText);
    }
    if (focusSignal.draftFeeling !== undefined) {
      setFeeling(focusSignal.draftFeeling);
    }
    formRef.current?.scrollIntoView({ behavior: 'smooth', block: 'center' });
    window.setTimeout(() => {
      textareaRef.current?.focus();
    }, 180);
  }, [focusSignal]);

  const firstName = currentUser.name.split(' ')[0] || 'Creator';

  async function handleFileUpload(
    e: React.ChangeEvent<HTMLInputElement>,
    kind: 'image' | 'video'
  ) {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    setMediaError(null);
    setMediaMode(kind);
    setUploadingMedia(true);
    setUploadProgress(0);
    try {
      const uploaded = await uploadCorexMedia(file, kind, {
        onProgress: (pct) => setUploadProgress(pct),
      });
      setMediaUrl(uploaded.url);
      setMediaMode(uploaded.mediaType);
    } catch (err) {
      setMediaError(
        err instanceof Error ? err.message : `Could not upload ${kind}. Please try again.`
      );
    } finally {
      setUploadingMedia(false);
      setUploadProgress(null);
    }
  }

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (uploadingMedia) return;
    const validPollOpts = pollOpen ? pollOptions.map((o) => o.trim()).filter(Boolean) : [];
    const cleanMediaUrl = mediaUrl.trim();
    if (!content.trim() && !cleanMediaUrl && validPollOpts.length < 2) return;

    const resolvedMediaType: 'image' | 'video' | undefined = cleanMediaUrl
      ? mediaMode === 'video' || isVideoMediaUrl(cleanMediaUrl)
        ? 'video'
        : 'image'
      : undefined;

    onPublishPost({
      content: content.trim(),
      mediaUrl: cleanMediaUrl || undefined,
      mediaType: resolvedMediaType,
      feeling: feeling || undefined,
      privacy,
      topic: groupName ? topic : undefined,
      poll:
        validPollOpts.length >= 2
          ? {
              question: content.trim() || 'Community Poll',
              options: validPollOpts,
            }
          : undefined,
    });

    setContent('');
    setMediaUrl('');
    setMediaMode('none');
    setMediaError(null);
    setFeeling('');
    setFeelingOpen(false);
    setPollOpen(false);
    setPollOptions(['', '']);
    setTopic('Discussion');
  }

  const canPublish =
    !uploadingMedia &&
    (Boolean(content.trim()) ||
      Boolean(mediaUrl.trim()) ||
      (pollOpen && pollOptions.filter((o) => o.trim()).length >= 2));

  const previewIsVideo =
    Boolean(mediaUrl.trim()) &&
    (mediaMode === 'video' || isVideoMediaUrl(mediaUrl.trim()));

  return (
    <form
      ref={formRef}
      onSubmit={handleSubmit}
      className="rounded-2xl bg-[var(--cx-surface)] border border-[var(--cx-border)] p-4 space-y-3.5"
    >
      <div className="flex items-start gap-3">
        <button
          type="button"
          onClick={() => onViewProfile(currentUser.id)}
          className="cursor-pointer shrink-0 mt-0.5"
        >
          <CorexAvatar
            name={currentUser.name}
            gradient={currentUser.avatarGradient}
            src={currentUser.avatarUrl}
            size="md"
          />
        </button>

        <div className="flex-1 min-w-0 space-y-2">
          <textarea
            ref={textareaRef}
            rows={2}
            value={content}
            onChange={(e) => setContent(e.target.value)}
            placeholder={
              pollOpen
                ? 'Ask a poll question...'
                : groupName
                ? `Share something with ${groupName}...`
                : `What's on your mind, ${firstName}?`
            }
            className="w-full rounded-xl bg-[var(--cx-input-bg)] border border-[var(--cx-border)] focus:border-cyan-400/50 px-3.5 py-2.5 text-sm sm:text-[15px] text-[var(--cx-text)] placeholder-[var(--cx-text-secondary)] outline-none resize-none transition-colors"
          />

          {(feeling || groupName) && (
            <div className="flex flex-wrap items-center gap-2 text-xs text-[var(--cx-text-secondary)]">
              {groupName && (
                <div className="flex flex-wrap items-center gap-1">
                  {COMMUNITY_TOPICS.map((t) => (
                    <button
                      key={t}
                      type="button"
                      onClick={() => setTopic(t)}
                      className={`px-2 py-0.5 rounded-lg border text-[11px] font-medium inline-flex items-center gap-0.5 transition-colors cursor-pointer ${
                        topic === t
                          ? 'bg-[#06B6D4]/15 border-cyan-400/50 text-[#22D3EE]'
                          : 'bg-[var(--cx-input-bg)] border-[var(--cx-border)] text-[var(--cx-text-secondary)] hover:text-[var(--cx-text)]'
                      }`}
                    >
                      <Hash className="w-2.5 h-2.5" />
                      {t}
                    </button>
                  ))}
                </div>
              )}
              {feeling && (
                <button
                  type="button"
                  onClick={() => setFeeling('')}
                  className="inline-flex items-center gap-1 text-[#22D3EE] hover:underline cursor-pointer"
                >
                  <span>Feeling {feeling}</span>
                  <X className="w-3 h-3" />
                </button>
              )}
            </div>
          )}
        </div>
      </div>

      {/* Photo / Video Attachment Area */}
      {mediaMode !== 'none' && (
        <div className="rounded-xl bg-[var(--cx-input-bg)] border border-[var(--cx-border)] p-3 space-y-2.5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={() => {
                  setMediaMode('image');
                  setMediaError(null);
                }}
                className={`px-2.5 py-1 rounded-lg text-xs font-semibold inline-flex items-center gap-1 border cursor-pointer ${
                  mediaMode === 'image'
                    ? 'bg-[#06B6D4]/20 border-cyan-400/45 text-[#22D3EE]'
                    : 'bg-[var(--cx-surface)] border-[var(--cx-border)] text-[var(--cx-text-secondary)]'
                }`}
              >
                <ImageIcon className="w-3.5 h-3.5" />
                Photo
              </button>
              <button
                type="button"
                onClick={() => {
                  setMediaMode('video');
                  setMediaError(null);
                }}
                className={`px-2.5 py-1 rounded-lg text-xs font-semibold inline-flex items-center gap-1 border cursor-pointer ${
                  mediaMode === 'video'
                    ? 'bg-emerald-500/15 border-emerald-400/45 text-emerald-300'
                    : 'bg-[var(--cx-surface)] border-[var(--cx-border)] text-[var(--cx-text-secondary)]'
                }`}
              >
                <Video className="w-3.5 h-3.5" />
                Video
              </button>
            </div>

            <div className="flex items-center gap-3">
              <label className="inline-flex items-center gap-1 text-xs font-semibold text-[#22D3EE] hover:underline cursor-pointer">
                {uploadingMedia ? (
                  <>
                    <Loader2 className="w-3.5 h-3.5 animate-spin" />
                    <span>Uploading...</span>
                  </>
                ) : (
                  <>
                    <Upload className="w-3.5 h-3.5" />
                    <span>{mediaMode === 'video' ? 'Upload Video' : 'Upload Photo'}</span>
                  </>
                )}
                <input
                  type="file"
                  accept={mediaMode === 'video' ? 'video/*' : 'image/*'}
                  disabled={uploadingMedia}
                  onChange={(e) =>
                    void handleFileUpload(e, mediaMode === 'video' ? 'video' : 'image')
                  }
                  className="sr-only"
                />
              </label>

              <button
                type="button"
                onClick={() => {
                  setMediaMode('none');
                  setMediaUrl('');
                  setMediaError(null);
                }}
                className="text-xs text-[var(--cx-text-secondary)] hover:text-[var(--cx-text)] cursor-pointer"
              >
                Remove
              </button>
            </div>
          </div>

          {mediaMode === 'image' && (
            <div className="grid grid-cols-6 gap-1.5">
              {GALLERY_PRESETS.map((p) => (
                <button
                  key={p.url}
                  type="button"
                  onClick={() => {
                    setMediaUrl(p.url);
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
          )}

          <input
            type="text"
            value={mediaUrl}
            onChange={(e) => {
              const val = e.target.value;
              setMediaUrl(val);
              setMediaError(null);
              if (isVideoMediaUrl(val)) setMediaMode('video');
            }}
            placeholder={
              mediaMode === 'video'
                ? 'Upload a video (MP4/WebM/MOV/MKV up to 1000MB) or paste video URL...'
                : 'Upload a photo, paste image URL, or pick a preset above...'
            }
            className="w-full min-h-[38px] rounded-lg bg-[var(--cx-surface)] border border-[var(--cx-border)] px-3 text-xs text-[var(--cx-text)] outline-none"
          />

          {mediaError && <p className="text-xs text-red-400">{mediaError}</p>}

          {uploadingMedia && (
            <div className="w-full py-4 px-4 rounded-lg border border-cyan-400/25 bg-[var(--cx-surface)] space-y-2">
              <div className="flex items-center justify-center gap-2 text-xs text-[#22D3EE]">
                <Loader2 className="w-4 h-4 animate-spin" />
                <span>
                  Uploading {mediaMode === 'video' ? 'video' : 'photo'}
                  {uploadProgress !== null ? ` (${uploadProgress}%)` : '...'}
                </span>
              </div>
              {uploadProgress !== null && (
                <div className="h-1.5 w-full rounded-full bg-white/10 overflow-hidden">
                  <div
                    className="h-full bg-gradient-to-r from-[#06B6D4] to-[#22D3EE] transition-[width] duration-150"
                    style={{ width: `${uploadProgress}%` }}
                  />
                </div>
              )}
            </div>
          )}

          {!uploadingMedia && mediaUrl && (
            previewIsVideo ? (
              <video
                src={mediaUrl}
                controls
                playsInline
                preload="metadata"
                className="w-full max-h-64 rounded-lg border border-[var(--cx-border)] bg-black object-contain"
              />
            ) : (
              <img
                src={mediaUrl}
                alt="Post attachment preview"
                referrerPolicy="no-referrer"
                className="w-full max-h-64 object-cover rounded-lg border border-[var(--cx-border)]"
              />
            )
          )}
        </div>
      )}

      {/* Poll Creator Area */}
      {pollOpen && (
        <div className="rounded-xl bg-[var(--cx-input-bg)] border border-[var(--cx-border)] p-3 space-y-2">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-[var(--cx-text-secondary)]">
              Poll Options
            </span>
            <button
              type="button"
              onClick={() => setPollOpen(false)}
              className="text-xs text-[var(--cx-text-secondary)] hover:text-[var(--cx-text)] cursor-pointer"
            >
              Remove Poll
            </button>
          </div>
          {pollOptions.map((opt, idx) => (
            <input
              key={idx}
              type="text"
              value={opt}
              onChange={(e) =>
                setPollOptions((prev) => prev.map((v, i) => (i === idx ? e.target.value : v)))
              }
              placeholder={`Option ${idx + 1}`}
              maxLength={60}
              className="w-full min-h-[38px] rounded-lg bg-[var(--cx-surface)] border border-[var(--cx-border)] px-3 text-xs text-[var(--cx-text)] outline-none"
            />
          ))}
          {pollOptions.length < 4 && (
            <button
              type="button"
              onClick={() => setPollOptions((prev) => [...prev, ''])}
              className="inline-flex items-center gap-1 text-xs font-medium text-[#22D3EE] hover:underline cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" />
              Add option
            </button>
          )}
        </div>
      )}

      {/* Feeling Selector */}
      {feelingOpen && (
        <div className="rounded-xl bg-[var(--cx-input-bg)] border border-[var(--cx-border)] p-3 flex flex-wrap gap-1.5">
          {FEELINGS.map((f) => (
            <button
              key={f}
              type="button"
              onClick={() => {
                setFeeling(feeling === f ? '' : f);
                setFeelingOpen(false);
              }}
              className={`px-2.5 py-1.5 rounded-lg text-xs font-medium border cursor-pointer transition-colors ${
                feeling === f
                  ? 'bg-[#06B6D4]/20 border-cyan-400/50 text-[#22D3EE]'
                  : 'bg-[var(--cx-surface)] border-[var(--cx-border)] text-[var(--cx-text)] hover:border-white/20'
              }`}
            >
              {f}
            </button>
          ))}
        </div>
      )}

      {/* Action Bar + Privacy + Cyan Post CTA */}
      <div className="pt-2.5 border-t border-[var(--cx-border)] flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-1 sm:gap-1.5">
          <button
            type="button"
            onClick={() => {
              setMediaError(null);
              setMediaMode(mediaMode === 'image' ? 'none' : 'image');
            }}
            className={`min-h-[38px] px-2.5 py-1.5 rounded-xl text-xs font-medium inline-flex items-center gap-1.5 transition-colors cursor-pointer ${
              mediaMode === 'image'
                ? 'bg-[#06B6D4]/15 text-[#22D3EE]'
                : 'text-[var(--cx-text-secondary)] hover:bg-[var(--cx-surface-hover)] hover:text-[var(--cx-text)]'
            }`}
          >
            <ImageIcon className="w-4 h-4 text-[#22D3EE]" />
            <span>Photo</span>
          </button>

          <button
            type="button"
            onClick={() => {
              setMediaError(null);
              setMediaMode(mediaMode === 'video' ? 'none' : 'video');
            }}
            className={`min-h-[38px] px-2.5 py-1.5 rounded-xl text-xs font-medium inline-flex items-center gap-1.5 transition-colors cursor-pointer ${
              mediaMode === 'video'
                ? 'bg-emerald-500/15 text-emerald-300'
                : 'text-[var(--cx-text-secondary)] hover:bg-[var(--cx-surface-hover)] hover:text-[var(--cx-text)]'
            }`}
          >
            <Video className="w-4 h-4 text-emerald-400" />
            <span>Video</span>
          </button>

          <button
            type="button"
            onClick={() => setPollOpen(!pollOpen)}
            className={`min-h-[38px] px-2.5 py-1.5 rounded-xl text-xs font-medium inline-flex items-center gap-1.5 transition-colors cursor-pointer ${
              pollOpen
                ? 'bg-[#8B5CF6]/15 text-[#A78BFA]'
                : 'text-[var(--cx-text-secondary)] hover:bg-[var(--cx-surface-hover)] hover:text-[var(--cx-text)]'
            }`}
          >
            <BarChart3 className="w-4 h-4 text-[#8B5CF6]" />
            <span>Poll</span>
          </button>

          <button
            type="button"
            onClick={() => setFeelingOpen(!feelingOpen)}
            className={`min-h-[38px] px-2.5 py-1.5 rounded-xl text-xs font-medium inline-flex items-center gap-1.5 transition-colors cursor-pointer ${
              feelingOpen
                ? 'bg-amber-400/15 text-amber-300'
                : 'text-[var(--cx-text-secondary)] hover:bg-[var(--cx-surface-hover)] hover:text-[var(--cx-text)]'
            }`}
          >
            <Smile className="w-4 h-4 text-amber-400" />
            <span className="hidden sm:inline">Feeling</span>
          </button>
        </div>

        <div className="flex items-center gap-2 ml-auto">
          <button
            type="button"
            onClick={() => setPrivacy(privacy === 'public' ? 'friends' : 'public')}
            className="min-h-[38px] px-3 py-1.5 rounded-xl bg-[var(--cx-input-bg)] border border-[var(--cx-border)] text-xs font-medium text-[var(--cx-text-secondary)] hover:text-[var(--cx-text)] inline-flex items-center gap-1.5 cursor-pointer"
          >
            {privacy === 'public' ? <Globe className="w-3.5 h-3.5" /> : <Users className="w-3.5 h-3.5" />}
            <span>{privacy === 'public' ? 'Public' : 'Friends'}</span>
          </button>

          <button
            type="submit"
            disabled={!canPublish}
            className="min-h-[38px] px-5 py-1.5 rounded-xl bg-gradient-to-r from-[#06B6D4] to-[#0891B2] hover:brightness-110 text-white text-xs sm:text-sm font-semibold transition-all active:scale-[0.98] cursor-pointer disabled:opacity-40"
          >
            {uploadingMedia ? 'Uploading...' : 'Post'}
          </button>
        </div>
      </div>
    </form>
  );
}
