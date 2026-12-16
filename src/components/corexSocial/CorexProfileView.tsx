import { useEffect, useState } from 'react';
import {
  Award,
  BadgeCheck,
  Bookmark,
  Camera,
  Cloud,
  Flame,
  FolderPlus,
  LogIn,
  LogOut,
  MapPin,
  MessageCircle,
  Moon,
  Pencil,
  Play,
  RotateCcw,
  SlidersHorizontal,
  Sparkles,
  Sun,
  Upload,
  Users,
  X,
} from 'lucide-react';
import { GALLERY_PRESETS } from '../../constants/assets';
import type {
  CommunityPostTopic,
  CorexChatThread,
  CorexNote,
  CorexPost,
  CorexUser,
} from '../../data/corexSocialData';
import type { CloudSyncStatus } from '../../services/corexRealtime';
import type { ReactionType } from '../../types';
import { compressAvatarToDataUrl, isVideoMediaUrl, uploadCorexMedia } from '../../utils/mediaUpload';
import { ASSETS } from '../../constants/assets';
import { CorexAvatar } from './CorexAvatar';
import { CorexProfileNoteCard } from './messenger/CorexNoteInteractBar';
import { CorexPostCard } from './CorexPostCard';
import { CorexPostComposer } from './CorexPostComposer';

interface CorexProfileViewProps {
  profileUser: CorexUser;
  currentUser: CorexUser;
  posts: CorexPost[];
  notes?: CorexNote[];
  onReactToNote?: (noteUserId: string, emoji: string) => void;
  onReplyToNote?: (
    noteUserId: string,
    replyText: string,
    alsoSendToMessenger?: boolean
  ) => void;
  savedIds: Set<string>;
  themeMode: 'dark' | 'light';
  doubleTapEnabled?: boolean;
  onToggleDoubleTap?: () => void;
  floatingBarEnabled?: boolean;
  onToggleFloatingBar?: () => void;
  aiBarEnabled?: boolean;
  onToggleAiBar?: () => void;
  density?: 'spacious' | 'compact';
  onChangeDensity?: (d: 'spacious' | 'compact') => void;
  motionMode?: 'full' | 'subtle';
  onChangeMotionMode?: (m: 'full' | 'subtle') => void;
  savedFolders?: string[];
  savedPostFolderMap?: Record<string, string>;
  onCreateSavedFolder?: (name: string) => void;
  onAssignSavedFolder?: (postId: string, folder: string) => void;
  onToggleTheme: () => void;
  onUpdateProfile: (updates: {
    name: string;
    bio: string;
    location: string;
    coverUrl: string;
    avatarUrl?: string;
  }) => void;
  onPublishPost: (payload: {
    content: string;
    mediaUrl?: string;
    mediaType?: 'image' | 'video';
    feeling?: string;
    privacy: 'public' | 'friends';
    topic?: CommunityPostTopic;
    poll?: { question: string; options: string[] };
  }) => void;
  onReact: (postId: string, reaction: ReactionType | null) => void;
  onAddComment: (postId: string, text: string, parentId?: string) => void;
  onDeleteComment: (postId: string, commentId: string) => void;
  onVotePoll: (postId: string, optionId: string) => void;
  onToggleSave: (postId: string) => void;
  onDeleteOrHidePost: (postId: string) => void;
  onRepost: (post: CorexPost, quote: string) => void;
  onShareToMessenger?: (targetId: string, post: CorexPost, note?: string) => void;
  users?: CorexUser[];
  chats?: Record<string, CorexChatThread>;
  onOpenChat: (userId: string) => void;
  onViewProfile: (userId: string) => void;
  onReplaySplash: () => void;
  onResetSession: () => void;
  isLiveMode?: boolean;
  syncStatus?: CloudSyncStatus;
  userEmail?: string;
  onOpenAuth?: () => void;
  onSignOut?: () => void;
  onSeedStarter?: () => void;
  requestedSubTab?: { tab: 'timeline' | 'photos' | 'saved' | 'settings'; nonce: number } | null;
}

