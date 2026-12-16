import { useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import {
  Award,
  BadgeCheck,
  Bookmark,
  Check,
  Copy,
  EyeOff,
  Flame,
  Globe,
  Hash,
  Heart,
  ImageOff,
  MessageSquare,
  MoreHorizontal,
  Pin,
  Repeat2,
  Send,
  Share2,
  ShieldCheck,
  ThumbsUp,
  Trash2,
  Users,
  X,
} from 'lucide-react';
import { REACTIONS } from '../../constants/assets';
import type {
  CommunityPostTopic,
  CorexChatThread,
  CorexComment,
  CorexPost,
  CorexUser,
} from '../../data/corexSocialData';
import type { ReactionType } from '../../types';
import { isVideoMediaUrl } from '../../utils/mediaUpload';
import { CorexAvatar } from './CorexAvatar';

interface CorexPostCardProps {
  post: CorexPost;
  currentUser: CorexUser;
  users?: CorexUser[];
  chats?: Record<string, CorexChatThread>;
  isSaved: boolean;
  doubleTapEnabled?: boolean;
  density?: 'spacious' | 'compact';
  topic?: CommunityPostTopic;
  onReact: (postId: string, reaction: ReactionType | null) => void;
  onAddComment: (postId: string, text: string, parentId?: string) => void;
  onDeleteComment: (postId: string, commentId: string) => void;
  onVotePoll: (postId: string, optionId: string) => void;
  onToggleSave: (postId: string) => void;
  onDeleteOrHidePost: (postId: string) => void;
  onRepost: (post: CorexPost, quote: string) => void;
  onShareToMessenger?: (targetId: string, post: CorexPost, note?: string) => void;
  onViewProfile: (userId: string) => void;
  onOpenGroup?: (groupId: string) => void;
  onToggleComments?: (postId: string, expanded: boolean) => void;
  canModerateGroup?: boolean;
  onTogglePinPost?: (postId: string, nextPinned: boolean) => void;
  onApprovePendingPost?: (postId: string) => void;
  onDeclinePendingPost?: (postId: string) => void;
}

const PICKER_REACTIONS = REACTIONS.filter((r) => r.type !== 'care');

export function CorexPostCard({
  post,
  currentUser,
  users = [],
  chats = {},
  isSaved,
  doubleTapEnabled = true,
  density = 'spacious',
  topic,
  onReact,
  onAddComment,
  onDeleteComment,
  onVotePoll,
  onToggleSave,
  onDeleteOrHidePost,
  onRepost,
  onShareToMessenger,
  onViewProfile,
  onOpenGroup,
  onToggleComments,
  canModerateGroup = false,
  onTogglePinPost,
  onApprovePendingPost,
  onDeclinePendingPost,
}: CorexPostCardProps) {
  const [showPicker, setShowPicker] = useState(false);
  const [showComments, setShowComments] = useState(post.comments.length > 0);
  const [commentText, setCommentText] = useState('');
  const [replyTarget, setReplyTarget] = useState<CorexComment | null>(null);
  const [menuOpen, setMenuOpen] = useState(false);
  const [shareModalOpen, setShareModalOpen] = useState(false);
  const [quoteText, setQuoteText] = useState('');
  const [messengerSearch, setMessengerSearch] = useState('');
  const [copiedToast, setCopiedToast] = useState(false);
  const [lightboxOpen, setLightboxOpen] = useState(false);
  const [imgError, setImgError] = useState(false);
  const [heartBurstKey, setHeartBurstKey] = useState(0);

  useEffect(() => {
    setImgError(false);
  }, [post.mediaUrl]);

  const menuRef = useRef<HTMLDivElement>(null);
  const holdTimerRef = useRef<number | null>(null);
  const mediaTapTimerRef = useRef<number | null>(null);
  const lastMediaTapRef = useRef<number>(0);

  useEffect(() => {
    if (!menuOpen && !lightboxOpen && !shareModalOpen) return;
    function onOutside(e: MouseEvent) {
      if (menuOpen && menuRef.current && !menuRef.current.contains(e.target as Node)) {
        setMenuOpen(false);
      }
    }
    function onKey(e: KeyboardEvent) {
      if (e.key === 'Escape') {
        setMenuOpen(false);
        setLightboxOpen(false);
        setShareModalOpen(false);
      }
    }
    document.addEventListener('mousedown', onOutside);
    window.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('mousedown', onOutside);
      window.removeEventListener('keydown', onKey);
    };
  }, [menuOpen, lightboxOpen, shareModalOpen]);

  const totalReactions = Object.values(post.reactionCounts).reduce((a, b) => a + b, 0);
  const activeReactionMeta = post.myReaction
    ? PICKER_REACTIONS.find((r) => r.type === post.myReaction) || REACTIONS[0]
    : undefined;

  const topReactionEmojis = PICKER_REACTIONS.filter(
    (r) => (post.reactionCounts[r.type] || 0) > 0
  )
    .sort((a, b) => (post.reactionCounts[b.type] || 0) - (post.reactionCounts[a.type] || 0))
    .slice(0, 3);

  const topComments = post.comments.filter((c) => !c.parentId);
  const repliesByParent: Record<string, CorexComment[]> = {};
  post.comments
    .filter((c) => c.parentId)
    .forEach((c) => {
      if (!c.parentId) return;
      repliesByParent[c.parentId] = repliesByParent[c.parentId] || [];
      repliesByParent[c.parentId].push(c);
    });

  const totalPollVotes = post.poll
    ? post.poll.options.reduce((acc, o) => acc + o.votes, 0)
    : 0;

  function handleCommentSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!commentText.trim()) return;
    onAddComment(post.id, commentText.trim(), replyTarget?.id);
    setCommentText('');
    setReplyTarget(null);
    setShowComments(true);
  }

  function handleCopyLink() {
    navigator.clipboard?.writeText(`${window.location.origin}/#post-${post.id}`).catch(() => {});
    setCopiedToast(true);
    setMenuOpen(false);
    setTimeout(() => setCopiedToast(false), 2000);
  }

  function triggerDoubleTapLike() {
    if (!doubleTapEnabled) return;
    if (!post.myReaction) {
      onReact(post.id, 'like');
    }
    setHeartBurstKey((k) => k + 1);
  }

  function handleMediaTap() {
    if (!doubleTapEnabled) {
      setLightboxOpen(true);
      return;
    }
    const now = Date.now();
    if (now - lastMediaTapRef.current < 270) {
      if (mediaTapTimerRef.current) window.clearTimeout(mediaTapTimerRef.current);
      lastMediaTapRef.current = 0;
      triggerDoubleTapLike();
    } else {
      lastMediaTapRef.current = now;
      mediaTapTimerRef.current = window.setTimeout(() => {
        setLightboxOpen(true);
      }, 240);
    }
  }

  const isAuthor = post.authorId === currentUser.id;
  const compact = density === 'compact';
  const isVideoPost = isVideoMediaUrl(post.mediaUrl, post.mediaType);
  const isSharedVideo = isVideoMediaUrl(post.sharedFrom?.mediaUrl);

  return (
    <>
      <article className="rounded-2xl bg-[var(--cx-surface)] border border-[var(--cx-border)] transition-colors">
        {/* Card Header */}
        <div className={`${compact ? 'p-3 pb-2' : 'p-4 pb-2.5'} flex items-start justify-between gap-3`}>
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => onViewProfile(post.authorId)}
              className="cursor-pointer shrink-0"
            >
              <CorexAvatar
                name={post.authorName}
                gradient={post.authorGradient}
                src={post.authorAvatarUrl}
                size="md"
              />
            </button>

            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-1.5 text-sm text-[var(--cx-text)] leading-snug">
                <button
                  type="button"
                  onClick={() => onViewProfile(post.authorId)}
                  className="font-semibold hover:text-[#22D3EE] transition-colors cursor-pointer inline-flex items-center gap-1"
                >
                  <span>{post.authorName}</span>
                  {post.authorVerified && <BadgeCheck className="w-3.5 h-3.5 text-[#22D3EE]" />}
                </button>
                {post.authorBadge && (
                  <span className="inline-flex items-center gap-0.5 text-[11px] font-medium text-[#22D3EE]">
                    <Award className="w-3 h-3" />
                    {post.authorBadge}
                  </span>
                )}
                {typeof post.authorStreakDays === 'number' && post.authorStreakDays > 0 && (
                  <span className="inline-flex items-center gap-0.5 text-[11px] font-medium text-amber-400 tabular-nums">
                    <Flame className="w-3 h-3" />
                    {post.authorStreakDays}d
                  </span>
                )}
                {post.feeling && (
                  <span className="text-[var(--cx-text-secondary)]">is feeling {post.feeling}</span>
                )}
                {post.groupName && (
                  <>
                    <span className="text-[var(--cx-text-secondary)]" aria-hidden="true">
                      ·
                    </span>
                    <button
                      type="button"
                      onClick={() => post.groupId && onOpenGroup?.(post.groupId)}
                      className="font-medium text-[#22D3EE] hover:underline cursor-pointer"
                    >
                      {post.groupName}
                    </button>
                  </>
                )}
              </div>

              <div className="flex flex-wrap items-center gap-1.5 text-xs text-[var(--cx-text-secondary)] mt-0.5">
                <span>{post.createdAtLabel}</span>
                <span aria-hidden="true">·</span>
                <span className="inline-flex items-center gap-1">
                  {post.privacy === 'public' ? (
                    <>
                      <Globe className="w-3 h-3" /> Public
                    </>
                  ) : (
                    <>
                      <Users className="w-3 h-3" /> Friends
                    </>
                  )}
                </span>
                {(topic || post.topic) && (
                  <>
                    <span aria-hidden="true">·</span>
                    <span className="inline-flex items-center gap-0.5 text-[#22D3EE] font-medium">
                      <Hash className="w-3 h-3" />
                      {topic || post.topic}
                    </span>
                  </>
                )}
                {post.isPinned && (
                  <>
                    <span aria-hidden="true">·</span>
                    <span className="inline-flex items-center gap-1 text-[#22D3EE] font-medium">
                      <Pin className="w-3 h-3" /> Pinned
                    </span>
                  </>
                )}
                {post.moderationStatus === 'pending' && (
                  <>
                    <span aria-hidden="true">·</span>
                    <span className="inline-flex items-center gap-1 text-amber-400 font-medium">
                      <ShieldCheck className="w-3 h-3" /> Pending approval
                    </span>
                  </>
                )}
              </div>
            </div>
          </div>

          {/* Post Menu */}
          <div ref={menuRef} className="relative">
            <button
              type="button"
              aria-label="Post options"
              onClick={() => setMenuOpen(!menuOpen)}
              className="min-h-[38px] min-w-[38px] rounded-xl hover:bg-[var(--cx-surface-hover)] text-[var(--cx-text-secondary)] hover:text-[var(--cx-text)] flex items-center justify-center transition-colors cursor-pointer"
            >
              <MoreHorizontal className="w-4 h-4" />
            </button>

            {menuOpen && (
              <div className="absolute right-0 top-10 w-48 rounded-xl bg-[var(--cx-surface)] border border-[var(--cx-border)] shadow-2xl p-1.5 z-30">
                <button
                  type="button"
                  onClick={() => {
                    onToggleSave(post.id);
                    setMenuOpen(false);
                  }}
                  className="w-full flex items-center gap-2.5 px-3 py-2 rounded-lg hover:bg-[var(--cx-surface-hover)] text-xs font-medium text-[var(--cx-text)] text-left cursor-pointer"
                >
                  <Bookmark
                    className={`w-3.5 h-3.5 ${
                      isSaved ? 'fill-[#22D3EE] text-[#22D3EE]' : ''
                    }`}
                  />
                  <span>{isSaved ? 'Unsave post' : 'Save post'}</span>
                </button>

                <button
                  type="button"
                  onClick={handleCopyLink}
                  className="w-full flex items-center gap-2.5 px-3 py-2 rounded-lg hover:bg-[var(--cx-surface-hover)] text-xs font-medium text-[var(--cx-text)] text-left cursor-pointer"
                >
                  <Copy className="w-3.5 h-3.5" />
                  <span>Copy link</span>
                </button>

                {canModerateGroup && post.groupId && onTogglePinPost && post.moderationStatus !== 'pending' && (
                  <button
                    type="button"
                    onClick={() => {
                      onTogglePinPost(post.id, !post.isPinned);
                      setMenuOpen(false);
                    }}
                    className="w-full flex items-center gap-2.5 px-3 py-2 rounded-lg hover:bg-[var(--cx-surface-hover)] text-xs font-medium text-[#22D3EE] text-left cursor-pointer"
                  >
                    <Pin className="w-3.5 h-3.5" />
                    <span>{post.isPinned ? 'Unpin post' : 'Pin announcement'}</span>
                  </button>
                )}

                <button
                  type="button"
                  onClick={() => {
                    onDeleteOrHidePost(post.id);
                    setMenuOpen(false);
                  }}
                  className="w-full flex items-center gap-2.5 px-3 py-2 rounded-lg hover:bg-red-500/10 text-xs font-medium text-red-400 text-left cursor-pointer"
                >
                  {isAuthor || canModerateGroup ? (
                    <Trash2 className="w-3.5 h-3.5" />
                  ) : (
                    <EyeOff className="w-3.5 h-3.5" />
                  )}
                  <span>
                    {isAuthor
                      ? 'Delete post'
                      : canModerateGroup
                      ? 'Remove from community'
                      : 'Hide post'}
                  </span>
                </button>
              </div>
            )}
          </div>
        </div>

        {/* Post Text */}
        {post.content && (
          <div
            onDoubleClick={triggerDoubleTapLike}
            className={`${compact ? 'px-3 pb-2.5 text-sm' : 'px-4 pb-3 text-sm sm:text-[15px]'} text-[var(--cx-text)] whitespace-pre-wrap break-words leading-relaxed relative`}
          >
            {post.content}
            {!post.mediaUrl && (
              <AnimatePresence>
                {heartBurstKey > 0 && (
                  <motion.div
                    key={heartBurstKey}
                    initial={{ opacity: 0.95, scale: 0.45 }}
                    animate={{ opacity: 0, scale: 1.35 }}
                    exit={{ opacity: 0 }}
                    transition={{ duration: 0.5, ease: [0.16, 1, 0.3, 1] }}
                    className="pointer-events-none absolute inset-0 flex items-center justify-center"
                  >
                    <Heart className="w-12 h-12 text-[#22D3EE] fill-[#22D3EE] drop-shadow-[0_0_18px_rgba(34,211,238,0.7)]" />
                  </motion.div>
                )}
              </AnimatePresence>
            )}
          </div>
        )}

        {/* Quoted Repost Preview */}
        {post.sharedFrom && (
          <div className="mx-4 mb-3 rounded-xl bg-[var(--cx-input-bg)] border border-[var(--cx-border)] p-3 space-y-2">
            <div className="text-xs font-semibold text-[var(--cx-text)]">
              Reposted from {post.sharedFrom.authorName}
            </div>
            {post.sharedFrom.content && (
              <p className="text-xs text-[var(--cx-text-secondary)] leading-relaxed">
                {post.sharedFrom.content}
              </p>
            )}
            {post.sharedFrom.mediaUrl && (
              isSharedVideo ? (
                <video
                  src={post.sharedFrom.mediaUrl}
                  controls
                  playsInline
                  preload="metadata"
                  className="w-full max-h-64 rounded-lg bg-black object-contain"
                />
              ) : (
                <img
                  src={post.sharedFrom.mediaUrl}
                  alt="Reposted media"
                  referrerPolicy="no-referrer"
                  className="w-full max-h-60 object-cover rounded-lg"
                />
              )
            )}
          </div>
        )}

        {/* Interactive Poll with Smooth Animated Cyan Percentage Bars */}
        {post.poll && (
          <div className="mx-4 mb-3 rounded-xl bg-[var(--cx-input-bg)] border border-[var(--cx-border)] p-3.5 space-y-2">
            <div className="text-xs font-semibold text-[var(--cx-text-secondary)] mb-1">
              {post.poll.question}
            </div>
            {post.poll.options.map((opt) => {
              const pct = totalPollVotes > 0 ? Math.round((opt.votes / totalPollVotes) * 100) : 0;
              const voted = post.poll?.votedOptionId === opt.id;
              return (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => onVotePoll(post.id, opt.id)}
                  className={`relative w-full min-h-[42px] rounded-xl border px-3.5 py-2 text-left overflow-hidden flex items-center justify-between gap-3 transition-colors cursor-pointer ${
                    voted
                      ? 'border-[#22D3EE]/75 text-white shadow-[0_0_16px_rgba(34,211,238,0.12)]'
                      : 'border-[var(--cx-border)] hover:border-cyan-400/40 text-[var(--cx-text)]'
                  }`}
                >
                  <span
                    className={`absolute inset-y-0 left-0 transition-[width] duration-500 ease-out ${
                      voted
                        ? 'bg-gradient-to-r from-[#06B6D4]/35 to-[#22D3EE]/20'
                        : 'bg-[#22D3EE]/[0.07]'
                    }`}
                    style={{ width: `${pct}%` }}
                  />
                  <span className="relative z-10 text-xs sm:text-sm font-medium flex items-center gap-1.5">
                    {voted && <Check className="w-3.5 h-3.5 text-[#22D3EE]" />}
                    {opt.label}
                  </span>
                  <span className="relative z-10 font-mono-num text-xs font-semibold text-[#22D3EE]">
                    {pct}%
                  </span>
                </button>
              );
            })}
            <div className="flex items-center justify-between text-[11px] text-[var(--cx-text-secondary)] pt-0.5 tabular-nums">
              <span>{totalPollVotes.toLocaleString()} votes</span>
              <span>{post.poll.votedOptionId ? 'Tap any option to switch vote' : 'Tap to vote'}</span>
            </div>
          </div>
        )}

        {/* Post Media with Double-Tap to Like (Photo or Video) */}
        {post.mediaUrl && (
          <div className="relative bg-[#05060A] max-h-[520px] overflow-hidden flex items-center justify-center border-y border-[var(--cx-border)]">
            {imgError ? (
              <div className="w-full py-14 flex flex-col items-center justify-center gap-2 text-[var(--cx-text-secondary)]">
                <ImageOff className="w-7 h-7 opacity-60" />
                <span className="text-xs">
                  {isVideoPost ? 'Video unavailable' : 'Image unavailable'}
                </span>
              </div>
            ) : isVideoPost ? (
              <video
                src={post.mediaUrl}
                controls
                playsInline
                preload="metadata"
                onError={() => setImgError(true)}
                className="w-full max-h-[520px] bg-black object-contain"
              />
            ) : (
              <button
                type="button"
                onClick={handleMediaTap}
                aria-label="Open photo"
                className="w-full max-h-[500px] overflow-hidden cursor-zoom-in block relative"
              >
                <img
                  src={post.mediaUrl}
                  alt={post.content || 'Post media'}
                  referrerPolicy="no-referrer"
                  onError={() => setImgError(true)}
                  className="w-full max-h-[500px] object-cover hover:scale-[1.01] transition-transform duration-300"
                />
              </button>
            )}

            <AnimatePresence>
              {heartBurstKey > 0 && (
                <motion.div
                  key={heartBurstKey}
                  initial={{ opacity: 0.95, scale: 0.45 }}
                  animate={{ opacity: 0, scale: 1.45 }}
                  exit={{ opacity: 0 }}
                  transition={{ duration: 0.55, ease: [0.16, 1, 0.3, 1] }}
                  className="pointer-events-none absolute inset-0 flex items-center justify-center"
                >
                  <Heart className="w-20 h-20 text-[#22D3EE] fill-[#22D3EE] drop-shadow-[0_0_24px_rgba(34,211,238,0.85)]" />
                </motion.div>
              )}
            </AnimatePresence>
          </div>
        )}

        {/* Counters Strip */}
        {(totalReactions > 0 ||
          Math.max(post.comments.length, post.commentsCountTotal ?? 0) > 0 ||
          post.sharesCount > 0 ||
          copiedToast) && (
          <div className="px-4 py-2.5 flex items-center justify-between text-xs text-[var(--cx-text-secondary)]">
            <div className="flex items-center gap-1.5">
              {totalReactions > 0 && (
                <>
                  <span className="flex -space-x-1">
                    {(topReactionEmojis.length > 0 ? topReactionEmojis : [PICKER_REACTIONS[0]]).map(
                      (r) => (
                        <span
                          key={r.type}
                          className="w-5 h-5 rounded-full bg-[var(--cx-input-bg)] border border-[var(--cx-border)] flex items-center justify-center text-[11px]"
                        >
                          {r.emoji}
                        </span>
                      )
                    )}
                  </span>
                  <span className="tabular-nums">{totalReactions}</span>
                </>
              )}
            </div>

            <div className="flex items-center gap-3 tabular-nums">
              {copiedToast && <span className="text-[#22D3EE] font-medium">Link copied</span>}
              {Math.max(post.comments.length, post.commentsCountTotal ?? 0) > 0 && (
                <button
                  type="button"
                  onClick={() => {
                    const next = !showComments;
                    setShowComments(next);
                    onToggleComments?.(post.id, next);
                  }}
                  className="hover:text-[var(--cx-text)] cursor-pointer"
                >
                  {Math.max(post.comments.length, post.commentsCountTotal ?? 0)}{' '}
                  {Math.max(post.comments.length, post.commentsCountTotal ?? 0) === 1
                    ? 'comment'
                    : 'comments'}
                </button>
              )}
              {post.sharesCount > 0 && (
                <span>
                  {post.sharesCount} {post.sharesCount === 1 ? 'share' : 'shares'}
                </span>
              )}
            </div>
          </div>
        )}

        {/* Action Buttons Row */}
        <div className="mx-4 border-t border-[var(--cx-border)] py-1 grid grid-cols-3 gap-1 relative">
          <div
            className="relative"
            onMouseEnter={() => setShowPicker(true)}
            onMouseLeave={() => setShowPicker(false)}
          >
            {showPicker && (
              <motion.div
                initial={{ opacity: 0, y: 6, scale: 0.94 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                transition={{ duration: 0.16, ease: [0.16, 1, 0.3, 1] }}
                className="absolute bottom-full left-0 pb-2 z-30"
              >
                <div className="rounded-full bg-[var(--cx-surface)]/95 backdrop-blur-md border border-[var(--cx-border)] shadow-2xl px-2 py-1.5 flex items-center gap-1.5">
                  {PICKER_REACTIONS.map((r) => (
                    <button
                      key={r.type}
                      type="button"
                      title={r.label}
                      onClick={() => {
                        setShowPicker(false);
                        onReact(post.id, post.myReaction === r.type ? null : r.type);
                      }}
                      className="text-xl sm:text-2xl hover:scale-125 transition-transform duration-150 cursor-pointer px-0.5"
                    >
                      {r.emoji}
                    </button>
                  ))}
                </div>
              </motion.div>
            )}

            <button
              type="button"
              onTouchStart={() => {
                holdTimerRef.current = window.setTimeout(() => setShowPicker(true), 350);
              }}
              onTouchEnd={() => {
                if (holdTimerRef.current) clearTimeout(holdTimerRef.current);
              }}
              onClick={() => onReact(post.id, post.myReaction ? null : 'like')}
              className={`w-full min-h-[40px] rounded-xl flex items-center justify-center gap-2 text-xs sm:text-sm font-medium transition-colors cursor-pointer ${
                post.myReaction
                  ? 'text-[#22D3EE] bg-[#06B6D4]/10'
                  : 'text-[var(--cx-text-secondary)] hover:bg-[var(--cx-surface-hover)] hover:text-[var(--cx-text)]'
              }`}
            >
              {activeReactionMeta ? (
                <>
                  <span>{activeReactionMeta.emoji}</span>
                  <span>{activeReactionMeta.label}</span>
                </>
              ) : (
                <>
                  <ThumbsUp className="w-4 h-4" />
                  <span>Like</span>
                </>
              )}
            </button>
          </div>

          <button
            type="button"
            onClick={() => {
              const next = !showComments;
              setShowComments(next);
              onToggleComments?.(post.id, next);
            }}
            className="min-h-[40px] rounded-xl flex items-center justify-center gap-2 text-xs sm:text-sm font-medium text-[var(--cx-text-secondary)] hover:bg-[var(--cx-surface-hover)] hover:text-[var(--cx-text)] transition-colors cursor-pointer"
          >
            <MessageSquare className="w-4 h-4" />
            <span>Comment</span>
          </button>

          <button
            type="button"
            onClick={() => setShareModalOpen(true)}
            className="min-h-[40px] rounded-xl flex items-center justify-center gap-2 text-xs sm:text-sm font-medium text-[var(--cx-text-secondary)] hover:bg-[var(--cx-surface-hover)] hover:text-[var(--cx-text)] transition-colors cursor-pointer"
          >
            <Share2 className="w-4 h-4" />
            <span>Share</span>
          </button>
        </div>

        {/* Community Moderator Pending Post Bar */}
        {post.moderationStatus === 'pending' && canModerateGroup && (
          <div className="mx-4 mb-3 p-3 rounded-xl bg-amber-500/10 border border-amber-400/25 flex flex-wrap items-center justify-between gap-2">
            <span className="text-xs text-amber-200 font-medium">
              Awaiting moderator approval before appearing to all members
            </span>
            <div className="flex items-center gap-2">
              {onDeclinePendingPost && (
                <button
                  type="button"
                  onClick={() => onDeclinePendingPost(post.id)}
                  className="min-h-[34px] px-3 rounded-lg bg-[var(--cx-input-bg)] border border-[var(--cx-border)] text-xs font-semibold text-red-400 hover:bg-red-500/10 cursor-pointer"
                >
                  Decline
                </button>
              )}
              {onApprovePendingPost && (
                <button
                  type="button"
                  onClick={() => onApprovePendingPost(post.id)}
                  className="min-h-[34px] px-3.5 rounded-lg bg-[#06B6D4] hover:bg-[#22D3EE] text-[#090A0F] text-xs font-semibold cursor-pointer"
                >
                  Approve Post
                </button>
              )}
            </div>
          </div>
        )}

        {/* Nested Comments Section */}
        {showComments && (
          <div className="px-4 pb-4 pt-2 border-t border-[var(--cx-border)] space-y-3">
            {topComments.map((c) => (
              <div key={c.id} className="space-y-2">
                <div className="flex items-start gap-2.5">
                  <button
                    type="button"
                    onClick={() => onViewProfile(c.authorId)}
                    className="cursor-pointer shrink-0 mt-0.5"
                  >
                    <CorexAvatar
                      name={c.authorName}
                      gradient={c.authorGradient}
                      src={c.authorAvatarUrl}
                      size="xs"
                    />
                  </button>
                  <div className="flex-1 min-w-0">
                    <div className="inline-block rounded-2xl bg-[var(--cx-input-bg)] border border-[var(--cx-border)] px-3.5 py-2 max-w-full">
                      <div className="flex items-center gap-1 text-xs font-semibold text-[var(--cx-text)]">
                        <span>{c.authorName}</span>
                        {c.authorVerified && <BadgeCheck className="w-3 h-3 text-[#22D3EE]" />}
                      </div>
                      <p className="text-xs sm:text-sm text-[var(--cx-text)] mt-0.5 break-words">
                        {c.text}
                      </p>
                    </div>
                    <div className="flex items-center gap-3 px-2 mt-1 text-[11px] text-[var(--cx-text-secondary)]">
                      <span>{c.createdAtLabel}</span>
                      <button
                        type="button"
                        onClick={() => setReplyTarget(c)}
                        className="font-semibold hover:text-[#22D3EE] cursor-pointer"
                      >
                        Reply
                      </button>
                      {(c.authorId === currentUser.id || isAuthor) && (
                        <button
                          type="button"
                          onClick={() => onDeleteComment(post.id, c.id)}
                          className="hover:text-red-400 cursor-pointer"
                        >
                          Delete
                        </button>
                      )}
                    </div>
                  </div>
                </div>

                {/* Nested Child Replies */}
                {(repliesByParent[c.id] || []).map((reply) => (
                  <div key={reply.id} className="flex items-start gap-2 pl-9">
                    <CorexAvatar
                      name={reply.authorName}
                      gradient={reply.authorGradient}
                      src={reply.authorAvatarUrl}
                      size="xs"
                    />
                    <div className="flex-1 min-w-0">
                      <div className="inline-block rounded-2xl bg-[var(--cx-input-bg)] border border-[var(--cx-border)] px-3 py-1.5 max-w-full">
                        <div className="flex items-center gap-1 text-xs font-semibold text-[var(--cx-text)]">
                          <span>{reply.authorName}</span>
                          {reply.authorVerified && (
                            <BadgeCheck className="w-3 h-3 text-[#22D3EE]" />
                          )}
                        </div>
                        <p className="text-xs text-[var(--cx-text)] mt-0.5 break-words">
                          {reply.text}
                        </p>
                      </div>
                      <div className="flex items-center gap-3 px-2 mt-1 text-[11px] text-[var(--cx-text-secondary)]">
                        <span>{reply.createdAtLabel}</span>
                        {(reply.authorId === currentUser.id || isAuthor) && (
                          <button
                            type="button"
                            onClick={() => onDeleteComment(post.id, reply.id)}
                            className="hover:text-red-400 cursor-pointer"
                          >
                            Delete
                          </button>
                        )}
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            ))}

            {replyTarget && (
              <div className="flex items-center justify-between text-xs text-[#22D3EE] px-1">
                <span>Replying to {replyTarget.authorName}</span>
                <button
                  type="button"
                  onClick={() => setReplyTarget(null)}
                  className="text-[var(--cx-text-secondary)] hover:text-[var(--cx-text)] cursor-pointer"
                >
                  Cancel
                </button>
              </div>
            )}

            <form onSubmit={handleCommentSubmit} className="flex items-center gap-2 pt-1">
              <CorexAvatar
                name={currentUser.name}
                gradient={currentUser.avatarGradient}
                src={currentUser.avatarUrl}
                size="xs"
              />
              <input
                type="text"
                value={commentText}
                onChange={(e) => setCommentText(e.target.value)}
                placeholder={
                  replyTarget
                    ? `Write a reply to ${replyTarget.authorName.split(' ')[0]}...`
                    : 'Write a comment...'
                }
                className="flex-1 min-h-[38px] rounded-full bg-[var(--cx-input-bg)] border border-[var(--cx-border)] px-3.5 text-xs sm:text-sm text-[var(--cx-text)] placeholder-[var(--cx-text-secondary)] outline-none focus:border-cyan-400/50"
              />
              <button
                type="submit"
                disabled={!commentText.trim()}
                aria-label="Send comment"
                className="min-h-[38px] min-w-[38px] rounded-full bg-[#06B6D4] hover:bg-[#22D3EE] text-[#090A0F] flex items-center justify-center cursor-pointer disabled:opacity-40"
              >
                <Send className="w-3.5 h-3.5" />
              </button>
            </form>
          </div>
        )}
      </article>

      {/* Share / Repost & Send in Messenger Modal */}
      {shareModalOpen && (() => {
        const seenPeerIds = new Set<string>();
        const targets: {
          id: string;
          label: string;
          sublabel: string;
          avatarUrl?: string;
          gradient: string;
        }[] = [];

        Object.values(chats)
          .filter((t) => !t.archived)
          .forEach((thread) => {
            const peer =
              thread.kind !== 'group'
                ? users.find((u) => u.id === thread.userId)
                : undefined;
            if (peer) seenPeerIds.add(peer.id);
            targets.push({
              id: thread.id,
              label: thread.nickname || thread.groupName || peer?.name || 'Conversation',
              sublabel:
                thread.kind === 'group'
                  ? 'Group chat'
                  : `${peer?.handle || 'Direct'} · ID: ${peer?.id || thread.userId}`,
              avatarUrl: thread.groupAvatarUrl || peer?.avatarUrl,
              gradient: peer?.avatarGradient || 'from-[#06B6D4] to-[#7C3AED]',
            });
          });

        users
          .filter((u) => u.id !== currentUser.id && !seenPeerIds.has(u.id))
          .forEach((u) => {
            targets.push({
              id: u.id,
              label: u.name,
              sublabel: `${u.handle} · ID: ${u.id}`,
              avatarUrl: u.avatarUrl,
              gradient: u.avatarGradient,
            });
          });

        const q = messengerSearch.trim().toLowerCase();
        const rawSearch = messengerSearch.trim();
        const filteredTargets = q
          ? targets.filter(
              (t) =>
                t.label.toLowerCase().includes(q) ||
                t.sublabel.toLowerCase().includes(q) ||
                t.id.toLowerCase().includes(q)
            )
          : targets;
        const canSendCustomId =
          rawSearch.length >= 3 &&
          /^[a-zA-Z0-9_-]{3,128}$/.test(rawSearch) &&
          !targets.some((t) => t.id === rawSearch);

        return (
          <div
            onClick={(e) => {
              if (e.target === e.currentTarget) setShareModalOpen(false);
            }}
            className="fixed inset-0 z-50 bg-black/70 backdrop-blur-sm flex items-center justify-center p-4"
          >
            <div className="w-full max-w-md rounded-2xl bg-[var(--cx-surface)] border border-[var(--cx-border)] shadow-2xl overflow-hidden flex flex-col max-h-[88vh]">
              <div className="flex items-center justify-between px-4 py-3.5 border-b border-[var(--cx-border)] shrink-0">
                <h3 className="font-display font-bold text-base text-[var(--cx-text)]">
                  Share &amp; Send to Messenger
                </h3>
                <button
                  type="button"
                  aria-label="Close"
                  onClick={() => setShareModalOpen(false)}
                  className="min-h-[36px] min-w-[36px] rounded-xl bg-[var(--cx-input-bg)] border border-[var(--cx-border)] flex items-center justify-center text-[var(--cx-text)] cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              <div className="p-4 space-y-3 overflow-y-auto cx-scroll">
                <textarea
                  rows={2}
                  value={quoteText}
                  onChange={(e) => setQuoteText(e.target.value)}
                  placeholder="Add a message or thoughts (optional)..."
                  className="w-full rounded-xl bg-[var(--cx-input-bg)] border border-[var(--cx-border)] p-3 text-sm text-[var(--cx-text)] placeholder-[var(--cx-text-secondary)] outline-none resize-none"
                />
                <div className="rounded-xl bg-[var(--cx-input-bg)] border border-[var(--cx-border)] p-3 text-xs text-[var(--cx-text-secondary)]">
                  <div className="font-semibold text-[var(--cx-text)] mb-1 flex items-center justify-between gap-2">
                    <span>{post.authorName}</span>
                    {isVideoPost && (
                      <span className="text-[10px] font-semibold text-[#22D3EE]">
                        🎬 Video Post
                      </span>
                    )}
                  </div>
                  <div className="line-clamp-2">{post.content}</div>
                </div>

                {onShareToMessenger && (
                  <div className="space-y-2 pt-1">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs font-semibold text-[var(--cx-text)] inline-flex items-center gap-1.5">
                        <Send className="w-3.5 h-3.5 text-[#22D3EE]" />
                        <span>Send in Messenger</span>
                      </span>
                      <input
                        type="text"
                        value={messengerSearch}
                        onChange={(e) => setMessengerSearch(e.target.value)}
                        placeholder="Name, @handle, or ID..."
                        className="w-44 min-h-[30px] rounded-lg bg-[var(--cx-input-bg)] border border-[var(--cx-border)] px-2.5 text-[11px] text-[var(--cx-text)] outline-none focus:border-cyan-400/50"
                      />
                    </div>

                    <div className="max-h-40 overflow-y-auto cx-scroll space-y-1 pr-0.5">
                      {filteredTargets.map((target) => (
                        <div
                          key={target.id}
                          className="p-2 rounded-xl bg-[var(--cx-input-bg)]/60 border border-[var(--cx-border)] flex items-center justify-between gap-2.5"
                        >
                          <div className="flex items-center gap-2 min-w-0">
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
                              <div className="text-[10px] text-[var(--cx-text-secondary)] truncate">
                                {target.sublabel}
                              </div>
                            </div>
                          </div>
                          <button
                            type="button"
                            onClick={() => {
                              onShareToMessenger(target.id, post, quoteText.trim());
                              setQuoteText('');
                              setMessengerSearch('');
                              setShareModalOpen(false);
                              setCopiedToast(true);
                              setTimeout(() => setCopiedToast(false), 2000);
                            }}
                            className="min-h-[30px] px-3 rounded-lg bg-[#06B6D4]/20 hover:bg-[#06B6D4]/30 border border-cyan-400/40 text-xs font-semibold text-[#22D3EE] shrink-0 cursor-pointer"
                          >
                            Send
                          </button>
                        </div>
                      ))}

                      {canSendCustomId && (
                        <div className="p-2 rounded-xl bg-[#06B6D4]/12 border border-cyan-400/35 flex items-center justify-between gap-2.5">
                          <span className="text-xs font-semibold text-[#22D3EE] truncate">
                            Send to ID: {rawSearch}
                          </span>
                          <button
                            type="button"
                            onClick={() => {
                              onShareToMessenger(rawSearch, post, quoteText.trim());
                              setQuoteText('');
                              setMessengerSearch('');
                              setShareModalOpen(false);
                              setCopiedToast(true);
                              setTimeout(() => setCopiedToast(false), 2000);
                            }}
                            className="min-h-[30px] px-3 rounded-lg bg-[#06B6D4] hover:bg-[#22D3EE] text-[#090A0F] text-xs font-semibold shrink-0 cursor-pointer"
                          >
                            Send
                          </button>
                        </div>
                      )}
                    </div>
                  </div>
                )}

                <div className="flex items-center gap-2 pt-1">
                  <button
                    type="button"
                    onClick={() => {
                      handleCopyLink();
                      setShareModalOpen(false);
                    }}
                    className="flex-1 min-h-[42px] rounded-xl border border-[var(--cx-border)] bg-[var(--cx-input-bg)] hover:border-white/25 text-xs font-semibold text-[var(--cx-text)] inline-flex items-center justify-center gap-1.5 cursor-pointer"
                  >
                    <Copy className="w-3.5 h-3.5" />
                    Copy Link
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      onRepost(post, quoteText.trim());
                      setQuoteText('');
                      setShareModalOpen(false);
                    }}
                    className="flex-1 min-h-[42px] rounded-xl bg-gradient-to-r from-[#06B6D4] to-[#0891B2] hover:brightness-110 text-xs font-semibold text-white inline-flex items-center justify-center gap-1.5 cursor-pointer"
                  >
                    <Repeat2 className="w-4 h-4" />
                    Repost to Feed
                  </button>
                </div>
              </div>
            </div>
          </div>
        );
      })()}

      {/* Full-Screen Dark Studio Photo Lightbox */}
      {lightboxOpen && post.mediaUrl && (
        <div
          onClick={(e) => {
            if (e.target === e.currentTarget) setLightboxOpen(false);
          }}
          className="fixed inset-0 z-50 bg-black/92 backdrop-blur-md flex flex-col justify-between p-4 sm:p-6"
        >
          <div className="flex items-center justify-between text-white">
            <div className="flex items-center gap-3 min-w-0">
              <CorexAvatar
                name={post.authorName}
                gradient={post.authorGradient}
                src={post.authorAvatarUrl}
                size="sm"
              />
              <div className="min-w-0">
                <div className="text-sm font-semibold truncate">{post.authorName}</div>
                <div className="text-xs text-white/65">{post.createdAtLabel}</div>
              </div>
            </div>
            <button
              type="button"
              aria-label="Close photo"
              onClick={() => setLightboxOpen(false)}
              className="w-10 h-10 rounded-full bg-white/15 hover:bg-white/25 text-white flex items-center justify-center cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          <div className="flex-1 flex items-center justify-center min-h-0 py-4">
            {isVideoPost ? (
              <video
                src={post.mediaUrl}
                controls
                autoPlay
                playsInline
                className="max-w-full max-h-full rounded-xl shadow-2xl bg-black"
              />
            ) : (
              <img
                src={post.mediaUrl}
                alt={post.content || 'Photo preview'}
                referrerPolicy="no-referrer"
                className="max-w-full max-h-full object-contain rounded-xl shadow-2xl"
              />
            )}
          </div>

          {post.content && (
            <div className="max-w-2xl mx-auto text-center text-sm text-white/90 line-clamp-2">
              {post.content}
            </div>
          )}
        </div>
      )}
    </>
  );
}
