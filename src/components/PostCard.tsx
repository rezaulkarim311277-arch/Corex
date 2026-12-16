import { useEffect, useRef, useState } from 'react';
import { motion } from 'motion/react';
import {
  Bookmark,
  Globe,
  ImageOff,
  Lock,
  MessageSquare,
  MoreHorizontal,
  Pencil,
  Send,
  Share2,
  ThumbsUp,
  Trash2,
  Users,
  X,
} from 'lucide-react';
import { collection, doc, limit, onSnapshot, query, where } from 'firebase/firestore';
import { REACTIONS } from '../constants/assets';
import { db, handleFirestoreError, OperationType } from '../firebase';
import {
  addPostComment,
  deletePost,
  deletePostComment,
  formatRelativeTime,
  sharePostToFeed,
  togglePostReaction,
  toggleSavePost,
  updatePost,
} from '../services/fbService';
import {
  MAX_LENGTHS,
  type CommentItem,
  type Post,
  type PostReaction,
  type PostVisibility,
  type ReactionType,
  type UserProfile,
} from '../types';
import { Avatar } from './Avatar';

interface PostCardProps {
  post: Post;
  currentUser: UserProfile;
  isSaved: boolean;
  onViewProfile: (uid: string) => void;
  onOpenGroup?: (groupId: string) => void;
}