export function CorexProfileView({
  profileUser,
  currentUser,
  posts,
  notes = [],
  onReactToNote,
  onReplyToNote,
  savedIds,
  themeMode,
  doubleTapEnabled = true,
  onToggleDoubleTap,
  floatingBarEnabled = true,
  onToggleFloatingBar,
  aiBarEnabled = true,
  onToggleAiBar,
  density = 'spacious',
  onChangeDensity,
  motionMode = 'full',
  onChangeMotionMode,
  savedFolders = [],
  savedPostFolderMap = {},
  onCreateSavedFolder,
  onAssignSavedFolder,
  onToggleTheme,
  onUpdateProfile,
  onPublishPost,
  onReact,
  onAddComment,
  onDeleteComment,
  onVotePoll,
  onToggleSave,
  onDeleteOrHidePost,
  onRepost,
  onShareToMessenger,
  users = [],
  chats = {},
  onOpenChat,
  onViewProfile,
  onReplaySplash,
  onResetSession,
  isLiveMode = false,
  syncStatus = 'local',
  userEmail,
  onOpenAuth,
  onSignOut,
  onSeedStarter,
  requestedSubTab,
}: CorexProfileViewProps) {
  const [subTab, setSubTab] = useState<'timeline' | 'photos' | 'saved' | 'settings'>('timeline');
  const [editOpen, setEditOpen] = useState(false);
  const [editName, setEditName] = useState(profileUser.name);
  const [editBio, setEditBio] = useState(profileUser.bio);
  const [editLocation, setEditLocation] = useState(profileUser.location);
  const [editCover, setEditCover] = useState(profileUser.coverUrl);
  const [editAvatar, setEditAvatar] = useState(profileUser.avatarUrl || '');
  const [lightboxUrl, setLightboxUrl] = useState<string | null>(null);
  const [activeSavedFolder, setActiveSavedFolder] = useState<string>('ALL');
  const [newFolderName, setNewFolderName] = useState('');
  const [avatarError, setAvatarError] = useState<string | null>(null);
  const [uploadingAvatar, setUploadingAvatar] = useState(false);

  useEffect(() => {
    if (requestedSubTab && profileUser.id === currentUser.id) {
      setSubTab(requestedSubTab.tab);
    }
  }, [requestedSubTab, profileUser.id, currentUser.id]);

  const isSelf = profileUser.id === currentUser.id;
  const profileNote = notes.find((n) => n.userId === profileUser.id);
  const userPosts = posts.filter((p) => p.authorId === profileUser.id);
  const userPhotos = userPosts.filter((p) => p.mediaUrl).map((p) => p.mediaUrl!);
  const savedPosts = posts.filter((p) => savedIds.has(p.id));
  const filteredSavedPosts =
    activeSavedFolder === 'ALL'
      ? savedPosts
      : savedPosts.filter((p) => savedPostFolderMap[p.id] === activeSavedFolder);

  function openEditModal() {
    setEditName(profileUser.name);
    setEditBio(profileUser.bio);
    setEditLocation(profileUser.location);
    setEditCover(profileUser.coverUrl);
    setEditAvatar(profileUser.avatarUrl || '');
    setAvatarError(null);
    setEditOpen(true);
  }

  async function handleAvatarUpload(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    if (!file.type.startsWith('image/')) {
      setAvatarError('Please choose an image file (PNG, JPG, WebP).');
      return;
    }
    setAvatarError(null);
    setUploadingAvatar(true);
    try {
      const compactAvatarUrl = await compressAvatarToDataUrl(file);
      setEditAvatar(compactAvatarUrl);
    } catch (err) {
      setAvatarError(
        err instanceof Error ? err.message : 'Unable to process that photo. Try another image.'
      );
    } finally {
      setUploadingAvatar(false);
    }
  }

  async function handleCoverUpload(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file || !file.type.startsWith('image/')) return;
    try {
      const uploaded = await uploadCorexMedia(file, 'image', {
        maxImageDimension: 1280,
        imageQuality: 0.85,
      });
      setEditCover(uploaded.url);
    } catch {
      // Ignore cover read error
    }
  }

  function handleSaveProfile(e: React.FormEvent) {
    e.preventDefault();
    const trimmedAvatar = editAvatar.trim();
    if (
      trimmedAvatar &&
      !trimmedAvatar.startsWith('https://') &&
      !trimmedAvatar.startsWith('http://') &&
      !trimmedAvatar.startsWith('/') &&
      !trimmedAvatar.startsWith('data:image/')
    ) {
      setAvatarError('Enter a valid image URL (https://...) or upload a photo.');
      return;
    }
    onUpdateProfile({
      name: editName.trim() || profileUser.name,
      bio: editBio.trim(),
      location: editLocation.trim() || profileUser.location,
      coverUrl: editCover || profileUser.coverUrl,
      avatarUrl: trimmedAvatar || undefined,
    });
    setEditOpen(false);
  }

  return (
    <section className="max-w-[960px] mx-auto px-3 sm:px-6 py-4 sm:py-6 space-y-5">
      {/* Cover + Avatar Card */}
      <div className="rounded-2xl bg-[var(--cx-surface)] border border-[var(--cx-border)] overflow-hidden">
        <div className="relative h-44 sm:h-60 bg-[#05060A]">
          <img
            src={profileUser.coverUrl || ASSETS.COVER_CITY_SKYLINE}
            alt={`${profileUser.name} cover`}
            referrerPolicy="no-referrer"
            onError={(e) => {
              const target = e.currentTarget;
              if (target.dataset.fallbackApplied) return;
              target.dataset.fallbackApplied = '1';
              target.src = ASSETS.COVER_CITY_SKYLINE;
            }}
            className="w-full h-full object-cover"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-black/75 via-transparent to-black/20" />
          {isSelf && (
            <button
              type="button"
              onClick={openEditModal}
              className="absolute bottom-3 right-3 min-h-[36px] px-3 rounded-xl bg-black/60 hover:bg-black/80 border border-white/20 text-xs font-semibold text-white inline-flex items-center gap-1.5 cursor-pointer"
            >
              <Camera className="w-3.5 h-3.5" />
              <span>Edit Cover</span>
            </button>
          )}
        </div>

        <div className="px-5 pb-5">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 -mt-12 sm:-mt-14 relative z-10">
            <div className="flex flex-col sm:flex-row sm:items-end gap-4">
              <div className="relative w-fit">
                <CorexAvatar
                  name={profileUser.name}
                  gradient={profileUser.avatarGradient}
                  src={profileUser.avatarUrl}
                  size="xl"
                  storyRing
                />
                {isSelf && (
                  <button
                    type="button"
                    onClick={openEditModal}
                    aria-label="Update profile picture"
                    title="Update profile picture"
                    className="absolute bottom-0 right-0 w-9 h-9 rounded-full bg-[#06B6D4] hover:bg-[#22D3EE] text-[#090A0F] border-2 border-[var(--cx-surface)] shadow-lg flex items-center justify-center cursor-pointer transition-transform hover:scale-105"
                  >
                    <Camera className="w-4 h-4" />
                  </button>
                )}
              </div>
              <div className="space-y-1.5 pb-1">
                <div className="flex flex-wrap items-center gap-2">
                  <h1 className="font-display font-bold text-2xl text-[var(--cx-text)]">
                    {profileUser.name}
                  </h1>
                  {profileUser.verified && <BadgeCheck className="w-5 h-5 text-[#22D3EE]" />}
                  {profileUser.badge && (
                    <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-lg bg-[#06B6D4]/15 border border-cyan-400/25 text-[11px] font-semibold text-[#22D3EE]">
                      <Award className="w-3 h-3" />
                      {profileUser.badge}
                    </span>
                  )}
                  {profileUser.streakDays && profileUser.streakDays > 0 && (
                    <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-lg bg-amber-500/15 border border-amber-400/25 text-[11px] font-semibold text-amber-300 tabular-nums">
                      <Flame className="w-3 h-3" />
                      {profileUser.streakDays}d streak
                    </span>
                  )}
                </div>
                <div className="text-xs text-[var(--cx-text-secondary)] flex flex-wrap items-center gap-2">
                  <span>{profileUser.handle}</span>
                  <span aria-hidden="true">·</span>
                  <span className="inline-flex items-center gap-1">
                    <Users className="w-3.5 h-3.5 text-[#22D3EE]" />
                    <span className="tabular-nums">{profileUser.friendsCount}</span> friends
                  </span>
                  <span aria-hidden="true">·</span>
                  <span className="inline-flex items-center gap-1">
                    <MapPin className="w-3.5 h-3.5" />
                    {profileUser.location}
                  </span>
                </div>
              </div>
            </div>

            <div className="flex items-center gap-2">
              {isSelf ? (
                <button
                  type="button"
                  onClick={openEditModal}
                  className="min-h-[40px] px-4 rounded-xl bg-gradient-to-r from-[#06B6D4] to-[#0891B2] hover:brightness-110 text-white text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer"
                >
                  <Pencil className="w-3.5 h-3.5" />
                  <span>Edit Profile</span>
                </button>
              ) : (
                <button
                  type="button"
                  onClick={() => onOpenChat(profileUser.id)}
                  className="min-h-[40px] px-4 rounded-xl bg-gradient-to-r from-[#06B6D4] to-[#0891B2] hover:brightness-110 text-white text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer"
                >
                  <MessageCircle className="w-4 h-4" />
                  <span>Message</span>
                </button>
              )}
            </div>
          </div>

          {profileUser.bio && (
            <p className="mt-4 text-sm text-[var(--cx-text-secondary)] max-w-2xl leading-relaxed">
              {profileUser.bio}
            </p>
          )}

          {profileNote && onReactToNote && onReplyToNote && (
            <div className="mt-4 max-w-xl">
              <CorexProfileNoteCard
                note={profileNote}
                userName={profileUser.name}
                currentUserId={currentUser.id}
                isSelf={isSelf}
                onReactToNote={onReactToNote}
                onReplyToNote={onReplyToNote}
              />
            </div>
          )}

          {/* Profile Sub-Tabs */}
          <div className="mt-5 pt-3 border-t border-[var(--cx-border)] flex flex-wrap gap-1.5">
            {[
              { id: 'timeline' as const, label: 'Timeline' },
              { id: 'photos' as const, label: `Photos (${userPhotos.length})` },
              ...(isSelf
                ? [
                    { id: 'saved' as const, label: `Saved (${savedPosts.length})` },
                    { id: 'settings' as const, label: 'Settings' },
                  ]
                : []),
            ].map((t) => (
              <button
                key={t.id}
                type="button"
                onClick={() => setSubTab(t.id)}
                className={`min-h-[38px] px-3.5 py-1.5 rounded-xl text-xs font-semibold transition-colors cursor-pointer ${
                  subTab === t.id
                    ? 'bg-[#06B6D4]/20 text-[#22D3EE] border border-cyan-400/30'
                    : 'text-[var(--cx-text-secondary)] hover:text-[var(--cx-text)] hover:bg-[var(--cx-surface-hover)]'
                }`}
              >
                {t.label}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Sub-Tab Contents */}
      {subTab === 'timeline' && (
        <div className="space-y-4">
          {isSelf && (
            <CorexPostComposer
              currentUser={currentUser}
              onPublishPost={onPublishPost}
              onViewProfile={onViewProfile}
            />
          )}

          {userPosts.length === 0 ? (
            <div className="rounded-2xl bg-[var(--cx-surface)] border border-[var(--cx-border)] p-10 text-center text-sm text-[var(--cx-text-secondary)]">
              No posts on this timeline yet.
            </div>
          ) : (
            userPosts.map((post) => (
              <CorexPostCard
                key={post.id}
                post={post}
                currentUser={currentUser}
                users={users}
                chats={chats}
                isSaved={savedIds.has(post.id)}
                doubleTapEnabled={doubleTapEnabled}
                density={density}
                onReact={onReact}
                onAddComment={onAddComment}
                onDeleteComment={onDeleteComment}
                onVotePoll={onVotePoll}
                onToggleSave={onToggleSave}
                onDeleteOrHidePost={onDeleteOrHidePost}
                onRepost={onRepost}
                onShareToMessenger={onShareToMessenger}
                onViewProfile={onViewProfile}
              />
            ))
          )}
        </div>
      )}

      {subTab === 'photos' && (
        <div className="rounded-2xl bg-[var(--cx-surface)] border border-[var(--cx-border)] p-4">
          {userPhotos.length === 0 ? (
            <div className="py-10 text-center text-sm text-[var(--cx-text-secondary)]">
              No uploaded photos yet.
            </div>
          ) : (
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
              {userPhotos.map((url, idx) => {
                const isVid = isVideoMediaUrl(url);
                return (
                  <button
                    key={`${url}-${idx}`}
                    type="button"
                    onClick={() => setLightboxUrl(url)}
                    className="aspect-square rounded-xl overflow-hidden bg-[#05060A] border border-[var(--cx-border)] cursor-zoom-in group relative"
                  >
                    {isVid ? (
                      <>
                        <video
                          src={url}
                          muted
                          playsInline
                          preload="metadata"
                          className="w-full h-full object-cover"
                        />
                        <span className="absolute inset-0 flex items-center justify-center bg-black/35">
                          <span className="w-10 h-10 rounded-full bg-black/70 border border-white/25 flex items-center justify-center text-white">
                            <Play className="w-4 h-4 fill-white ml-0.5" />
                          </span>
                        </span>
                      </>
                    ) : (
                      <img
                        src={url}
                        alt={`Photo ${idx + 1}`}
                        referrerPolicy="no-referrer"
                        className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                      />
                    )}
                  </button>
                );
              })}
            </div>
          )}
        </div>
      )}

      {subTab === 'saved' && isSelf && (
        <div className="space-y-4">
          <div className="rounded-2xl bg-[var(--cx-surface)] border border-[var(--cx-border)] p-4 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h2 className="font-display font-semibold text-sm text-[var(--cx-text)]">
                  Saved Collection Folders
                </h2>
                <p className="text-xs text-[var(--cx-text-secondary)]">
                  Organize bookmarked posts into focused topic collections
                </p>
              </div>
              {onCreateSavedFolder && (
                <form
                  onSubmit={(e) => {
                    e.preventDefault();
                    const trimmed = newFolderName.trim();
                    if (!trimmed) return;
                    onCreateSavedFolder(trimmed);
                    setActiveSavedFolder(trimmed);
                    setNewFolderName('');
                  }}
                  className="flex items-center gap-1.5"
                >
                  <input
                    type="text"
                    value={newFolderName}
                    onChange={(e) => setNewFolderName(e.target.value)}
                    placeholder="New folder..."
                    maxLength={28}
                    className="min-h-[36px] w-36 rounded-xl bg-[var(--cx-input-bg)] border border-[var(--cx-border)] px-2.5 text-xs text-[var(--cx-text)] placeholder:text-[var(--cx-text-secondary)] outline-none focus:border-cyan-400/50"
                  />
                  <button
                    type="submit"
                    disabled={!newFolderName.trim()}
                    className="min-h-[36px] px-3 rounded-xl bg-[#06B6D4]/20 hover:bg-[#06B6D4]/30 disabled:opacity-40 border border-cyan-400/30 text-xs font-semibold text-[#22D3EE] inline-flex items-center gap-1.5 cursor-pointer"
                  >
                    <FolderPlus className="w-3.5 h-3.5" />
                    <span>Add</span>
                  </button>
                </form>
              )}
            </div>

            <div className="flex flex-wrap gap-1.5">
              <button
                type="button"
                onClick={() => setActiveSavedFolder('ALL')}
                className={`min-h-[34px] px-3 rounded-xl text-xs font-semibold border transition-colors cursor-pointer ${
                  activeSavedFolder === 'ALL'
                    ? 'bg-[#06B6D4]/20 text-[#22D3EE] border-cyan-400/35'
                    : 'bg-[var(--cx-input-bg)] text-[var(--cx-text-secondary)] border-[var(--cx-border)] hover:text-[var(--cx-text)]'
                }`}
              >
                All Saved ({savedPosts.length})
              </button>
              {savedFolders.map((folder) => {
                const count = savedPosts.filter((p) => savedPostFolderMap[p.id] === folder).length;
                const active = activeSavedFolder === folder;
                return (
                  <button
                    key={folder}
                    type="button"
                    onClick={() => setActiveSavedFolder(folder)}
                    className={`min-h-[34px] px-3 rounded-xl text-xs font-semibold border transition-colors cursor-pointer ${
                      active
                        ? 'bg-[#06B6D4]/20 text-[#22D3EE] border-cyan-400/35'
                        : 'bg-[var(--cx-input-bg)] text-[var(--cx-text-secondary)] border-[var(--cx-border)] hover:text-[var(--cx-text)]'
                    }`}
                  >
                    {folder} ({count})
                  </button>
                );
              })}
            </div>
          </div>

          {savedPosts.length === 0 ? (
            <div className="rounded-2xl bg-[var(--cx-surface)] border border-[var(--cx-border)] p-10 text-center space-y-2">
              <Bookmark className="w-7 h-7 text-[#22D3EE] mx-auto" />
              <div className="font-display font-semibold text-base text-[var(--cx-text)]">
                No saved posts yet
              </div>
              <p className="text-xs text-[var(--cx-text-secondary)]">
                Use the menu on any feed post to bookmark it here for later.
              </p>
            </div>
          ) : filteredSavedPosts.length === 0 ? (
            <div className="rounded-2xl bg-[var(--cx-surface)] border border-[var(--cx-border)] p-8 text-center space-y-2.5">
              <div className="font-display font-semibold text-sm text-[var(--cx-text)]">
                No saved posts in &ldquo;{activeSavedFolder}&rdquo;
              </div>
              <button
                type="button"
                onClick={() => setActiveSavedFolder('ALL')}
                className="min-h-[36px] px-3.5 rounded-xl bg-[#06B6D4]/20 border border-cyan-400/30 text-xs font-semibold text-[#22D3EE] cursor-pointer"
              >
                View All Saved
              </button>
            </div>
          ) : (
            filteredSavedPosts.map((post) => (
              <div key={post.id} className="space-y-1.5">
                {onAssignSavedFolder && (
                  <div className="flex items-center justify-between px-3 py-1.5 rounded-xl bg-[var(--cx-surface)] border border-[var(--cx-border)] text-xs">
                    <span className="text-[var(--cx-text-secondary)] font-medium">
                      Collection Folder
                    </span>
                    <select
                      aria-label="Collection folder"
                      value={savedPostFolderMap[post.id] || ''}
                      onChange={(e) => onAssignSavedFolder(post.id, e.target.value)}
                      className="min-h-[30px] rounded-lg bg-[var(--cx-input-bg)] border border-[var(--cx-border)] px-2.5 text-xs font-semibold text-[var(--cx-text)] outline-none cursor-pointer"
                    >
                      <option value="">Uncategorized</option>
                      {savedFolders.map((folder) => (
                        <option key={folder} value={folder}>
                          {folder}
                        </option>
                      ))}
                    </select>
                  </div>
                )}
                <CorexPostCard
                  post={post}
                  currentUser={currentUser}
                  users={users}
                  chats={chats}
                  isSaved
                  doubleTapEnabled={doubleTapEnabled}
                  density={density}
                  onReact={onReact}
                  onAddComment={onAddComment}
                  onDeleteComment={onDeleteComment}
                  onVotePoll={onVotePoll}
                  onToggleSave={onToggleSave}
                  onDeleteOrHidePost={onDeleteOrHidePost}
                  onRepost={onRepost}
                  onShareToMessenger={onShareToMessenger}
                  onViewProfile={onViewProfile}
                />
              </div>
            ))
          )}
        </div>
      )}

      {subTab === 'settings' && isSelf && (
        <div className="space-y-4">
          <div className="rounded-2xl bg-[var(--cx-surface)] border border-[var(--cx-border)] p-5 space-y-4">
            <div className="flex items-start gap-2.5">
              <div className="w-9 h-9 rounded-xl bg-[#06B6D4]/15 border border-cyan-400/25 flex items-center justify-center shrink-0">
                <SlidersHorizontal className="w-4 h-4 text-[#22D3EE]" />
              </div>
              <div>
                <h2 className="font-display font-bold text-lg text-[var(--cx-text)]">
                  Smart Lab & Feature Toggles
                </h2>
                <p className="text-xs text-[var(--cx-text-secondary)] mt-0.5">
                  Personalize quick actions, double-tap interactions, layout density, and motion feel.
                </p>
              </div>
            </div>

            <div className="divide-y divide-[var(--cx-border)]">
              {onToggleAiBar && (
                <div className="py-3.5 flex items-center justify-between gap-4">
                  <div>
                    <div className="text-sm font-semibold text-[var(--cx-text)] flex items-center gap-1.5">
                      <Sparkles className="w-3.5 h-3.5 text-[#22D3EE]" />
                      <span>Corex Smart AI Bar</span>
                    </div>
                    <div className="text-xs text-[var(--cx-text-secondary)]">
                      Show or hide the floating Smart AI Bar and quick prompt strip across Corex
                    </div>
                  </div>
                  <button
                    type="button"
                    role="switch"
                    aria-checked={aiBarEnabled}
                    onClick={onToggleAiBar}
                    className={`min-h-[38px] px-3.5 rounded-xl text-xs font-semibold border transition-colors cursor-pointer shrink-0 ${
                      aiBarEnabled
                        ? 'bg-[#06B6D4]/20 text-[#22D3EE] border-cyan-400/40'
                        : 'bg-[var(--cx-input-bg)] text-[var(--cx-text-secondary)] border-[var(--cx-border)]'
                    }`}
                  >
                    {aiBarEnabled ? 'Visible' : 'Hidden'}
                  </button>
                </div>
              )}

              {onToggleFloatingBar && (
                <div className="py-3.5 flex items-center justify-between gap-4">
                  <div>
                    <div className="text-sm font-semibold text-[var(--cx-text)]">
                      Floating Smart Command Bar
                    </div>
                    <div className="text-xs text-[var(--cx-text-secondary)]">
                      Quick bottom dock for Post, Poll, Chat, Zen Focus, and Controls
                    </div>
                  </div>
                  <button
                    type="button"
                    role="switch"
                    aria-checked={floatingBarEnabled}
                    onClick={onToggleFloatingBar}
                    className={`min-h-[38px] px-3.5 rounded-xl text-xs font-semibold border transition-colors cursor-pointer shrink-0 ${
                      floatingBarEnabled
                        ? 'bg-[#06B6D4]/20 text-[#22D3EE] border-cyan-400/40'
                        : 'bg-[var(--cx-input-bg)] text-[var(--cx-text-secondary)] border-[var(--cx-border)]'
                    }`}
                  >
                    {floatingBarEnabled ? 'Enabled' : 'Disabled'}
                  </button>
                </div>
              )}

              {onToggleDoubleTap && (
                <div className="py-3.5 flex items-center justify-between gap-4">
                  <div>
                    <div className="text-sm font-semibold text-[var(--cx-text)]">
                      Double-Tap to Like
                    </div>
                    <div className="text-xs text-[var(--cx-text-secondary)]">
                      Double-tap feed posts, photos, and Reels for an instant cyan heart reaction
                    </div>
                  </div>
                  <button
                    type="button"
                    role="switch"
                    aria-checked={doubleTapEnabled}
                    onClick={onToggleDoubleTap}
                    className={`min-h-[38px] px-3.5 rounded-xl text-xs font-semibold border transition-colors cursor-pointer shrink-0 ${
                      doubleTapEnabled
                        ? 'bg-[#06B6D4]/20 text-[#22D3EE] border-cyan-400/40'
                        : 'bg-[var(--cx-input-bg)] text-[var(--cx-text-secondary)] border-[var(--cx-border)]'
                    }`}
                  >
                    {doubleTapEnabled ? 'Enabled' : 'Disabled'}
                  </button>
                </div>
              )}

              {onChangeDensity && (
                <div className="py-3.5 flex items-center justify-between gap-4">
                  <div>
                    <div className="text-sm font-semibold text-[var(--cx-text)]">
                      Layout Density
                    </div>
                    <div className="text-xs text-[var(--cx-text-secondary)]">
                      Adjust spacing inside News Feed and Community post cards
                    </div>
                  </div>
                  <div className="inline-flex p-1 rounded-xl bg-[var(--cx-input-bg)] border border-[var(--cx-border)] shrink-0">
                    {(['spacious', 'compact'] as const).map((mode) => (
                      <button
                        key={mode}
                        type="button"
                        onClick={() => onChangeDensity(mode)}
                        className={`min-h-[32px] px-3 rounded-lg text-xs font-semibold capitalize transition-colors cursor-pointer ${
                          density === mode
                            ? 'bg-[#06B6D4]/20 text-[#22D3EE]'
                            : 'text-[var(--cx-text-secondary)] hover:text-[var(--cx-text)]'
                        }`}
                      >
                        {mode}
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {onChangeMotionMode && (
                <div className="py-3.5 flex items-center justify-between gap-4">
                  <div>
                    <div className="text-sm font-semibold text-[var(--cx-text)]">
                      Motion Intensity
                    </div>
                    <div className="text-xs text-[var(--cx-text-secondary)]">
                      Choose full 60fps fluid transitions or calm subtle snaps
                    </div>
                  </div>
                  <div className="inline-flex p-1 rounded-xl bg-[var(--cx-input-bg)] border border-[var(--cx-border)] shrink-0">
                    <button
                      type="button"
                      onClick={() => onChangeMotionMode('full')}
                      className={`min-h-[32px] px-3 rounded-lg text-xs font-semibold transition-colors cursor-pointer ${
                        motionMode === 'full'
                          ? 'bg-[#06B6D4]/20 text-[#22D3EE]'
                          : 'text-[var(--cx-text-secondary)] hover:text-[var(--cx-text)]'
                      }`}
                    >
                      60fps Full
                    </button>
                    <button
                      type="button"
                      onClick={() => onChangeMotionMode('subtle')}
                      className={`min-h-[32px] px-3 rounded-lg text-xs font-semibold transition-colors cursor-pointer ${
                        motionMode === 'subtle'
                          ? 'bg-[#06B6D4]/20 text-[#22D3EE]'
                          : 'text-[var(--cx-text-secondary)] hover:text-[var(--cx-text)]'
                      }`}
                    >
                      Subtle
                    </button>
                  </div>
                </div>
              )}
            </div>
          </div>

          <div className="rounded-2xl bg-[var(--cx-surface)] border border-[var(--cx-border)] p-5 space-y-4">
            <div>
              <h2 className="font-display font-bold text-lg text-[var(--cx-text)]">
                Appearance & Session
              </h2>
              <p className="text-xs text-[var(--cx-text-secondary)] mt-0.5">
                Customize your Corex viewing theme or replay the volumetric intro animation.
              </p>
            </div>

          <div className="divide-y divide-[var(--cx-border)]">
            <div className="py-3.5 flex items-center justify-between gap-4">
              <div>
                <div className="text-sm font-semibold text-[var(--cx-text)]">Theme Mode</div>
                <div className="text-xs text-[var(--cx-text-secondary)]">
                  Currently using {themeMode === 'dark' ? 'Obsidian Dark (#090A0F)' : 'Clean Light'}
                </div>
              </div>
              <button
                type="button"
                onClick={onToggleTheme}
                className="min-h-[40px] px-4 rounded-xl bg-[var(--cx-input-bg)] border border-[var(--cx-border)] hover:border-cyan-400/50 text-xs font-semibold text-[var(--cx-text)] inline-flex items-center gap-2 cursor-pointer"
              >
                {themeMode === 'dark' ? (
                  <>
                    <Sun className="w-4 h-4 text-[#22D3EE]" />
                    <span>Switch to Light</span>
                  </>
                ) : (
                  <>
                    <Moon className="w-4 h-4 text-[#22D3EE]" />
                    <span>Switch to Dark</span>
                  </>
                )}
              </button>
            </div>

            <div className="py-3.5 flex items-center justify-between gap-4">
              <div>
                <div className="text-sm font-semibold text-[var(--cx-text)]">
                  Volumetric Splash Intro
                </div>
                <div className="text-xs text-[var(--cx-text-secondary)]">
                  Replay the 2.8s smoke entry and 0.68s header animation
                </div>
              </div>
              <button
                type="button"
                onClick={onReplaySplash}
                className="min-h-[40px] px-4 rounded-xl bg-gradient-to-r from-[#06B6D4] to-[#0891B2] text-white text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer"
              >
                <Play className="w-3.5 h-3.5" />
                <span>Replay Intro</span>
              </button>
            </div>

            <div className="py-3.5 flex items-center justify-between gap-4">
              <div>
                <div className="text-sm font-semibold text-[var(--cx-text)] flex items-center gap-2">
                  <Cloud className="w-4 h-4 text-[#22D3EE]" />
                  <span>
                    {isLiveMode ? 'Cloud Firestore Sync Active' : 'Local Preview Mode'}
                  </span>
                </div>
                <div className="text-xs text-[var(--cx-text-secondary)] mt-0.5">
                  {isLiveMode
                    ? `Signed in${userEmail ? ` as ${userEmail}` : ''} · Status: ${syncStatus}`
                    : 'Sign in with Google to sync messages, posts, notes, and presence live across tabs'}
                </div>
              </div>
              {isLiveMode ? (
                <button
                  type="button"
                  onClick={onSignOut}
                  className="min-h-[40px] px-4 rounded-xl bg-[var(--cx-input-bg)] border border-[var(--cx-border)] hover:border-red-400/40 text-xs font-semibold text-[var(--cx-text)] hover:text-red-400 inline-flex items-center gap-1.5 cursor-pointer shrink-0"
                >
                  <LogOut className="w-3.5 h-3.5" />
                  <span>Sign Out</span>
                </button>
              ) : (
                onOpenAuth && (
                  <button
                    type="button"
                    onClick={onOpenAuth}
                    className="min-h-[40px] px-4 rounded-xl bg-gradient-to-r from-[#06B6D4] to-[#0891B2] text-white text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer shrink-0"
                  >
                    <LogIn className="w-3.5 h-3.5" />
                    <span>Sign In</span>
                  </button>
                )
              )}
            </div>

            {isLiveMode && onSeedStarter && (
              <div className="py-3.5 flex items-center justify-between gap-4">
                <div>
                  <div className="text-sm font-semibold text-[var(--cx-text)]">
                    Starter Content Pack
                  </div>
                  <div className="text-xs text-[var(--cx-text-secondary)]">
                    Populate sample posts, stories, a group, and reels into your Firestore workspace
                  </div>
                </div>
                <button
                  type="button"
                  onClick={onSeedStarter}
                  className="min-h-[40px] px-4 rounded-xl bg-[var(--cx-input-bg)] border border-[var(--cx-border)] hover:border-cyan-400/50 text-xs font-semibold text-[#22D3EE] inline-flex items-center gap-1.5 cursor-pointer shrink-0"
                >
                  <Sparkles className="w-3.5 h-3.5" />
                  <span>Load Starter</span>
                </button>
              </div>
            )}

            {!isLiveMode && (
              <div className="py-3.5 flex items-center justify-between gap-4">
                <div>
                  <div className="text-sm font-semibold text-[var(--cx-text)]">
                    Reset Local Demo Feed
                  </div>
                  <div className="text-xs text-[var(--cx-text-secondary)]">
                    Restore starter stories, posts, friends, and messages
                  </div>
                </div>
                <button
                  type="button"
                  onClick={onResetSession}
                  className="min-h-[40px] px-4 rounded-xl bg-[var(--cx-input-bg)] border border-[var(--cx-border)] hover:border-red-400/40 text-xs font-semibold text-[var(--cx-text-secondary)] hover:text-red-400 inline-flex items-center gap-1.5 cursor-pointer shrink-0"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                  <span>Reset Data</span>
                </button>
              </div>
            )}
          </div>
        </div>
        </div>
      )}

      {/* Edit Profile Modal */}
      {editOpen && (
        <div
          onClick={(e) => {
            if (e.target === e.currentTarget) setEditOpen(false);
          }}
          className="fixed inset-0 z-50 bg-black/75 backdrop-blur-sm flex items-center justify-center p-4"
        >
          <div className="w-full max-w-md rounded-2xl bg-[var(--cx-surface)] border border-[var(--cx-border)] shadow-2xl overflow-hidden">
            <div className="flex items-center justify-between px-4 py-3.5 border-b border-[var(--cx-border)]">
              <h3 className="font-display font-bold text-base text-[var(--cx-text)]">
                Edit Profile
              </h3>
              <button
                type="button"
                onClick={() => setEditOpen(false)}
                className="w-9 h-9 rounded-xl bg-[var(--cx-input-bg)] border border-[var(--cx-border)] flex items-center justify-center text-[var(--cx-text)] cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleSaveProfile} className="p-4 space-y-3.5 max-h-[80vh] overflow-y-auto cx-scroll">
              <div>
                <label className="block text-xs font-medium text-[var(--cx-text-secondary)] mb-1">
                  Display Name
                </label>
                <input
                  type="text"
                  value={editName}
                  onChange={(e) => setEditName(e.target.value)}
                  maxLength={40}
                  className="w-full min-h-[40px] rounded-xl bg-[var(--cx-input-bg)] border border-[var(--cx-border)] px-3.5 text-sm text-[var(--cx-text)] outline-none"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-[var(--cx-text-secondary)] mb-1">
                  Bio
                </label>
                <textarea
                  rows={3}
                  value={editBio}
                  onChange={(e) => setEditBio(e.target.value)}
                  maxLength={160}
                  className="w-full rounded-xl bg-[var(--cx-input-bg)] border border-[var(--cx-border)] p-3 text-sm text-[var(--cx-text)] outline-none resize-none"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-[var(--cx-text-secondary)] mb-1">
                  Location
                </label>
                <input
                  type="text"
                  value={editLocation}
                  onChange={(e) => setEditLocation(e.target.value)}
                  maxLength={48}
                  className="w-full min-h-[40px] rounded-xl bg-[var(--cx-input-bg)] border border-[var(--cx-border)] px-3.5 text-sm text-[var(--cx-text)] outline-none"
                />
              </div>

              <div className="space-y-2.5 pt-1 rounded-xl bg-[var(--cx-input-bg)]/60 border border-[var(--cx-border)] p-3">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-semibold text-[var(--cx-text)]">
                    Profile Picture
                  </span>
                  <div className="flex items-center gap-2.5">
                    {editAvatar && (
                      <button
                        type="button"
                        onClick={() => {
                          setEditAvatar('');
                          setAvatarError(null);
                        }}
                        className="text-xs font-medium text-red-400 hover:underline cursor-pointer"
                      >
                        Remove
                      </button>
                    )}
                    <label className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#22D3EE] hover:underline cursor-pointer">
                      <Upload className="w-3.5 h-3.5" />
                      <span>{uploadingAvatar ? 'Processing...' : 'Upload Photo'}</span>
                      <input
                        type="file"
                        accept="image/*"
                        onChange={(e) => void handleAvatarUpload(e)}
                        className="sr-only"
                      />
                    </label>
                  </div>
                </div>

                <div className="flex items-center gap-3">
                  <CorexAvatar
                    name={editName || profileUser.name}
                    gradient={profileUser.avatarGradient}
                    src={editAvatar.trim() || undefined}
                    size="lg"
                    storyRing
                  />
                  <div className="flex-1 min-w-0 space-y-1">
                    <input
                      type="text"
                      value={editAvatar}
                      onChange={(e) => {
                        setEditAvatar(e.target.value);
                        setAvatarError(null);
                      }}
                      placeholder="Paste image URL or upload from device"
                      className="w-full min-h-[38px] rounded-xl bg-[var(--cx-surface)] border border-[var(--cx-border)] px-3 text-xs text-[var(--cx-text)] outline-none focus:border-cyan-400/60"
                    />
                    <div className="text-[11px] text-[var(--cx-text-secondary)]">
                      Upload a photo from your device, paste an image link, or pick a quick style below.
                    </div>
                  </div>
                </div>

                {avatarError && (
                  <p className="text-xs text-red-400">{avatarError}</p>
                )}

                <div className="grid grid-cols-6 gap-1.5 pt-0.5">
                  {GALLERY_PRESETS.map((p) => (
                    <button
                      key={`av-${p.url}`}
                      type="button"
                      onClick={() => {
                        setEditAvatar(p.url);
                        setAvatarError(null);
                      }}
                      title={`Use ${p.label} as avatar`}
                      className={`h-10 rounded-full overflow-hidden border-2 cursor-pointer ${
                        editAvatar === p.url ? 'border-[#22D3EE]' : 'border-white/10'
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

              <div>
                <div className="flex items-center justify-between mb-1.5">
                  <span className="text-xs font-medium text-[var(--cx-text-secondary)]">
                    Cover Photo
                  </span>
                  <label className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#22D3EE] hover:underline cursor-pointer">
                    <Upload className="w-3.5 h-3.5" />
                    Upload Cover
                    <input
                      type="file"
                      accept="image/*"
                      onChange={(e) => void handleCoverUpload(e)}
                      className="sr-only"
                    />
                  </label>
                </div>
                <div className="grid grid-cols-6 gap-1.5">
                  {GALLERY_PRESETS.map((p) => (
                    <button
                      key={p.url}
                      type="button"
                      onClick={() => setEditCover(p.url)}
                      className={`h-10 rounded-lg overflow-hidden border-2 cursor-pointer ${
                        editCover === p.url ? 'border-[#22D3EE]' : 'border-transparent'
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

              <button
                type="submit"
                disabled={uploadingAvatar}
                className="w-full min-h-[44px] rounded-xl bg-gradient-to-r from-[#06B6D4] to-[#0891B2] hover:brightness-110 disabled:opacity-60 text-white text-sm font-semibold cursor-pointer disabled:cursor-not-allowed"
              >
                {uploadingAvatar ? 'Processing Photo...' : 'Save Changes'}
              </button>
            </form>
          </div>
        </div>
      )}

      {/* Photo Lightbox */}
      {lightboxUrl && (
        <div
          onClick={(e) => {
            if (e.target === e.currentTarget) setLightboxUrl(null);
          }}
          className="fixed inset-0 z-50 bg-black/92 backdrop-blur-md flex items-center justify-center p-6"
        >
          <button
            type="button"
            onClick={() => setLightboxUrl(null)}
            className="absolute top-4 right-4 w-10 h-10 rounded-full bg-white/15 text-white flex items-center justify-center cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
          {isVideoMediaUrl(lightboxUrl) ? (
            <video
              src={lightboxUrl}
              controls
              autoPlay
              playsInline
              className="max-w-full max-h-[85vh] rounded-xl object-contain bg-black"
            />
          ) : (
            <img
              src={lightboxUrl}
              alt="Profile gallery preview"
              referrerPolicy="no-referrer"
              className="max-w-full max-h-[85vh] rounded-xl object-contain"
            />
          )}
        </div>
      )}
    </section>
  );
}