export function PostCard({
  post,
  currentUser,
  isSaved,
  onViewProfile,
  onOpenGroup,
}: PostCardProps) {
  const [myReaction, setMyReaction] = useState<ReactionType | null>(null);
  const [showPicker, setShowPicker] = useState(false);
  const [showComments, setShowComments] = useState(false);
  const [comments, setComments] = useState<CommentItem[]>([]);
  const [commentText, setCommentText] = useState('');
  const [replyTo, setReplyTo] = useState<CommentItem | null>(null);
  const [showMenu, setShowMenu] = useState(false);
  const [editing, setEditing] = useState(false);
  const [editContent, setEditContent] = useState(post.content);
  const [editVisibility, setEditVisibility] = useState<PostVisibility>(post.visibility);
  const [shareToast, setShareToast] = useState(false);
  const [lightboxOpen, setLightboxOpen] = useState(false);
  const [imageFailed, setImageFailed] = useState(false);
  const menuRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!showMenu && !lightboxOpen && !editing) return;
    function onOutside(e: MouseEvent) {
      if (showMenu && menuRef.current && !menuRef.current.contains(e.target as Node)) {
        setShowMenu(false);
      }
    }
    function onKey(e: KeyboardEvent) {
      if (e.key === 'Escape') {
        setShowMenu(false);
        setLightboxOpen(false);
        setEditing(false);
      }
    }
    document.addEventListener('mousedown', onOutside);
    window.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('mousedown', onOutside);
      window.removeEventListener('keydown', onKey);
    };
  }, [showMenu, lightboxOpen, editing]);

  // Listen to current user's reaction doc for this post
  useEffect(() => {
    const ref = doc(db, 'posts', post.id, 'reactions', currentUser.uid);
    const unsub = onSnapshot(
      ref,
      (snap) => {
        if (snap.exists()) {
          setMyReaction((snap.data() as PostReaction).type);
        } else {
          setMyReaction(null);
        }
      },
      (err) => handleFirestoreError(err, OperationType.GET, `posts/${post.id}/reactions/${currentUser.uid}`)
    );
    return unsub;
  }, [post.id, currentUser.uid]);

  // Listen to comments only when comments drawer is open (quota efficient!)
  useEffect(() => {
    if (!showComments) return;
    const q = query(
      collection(db, 'posts', post.id, 'comments'),
      where('postId', '==', post.id),
      limit(50)
    );
    const unsub = onSnapshot(
      q,
      (snap) => {
        const list = snap.docs.map((d) => ({ id: d.id, ...d.data() } as CommentItem));
        list.sort((a, b) => {
          const ta = a.createdAt?.toMillis?.() ?? 0;
          const tb = b.createdAt?.toMillis?.() ?? 0;
          return ta - tb;
        });
        setComments(list);
      },
      (err) => handleFirestoreError(err, OperationType.LIST, `posts/${post.id}/comments`)
    );
    return unsub;
  }, [showComments, post.id]);

  const activeReactionMeta = myReaction
    ? REACTIONS.find((r) => r.type === myReaction)
    : undefined;

  const topReactionEmojis = REACTIONS.filter(
    (r) => (post.reactionSummary?.[r.type] || 0) > 0
  ).slice(0, 3);

  async function handleReact(type: ReactionType) {
    setShowPicker(false);
    const next = myReaction === type ? null : type;
    await togglePostReaction(post, next, myReaction, currentUser);
  }

  async function handleCommentSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!commentText.trim()) return;
    const textToSend = replyTo ? `@${replyTo.authorName} ${commentText}` : commentText;
    setCommentText('');
    setReplyTo(null);
    await addPostComment(post, textToSend, currentUser, replyTo?.id);
  }

  async function handleShare() {
    await sharePostToFeed(post, currentUser);
    setShareToast(true);
    setTimeout(() => setShareToast(false), 2500);
  }

  async function handleSaveEdit(e: React.FormEvent) {
    e.preventDefault();
    await updatePost(post.id, {
      content: editContent,
      visibility: editVisibility,
      mediaType: post.mediaType,
      mediaUrl: post.mediaUrl,
      feeling: post.feeling,
    });
    setEditing(false);
  }

  const isAuthor = post.authorId === currentUser.uid;

  return (
    <article className="bg-white dark:bg-[#242526] rounded-xl shadow-[0_1px_2px_rgba(0,0,0,0.1)] border border-[#E4E6EB] dark:border-[#3E4042]">
      {/* Post Header */}
      <div className="p-3.5 pb-2 flex items-start justify-between gap-3">
        <div className="flex items-center gap-2.5 min-w-0">
          <button
            type="button"
            onClick={() => onViewProfile(post.authorId)}
            className="cursor-pointer shrink-0"
          >
            <Avatar src={post.authorPhoto} name={post.authorName} size="md" />
          </button>
          <div className="min-w-0">
            <div className="text-sm text-[#050505] dark:text-[#E4E6EB] leading-snug">
              <button
                type="button"
                onClick={() => onViewProfile(post.authorId)}
                className="font-semibold hover:underline cursor-pointer"
              >
                {post.authorName}
              </button>
              {post.feeling && (
                <span className="text-[#65676B] dark:text-[#B0B3B8]"> is feeling {post.feeling}</span>
              )}
              {post.groupName && (
                <>
                  <span className="text-[#65676B] dark:text-[#B0B3B8]"> ▸ </span>
                  <button
                    type="button"
                    onClick={() => post.groupId && onOpenGroup?.(post.groupId)}
                    className="font-semibold hover:underline cursor-pointer"
                  >
                    {post.groupName}
                  </button>
                </>
              )}
            </div>
            <div className="flex items-center gap-1.5 text-xs text-[#65676B] dark:text-[#B0B3B8]">
              <span>{formatRelativeTime(post.createdAt)}</span>
              <span aria-hidden="true">·</span>
              {post.visibility === 'public' && <Globe className="w-3.5 h-3.5" />}
              {post.visibility === 'friends' && <Users className="w-3.5 h-3.5" />}
              {post.visibility === 'only_me' && <Lock className="w-3.5 h-3.5" />}
            </div>
          </div>
        </div>

        {/* Post Menu */}
        <div ref={menuRef} className="relative">
          <button
            type="button"
            aria-label="Post options"
            onClick={() => setShowMenu(!showMenu)}
            className="w-9 h-9 rounded-full hover:bg-[#F2F3F5] dark:hover:bg-[#3A3B3C] flex items-center justify-center text-[#65676B] dark:text-[#B0B3B8] transition-colors cursor-pointer"
          >
            <MoreHorizontal className="w-5 h-5" />
          </button>
          {showMenu && (
            <div className="absolute right-0 top-10 w-52 bg-white dark:bg-[#242526] rounded-xl shadow-xl border border-[#E4E6EB] dark:border-[#3E4042] p-1.5 z-20">
              <button
                type="button"
                onClick={() => {
                  toggleSavePost(currentUser.uid, post.id, isSaved);
                  setShowMenu(false);
                }}
                className="w-full flex items-center gap-2.5 p-2 rounded-lg hover:bg-[#F2F3F5] dark:hover:bg-[#3A3B3C] text-sm font-medium text-left cursor-pointer"
              >
                <Bookmark className={`w-4 h-4 ${isSaved ? 'fill-[#1877F2] text-[#1877F2]' : ''}`} />
                {isSaved ? 'Unsave post' : 'Save post'}
              </button>
              {isAuthor && (
                <>
                  <button
                    type="button"
                    onClick={() => {
                      setEditContent(post.content);
                      setEditVisibility(post.visibility);
                      setEditing(true);
                      setShowMenu(false);
                    }}
                    className="w-full flex items-center gap-2.5 p-2 rounded-lg hover:bg-[#F2F3F5] dark:hover:bg-[#3A3B3C] text-sm font-medium text-left cursor-pointer"
                  >
                    <Pencil className="w-4 h-4" />
                    Edit post
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      deletePost(post.id);
                      setShowMenu(false);
                    }}
                    className="w-full flex items-center gap-2.5 p-2 rounded-lg hover:bg-red-50 dark:hover:bg-red-950/40 text-red-600 text-sm font-medium text-left cursor-pointer"
                  >
                    <Trash2 className="w-4 h-4" />
                    Delete post
                  </button>
                </>
              )}
            </div>
          )}
        </div>
      </div>

      {/* Post Content */}
      {post.content && (
        <div className="px-3.5 pb-3 text-[15px] text-[#050505] dark:text-[#E4E6EB] whitespace-pre-wrap break-words leading-relaxed">
          {post.content}
        </div>
      )}

      {/* Post Media */}
      {post.mediaType === 'image' && post.mediaUrl && (
        <div className="bg-black/5 dark:bg-black/30 max-h-[540px] overflow-hidden flex items-center justify-center">
          {imageFailed ? (
            <div className="w-full py-16 flex flex-col items-center justify-center gap-2 text-[#65676B] dark:text-[#B0B3B8]">
              <ImageOff className="w-8 h-8 opacity-60" />
              <span className="text-xs font-medium">Photo preview unavailable</span>
            </div>
          ) : (
            <button
              type="button"
              onClick={() => setLightboxOpen(true)}
              aria-label="View full photo"
              className="w-full max-h-[540px] overflow-hidden cursor-zoom-in block"
            >
              <img
                src={post.mediaUrl}
                alt="Post attachment"
                referrerPolicy="no-referrer"
                onError={() => setImageFailed(true)}
                className="w-full max-h-[540px] object-cover hover:brightness-[0.98] transition"
              />
            </button>
          )}
        </div>
      )}

      {post.mediaType === 'video' && post.mediaUrl && (
        <div className="bg-black">
          <video
            src={post.mediaUrl}
            controls
            playsInline
            className="w-full max-h-[480px]"
          />
        </div>
      )}

      {/* Engagement Counts Bar */}
      {(post.likesCount > 0 || post.commentsCount > 0 || post.sharesCount > 0) && (
        <div className="px-3.5 py-2.5 flex items-center justify-between text-xs text-[#65676B] dark:text-[#B0B3B8]">
          <div className="flex items-center gap-1.5">
            {post.likesCount > 0 && (
              <>
                <span className="flex -space-x-1">
                  {(topReactionEmojis.length > 0 ? topReactionEmojis : [REACTIONS[0]]).map((r) => (
                    <span
                      key={r.type}
                      className="w-5 h-5 rounded-full bg-white dark:bg-[#242526] flex items-center justify-center text-xs shadow-sm"
                    >
                      {r.emoji}
                    </span>
                  ))}
                </span>
                <span className="tabular-nums">{post.likesCount}</span>
              </>
            )}
          </div>
          <div className="flex items-center gap-3 tabular-nums">
            {post.commentsCount > 0 && (
              <button
                type="button"
                onClick={() => setShowComments(!showComments)}
                className="hover:underline cursor-pointer"
              >
                {post.commentsCount} {post.commentsCount === 1 ? 'comment' : 'comments'}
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
      <div className="mx-3.5 border-t border-[#E4E6EB] dark:border-[#3E4042] py-1 grid grid-cols-3 gap-1 relative">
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
              <div className="bg-white/95 dark:bg-[#242526]/95 backdrop-blur-md rounded-full shadow-xl border border-[#E4E6EB] dark:border-[#3E4042] px-2 py-1.5 flex items-center gap-1.5">
                {REACTIONS.map((r) => (
                  <button
                    key={r.type}
                    type="button"
                    title={r.label}
                    onClick={() => handleReact(r.type)}
                    className="text-2xl hover:scale-125 transition-transform duration-150 cursor-pointer px-0.5"
                  >
                    {r.emoji}
                  </button>
                ))}
              </div>
            </motion.div>
          )}

          <button
            type="button"
            onClick={() => handleReact(myReaction || 'like')}
            className={`w-full flex items-center justify-center gap-2 py-2 rounded-lg hover:bg-[#F2F3F5] dark:hover:bg-[#3A3B3C] text-sm font-semibold transition-colors cursor-pointer ${
              activeReactionMeta ? '' : 'text-[#65676B] dark:text-[#B0B3B8]'
            }`}
            style={activeReactionMeta ? { color: activeReactionMeta.color } : undefined}
          >
            {activeReactionMeta ? (
              <>
                <span className="text-base leading-none">{activeReactionMeta.emoji}</span>
                <span>{activeReactionMeta.label}</span>
              </>
            ) : (
              <>
                <ThumbsUp className="w-5 h-5" />
                <span>Like</span>
              </>
            )}
          </button>
        </div>

        <button
          type="button"
          onClick={() => setShowComments(!showComments)}
          className="flex items-center justify-center gap-2 py-2 rounded-lg hover:bg-[#F2F3F5] dark:hover:bg-[#3A3B3C] text-sm font-semibold text-[#65676B] dark:text-[#B0B3B8] transition-colors cursor-pointer"
        >
          <MessageSquare className="w-5 h-5" />
          <span>Comment</span>
        </button>

        <button
          type="button"
          onClick={handleShare}
          className="flex items-center justify-center gap-2 py-2 rounded-lg hover:bg-[#F2F3F5] dark:hover:bg-[#3A3B3C] text-sm font-semibold text-[#65676B] dark:text-[#B0B3B8] transition-colors cursor-pointer"
        >
          <Share2 className="w-5 h-5" />
          <span>{shareToast ? 'Shared!' : 'Share'}</span>
        </button>
      </div>

      {/* Comments Section */}
      {showComments && (
        <div className="px-3.5 pb-3.5 pt-2 border-t border-[#E4E6EB] dark:border-[#3E4042] space-y-3">
          <form onSubmit={handleCommentSubmit} className="flex items-center gap-2">
            <Avatar src={currentUser.photoURL} name={currentUser.displayName} size="sm" />
            <div className="flex-1 flex items-center bg-[#F0F2F5] dark:bg-[#3A3B3C] rounded-full px-3.5 py-1.5">
              <input
                type="text"
                value={commentText}
                onChange={(e) => setCommentText(e.target.value)}
                maxLength={MAX_LENGTHS.COMMENT_TEXT}
                placeholder={
                  replyTo ? `Reply to ${replyTo.authorName}...` : 'Write a comment...'
                }
                className="flex-1 bg-transparent text-sm outline-none text-[#050505] dark:text-[#E4E6EB] placeholder-[#65676B] dark:placeholder-[#B0B3B8]"
              />
              {replyTo && (
                <button
                  type="button"
                  onClick={() => setReplyTo(null)}
                  className="text-xs text-[#65676B] mr-1 cursor-pointer"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              )}
              <button
                type="submit"
                disabled={!commentText.trim()}
                className="text-[#1877F2] disabled:opacity-40 cursor-pointer ml-1"
              >
                <Send className="w-4 h-4" />
              </button>
            </div>
          </form>

          <div className="space-y-2.5 max-h-72 overflow-y-auto fb-scroll">
            {comments.map((c) => (
              <div key={c.id} className="flex items-start gap-2">
                <button
                  type="button"
                  onClick={() => onViewProfile(c.authorId)}
                  className="cursor-pointer shrink-0 mt-0.5"
                >
                  <Avatar src={c.authorPhoto} name={c.authorName} size="sm" />
                </button>
                <div className="flex-1 min-w-0">
                  <div className="inline-block bg-[#F0F2F5] dark:bg-[#3A3B3C] rounded-2xl px-3 py-2 max-w-full">
                    <button
                      type="button"
                      onClick={() => onViewProfile(c.authorId)}
                      className="text-xs font-bold text-[#050505] dark:text-[#E4E6EB] hover:underline block cursor-pointer"
                    >
                      {c.authorName}
                    </button>
                    <p className="text-sm text-[#050505] dark:text-[#E4E6EB] break-words">
                      {c.text}
                    </p>
                  </div>
                  <div className="flex items-center gap-3 px-2 mt-0.5 text-[11px] font-semibold text-[#65676B] dark:text-[#B0B3B8]">
                    <span>{formatRelativeTime(c.createdAt)}</span>
                    <button
                      type="button"
                      onClick={() => setReplyTo(c)}
                      className="hover:underline cursor-pointer"
                    >
                      Reply
                    </button>
                    {c.authorId === currentUser.uid && (
                      <button
                        type="button"
                        onClick={() => deletePostComment(post.id, c.id)}
                        className="hover:underline text-red-600 cursor-pointer"
                      >
                        Delete
                      </button>
                    )}
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Edit Post Modal */}
      {editing && (
        <div
          onClick={(e) => {
            if (e.target === e.currentTarget) setEditing(false);
          }}
          className="fixed inset-0 z-50 bg-black/65 backdrop-blur-sm flex items-center justify-center p-4"
        >
          <div className="bg-white dark:bg-[#242526] rounded-xl max-w-md w-full border border-[#E4E6EB] dark:border-[#3E4042] shadow-2xl overflow-hidden">
            <div className="flex items-center justify-between px-4 py-3 border-b border-[#E4E6EB] dark:border-[#3E4042]">
              <h3 className="font-display font-bold text-lg">Edit post</h3>
              <button
                type="button"
                onClick={() => setEditing(false)}
                className="w-8 h-8 rounded-full bg-[#E4E6EB] dark:bg-[#3A3B3C] flex items-center justify-center cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <form onSubmit={handleSaveEdit} className="p-4 space-y-3">
              <select
                value={editVisibility}
                onChange={(e) => setEditVisibility(e.target.value as PostVisibility)}
                className="rounded-lg bg-[#F0F2F5] dark:bg-[#3A3B3C] px-3 py-1.5 text-xs font-semibold outline-none"
              >
                <option value="public">Public</option>
                <option value="friends">Friends</option>
                <option value="only_me">Only me</option>
              </select>
              <textarea
                rows={4}
                value={editContent}
                onChange={(e) => setEditContent(e.target.value)}
                maxLength={MAX_LENGTHS.POST_CONTENT}
                className="w-full rounded-lg border border-[#CED0D4] dark:border-[#3E4042] p-3 text-sm bg-transparent outline-none"
              />
              <div className="flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setEditing(false)}
                  className="px-4 py-2 rounded-lg text-sm font-semibold text-[#65676B] cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 rounded-lg bg-[#1877F2] hover:bg-[#166FE5] text-white text-sm font-semibold cursor-pointer"
                >
                  Save
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Full-Screen Photo Lightbox */}
      {lightboxOpen && post.mediaUrl && (
        <div
          onClick={(e) => {
            if (e.target === e.currentTarget) setLightboxOpen(false);
          }}
          className="fixed inset-0 z-50 bg-black/90 backdrop-blur-md flex flex-col justify-between p-4 sm:p-6"
        >
          <div className="flex items-center justify-between text-white">
            <div className="flex items-center gap-3 min-w-0">
              <Avatar src={post.authorPhoto} name={post.authorName} size="sm" />
              <div className="min-w-0">
                <div className="text-sm font-semibold truncate">{post.authorName}</div>
                <div className="text-xs text-white/65">{formatRelativeTime(post.createdAt)}</div>
              </div>
            </div>
            <button
              type="button"
              aria-label="Close photo"
              onClick={() => setLightboxOpen(false)}
              className="w-10 h-10 rounded-full bg-white/15 hover:bg-white/25 text-white flex items-center justify-center transition-colors cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          <div className="flex-1 flex items-center justify-center min-h-0 py-4">
            <img
              src={post.mediaUrl}
              alt={post.content || 'Photo preview'}
              referrerPolicy="no-referrer"
              className="max-w-full max-h-full object-contain rounded-lg shadow-2xl"
            />
          </div>

          {post.content && (
            <div className="max-w-2xl mx-auto text-center text-sm text-white/90 line-clamp-2">
              {post.content}
            </div>
          )}
        </div>
      )}
    </article>
  );
}
