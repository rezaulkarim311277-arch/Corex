import { useEffect, useMemo, useRef, useState } from 'react';
import {
  BarChart3,
  Bookmark,
  Eye,
  Film,
  Flame,
  Home,
  Image as ImageIcon,
  MessageCircle,
  Play,
  Sparkles,
  Users,
  UsersRound,
} from 'lucide-react';
import { ErrorBoundary } from './components/ErrorBoundary';
import { SplashScreen } from './components/SplashScreen';
import { CorexAiBar } from './components/corexSocial/CorexAiBar';
import { CorexAiDrawer } from './components/corexSocial/CorexAiDrawer';
import {
  loadAiModel,
  loadAiSpeed,
  saveAiModel,
  saveAiSpeed,
  type AiChatMessage,
  type AiMode,
  type AiSpeed,
  type CorexAiContextPayload,
  type CorexAiModelId,
  type QuickAiAction,
} from './components/corexSocial/ai/corexAiUtils';
import { CorexAuthModal } from './components/corexSocial/CorexAuthModal';
import { CorexAvatar } from './components/corexSocial/CorexAvatar';
import { CorexFriendsView } from './components/corexSocial/CorexFriendsView';
import { CorexGroupsView } from './components/corexSocial/CorexGroupsView';
import type { CommunityFormPayload } from './components/corexSocial/groups/CorexCommunityModals';
import {
  CorexMessengerDrawer,
  type SendMessagePayload,
} from './components/corexSocial/CorexMessengerDrawer';
import {
  writeMusicCache,
  type SaveNotePayload,
} from './components/corexSocial/messenger/CorexMessengerModals';
import { CorexMobileNav } from './components/corexSocial/CorexMobileNav';
import { CorexPostCard } from './components/corexSocial/CorexPostCard';
import {
  CorexPostComposer,
  type ComposerFocusSignal,
} from './components/corexSocial/CorexPostComposer';
import { CorexProfileView } from './components/corexSocial/CorexProfileView';
import {
  CorexReelsView,
  type ShareReelPayload,
} from './components/corexSocial/CorexReelsView';
import { CorexSearchModal } from './components/corexSocial/CorexSearchModal';
import {
  CorexSmartCommandBar,
  type HomeFeedFilter,
} from './components/corexSocial/CorexSmartCommandBar';
import { CorexSocialHeader } from './components/corexSocial/CorexSocialHeader';
import { CorexStoriesBar, type CreateStoryPayload } from './components/corexSocial/CorexStoriesBar';
import {
  INITIAL_CHATS,
  INITIAL_GROUPS,
  INITIAL_NOTES,
  INITIAL_NOTIFICATIONS,
  INITIAL_POSTS,
  INITIAL_REELS,
  INITIAL_SELF_USER,
  INITIAL_STORIES,
  INITIAL_USERS,
  SIMULATED_REPLIES,
  type CommunityPostTopic,
  type CorexChatThread,
  type CorexGroup,
  type CorexGroupEvent,
  type CorexGroupResource,
  type CorexMessage,
  type CorexNote,
  type CorexNotification,
  type CorexPost,
  type CorexReel,
  type CorexStory,
  type CorexUser,
  type SocialTab,
} from './data/corexSocialData';
import {
  pickGradientForUid,
  STORY_TTL_MS,
  useCorexRealtime,
} from './services/corexRealtime';
import { isVideoMediaUrl } from './utils/mediaUpload';
import {
  acceptFriendRequest,
  addGroupResource,
  addNoteReply,
  addPostComment,
  addReelComment,
  approveGroupMember,
  createGroup,
  createGroupConversation,
  createGroupEvent,
  createPost,
  createReel,
  createStory,
  declineOrRemoveGroupMember,
  deleteConversation,
  deleteGroupChannelMessage,
  deleteGroupEvent,
  deleteGroupResource,
  deleteMessengerNote,
  deletePost,
  deletePostComment,
  deleteStory,
  editChatMessage,
  ensureConversation,
  fetchUserProfileById,
  getPairId,
  hideChatMessageForSelf,
  incrementPostShareCount,
  inviteFriendToGroup,
  joinGroup,
  leaveGroup,
  markAllNotificationsRead,
  markNotificationRead,
  pinOrModerateGroupPost,
  reactToMessage,
  removeFriendship,
  rsvpGroupEvent,
  saveMessengerNote,
  sendFriendRequest,
  sendGroupChannelMessage,
  sendRichChatMessage,
  setConversationTyping,
  setUserOnlineStatus,
  shareReelToFeed,
  toggleNoteReaction,
  togglePostReaction,
  toggleReelLike,
  toggleSavePost,
  toggleStoryReaction,
  unsendChatMessage,
  updateConversationCustomization,
  updateGroupMemberRole,
  updateGroupSettings,
  updateThemePreference,
  updateUserProfileDetails,
  voteOnPostPoll,
} from './services/fbService';
import {
  MAX_LENGTHS,
  type Conversation,
  type GroupRole,
  type GroupRsvpStatus,
  type ReactionType,
} from './types';

const STORAGE_KEY = 'corex_social_state_v1';
const SMART_PREFS_KEY = 'corex_smart_prefs_v1';
const AVATAR_OVERRIDES_KEY = 'corex_avatar_overrides_v1';
const APP_NAME = 'Corex';
const APP_TAGLINE = 'Smart. Fast. Built for Impact.';

function loadAvatarOverrides(): Record<string, string> {
  try {
    const raw = localStorage.getItem(AVATAR_OVERRIDES_KEY);
    if (!raw) return {};
    const parsed = JSON.parse(raw) as Record<string, string>;
    return parsed && typeof parsed === 'object' ? parsed : {};
  } catch {
    return {};
  }
}

interface SmartPrefsState {
  floatingBarEnabled: boolean;
  aiBarEnabled: boolean;
  doubleTapLikeEnabled: boolean;
  density: 'spacious' | 'compact';
  motionMode: 'full' | 'subtle';
  savedFolders: string[];
  savedPostFolderMap: Record<string, string>;
}

const DEFAULT_SMART_PREFS: SmartPrefsState = {
  floatingBarEnabled: true,
  aiBarEnabled: true,
  doubleTapLikeEnabled: true,
  density: 'spacious',
  motionMode: 'full',
  savedFolders: ['Design & UI', 'Tech & Systems', 'Inspiration'],
  savedPostFolderMap: { 'post-1': 'Inspiration' },
};

function loadSmartPrefs(): SmartPrefsState {
  try {
    const raw = localStorage.getItem(SMART_PREFS_KEY);
    if (!raw) return DEFAULT_SMART_PREFS;
    const parsed = JSON.parse(raw) as Partial<SmartPrefsState>;
    return {
      floatingBarEnabled: parsed.floatingBarEnabled ?? DEFAULT_SMART_PREFS.floatingBarEnabled,
      aiBarEnabled: parsed.aiBarEnabled ?? DEFAULT_SMART_PREFS.aiBarEnabled,
      doubleTapLikeEnabled: parsed.doubleTapLikeEnabled ?? DEFAULT_SMART_PREFS.doubleTapLikeEnabled,
      density: parsed.density === 'compact' ? 'compact' : 'spacious',
      motionMode: parsed.motionMode === 'subtle' ? 'subtle' : 'full',
      savedFolders:
        Array.isArray(parsed.savedFolders) && parsed.savedFolders.length > 0
          ? parsed.savedFolders
          : DEFAULT_SMART_PREFS.savedFolders,
      savedPostFolderMap:
        parsed.savedPostFolderMap && typeof parsed.savedPostFolderMap === 'object'
          ? parsed.savedPostFolderMap
          : DEFAULT_SMART_PREFS.savedPostFolderMap,
    };
  } catch {
    return DEFAULT_SMART_PREFS;
  }
}

interface PersistedSocialState {
  users: CorexUser[];
  stories: CorexStory[];
  posts: CorexPost[];
  savedIds: string[];
  chats: Record<string, CorexChatThread>;
  notes: CorexNote[];
  notifications: CorexNotification[];
  groups: CorexGroup[];
  reels: CorexReel[];
  themeMode: 'dark' | 'light';
}

function getDefaultState(): PersistedSocialState {
  return {
    users: INITIAL_USERS,
    stories: INITIAL_STORIES,
    posts: INITIAL_POSTS,
    savedIds: ['post-1'],
    chats: INITIAL_CHATS,
    notes: INITIAL_NOTES,
    notifications: INITIAL_NOTIFICATIONS,
    groups: INITIAL_GROUPS,
    reels: INITIAL_REELS,
    themeMode: 'dark',
  };
}

function normalizeChats(
  rawChats: Record<string, Partial<CorexChatThread>> | undefined
): Record<string, CorexChatThread> {
  if (!rawChats || typeof rawChats !== 'object') return INITIAL_CHATS;
  const out: Record<string, CorexChatThread> = {};
  for (const [key, val] of Object.entries(rawChats)) {
    if (!val) continue;
    out[key] = {
      ...val,
      id: val.id || key,
      userId: val.userId || key,
      kind: val.kind || 'direct',
      unreadCount: typeof val.unreadCount === 'number' ? val.unreadCount : 0,
      messages: Array.isArray(val.messages) ? val.messages : [],
    };
  }
  if (!out['grp-chat-studio']) {
    out['grp-chat-studio'] = INITIAL_CHATS['grp-chat-studio'];
  }
  if (!out['u-noah']) {
    out['u-noah'] = INITIAL_CHATS['u-noah'];
  }
  return out;
}

function normalizeGroups(rawGroups: Partial<CorexGroup>[] | undefined): CorexGroup[] {
  if (!Array.isArray(rawGroups) || rawGroups.length === 0) return INITIAL_GROUPS;
  const seedMap = new Map(INITIAL_GROUPS.map((g) => [g.id, g]));
  const normalized = rawGroups
    .filter((g): g is Partial<CorexGroup> & { id: string } => Boolean(g && g.id))
    .map((g) => {
      const seed = seedMap.get(g.id);
      const joined = Boolean(g.joined);
      return {
        ...seed,
        ...g,
        id: g.id,
        name: g.name || seed?.name || 'Corex Community',
        category: g.category || seed?.category || 'Creators',
        description: g.description || seed?.description || '',
        coverUrl: g.coverUrl || seed?.coverUrl || INITIAL_GROUPS[0].coverUrl,
        icon: g.icon || seed?.icon || '⚡',
        accentColor: g.accentColor || seed?.accentColor || '#06B6D4',
        privacy: g.privacy || seed?.privacy || 'public',
        creatorId: g.creatorId || seed?.creatorId || 'u-self',
        requirePostApproval: g.requirePostApproval ?? seed?.requirePostApproval ?? false,
        rules: Array.isArray(g.rules) ? g.rules : seed?.rules || [],
        channels:
          Array.isArray(g.channels) && g.channels.length > 0
            ? g.channels
            : seed?.channels || ['general'],
        membersCount: typeof g.membersCount === 'number' ? g.membersCount : seed?.membersCount || 1,
        joined,
        membershipStatus: g.membershipStatus || (joined ? 'active' : 'none'),
        myRole: g.myRole !== undefined ? g.myRole : joined ? 'member' : null,
        members: Array.isArray(g.members) ? g.members : seed?.members || [],
        channelMessages: Array.isArray(g.channelMessages)
          ? g.channelMessages
          : seed?.channelMessages || [],
        events: Array.isArray(g.events) ? g.events : seed?.events || [],
        resources: Array.isArray(g.resources) ? g.resources : seed?.resources || [],
      } as CorexGroup;
    });

  // Ensure new default communities exist in older localStorage sessions
  const existingIds = new Set(normalized.map((g) => g.id));
  INITIAL_GROUPS.forEach((seed) => {
    if (!existingIds.has(seed.id)) {
      normalized.push(seed);
    }
  });
  return normalized;
}

function loadPersistedState(): PersistedSocialState {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return getDefaultState();
    const parsed = JSON.parse(raw) as Partial<PersistedSocialState>;
    const defaults = getDefaultState();
    return {
      users: Array.isArray(parsed.users) && parsed.users.length > 0 ? parsed.users : defaults.users,
      stories: Array.isArray(parsed.stories) ? parsed.stories : defaults.stories,
      posts: Array.isArray(parsed.posts) ? parsed.posts : defaults.posts,
      savedIds: Array.isArray(parsed.savedIds) ? parsed.savedIds : defaults.savedIds,
      chats: normalizeChats(parsed.chats),
      notes: Array.isArray(parsed.notes) ? parsed.notes : defaults.notes,
      notifications: Array.isArray(parsed.notifications)
        ? parsed.notifications
        : defaults.notifications,
      groups: normalizeGroups(parsed.groups),
      reels: Array.isArray(parsed.reels) ? parsed.reels : defaults.reels,
      themeMode: parsed.themeMode === 'light' ? 'light' : 'dark',
    };
  } catch {
    return getDefaultState();
  }
}

function emptyReactionCounts(): Record<ReactionType, number> {
  return {
    like: 0,
    love: 0,
    care: 0,
    haha: 0,
    wow: 0,
    sad: 0,
    angry: 0,
  };
}

function CorexSocialShell() {
  const initialState = useMemo(() => loadPersistedState(), []);

  const [showSplash, setShowSplash] = useState(true);
  const [splashKey, setSplashKey] = useState(0);
  const [headerRevealKey, setHeaderRevealKey] = useState(0);

  const [activeTab, setActiveTab] = useState<SocialTab>('home');
  const [profileUserId, setProfileUserId] = useState<string>('u-self');
  const [selectedGroupId, setSelectedGroupId] = useState<string | null>(null);

  const [localUsers, setLocalUsers] = useState<CorexUser[]>(initialState.users);
  const [localStories, setLocalStories] = useState<CorexStory[]>(initialState.stories);
  const [localPosts, setLocalPosts] = useState<CorexPost[]>(initialState.posts);
  const [localSavedIdList, setLocalSavedIdList] = useState<string[]>(initialState.savedIds);
  const [localChats, setLocalChats] = useState<Record<string, CorexChatThread>>(initialState.chats);
  const [localNotes, setLocalNotes] = useState<CorexNote[]>(initialState.notes);
  const [localNotifications, setLocalNotifications] = useState<CorexNotification[]>(
    initialState.notifications
  );
  const [localGroups, setLocalGroups] = useState<CorexGroup[]>(initialState.groups);
  const [localReels, setLocalReels] = useState<CorexReel[]>(initialState.reels);
  const [themeMode, setThemeMode] = useState<'dark' | 'light'>(initialState.themeMode);

  const [searchOpen, setSearchOpen] = useState(false);
  const [messengerOpen, setMessengerOpen] = useState(false);
  const [activeChatUserId, setActiveChatUserId] = useState<string | null>('u-maya');
  const [localTypingUserId, setLocalTypingUserId] = useState<string | null>(null);
  const [expandedPostIds, setExpandedPostIds] = useState<string[]>([]);
  const [hiddenLivePostIds, setHiddenLivePostIds] = useState<Set<string>>(new Set());
  const [authModalOpen, setAuthModalOpen] = useState(false);
  const [dismissedAuthModal, setDismissedAuthModal] = useState(false);

  const [smartPrefs, setSmartPrefs] = useState<SmartPrefsState>(() => loadSmartPrefs());
  const [homeFilter, setHomeFilter] = useState<HomeFeedFilter>('for_you');
  const [zenMode, setZenMode] = useState(false);
  const [selfOnline, setSelfOnline] = useState(true);
  const [composerFocusSignal, setComposerFocusSignal] = useState<ComposerFocusSignal | null>(null);
  const [requestedProfileSubTab, setRequestedProfileSubTab] = useState<{
    tab: 'timeline' | 'photos' | 'saved' | 'settings';
    nonce: number;
  } | null>(null);

  const [avatarOverrides, setAvatarOverrides] = useState<Record<string, string>>(() =>
    loadAvatarOverrides()
  );

  const [aiDrawerOpen, setAiDrawerOpen] = useState(false);
  const [aiMode, setAiMode] = useState<AiMode>('general');
  const [aiModel, setAiModel] = useState<CorexAiModelId>(() => loadAiModel());
  const [aiSpeed, setAiSpeed] = useState<AiSpeed>(() => loadAiSpeed());
  const [aiMessages, setAiMessages] = useState<AiChatMessage[]>([]);
  const [aiStreaming, setAiStreaming] = useState(false);

  const [storyNowMs, setStoryNowMs] = useState<number>(() => Date.now());

  const replyTimersRef = useRef<number[]>([]);
  const aiAbortRef = useRef<AbortController | null>(null);
  const reactingPostsRef = useRef<Set<string>>(new Set());

  useEffect(() => {
    const id = window.setInterval(() => setStoryNowMs(Date.now()), 60_000);
    return () => window.clearInterval(id);
  }, []);

  const rt = useCorexRealtime({
    activeConvId: activeChatUserId,
    messengerOpen,
    expandedPostIds,
    activeReelId: null,
    selectedGroupId,
  });

  const isLiveMode = rt.isLiveMode && Boolean(rt.myProfile);

  // Auto-open auth gate gently after splash finishes if not signed in and not dismissed yet
  useEffect(() => {
    if (!showSplash && rt.authReady && !isLiveMode && !dismissedAuthModal) {
      setAuthModalOpen(true);
    }
  }, [showSplash, rt.authReady, isLiveMode, dismissedAuthModal]);

  // Sync theme & default IDs when transitioning between Local Preview and Live Firebase Mode
  useEffect(() => {
    if (isLiveMode && rt.fbUser) {
      setAuthModalOpen(false);
      if (rt.privateInfo?.theme === 'light' || rt.privateInfo?.theme === 'dark') {
        setThemeMode(rt.privateInfo.theme);
      }
      setProfileUserId((curr) => (curr === 'u-self' ? rt.fbUser!.uid : curr));
      setActiveChatUserId((curr) => {
        if (!curr || curr === 'u-maya') return null;
        return curr;
      });
    } else if (rt.authReady && !isLiveMode) {
      setProfileUserId((curr) => (curr === 'u-self' || !localUsers.some((u) => u.id === curr) ? 'u-self' : curr));
    }
  }, [isLiveMode, rt.authReady, rt.fbUser?.uid, rt.privateInfo?.theme]);

  const users = useMemo(() => {
    if (!isLiveMode) return localUsers;
    if (rt.users.length > 0) {
      return rt.users.map((u) => ({
        ...u,
        avatarUrl: avatarOverrides[u.id] || u.avatarUrl,
      }));
    }
    if (rt.myProfile) {
      return [
        {
          id: rt.myProfile.uid,
          name: rt.myProfile.displayName,
          handle: `@${rt.myProfile.uid.slice(0, 6)}`,
          bio: rt.myProfile.bio,
          location: rt.myProfile.location || 'Global',
          verified: true,
          isOnline: true,
          lastActiveLabel: 'Active now',
          avatarGradient: pickGradientForUid(rt.myProfile.uid),
          avatarUrl: avatarOverrides[rt.myProfile.uid] || rt.myProfile.photoURL || undefined,
          coverUrl: rt.myProfile.coverURL,
          friendsCount: rt.myProfile.friendsCount || 0,
          relation: 'self' as const,
        },
      ];
    }
    return localUsers;
  }, [isLiveMode, rt.users, rt.myProfile, localUsers, avatarOverrides]);

  const stories = useMemo(() => {
    const base = isLiveMode
      ? rt.stories
      : localStories.filter((s) => !s.expiresAtMs || s.expiresAtMs > storyNowMs);
    if (Object.keys(avatarOverrides).length === 0) return base;
    return base.map((s) => ({
      ...s,
      authorAvatarUrl: avatarOverrides[s.authorId] || s.authorAvatarUrl,
    }));
  }, [isLiveMode, rt.stories, localStories, storyNowMs, avatarOverrides]);

  const posts = useMemo(() => {
    const base = isLiveMode
      ? rt.posts.filter((p) => !hiddenLivePostIds.has(p.id))
      : localPosts;
    if (Object.keys(avatarOverrides).length === 0) return base;
    return base.map((p) => ({
      ...p,
      authorAvatarUrl: avatarOverrides[p.authorId] || p.authorAvatarUrl,
      comments: p.comments.map((c) => ({
        ...c,
        authorAvatarUrl: avatarOverrides[c.authorId] || c.authorAvatarUrl,
      })),
    }));
  }, [isLiveMode, rt.posts, hiddenLivePostIds, localPosts, avatarOverrides]);

  const savedIdList = isLiveMode ? rt.savedPostIds : localSavedIdList;
  const chats = isLiveMode ? rt.chats : localChats;
  const notes = useMemo(() => {
    const base = isLiveMode ? rt.notes : localNotes;
    if (Object.keys(avatarOverrides).length === 0) return base;
    return base.map((n) => ({
      ...n,
      replies: n.replies?.map((r) => ({
        ...r,
        authorAvatarUrl: avatarOverrides[r.authorId] || r.authorAvatarUrl,
      })),
    }));
  }, [isLiveMode, rt.notes, localNotes, avatarOverrides]);
  const notifications = isLiveMode ? rt.notifications : localNotifications;
  const groups = useMemo(() => {
    const base = isLiveMode ? rt.groups : localGroups;
    if (Object.keys(avatarOverrides).length === 0) return base;
    return base.map((g) => ({
      ...g,
      members: g.members?.map((m) => ({
        ...m,
        avatarUrl: avatarOverrides[m.userId] || m.avatarUrl,
      })),
      channelMessages: g.channelMessages?.map((m) => ({
        ...m,
        senderAvatarUrl: avatarOverrides[m.senderId] || m.senderAvatarUrl,
      })),
    }));
  }, [isLiveMode, rt.groups, localGroups, avatarOverrides]);
  const reels = useMemo(() => {
    const base = isLiveMode ? rt.reels : localReels;
    if (Object.keys(avatarOverrides).length === 0) return base;
    return base.map((r) => ({
      ...r,
      authorAvatarUrl: avatarOverrides[r.authorId] || r.authorAvatarUrl,
    }));
  }, [isLiveMode, rt.reels, localReels, avatarOverrides]);
  const typingUserId = isLiveMode ? rt.typingThreadId : localTypingUserId;

  const currentUser = useMemo(() => {
    const base =
      isLiveMode && rt.fbUser
        ? users.find((u) => u.id === rt.fbUser!.uid) || users[0] || INITIAL_SELF_USER
        : users.find((u) => u.id === 'u-self') || INITIAL_SELF_USER;
    return {
      ...base,
      isOnline: selfOnline,
      lastActiveLabel: selfOnline ? 'Active now' : 'Away',
    };
  }, [isLiveMode, rt.fbUser, users, selfOnline]);

  const savedIds = useMemo(() => new Set(savedIdList), [savedIdList]);

  const unreadChatsCount = useMemo(
    () =>
      Object.values(chats).reduce(
        (sum, thread) => sum + (thread.archived ? 0 : thread.unreadCount || 0),
        0
      ),
    [chats]
  );

  const pendingRequestsCount = useMemo(
    () => users.filter((u) => u.relation === 'incoming_request').length,
    [users]
  );

  const onlineContacts = useMemo(
    () => users.filter((u) => u.id !== currentUser.id && u.isOnline),
    [users, currentUser.id]
  );

  // Persist local demo session state
  useEffect(() => {
    try {
      const payload: PersistedSocialState = {
        users: localUsers,
        stories: localStories,
        posts: localPosts,
        savedIds: localSavedIdList,
        chats: localChats,
        notes: localNotes,
        notifications: localNotifications,
        groups: localGroups,
        reels: localReels,
        themeMode,
      };
      localStorage.setItem(STORAGE_KEY, JSON.stringify(payload));
    } catch {
      // Ignore storage quota errors
    }
  }, [
    localUsers,
    localStories,
    localPosts,
    localSavedIdList,
    localChats,
    localNotes,
    localNotifications,
    localGroups,
    localReels,
    themeMode,
  ]);

  // Sync light/dark theme class and motion intensity on root element
  useEffect(() => {
    document.documentElement.classList.toggle('corex-light', themeMode === 'light');
  }, [themeMode]);

  useEffect(() => {
    document.documentElement.dataset.motion = smartPrefs.motionMode;
    try {
      localStorage.setItem(SMART_PREFS_KEY, JSON.stringify(smartPrefs));
    } catch {
      // Ignore storage errors
    }
  }, [smartPrefs]);

  useEffect(() => {
    try {
      localStorage.setItem(AVATAR_OVERRIDES_KEY, JSON.stringify(avatarOverrides));
    } catch {
      // Ignore storage errors
    }
  }, [avatarOverrides]);

  // Global "/" shortcut to open search when not typing in an input
  useEffect(() => {
    function onKeyDown(e: KeyboardEvent) {
      if (e.key !== '/' || e.metaKey || e.ctrlKey || e.altKey) return;
      const target = e.target as HTMLElement | null;
      const tag = target?.tagName?.toLowerCase();
      if (tag === 'input' || tag === 'textarea' || tag === 'select' || target?.isContentEditable) {
        return;
      }
      e.preventDefault();
      setSearchOpen(true);
    }
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  // Cleanup pending simulated reply timers and AI streams on unmount
  useEffect(() => {
    return () => {
      replyTimersRef.current.forEach((id) => window.clearTimeout(id));
      aiAbortRef.current?.abort();
    };
  }, []);

  useEffect(() => {
    saveAiModel(aiModel);
  }, [aiModel]);

  useEffect(() => {
    saveAiSpeed(aiSpeed);
  }, [aiSpeed]);

  function handleReplaySplash() {
    setSplashKey((k) => k + 1);
    setHeaderRevealKey((k) => k + 1);
    setShowSplash(true);
  }

  function handleReplayHeader() {
    setHeaderRevealKey((k) => k + 1);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  function handleSelectGroup(groupId: string | null) {
    setSelectedGroupId(groupId);
    if (groupId && !isLiveMode) {
      setLocalGroups((prev) =>
        prev.map((g) => (g.id === groupId ? { ...g, unreadActivityCount: 0 } : g))
      );
    }
  }

  function handleSelectTab(tab: SocialTab, targetProfileId?: string, targetGroupId?: string) {
    const returningHome = tab === 'home' && activeTab !== 'home';
    setActiveTab(tab);

    if (tab === 'profile') {
      setProfileUserId(targetProfileId || currentUser.id);
    } else if (tab === 'groups') {
      handleSelectGroup(targetGroupId ?? null);
    }

    if (returningHome) {
      setHeaderRevealKey((k) => k + 1);
    }

    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  function handleViewProfile(userId: string) {
    handleSelectTab('profile', userId);
  }

  function handleOpenGroupFromFeed(groupId: string) {
    handleSelectTab('groups', undefined, groupId);
  }

  async function resolveLiveConversation(targetId: string): Promise<Conversation | null> {
    if (!rt.myProfile) return null;
    const cleanId = targetId.trim();
    if (!cleanId) return null;
    if (rt.rawConversationsById[cleanId]) return rt.rawConversationsById[cleanId];

    const pairId = getPairId(rt.myProfile.uid, cleanId);
    if (rt.rawConversationsById[pairId]) return rt.rawConversationsById[pairId];

    let peer = rt.rawUsersById[cleanId];
    if (!peer) {
      const normalized = cleanId.replace(/^@/, '').toLowerCase();
      const matchedUi = users.find(
        (u) =>
          u.id === cleanId ||
          u.handle.replace(/^@/, '').toLowerCase() === normalized ||
          u.name.toLowerCase() === cleanId.toLowerCase()
      );
      if (matchedUi && rt.rawUsersById[matchedUi.id]) {
        peer = rt.rawUsersById[matchedUi.id];
      } else {
        const fetched = await fetchUserProfileById(cleanId);
        if (fetched) peer = fetched;
      }
    }
    if (!peer) return null;

    const realPairId = getPairId(rt.myProfile.uid, peer.uid);
    if (rt.rawConversationsById[realPairId]) return rt.rawConversationsById[realPairId];

    await ensureConversation(rt.myProfile, peer);
    const participants =
      rt.myProfile.uid < peer.uid ? [rt.myProfile.uid, peer.uid] : [peer.uid, rt.myProfile.uid];
    return {
      id: realPairId,
      participants,
      participantNames: {
        [rt.myProfile.uid]: rt.myProfile.displayName,
        [peer.uid]: peer.displayName,
      },
      participantPhotos: {
        [rt.myProfile.uid]: rt.myProfile.photoURL,
        [peer.uid]: peer.photoURL,
      },
      isGroup: false,
      themeColor: '#06B6D4',
      quickEmoji: '👍',
      nicknames: {},
      unreadBy: {},
      typingBy: {},
      mutedBy: {},
      pinnedBy: {},
      archivedBy: {},
      lastMessage: '',
      lastSenderId: rt.myProfile.uid,
    };
  }

  function handleOpenMessenger(threadId?: string) {
    if (isLiveMode && rt.myProfile) {
      setMessengerOpen(true);
      const candidate =
        threadId ||
        (activeChatUserId && rt.rawConversationsById[activeChatUserId] ? activeChatUserId : null) ||
        Object.keys(rt.chats)[0] ||
        users.find((u) => u.id !== currentUser.id)?.id ||
        null;

      if (candidate) {
        void resolveLiveConversation(candidate).then((conv) => {
          if (conv) setActiveChatUserId(conv.id);
        });
      }
      return;
    }

    const targetId =
      threadId || activeChatUserId || users.find((u) => u.id !== currentUser.id)?.id || null;
    if (targetId) {
      setActiveChatUserId(targetId);
      setLocalChats((prev) => {
        const existing = prev[targetId];
        if (!existing) {
          return {
            ...prev,
            [targetId]: {
              id: targetId,
              kind: 'direct',
              userId: targetId,
              unreadCount: 0,
              messages: [],
            },
          };
        }
        return {
          ...prev,
          [targetId]: { ...existing, unreadCount: 0 },
        };
      });
    }
    setMessengerOpen(true);
  }

  function handleSelectChatThread(threadId: string) {
    if (!threadId) {
      setActiveChatUserId(null);
      return;
    }
    if (isLiveMode && rt.myProfile) {
      void resolveLiveConversation(threadId).then((conv) => {
        if (conv) setActiveChatUserId(conv.id);
      });
      return;
    }

    setActiveChatUserId(threadId);
    setLocalChats((prev) => {
      const existing = prev[threadId];
      if (!existing) {
        return {
          ...prev,
          [threadId]: {
            id: threadId,
            kind: 'direct',
            userId: threadId,
            unreadCount: 0,
            messages: [],
          },
        };
      }
      return {
        ...prev,
        [threadId]: { ...existing, unreadCount: 0 },
      };
    });
  }

  function handleTypingChange(threadId: string, isTyping: boolean) {
    if (!isLiveMode || !rt.myProfile) return;
    const conv = rt.rawConversationsById[threadId];
    if (!conv) return;
    void setConversationTyping(conv, rt.myProfile.uid, isTyping);
  }

  function handleSendMessage(threadId: string, payload: SendMessagePayload) {
    if (isLiveMode && rt.myProfile) {
      const me = rt.myProfile;
      void resolveLiveConversation(threadId).then((conv) => {
        if (!conv) return;
        setActiveChatUserId(conv.id);
        return sendRichChatMessage(conv, me, {
          text: payload.text,
          msgType: payload.type || 'text',
          mediaUrl: payload.mediaUrl,
          fileName: payload.fileName,
          fileSize: payload.fileSize,
          audioDurationSec: payload.voiceDurationSec,
          stickerEmoji: payload.stickerEmoji,
          stickerLabel: payload.stickerLabel,
          stickerBg: payload.stickerBg,
          replyTo: payload.replyTo
            ? {
                id: payload.replyTo.id,
                text: payload.replyTo.text,
                sender: payload.replyTo.senderName,
              }
            : undefined,
        });
      });
      return;
    }

    const outgoingId = `m-${Date.now()}`;
    const threadSnapshot = localChats[threadId];
    const isGroup = threadSnapshot?.kind === 'group';
    const replyAuthor = isGroup
      ? users.find(
          (u) =>
            u.id !== currentUser.id &&
            (threadSnapshot?.memberIds?.includes(u.id) ?? true)
        ) || users[1]
      : users.find((u) => u.id === threadId);

    const newMsg: CorexMessage = {
      id: outgoingId,
      senderId: currentUser.id,
      senderName: currentUser.name,
      text: payload.text,
      createdAtLabel: 'Just now',
      type: payload.type || 'text',
      mediaUrl: payload.mediaUrl,
      fileName: payload.fileName,
      fileSize: payload.fileSize,
      voiceDurationSec: payload.voiceDurationSec,
      stickerEmoji: payload.stickerEmoji,
      stickerLabel: payload.stickerLabel,
      stickerBg: payload.stickerBg,
      replyTo: payload.replyTo,
      status: 'Sent',
    };

    setLocalChats((prev) => {
      const thread = prev[threadId] || {
        id: threadId,
        kind: 'direct',
        userId: threadId,
        unreadCount: 0,
        messages: [],
      };
      return {
        ...prev,
        [threadId]: {
          ...thread,
          unreadCount: 0,
          messages: [...thread.messages, newMsg],
        },
      };
    });

    // Delivered -> Typing -> Simulated Reply -> Seen (Local Preview only)
    const deliveredTimer = window.setTimeout(() => {
      setLocalChats((prev) => {
        const thread = prev[threadId];
        if (!thread) return prev;
        return {
          ...prev,
          [threadId]: {
            ...thread,
            messages: thread.messages.map((m) =>
              m.id === outgoingId ? { ...m, status: 'Delivered' } : m
            ),
          },
        };
      });
      setLocalTypingUserId(threadId);
    }, 320);

    const replyTimer = window.setTimeout(() => {
      const replyText =
        payload.type === 'voice'
          ? 'Got your voice clip — super clear audio!'
          : payload.type === 'video'
          ? 'Awesome video clip! Playback looks super smooth.'
          : payload.type === 'image'
          ? 'Love that shot! Contrast looks sharp.'
          : SIMULATED_REPLIES[Math.floor(Math.random() * SIMULATED_REPLIES.length)];

      setLocalChats((prev) => {
        const thread = prev[threadId];
        if (!thread) return prev;
        return {
          ...prev,
          [threadId]: {
            ...thread,
            messages: [
              ...thread.messages.map((m) =>
                m.id === outgoingId ? { ...m, status: 'Seen' as const } : m
              ),
              {
                id: `m-reply-${Date.now()}`,
                senderId: replyAuthor?.id || threadId,
                senderName: replyAuthor?.name || 'Member',
                text: replyText,
                createdAtLabel: 'Just now',
                type: 'text',
              },
            ],
          },
        };
      });
      setLocalTypingUserId((curr) => (curr === threadId ? null : curr));

      if (replyAuthor && !threadSnapshot?.muted) {
        setLocalNotifications((prev) => [
          {
            id: `notif-${Date.now()}`,
            actorName: replyAuthor.name,
            actorGradient: replyAuthor.avatarGradient,
            text: `replied: "${replyText.slice(0, 48)}${replyText.length > 48 ? '...' : ''}"`,
            createdAtLabel: 'Just now',
            read: true,
            targetTab: 'home',
          },
          ...prev,
        ]);
      }
    }, 1050);

    replyTimersRef.current.push(deliveredTimer, replyTimer);
  }

  function handleToggleMessageReaction(threadId: string, messageId: string, emoji: string) {
    if (isLiveMode && rt.myProfile) {
      const rawMsg = rt.rawActiveMessagesById[messageId];
      if (!rawMsg) return;
      void reactToMessage(threadId, rawMsg, emoji, rt.myProfile.uid);
      return;
    }

    setLocalChats((prev) => {
      const thread = prev[threadId];
      if (!thread) return prev;
      return {
        ...prev,
        [threadId]: {
          ...thread,
          messages: thread.messages.map((msg) => {
            if (msg.id !== messageId) return msg;
            const current = msg.reactions ? [...msg.reactions] : [];
            const idx = current.findIndex((r) => r.emoji === emoji);
            if (idx >= 0) {
              const target = current[idx];
              if (target.bySelf) {
                if (target.count <= 1) current.splice(idx, 1);
                else current[idx] = { ...target, bySelf: false, count: target.count - 1 };
              } else {
                current[idx] = { ...target, bySelf: true, count: target.count + 1 };
              }
            } else {
              current.push({ emoji, bySelf: true, count: 1 });
            }
            return { ...msg, reactions: current };
          }),
        },
      };
    });
  }

  function handleEditMessage(threadId: string, messageId: string, nextText: string) {
    if (isLiveMode && rt.myProfile) {
      void editChatMessage(threadId, messageId, nextText);
      return;
    }

    setLocalChats((prev) => {
      const thread = prev[threadId];
      if (!thread) return prev;
      return {
        ...prev,
        [threadId]: {
          ...thread,
          messages: thread.messages.map((m) =>
            m.id === messageId ? { ...m, text: nextText, edited: true } : m
          ),
        },
      };
    });
  }

  function handleDeleteMessage(
    threadId: string,
    messageId: string,
    mode: 'everyone' | 'self'
  ) {
    if (isLiveMode && rt.myProfile) {
      if (mode === 'everyone') {
        void unsendChatMessage(threadId, messageId);
      } else {
        const rawMsg = rt.rawActiveMessagesById[messageId];
        if (rawMsg) void hideChatMessageForSelf(threadId, rawMsg, rt.myProfile.uid);
      }
      return;
    }

    setLocalChats((prev) => {
      const thread = prev[threadId];
      if (!thread) return prev;
      return {
        ...prev,
        [threadId]: {
          ...thread,
          messages: thread.messages.map((m) =>
            m.id !== messageId
              ? m
              : mode === 'everyone'
              ? { ...m, unsent: true, text: '', reactions: [] }
              : { ...m, hiddenForSelf: true }
          ),
        },
      };
    });
  }

  function handleForwardMessage(targetThreadIds: string[], message: CorexMessage) {
    if (isLiveMode && rt.myProfile) {
      const me = rt.myProfile;
      void Promise.all(
        targetThreadIds.map(async (tid) => {
          const conv = await resolveLiveConversation(tid);
          if (!conv) return;
          return sendRichChatMessage(conv, me, {
            text: message.text,
            msgType: message.type || 'text',
            mediaUrl: message.mediaUrl,
            fileName: message.fileName,
            fileSize: message.fileSize,
            audioDurationSec: message.voiceDurationSec,
            stickerEmoji: message.stickerEmoji,
            stickerLabel: message.stickerLabel,
            stickerBg: message.stickerBg,
            forwarded: true,
          });
        })
      );
      return;
    }

    setLocalChats((prev) => {
      const next = { ...prev };
      targetThreadIds.forEach((tid) => {
        const thread = next[tid] || {
          id: tid,
          kind: 'direct' as const,
          userId: tid,
          unreadCount: 0,
          messages: [],
        };
        next[tid] = {
          ...thread,
          messages: [
            ...thread.messages,
            {
              ...message,
              id: `m-fwd-${Date.now()}-${tid}`,
              senderId: currentUser.id,
              senderName: currentUser.name,
              createdAtLabel: 'Just now',
              forwarded: true,
              status: 'Delivered',
              reactions: [],
            },
          ],
        };
      });
      return next;
    });
  }

  function handleUpdateThread(threadId: string, patch: Partial<CorexChatThread>) {
    if (isLiveMode && rt.myProfile) {
      const conv = rt.rawConversationsById[threadId];
      if (!conv) return;
      const uid = rt.myProfile.uid;
      const updates: Parameters<typeof updateConversationCustomization>[1] = {};
      if (patch.groupName !== undefined) updates.groupName = patch.groupName;
      if (patch.groupAvatarUrl !== undefined) updates.groupAvatarUrl = patch.groupAvatarUrl;
      if (patch.themeColor !== undefined) updates.themeColor = patch.themeColor;
      if (patch.quickEmoji !== undefined) updates.quickEmoji = patch.quickEmoji;
      if (patch.muted !== undefined) {
        updates.mutedBy = { ...(conv.mutedBy || {}), [uid]: patch.muted };
      }
      if (patch.pinned !== undefined) {
        updates.pinnedBy = { ...(conv.pinnedBy || {}), [uid]: patch.pinned };
      }
      if (patch.archived !== undefined) {
        updates.archivedBy = { ...(conv.archivedBy || {}), [uid]: patch.archived };
      }
      if ('nickname' in patch && !conv.isGroup) {
        const peerUid = conv.participants.find((p) => p !== uid);
        if (peerUid) {
          const nextNicknames = { ...(conv.nicknames || {}) };
          if (patch.nickname) nextNicknames[peerUid] = patch.nickname;
          else delete nextNicknames[peerUid];
          updates.nicknames = nextNicknames;
        }
      }
      void updateConversationCustomization(threadId, updates);
      return;
    }

    setLocalChats((prev) => {
      const thread = prev[threadId];
      if (!thread) return prev;
      return {
        ...prev,
        [threadId]: { ...thread, ...patch },
      };
    });
  }

  function handleDeleteThread(threadId: string) {
    if (isLiveMode) {
      void deleteConversation(threadId);
      if (activeChatUserId === threadId) setActiveChatUserId(null);
      return;
    }

    setLocalChats((prev) => {
      const next = { ...prev };
      delete next[threadId];
      return next;
    });
    if (activeChatUserId === threadId) {
      setActiveChatUserId(null);
    }
  }

  function handleCreateGroupChat(payload: {
    groupName: string;
    memberIds: string[];
    groupAvatarUrl: string;
  }) {
    if (isLiveMode && rt.myProfile) {
      const members = payload.memberIds
        .map((id) => rt.rawUsersById[id])
        .filter(Boolean);
      void createGroupConversation(
        rt.myProfile,
        members,
        payload.groupName,
        payload.groupAvatarUrl
      ).then((convId) => {
        if (convId) setActiveChatUserId(convId);
      });
      return;
    }

    const newId = `grp-chat-${Date.now()}`;
    const newThread: CorexChatThread = {
      id: newId,
      kind: 'group',
      userId: newId,
      groupName: payload.groupName,
      groupAvatarUrl: payload.groupAvatarUrl,
      memberIds: payload.memberIds,
      unreadCount: 0,
      pinned: true,
      themeColor: '#06B6D4',
      quickEmoji: '🚀',
      messages: [
        {
          id: `gm-init-${Date.now()}`,
          senderId: currentUser.id,
          senderName: currentUser.name,
          text: `Created group "${payload.groupName}"`,
          createdAtLabel: 'Just now',
          type: 'text',
          status: 'Seen',
        },
      ],
    };
    setLocalChats((prev) => ({ [newId]: newThread, ...prev }));
    setActiveChatUserId(newId);
  }

  function handleAcceptRequestThread(threadId: string) {
    if (isLiveMode && rt.myProfile) {
      const conv = rt.rawConversationsById[threadId];
      if (conv) {
        void updateConversationCustomization(threadId, {
          unreadBy: { ...(conv.unreadBy || {}), [rt.myProfile.uid]: false },
        });
      }
      return;
    }

    setLocalChats((prev) => {
      const thread = prev[threadId];
      if (!thread) return prev;
      return {
        ...prev,
        [threadId]: { ...thread, kind: 'direct', unreadCount: 0 },
      };
    });
  }

  function handleSaveSelfNote(payload: SaveNotePayload) {
    if (payload.song && payload.songUrl) {
      writeMusicCache(payload.song, {
        songUrl: payload.songUrl,
        songArtist: payload.songArtist,
        songArtwork: payload.songArtwork,
      });
    }

    if (isLiveMode && rt.myProfile) {
      const existingNote = rt.rawNotesByUid[rt.myProfile.uid] || null;
      void saveMessengerNote(
        rt.myProfile,
        { text: payload.text, emoji: payload.emoji, musicTrack: payload.song },
        existingNote
      );
      return;
    }

    setLocalNotes((prev) => [
      {
        id: `note-self-${Date.now()}`,
        userId: currentUser.id,
        text: payload.text,
        emoji: payload.emoji,
        song: payload.song,
        songUrl: payload.songUrl,
        songArtist: payload.songArtist,
        songArtwork: payload.songArtwork,
        createdAtLabel: 'Just now',
      },
      ...prev.filter((n) => n.userId !== currentUser.id),
    ]);
  }

  function handleClearSelfNote() {
    if (isLiveMode && rt.myProfile) {
      void deleteMessengerNote(rt.myProfile.uid);
      return;
    }

    setLocalNotes((prev) => prev.filter((n) => n.userId !== currentUser.id));
  }

  function handleReactToNote(noteUserId: string, emoji: string) {
    if (isLiveMode && rt.myProfile) {
      const rawNote = rt.rawNotesByUid[noteUserId];
      if (rawNote) {
        void toggleNoteReaction(rawNote, emoji, rt.myProfile);
      }
      return;
    }

    setLocalNotes((prev) =>
      prev.map((note) => {
        if (note.userId !== noteUserId) return note;
        const nextReactions: Record<string, string> = { ...(note.reactions || {}) };
        if (nextReactions[currentUser.id] === emoji) {
          delete nextReactions[currentUser.id];
        } else {
          nextReactions[currentUser.id] = emoji;
        }
        return { ...note, reactions: nextReactions };
      })
    );
  }

  function handleReplyToNote(
    noteUserId: string,
    replyText: string,
    alsoSendToMessenger = false
  ) {
    const cleanText = replyText.trim();
    if (!cleanText) return;

    const targetNote = notes.find((n) => n.userId === noteUserId);
    const targetOwner = users.find((u) => u.id === noteUserId);

    if (isLiveMode && rt.myProfile) {
      const rawNote = rt.rawNotesByUid[noteUserId];
      if (rawNote) {
        void addNoteReply(rawNote, cleanText, rt.myProfile).then(() => {
          void rt.refreshNoteReplies(noteUserId);
        });
      }
    } else {
      setLocalNotes((prev) =>
        prev.map((note) => {
          if (note.userId !== noteUserId) return note;
          const nextReply = {
            id: `nrep-${Date.now()}`,
            authorId: currentUser.id,
            authorName: currentUser.name,
            authorGradient: currentUser.avatarGradient,
            authorAvatarUrl: currentUser.avatarUrl,
            text: cleanText,
            createdAtLabel: 'Just now',
          };
          const existingReplies = note.replies || [];
          return {
            ...note,
            replies: [...existingReplies, nextReply],
            repliesCount: existingReplies.length + 1,
          };
        })
      );
    }

    if (alsoSendToMessenger && noteUserId !== currentUser.id) {
      const cleanId = (targetNote?.id || `note_${noteUserId}`).replace(/[^a-zA-Z0-9_-]/g, '_');
      const ownerFirst = (targetOwner?.name || 'Friend').split(' ')[0];
      const notePreview = targetNote
        ? `${targetNote.emoji} ${targetNote.text}`.slice(0, 80)
        : 'Shared a note';

      handleSendMessage(noteUserId, {
        text: cleanText,
        type: 'text',
        replyTo: {
          id: cleanId || 'note_reply',
          senderName: `${ownerFirst}'s note`,
          text: notePreview,
        },
      });
    }
  }

  function handleLogCall(threadId: string, mode: 'voice' | 'video', durationSec: number) {
    const mins = Math.floor(durationSec / 60);
    const secs = durationSec % 60;
    const label = `${mins}:${String(secs).padStart(2, '0')}`;
    const callText = `${mode === 'video' ? 'Video' : 'Voice'} call · ${label}`;

    if (isLiveMode && rt.myProfile) {
      const conv = rt.rawConversationsById[threadId];
      if (conv) {
        void sendRichChatMessage(conv, rt.myProfile, {
          text: callText,
          msgType: 'call',
        });
      }
      return;
    }

    setLocalChats((prev) => {
      const thread = prev[threadId];
      if (!thread) return prev;
      return {
        ...prev,
        [threadId]: {
          ...thread,
          messages: [
            ...thread.messages,
            {
              id: `m-call-${Date.now()}`,
              senderId: currentUser.id,
              senderName: currentUser.name,
              text: callText,
              createdAtLabel: 'Just now',
              type: 'call',
            },
          ],
        },
      };
    });
  }

  // Stories
  function handleAddStory(payload: CreateStoryPayload) {
    if (isLiveMode && rt.myProfile) {
      void createStory(rt.myProfile, payload);
      return;
    }

    const now = Date.now();
    const newStory: CorexStory = {
      id: `story-${now}`,
      authorId: currentUser.id,
      authorName: currentUser.name,
      authorVerified: currentUser.verified,
      authorGradient: currentUser.avatarGradient,
      authorAvatarUrl: currentUser.avatarUrl,
      mediaUrl: payload.mediaUrl,
      mediaType: payload.mediaType || (payload.mediaUrl ? 'image' : 'none'),
      bgGradient: payload.bgGradient,
      caption: payload.caption,
      fontStyle: payload.fontStyle,
      textAlign: payload.textAlign,
      sticker: payload.sticker,
      privacy: payload.privacy || 'friends',
      reactions: {},
      createdAtLabel: 'Just now',
      expiresAtMs: now + STORY_TTL_MS,
    };
    setLocalStories((prev) => [newStory, ...prev]);
  }

  function handleReactStory(storyId: string, emoji: string) {
    if (isLiveMode && rt.myProfile) {
      const rawStory = rt.rawStoriesById?.[storyId];
      if (rawStory) {
        void toggleStoryReaction(rawStory, emoji, rt.myProfile);
      }
      return;
    }

    setLocalStories((prev) =>
      prev.map((st) => {
        if (st.id !== storyId) return st;
        const nextReactions: Record<string, string> = { ...(st.reactions || {}) };
        if (nextReactions[currentUser.id] === emoji) {
          delete nextReactions[currentUser.id];
        } else {
          nextReactions[currentUser.id] = emoji;
        }
        return { ...st, reactions: nextReactions };
      })
    );
  }

  function handleDeleteStory(storyId: string) {
    if (isLiveMode && rt.myProfile) {
      void deleteStory(storyId);
      return;
    }
    setLocalStories((prev) => prev.filter((st) => st.id !== storyId));
  }

  function handleReplyToStory(story: CorexStory, text: string) {
    if (story.authorId === currentUser.id) return;
    const cleanReply = text.trim();
    if (!cleanReply) return;
    const storyPreview = story.caption
      ? story.caption.slice(0, 75)
      : story.mediaType === 'video'
      ? 'Shared a video story'
      : 'Shared a photo story';
    const cleanReplyId = story.id.replace(/[^a-zA-Z0-9_-]/g, '_');

    handleSendMessage(story.authorId, {
      text: cleanReply,
      type: 'text',
      replyTo: {
        id: cleanReplyId || 'story_reply',
        senderName: `${story.authorName.split(' ')[0]}'s story`,
        text: storyPreview,
      },
    });
  }

  // Posts
  function handlePublishPost(
    payload: {
      content: string;
      mediaUrl?: string;
      mediaType?: 'image' | 'video';
      feeling?: string;
      privacy: 'public' | 'friends';
      topic?: CommunityPostTopic;
      poll?: { question: string; options: string[] };
    },
    group?: CorexGroup
  ) {
    const resolvedMediaType: 'none' | 'image' | 'video' = payload.mediaUrl
      ? payload.mediaType || (isVideoMediaUrl(payload.mediaUrl) ? 'video' : 'image')
      : 'none';

    const isGroupStaffActor = Boolean(
      group &&
        (group.creatorId === currentUser.id ||
          group.myRole === 'admin' ||
          group.myRole === 'moderator')
    );
    const groupModStatus: 'approved' | 'pending' | undefined = group
      ? group.requirePostApproval && !isGroupStaffActor
        ? 'pending'
        : 'approved'
      : undefined;

    if (isLiveMode && rt.myProfile) {
      void createPost(rt.myProfile, {
        content: payload.content,
        mediaUrl: payload.mediaUrl,
        mediaType: resolvedMediaType,
        feeling: payload.feeling,
        visibility: payload.privacy,
        groupId: group?.id,
        groupName: group?.name,
        moderationStatus: groupModStatus,
        poll: payload.poll
          ? {
              question: payload.poll.question,
              options: payload.poll.options.map((label, idx) => ({
                id: `opt-${Date.now()}-${idx}`,
                label,
              })),
            }
          : undefined,
      });
      return;
    }

    const newPost: CorexPost = {
      id: `post-${Date.now()}`,
      authorId: currentUser.id,
      authorName: currentUser.name,
      authorVerified: currentUser.verified,
      authorGradient: currentUser.avatarGradient,
      authorAvatarUrl: currentUser.avatarUrl,
      authorBadge: currentUser.badge,
      authorStreakDays: currentUser.streakDays,
      groupId: group?.id,
      groupName: group?.name,
      topic: group ? payload.topic || 'Discussion' : undefined,
      moderationStatus: groupModStatus,
      content: payload.content,
      mediaUrl: payload.mediaUrl,
      mediaType: resolvedMediaType,
      feeling: payload.feeling,
      privacy: payload.privacy,
      createdAtLabel: 'Just now',
      myReaction: null,
      reactionCounts: emptyReactionCounts(),
      comments: [],
      sharesCount: 0,
      poll: payload.poll
        ? {
            question: payload.poll.question,
            options: payload.poll.options.map((label, idx) => ({
              id: `opt-${Date.now()}-${idx}`,
              label,
              votes: 0,
            })),
            votedOptionId: null,
          }
        : undefined,
    };

    setLocalPosts((prev) => [newPost, ...prev]);
  }

  function handleReactPost(postId: string, reaction: ReactionType | null) {
    if (isLiveMode && rt.myProfile) {
      const rawPost = rt.rawPostsById[postId];
      const uiPost = posts.find((p) => p.id === postId);
      if (!rawPost) return;
      if (reactingPostsRef.current.has(postId)) return;
      reactingPostsRef.current.add(postId);
      rt.applyOptimisticPostReaction(postId, reaction);
      void togglePostReaction(rawPost, reaction, uiPost?.myReaction || null, rt.myProfile).finally(
        () => {
          reactingPostsRef.current.delete(postId);
        }
      );
      return;
    }

    setLocalPosts((prev) =>
      prev.map((post) => {
        if (post.id !== postId) return post;
        const nextCounts = { ...post.reactionCounts };
        if (post.myReaction) {
          nextCounts[post.myReaction] = Math.max(0, (nextCounts[post.myReaction] || 0) - 1);
        }
        if (reaction) {
          nextCounts[reaction] = (nextCounts[reaction] || 0) + 1;
        }
        return {
          ...post,
          myReaction: reaction,
          reactionCounts: nextCounts,
        };
      })
    );
  }

  function handleTogglePostComments(postId: string, expanded: boolean) {
    setExpandedPostIds((prev) => {
      if (expanded) {
        return prev.includes(postId) ? prev : [...prev, postId];
      }
      return prev.filter((id) => id !== postId);
    });
    if (isLiveMode && expanded) {
      void rt.refreshPostComments(postId);
    }
  }

  function handleAddComment(postId: string, text: string, parentId?: string) {
    if (isLiveMode && rt.myProfile) {
      const rawPost = rt.rawPostsById[postId];
      if (!rawPost) return;
      setExpandedPostIds((prev) => (prev.includes(postId) ? prev : [...prev, postId]));
      void addPostComment(rawPost, text, rt.myProfile, parentId).then(() => {
        void rt.refreshPostComments(postId);
      });
      return;
    }

    setLocalPosts((prev) =>
      prev.map((post) => {
        if (post.id !== postId) return post;
        return {
          ...post,
          comments: [
            ...post.comments,
            {
              id: `c-${Date.now()}`,
              authorId: currentUser.id,
              authorName: currentUser.name,
              authorVerified: currentUser.verified,
              authorGradient: currentUser.avatarGradient,
              authorAvatarUrl: currentUser.avatarUrl,
              text,
              createdAtLabel: 'Just now',
              parentId,
            },
          ],
        };
      })
    );
  }

  function handleDeleteComment(postId: string, commentId: string) {
    if (isLiveMode) {
      void deletePostComment(postId, commentId).then(() => {
        void rt.refreshPostComments(postId);
      });
      return;
    }

    setLocalPosts((prev) =>
      prev.map((post) => {
        if (post.id !== postId) return post;
        return {
          ...post,
          comments: post.comments.filter(
            (c) => c.id !== commentId && c.parentId !== commentId
          ),
        };
      })
    );
  }

  function handleVotePoll(postId: string, optionId: string) {
    if (isLiveMode && rt.myProfile) {
      const rawPost = rt.rawPostsById[postId];
      if (!rawPost || rawPost.pollVotes?.[rt.myProfile.uid] === optionId) return;
      void voteOnPostPoll(postId, rt.myProfile.uid, optionId, rawPost.pollVotes);
      return;
    }

    setLocalPosts((prev) =>
      prev.map((post) => {
        if (post.id !== postId || !post.poll) return post;
        const previousVote = post.poll.votedOptionId;
        if (previousVote === optionId) return post;

        const nextOptions = post.poll.options.map((opt) => {
          if (opt.id === previousVote) {
            return { ...opt, votes: Math.max(0, opt.votes - 1) };
          }
          if (opt.id === optionId) {
            return { ...opt, votes: opt.votes + 1 };
          }
          return opt;
        });

        return {
          ...post,
          poll: {
            ...post.poll,
            options: nextOptions,
            votedOptionId: optionId,
          },
        };
      })
    );
  }

  function handleToggleSave(postId: string) {
    if (isLiveMode && rt.myProfile) {
      void toggleSavePost(rt.myProfile.uid, postId, savedIds.has(postId));
      return;
    }

    setLocalSavedIdList((prev) =>
      prev.includes(postId) ? prev.filter((id) => id !== postId) : [postId, ...prev]
    );
  }

  function handleDeleteOrHidePost(postId: string) {
    if (isLiveMode && rt.myProfile) {
      const rawPost = rt.rawPostsById[postId];
      const uiGrp = rawPost?.groupId ? groups.find((g) => g.id === rawPost.groupId) : undefined;
      const isGroupStaffActor = Boolean(
        uiGrp &&
          (uiGrp.creatorId === rt.myProfile.uid ||
            uiGrp.myRole === 'admin' ||
            uiGrp.myRole === 'moderator')
      );
      if (rawPost && (rawPost.authorId === rt.myProfile.uid || isGroupStaffActor)) {
        void deletePost(postId);
      } else {
        setHiddenLivePostIds((prev) => new Set(prev).add(postId));
      }
      return;
    }

    setLocalPosts((prev) => prev.filter((p) => p.id !== postId));
    setLocalSavedIdList((prev) => prev.filter((id) => id !== postId));
  }

  function handleRepost(original: CorexPost, quote: string) {
    if (isLiveMode && rt.myProfile) {
      void createPost(rt.myProfile, {
        content: quote,
        mediaType: 'none',
        visibility: 'public',
        sharedFrom: {
          authorName: original.authorName,
          content: original.content || original.sharedFrom?.content || '',
          mediaUrl: original.mediaUrl || original.sharedFrom?.mediaUrl,
        },
        repostOriginalId: original.id,
      });
      return;
    }

    const newPost: CorexPost = {
      id: `post-repost-${Date.now()}`,
      authorId: currentUser.id,
      authorName: currentUser.name,
      authorVerified: currentUser.verified,
      authorGradient: currentUser.avatarGradient,
      authorAvatarUrl: currentUser.avatarUrl,
      content: quote,
      privacy: 'public',
      createdAtLabel: 'Just now',
      myReaction: null,
      reactionCounts: emptyReactionCounts(),
      comments: [],
      sharesCount: 0,
      sharedFrom: {
        authorName: original.authorName,
        content: original.content || original.sharedFrom?.content || '',
        mediaUrl: original.mediaUrl || original.sharedFrom?.mediaUrl,
      },
    };

    setLocalPosts((prev) => [
      newPost,
      ...prev.map((p) =>
        p.id === original.id ? { ...p, sharesCount: p.sharesCount + 1 } : p
      ),
    ]);
  }

  function handleSharePostToMessenger(targetId: string, post: CorexPost, note?: string) {
    const cleanNote = note?.trim() || '';
    const mediaUrl = post.mediaUrl || post.sharedFrom?.mediaUrl;
    const isVid = isVideoMediaUrl(mediaUrl, post.mediaType);
    const baseSummary = post.content
      ? `${post.authorName}: ${post.content.slice(0, 180)}`
      : `Shared a ${isVid ? 'video' : 'post'} by ${post.authorName}`;
    const msgText = cleanNote ? `${cleanNote}\n${baseSummary}` : baseSummary;

    handleSendMessage(targetId, {
      text: msgText,
      type: mediaUrl ? (isVid ? 'video' : 'image') : 'text',
      mediaUrl,
    });

    if (isLiveMode && rt.myProfile) {
      if (rt.rawPostsById[post.id]) {
        void incrementPostShareCount(post.id);
      }
    } else {
      setLocalPosts((prev) =>
        prev.map((p) => (p.id === post.id ? { ...p, sharesCount: p.sharesCount + 1 } : p))
      );
    }
  }

  // Friends
  function handleAcceptFriendRequest(userId: string) {
    if (isLiveMode && rt.myProfile) {
      const friendship = rt.rawFriendshipsByPeerId[userId];
      if (friendship) {
        void acceptFriendRequest(friendship, rt.myProfile);
      }
      return;
    }

    const acceptedUser = localUsers.find((u) => u.id === userId);
    setLocalUsers((prev) =>
      prev.map((u) => {
        if (u.id === userId) return { ...u, relation: 'friend', isOnline: true };
        if (u.id === currentUser.id) return { ...u, friendsCount: u.friendsCount + 1 };
        return u;
      })
    );

    if (acceptedUser) {
      setLocalNotifications((prev) => [
        {
          id: `notif-${Date.now()}`,
          actorName: acceptedUser.name,
          actorGradient: acceptedUser.avatarGradient,
          text: 'is now connected with you on Corex.',
          createdAtLabel: 'Just now',
          read: false,
          targetTab: 'friends',
        },
        ...prev,
      ]);
    }
  }

  function handleDeleteFriendRequest(userId: string) {
    if (isLiveMode) {
      const friendship = rt.rawFriendshipsByPeerId[userId];
      if (friendship) void removeFriendship(friendship.id);
      return;
    }

    setLocalUsers((prev) =>
      prev.map((u) => (u.id === userId ? { ...u, relation: 'suggestion' } : u))
    );
  }

  function handleToggleAddFriend(userId: string) {
    if (isLiveMode && rt.myProfile) {
      const existing = rt.rawFriendshipsByPeerId[userId];
      if (existing) {
        void removeFriendship(existing.id);
      } else {
        const target = rt.rawUsersById[userId];
        if (target) void sendFriendRequest(rt.myProfile, target);
      }
      return;
    }

    setLocalUsers((prev) =>
      prev.map((u) => {
        if (u.id !== userId) return u;
        return {
          ...u,
          relation: u.relation === 'outgoing_request' ? 'suggestion' : 'outgoing_request',
        };
      })
    );
  }

  // Reels
  function handleToggleReelLike(reelId: string) {
    if (isLiveMode && rt.myProfile) {
      const uiReel = reels.find((r) => r.id === reelId);
      void toggleReelLike(reelId, rt.myProfile.uid, Boolean(uiReel?.liked));
      return;
    }

    setLocalReels((prev) =>
      prev.map((r) =>
        r.id === reelId
          ? {
              ...r,
              liked: !r.liked,
              likesCount: r.liked ? Math.max(0, r.likesCount - 1) : r.likesCount + 1,
            }
          : r
      )
    );
  }

  function handleToggleReelSave(reelId: string) {
    if (isLiveMode) {
      rt.toggleLocalReelSave(reelId);
      return;
    }

    setLocalReels((prev) =>
      prev.map((r) => (r.id === reelId ? { ...r, saved: !r.saved } : r))
    );
  }

  function handleAddReelComment(reelId: string, text: string) {
    if (isLiveMode && rt.myProfile) {
      void addReelComment(reelId, rt.myProfile, text).then(() => {
        void rt.refreshReelComments(reelId);
      });
      return;
    }

    setLocalReels((prev) =>
      prev.map((r) =>
        r.id === reelId
          ? {
              ...r,
              comments: [
                ...r.comments,
                {
                  id: `rc-${Date.now()}`,
                  authorName: currentUser.name,
                  text,
                  createdAtLabel: 'Just now',
                },
              ],
            }
          : r
      )
    );
  }

  function handleShareReel(payload: ShareReelPayload) {
    const { reel, target, caption, threadId, groupId } = payload;
    const cleanCaption = caption?.trim() || '';

    if (target === 'chat' && threadId) {
      const msgText = cleanCaption
        ? `${cleanCaption}\n🎬 Reel by ${reel.authorName}: ${reel.title}`
        : `🎬 Shared a Reel by ${reel.authorName}: ${reel.title}`;
      const hasVideo = Boolean(reel.videoUrl);
      handleSendMessage(threadId, {
        text: msgText,
        type: hasVideo ? 'video' : 'image',
        mediaUrl: reel.videoUrl || reel.posterUrl,
      });
      if (!isLiveMode) {
        setLocalReels((prev) =>
          prev.map((r) => (r.id === reel.id ? { ...r, sharesCount: r.sharesCount + 1 } : r))
        );
      }
      return;
    }

    const targetGroup =
      target === 'group' && groupId ? groups.find((g) => g.id === groupId) : undefined;

    if (isLiveMode && rt.myProfile) {
      const rawReel = rt.rawReelsById[reel.id];
      void shareReelToFeed(
        {
          id: reel.id,
          authorName: rawReel?.authorName || reel.authorName,
          title: rawReel?.title || reel.title,
          posterUrl: rawReel?.posterUrl || reel.posterUrl,
          videoUrl: rawReel?.videoUrl || reel.videoUrl,
          isCurated: !rawReel,
          customCaption: cleanCaption || undefined,
          groupId: targetGroup?.id,
          groupName: targetGroup?.name,
        },
        rt.myProfile
      );
      return;
    }

    setLocalReels((prev) =>
      prev.map((r) => (r.id === reel.id ? { ...r, sharesCount: r.sharesCount + 1 } : r))
    );

    const postContent = cleanCaption
      ? `${cleanCaption}\n\nShared a Reel by ${reel.authorName}: ${reel.title}`
      : `Shared a Reel by ${reel.authorName}: ${reel.title}`;

    const sharedReelPost: CorexPost = {
      id: `post-reel-${Date.now()}`,
      authorId: currentUser.id,
      authorName: currentUser.name,
      authorVerified: currentUser.verified,
      authorGradient: currentUser.avatarGradient,
      authorAvatarUrl: currentUser.avatarUrl,
      groupId: targetGroup?.id,
      groupName: targetGroup?.name,
      topic: targetGroup ? 'Discussion' : undefined,
      moderationStatus: targetGroup ? 'approved' : undefined,
      content: postContent,
      mediaUrl: reel.videoUrl || reel.posterUrl,
      mediaType: reel.videoUrl ? 'video' : 'image',
      privacy: 'public',
      createdAtLabel: 'Just now',
      myReaction: null,
      reactionCounts: emptyReactionCounts(),
      comments: [],
      sharesCount: 0,
    };

    setLocalPosts((prev) => [sharedReelPost, ...prev]);
  }

  async function handleCreateReel(payload: {
    title: string;
    category: CorexReel['category'];
    posterUrl: string;
    videoUrl?: string;
    audioName: string;
  }) {
    if (isLiveMode && rt.myProfile) {
      await createReel(rt.myProfile, {
        title: payload.title,
        category: payload.category,
        posterUrl: payload.posterUrl,
        videoUrl: payload.videoUrl,
        audioTitle: payload.audioName,
        durationSec: 24,
      });
      return;
    }

    const newReel: CorexReel = {
      id: `reel-${Date.now()}`,
      authorId: currentUser.id,
      authorName: currentUser.name,
      authorVerified: currentUser.verified,
      authorGradient: currentUser.avatarGradient,
      authorAvatarUrl: currentUser.avatarUrl,
      title: payload.title,
      audioName: payload.audioName,
      category: payload.category,
      durationSec: 24,
      posterUrl: payload.posterUrl,
      videoUrl: payload.videoUrl,
      palette: ['#22D3EE', '#8B5CF6', '#090A0F'],
      motif: 'aurora',
      likesCount: 1,
      liked: true,
      saved: false,
      sharesCount: 0,
      comments: [],
    };
    setLocalReels((prev) => [newReel, ...prev]);
  }

  // Communities & Groups
  function handleToggleJoinGroup(groupId: string) {
    if (isLiveMode && rt.myProfile) {
      const rawGrp = rt.rawGroupsById[groupId];
      const uiGrp = groups.find((g) => g.id === groupId);
      if (!rawGrp || !uiGrp) return;
      const status = uiGrp.membershipStatus || (uiGrp.joined ? 'active' : 'none');
      if (status === 'active' || status === 'pending') {
        void leaveGroup(rawGrp, rt.myProfile.uid, status).then(() => {
          void rt.refreshGroupMembership(groupId);
        });
      } else {
        void joinGroup(rawGrp, rt.myProfile).then(() => {
          void rt.refreshGroupMembership(groupId);
        });
      }
      return;
    }

    setLocalGroups((prev) =>
      prev.map((g) => {
        if (g.id !== groupId) return g;
        const status = g.membershipStatus || (g.joined ? 'active' : 'none');
        if (status === 'active') {
          return {
            ...g,
            joined: false,
            membershipStatus: 'none',
            myRole: null,
            membersCount: Math.max(1, g.membersCount - 1),
            members: (g.members || []).filter((m) => m.userId !== currentUser.id),
          };
        }
        if (status === 'pending') {
          return {
            ...g,
            joined: false,
            membershipStatus: 'none',
            myRole: null,
            members: (g.members || []).filter((m) => m.userId !== currentUser.id),
          };
        }
        if (g.privacy === 'private') {
          return {
            ...g,
            joined: false,
            membershipStatus: 'pending',
            myRole: null,
            members: [
              ...(g.members || []).filter((m) => m.userId !== currentUser.id),
              {
                userId: currentUser.id,
                name: currentUser.name,
                handle: currentUser.handle,
                avatarGradient: currentUser.avatarGradient,
                avatarUrl: currentUser.avatarUrl,
                role: 'member',
                status: 'pending',
                joinedAtLabel: 'Requested just now',
              },
            ],
          };
        }
        return {
          ...g,
          joined: true,
          membershipStatus: 'active',
          myRole: 'member',
          membersCount: g.membersCount + 1,
          members: [
            ...(g.members || []).filter((m) => m.userId !== currentUser.id),
            {
              userId: currentUser.id,
              name: currentUser.name,
              handle: currentUser.handle,
              avatarGradient: currentUser.avatarGradient,
              avatarUrl: currentUser.avatarUrl,
              role: 'member',
              status: 'active',
              joinedAtLabel: 'Just now',
            },
          ],
        };
      })
    );
  }

  function handleCreateGroup(payload: CommunityFormPayload) {
    if (isLiveMode && rt.myProfile) {
      void createGroup(rt.myProfile, {
        ...payload,
        channels: ['general', 'help-desk', 'showcase'],
      }).then((groupId) => {
        if (groupId) {
          void rt.refreshGroupMembership(groupId);
          handleSelectGroup(groupId);
        }
      });
      return;
    }

    const newGroup: CorexGroup = {
      id: `grp-${Date.now()}`,
      name: payload.name,
      category: payload.category,
      description: payload.description,
      coverUrl: payload.coverUrl,
      icon: payload.icon,
      accentColor: payload.accentColor,
      privacy: payload.privacy,
      creatorId: currentUser.id,
      requirePostApproval: payload.requirePostApproval,
      rules: payload.rules,
      channels: ['general', 'help-desk', 'showcase'],
      membersCount: 1,
      joined: true,
      membershipStatus: 'active',
      myRole: 'admin',
      createdAtLabel: 'Created just now',
      unreadActivityCount: 0,
      members: [
        {
          userId: currentUser.id,
          name: currentUser.name,
          handle: currentUser.handle,
          avatarGradient: currentUser.avatarGradient,
          avatarUrl: currentUser.avatarUrl,
          role: 'admin',
          status: 'active',
          joinedAtLabel: 'Founder',
        },
      ],
      channelMessages: [
        {
          id: `gcm-init-${Date.now()}`,
          channelId: 'general',
          senderId: currentUser.id,
          senderName: currentUser.name,
          senderGradient: currentUser.avatarGradient,
          senderAvatarUrl: currentUser.avatarUrl,
          text: `Welcome to ${payload.name}! Introduce yourself or share what you are building.`,
          createdAtLabel: 'Just now',
        },
      ],
      events: [],
      resources: [],
    };
    setLocalGroups((prev) => [newGroup, ...prev]);
    handleSelectGroup(newGroup.id);
  }

  function handleUpdateGroup(groupId: string, payload: CommunityFormPayload) {
    if (isLiveMode) {
      void updateGroupSettings(groupId, payload);
      return;
    }
    setLocalGroups((prev) =>
      prev.map((g) => (g.id === groupId ? { ...g, ...payload } : g))
    );
  }

  function handleSendGroupChannelMessage(
    groupId: string,
    channelId: string,
    text: string,
    mediaUrl?: string
  ) {
    if (isLiveMode && rt.myProfile) {
      void sendGroupChannelMessage(groupId, channelId, rt.myProfile, text, mediaUrl);
      return;
    }
    setLocalGroups((prev) =>
      prev.map((g) =>
        g.id === groupId
          ? {
              ...g,
              channelMessages: [
                ...(g.channelMessages || []),
                {
                  id: `gcm-${Date.now()}`,
                  channelId,
                  senderId: currentUser.id,
                  senderName: currentUser.name,
                  senderGradient: currentUser.avatarGradient,
                  senderAvatarUrl: currentUser.avatarUrl,
                  text: text || 'Shared a photo',
                  mediaUrl,
                  createdAtLabel: 'Just now',
                },
              ],
            }
          : g
      )
    );
  }

  function handleDeleteGroupChannelMessage(groupId: string, messageId: string) {
    if (isLiveMode) {
      void deleteGroupChannelMessage(groupId, messageId);
      return;
    }
    setLocalGroups((prev) =>
      prev.map((g) =>
        g.id === groupId
          ? {
              ...g,
              channelMessages: (g.channelMessages || []).filter((m) => m.id !== messageId),
            }
          : g
      )
    );
  }

  function handleAddGroupChannel(groupId: string, channelName: string) {
    const target = groups.find((g) => g.id === groupId);
    if (!target) return;
    const existing = target.channels || ['general'];
    if (existing.includes(channelName) || existing.length >= 8) return;
    const nextChannels = [...existing, channelName];

    if (isLiveMode) {
      void updateGroupSettings(groupId, { channels: nextChannels });
      return;
    }
    setLocalGroups((prev) =>
      prev.map((g) => (g.id === groupId ? { ...g, channels: nextChannels } : g))
    );
  }

  function handleCreateGroupEvent(
    groupId: string,
    payload: {
      title: string;
      description: string;
      dateTimeLabel: string;
      location: string;
      category: CorexGroupEvent['category'];
      coverUrl: string;
    }
  ) {
    if (isLiveMode && rt.myProfile) {
      const rawGrp = rt.rawGroupsById[groupId];
      if (rawGrp) void createGroupEvent(rawGrp, rt.myProfile, payload);
      return;
    }

    const newEvent: CorexGroupEvent = {
      id: `gev-${Date.now()}`,
      title: payload.title,
      description: payload.description,
      dateTimeLabel: payload.dateTimeLabel,
      location: payload.location,
      category: payload.category,
      coverUrl: payload.coverUrl,
      hostId: currentUser.id,
      hostName: currentUser.name,
      rsvps: { [currentUser.id]: 'going' },
    };
    setLocalGroups((prev) =>
      prev.map((g) =>
        g.id === groupId ? { ...g, events: [newEvent, ...(g.events || [])] } : g
      )
    );
  }

  function handleRsvpGroupEvent(groupId: string, eventId: string, status: GroupRsvpStatus) {
    if (isLiveMode && rt.myProfile) {
      const rawEv = (rt.rawGroupEventsById[groupId] || []).find((e) => e.id === eventId);
      if (rawEv) void rsvpGroupEvent(groupId, rawEv, rt.myProfile.uid, status);
      return;
    }
    setLocalGroups((prev) =>
      prev.map((g) =>
        g.id === groupId
          ? {
              ...g,
              events: (g.events || []).map((ev) =>
                ev.id === eventId
                  ? { ...ev, rsvps: { ...(ev.rsvps || {}), [currentUser.id]: status } }
                  : ev
              ),
            }
          : g
      )
    );
  }

  function handleDeleteGroupEvent(groupId: string, eventId: string) {
    if (isLiveMode) {
      void deleteGroupEvent(groupId, eventId);
      return;
    }
    setLocalGroups((prev) =>
      prev.map((g) =>
        g.id === groupId
          ? { ...g, events: (g.events || []).filter((ev) => ev.id !== eventId) }
          : g
      )
    );
  }

  function handleAddGroupResource(
    groupId: string,
    payload: {
      title: string;
      kind: CorexGroupResource['kind'];
      url: string;
      fileSize?: string;
    }
  ) {
    if (isLiveMode && rt.myProfile) {
      void addGroupResource(groupId, rt.myProfile, payload);
      return;
    }
    const newRes: CorexGroupResource = {
      id: `gres-${Date.now()}`,
      uploaderId: currentUser.id,
      uploaderName: currentUser.name,
      title: payload.title,
      kind: payload.kind,
      url: payload.url,
      fileSize: payload.fileSize,
      createdAtLabel: 'Just now',
    };
    setLocalGroups((prev) =>
      prev.map((g) =>
        g.id === groupId ? { ...g, resources: [newRes, ...(g.resources || [])] } : g
      )
    );
  }

  function handleDeleteGroupResource(groupId: string, resourceId: string) {
    if (isLiveMode) {
      void deleteGroupResource(groupId, resourceId);
      return;
    }
    setLocalGroups((prev) =>
      prev.map((g) =>
        g.id === groupId
          ? { ...g, resources: (g.resources || []).filter((r) => r.id !== resourceId) }
          : g
      )
    );
  }

  function handleApproveGroupMember(groupId: string, userId: string) {
    if (isLiveMode && rt.myProfile) {
      const rawGrp = rt.rawGroupsById[groupId];
      if (rawGrp) void approveGroupMember(rawGrp, userId, rt.myProfile);
      return;
    }
    setLocalGroups((prev) =>
      prev.map((g) => {
        if (g.id !== groupId) return g;
        return {
          ...g,
          membersCount: g.membersCount + 1,
          members: (g.members || []).map((m) =>
            m.userId === userId ? { ...m, status: 'active', joinedAtLabel: 'Approved just now' } : m
          ),
        };
      })
    );
  }

  function handleDeclineOrRemoveGroupMember(groupId: string, userId: string, wasActive: boolean) {
    if (isLiveMode) {
      const rawGrp = rt.rawGroupsById[groupId];
      if (rawGrp) void declineOrRemoveGroupMember(rawGrp, userId, wasActive);
      return;
    }
    setLocalGroups((prev) =>
      prev.map((g) => {
        if (g.id !== groupId) return g;
        return {
          ...g,
          membersCount: wasActive ? Math.max(1, g.membersCount - 1) : g.membersCount,
          members: (g.members || []).filter((m) => m.userId !== userId),
        };
      })
    );
  }

  function handleUpdateGroupMemberRole(groupId: string, userId: string, role: GroupRole) {
    if (isLiveMode) {
      void updateGroupMemberRole(groupId, userId, role);
      return;
    }
    setLocalGroups((prev) =>
      prev.map((g) =>
        g.id === groupId
          ? {
              ...g,
              members: (g.members || []).map((m) =>
                m.userId === userId ? { ...m, role } : m
              ),
            }
          : g
      )
    );
  }

  function handleInviteFriendToGroup(groupId: string, friendId: string) {
    if (isLiveMode && rt.myProfile) {
      const rawGrp = rt.rawGroupsById[groupId];
      if (rawGrp) void inviteFriendToGroup(rawGrp, friendId, rt.myProfile);
      return;
    }
    const targetUser = users.find((u) => u.id === friendId);
    const grp = groups.find((g) => g.id === groupId);
    if (targetUser && grp) {
      setLocalNotifications((prev) => [
        {
          id: `notif-inv-${Date.now()}`,
          actorName: targetUser.name,
          actorGradient: targetUser.avatarGradient,
          text: `received your invite to join ${grp.name}.`,
          createdAtLabel: 'Just now',
          read: true,
          targetTab: 'groups',
          targetGroupId: grp.id,
        },
        ...prev,
      ]);
    }
  }

  function handleTogglePinGroupPost(postId: string, nextPinned: boolean) {
    if (isLiveMode) {
      void pinOrModerateGroupPost(postId, { isPinned: nextPinned });
      return;
    }
    setLocalPosts((prev) =>
      prev.map((p) => (p.id === postId ? { ...p, isPinned: nextPinned } : p))
    );
  }

  function handleApprovePendingPost(postId: string) {
    if (isLiveMode) {
      void pinOrModerateGroupPost(postId, { moderationStatus: 'approved' });
      return;
    }
    setLocalPosts((prev) =>
      prev.map((p) => (p.id === postId ? { ...p, moderationStatus: 'approved' } : p))
    );
  }

  function handleDeclinePendingPost(postId: string) {
    if (isLiveMode) {
      void deletePost(postId);
      return;
    }
    setLocalPosts((prev) => prev.filter((p) => p.id !== postId));
  }

  // Profile
  function handleUpdateProfile(updates: {
    name: string;
    bio: string;
    location: string;
    coverUrl: string;
    avatarUrl?: string;
  }) {
    if (isLiveMode && rt.myProfile) {
      const uid = rt.myProfile.uid;
      const nextAvatar = (updates.avatarUrl || '').trim();
      const needsLocalOverride = nextAvatar.length > MAX_LENGTHS.AVATAR_URL;

      setAvatarOverrides((prev) => {
        const next = { ...prev };
        if (needsLocalOverride) {
          next[uid] = nextAvatar;
        } else {
          delete next[uid];
        }
        return next;
      });

      rt.updateLocalMyProfile({
        displayName: updates.name,
        bio: updates.bio,
        location: updates.location,
        coverURL: updates.coverUrl,
        ...(needsLocalOverride ? {} : { photoURL: nextAvatar }),
      });

      void updateUserProfileDetails(uid, {
        displayName: updates.name,
        bio: updates.bio,
        location: updates.location,
        coverURL: updates.coverUrl,
        ...(needsLocalOverride ? {} : { photoURL: nextAvatar }),
      });
      return;
    }

    setLocalUsers((prev) =>
      prev.map((u) =>
        u.id === currentUser.id
          ? {
              ...u,
              name: updates.name,
              bio: updates.bio,
              location: updates.location,
              coverUrl: updates.coverUrl,
              avatarUrl: updates.avatarUrl,
            }
          : u
      )
    );

    setLocalPosts((prev) =>
      prev.map((p) => {
        const updatedComments = p.comments.map((c) =>
          c.authorId === currentUser.id
            ? { ...c, authorName: updates.name, authorAvatarUrl: updates.avatarUrl }
            : c
        );
        if (p.authorId === currentUser.id) {
          return {
            ...p,
            authorName: updates.name,
            authorAvatarUrl: updates.avatarUrl,
            comments: updatedComments,
          };
        }
        return { ...p, comments: updatedComments };
      })
    );

    setLocalStories((prev) =>
      prev.map((s) =>
        s.authorId === currentUser.id
          ? { ...s, authorName: updates.name, authorAvatarUrl: updates.avatarUrl }
          : s
      )
    );

    setLocalReels((prev) =>
      prev.map((r) =>
        r.authorId === currentUser.id
          ? { ...r, authorName: updates.name, authorAvatarUrl: updates.avatarUrl }
          : r
      )
    );

    setLocalGroups((prev) =>
      prev.map((g) => ({
        ...g,
        members: g.members?.map((m) =>
          m.userId === currentUser.id
            ? { ...m, name: updates.name, avatarUrl: updates.avatarUrl }
            : m
        ),
        channelMessages: g.channelMessages?.map((m) =>
          m.senderId === currentUser.id
            ? { ...m, senderName: updates.name, senderAvatarUrl: updates.avatarUrl }
            : m
        ),
      }))
    );

    setLocalChats((prev) => {
      const next: Record<string, CorexChatThread> = {};
      for (const [tid, thread] of Object.entries(prev)) {
        next[tid] = {
          ...thread,
          messages: thread.messages.map((m) =>
            m.senderId === currentUser.id ? { ...m, senderName: updates.name } : m
          ),
        };
      }
      return next;
    });
  }

  function handleToggleTheme() {
    const next = themeMode === 'dark' ? 'light' : 'dark';
    setThemeMode(next);
    if (isLiveMode && rt.myProfile) {
      void updateThemePreference(rt.myProfile.uid, next);
    }
  }

  function handleResetSession() {
    const fresh = getDefaultState();
    setLocalUsers(fresh.users);
    setLocalStories(fresh.stories);
    setLocalPosts(fresh.posts);
    setLocalSavedIdList(fresh.savedIds);
    setLocalChats(fresh.chats);
    setLocalNotes(fresh.notes);
    setLocalNotifications(fresh.notifications);
    setLocalGroups(fresh.groups);
    setLocalReels(fresh.reels);
    setThemeMode('dark');
    setSelectedGroupId(null);
    setProfileUserId('u-self');
    localStorage.removeItem(STORAGE_KEY);
  }

  // Notifications
  function handleMarkNotificationRead(id: string) {
    if (isLiveMode) {
      void markNotificationRead(id);
      return;
    }

    setLocalNotifications((prev) =>
      prev.map((n) => (n.id === id ? { ...n, read: true } : n))
    );
  }

  function handleMarkAllNotificationsRead() {
    if (isLiveMode) {
      void markAllNotificationsRead(rt.rawNotifications);
      return;
    }

    setLocalNotifications((prev) => prev.map((n) => ({ ...n, read: true })));
  }

  function handleTogglePresence() {
    const next = !selfOnline;
    setSelfOnline(next);
    setLocalUsers((prev) =>
      prev.map((u) =>
        u.id === currentUser.id
          ? { ...u, isOnline: next, lastActiveLabel: next ? 'Active now' : 'Away' }
          : u
      )
    );
    if (isLiveMode && rt.myProfile) {
      void setUserOnlineStatus(rt.myProfile.uid, next);
    }
  }

  function handleQuickComposer(mode: 'post' | 'poll') {
    if (activeTab !== 'home') {
      setActiveTab('home');
    }
    setComposerFocusSignal({ mode, nonce: Date.now() });
  }

  function handleOpenSmartLab() {
    handleSelectTab('profile', currentUser.id);
    setRequestedProfileSubTab({ tab: 'settings', nonce: Date.now() });
  }

  function handleCreateSavedFolder(name: string) {
    const clean = name.trim();
    if (!clean) return;
    setSmartPrefs((prev) =>
      prev.savedFolders.includes(clean)
        ? prev
        : { ...prev, savedFolders: [...prev.savedFolders, clean] }
    );
  }

  function handleAssignSavedFolder(postId: string, folder: string) {
    setSmartPrefs((prev) => {
      const nextMap = { ...prev.savedPostFolderMap };
      if (!folder) delete nextMap[postId];
      else nextMap[postId] = folder;
      return { ...prev, savedPostFolderMap: nextMap };
    });
  }

  function handleStopAiStreaming() {
    aiAbortRef.current?.abort();
    aiAbortRef.current = null;
    setAiStreaming(false);
  }

  async function handleAskAi(promptText: string, overrideMode?: AiMode) {
    const cleanPrompt = promptText.trim();
    if (!cleanPrompt) return;

    const effectiveMode = overrideMode || aiMode;
    if (overrideMode && overrideMode !== aiMode) {
      setAiMode(overrideMode);
    }

    aiAbortRef.current?.abort();
    const controller = new AbortController();
    aiAbortRef.current = controller;

    const userMsgId = `ai-u-${Date.now()}`;
    const assistantMsgId = `ai-a-${Date.now() + 1}`;

    const historySnapshot = aiMessages
      .filter((m) => !m.error && m.text.trim())
      .slice(-10)
      .map((m) => ({ role: m.role, text: m.text }));

    setAiMessages((prev) => [
      ...prev,
      {
        id: userMsgId,
        role: 'user',
        text: cleanPrompt,
        createdAtLabel: 'Just now',
        mode: effectiveMode,
      },
      {
        id: assistantMsgId,
        role: 'assistant',
        text: '',
        createdAtLabel: 'Just now',
        mode: effectiveMode,
        modelId: aiModel,
      },
    ]);
    setAiDrawerOpen(true);
    setAiStreaming(true);

    const activeGroup = selectedGroupId
      ? groups.find((g) => g.id === selectedGroupId)
      : undefined;

    const contextPayload: CorexAiContextPayload = {
      userName: currentUser.name,
      activeTab,
      activeGroupName: activeGroup?.name,
      recentPosts: posts.slice(0, 8).map((p) => ({
        authorName: p.authorName,
        content: p.content,
        groupName: p.groupName,
        likesCount: Object.values(p.reactionCounts).reduce((a, b) => a + b, 0),
        commentsCount: p.comments.length,
      })),
      groupsSummary: groups.slice(0, 6).map((g) => ({
        name: g.name,
        category: g.category,
        membersCount: g.membersCount,
      })),
    };

    try {
      const response = await fetch('/api/ai/stream', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        signal: controller.signal,
        body: JSON.stringify({
          prompt: cleanPrompt,
          mode: effectiveMode,
          speed: aiSpeed,
          model: aiModel,
          history: historySnapshot,
          context: contextPayload,
        }),
      });

      if (!response.ok) {
        let errorMsg = `AI request failed (${response.status}).`;
        try {
          const errJson = (await response.json()) as { error?: string };
          if (errJson?.error) errorMsg = errJson.error;
        } catch {
          // Ignore JSON parse fallback
        }
        setAiMessages((prev) =>
          prev.map((m) =>
            m.id === assistantMsgId ? { ...m, text: errorMsg, error: true } : m
          )
        );
        return;
      }

      const reader = response.body?.getReader();
      if (!reader) {
        throw new Error('Streaming response body unavailable.');
      }

      const decoder = new TextDecoder();
      let buffer = '';
      let receivedAnyDelta = false;
      let receivedTerminalError = false;

      const processSseEvent = (evt: string) => {
        const lines = evt.split('\n');
        for (const line of lines) {
          if (!line.startsWith('data:')) continue;
          const jsonText = line.slice(5).trim();
          if (!jsonText) continue;
          try {
            const parsed = JSON.parse(jsonText) as {
              delta?: string;
              error?: string;
              done?: boolean;
            };
            if (parsed.error) {
              receivedTerminalError = true;
              setAiMessages((prev) =>
                prev.map((m) =>
                  m.id === assistantMsgId
                    ? { ...m, text: parsed.error || 'AI error.', error: true }
                    : m
                )
              );
              return;
            }
            if (parsed.delta) {
              receivedAnyDelta = true;
              setAiMessages((prev) =>
                prev.map((m) =>
                  m.id === assistantMsgId ? { ...m, text: m.text + parsed.delta } : m
                )
              );
            }
          } catch {
            // Ignore malformed partial SSE frames
          }
        }
      };

      while (true) {
        const { done, value } = await reader.read();
        if (done) break;
        buffer += decoder.decode(value, { stream: true });

        const events = buffer.split('\n\n');
        buffer = events.pop() || '';

        for (const evt of events) {
          processSseEvent(evt);
        }
      }

      if (buffer.trim()) {
        processSseEvent(buffer);
      }

      if (!receivedAnyDelta && !receivedTerminalError) {
        setAiMessages((prev) =>
          prev.map((m) =>
            m.id === assistantMsgId && !m.text.trim()
              ? {
                  ...m,
                  text: 'No response received from Corex AI. Please try again.',
                  error: true,
                }
              : m
          )
        );
      }
    } catch (err) {
      if ((err as { name?: string })?.name === 'AbortError') {
        return;
      }
      const message =
        err instanceof Error ? err.message : 'Unable to reach Corex AI service.';
      setAiMessages((prev) =>
        prev.map((m) =>
          m.id === assistantMsgId ? { ...m, text: message, error: true } : m
        )
      );
    } finally {
      if (aiAbortRef.current === controller) {
        aiAbortRef.current = null;
      }
      setAiStreaming(false);
    }
  }

  function handleQuickAiAction(action: QuickAiAction) {
    void handleAskAi(action.prompt, action.mode);
  }

  function handleRegenerateAi() {
    if (aiStreaming) return;
    const lastUser = [...aiMessages].reverse().find((m) => m.role === 'user');
    if (!lastUser) return;
    void handleAskAi(lastUser.text, lastUser.mode || aiMode);
  }

  function handleClearAiHistory() {
    if (aiStreaming) return;
    setAiMessages([]);
  }

  function handleInsertAiDraft(
    text: string,
    poll?: { question: string; options: string[] } | null
  ) {
    setAiDrawerOpen(false);
    if (activeTab !== 'home') {
      setActiveTab('home');
    }
    setComposerFocusSignal({
      mode: poll ? 'poll' : 'post',
      nonce: Date.now(),
      draftText: poll ? poll.question : text,
      draftPollOptions: poll?.options,
    });
  }

  function handlePublishAiDraft(
    text: string,
    poll?: { question: string; options: string[] } | null
  ) {
    handlePublishPost({
      content: poll ? poll.question : text,
      privacy: 'public',
      poll: poll || undefined,
    });
  }

  const viewedProfileUser =
    users.find((u) => u.id === profileUserId) || currentUser;

  const baseHomeFeedPosts = posts.filter((p) => !p.groupId);

  const homeCounts = {
    for_you: baseHomeFeedPosts.length,
    trending: baseHomeFeedPosts.length,
    polls: baseHomeFeedPosts.filter((p) => Boolean(p.poll)).length,
    media: baseHomeFeedPosts.filter((p) => Boolean(p.mediaUrl || p.sharedFrom?.mediaUrl)).length,
  };

  const displayedHomePosts = useMemo(() => {
    const scorePost = (p: CorexPost) => {
      const rx = Object.values(p.reactionCounts).reduce((a, b) => a + b, 0);
      return rx + p.comments.length * 2 + p.sharesCount * 3;
    };
    if (homeFilter === 'trending') {
      return [...baseHomeFeedPosts].sort((a, b) => scorePost(b) - scorePost(a));
    }
    if (homeFilter === 'polls') {
      return baseHomeFeedPosts.filter((p) => Boolean(p.poll));
    }
    if (homeFilter === 'media') {
      return baseHomeFeedPosts.filter((p) => Boolean(p.mediaUrl || p.sharedFrom?.mediaUrl));
    }
    return baseHomeFeedPosts;
  }, [baseHomeFeedPosts, homeFilter]);

  const rootPaddingClass =
    activeTab === 'reels'
      ? 'pb-16 md:pb-0'
      : smartPrefs.floatingBarEnabled && smartPrefs.aiBarEnabled
      ? 'pb-48 md:pb-36'
      : smartPrefs.floatingBarEnabled || smartPrefs.aiBarEnabled
      ? 'pb-36 md:pb-24'
      : 'pb-20 md:pb-10';

  return (
    <div
      className={`min-h-screen bg-[var(--cx-bg)] text-[var(--cx-text)] ${rootPaddingClass} relative overflow-x-hidden transition-colors`}
    >
      {/* Subtle dark-studio ambient atmospheric glow */}
      <div
        aria-hidden="true"
        className="pointer-events-none fixed inset-x-0 top-0 h-[440px] bg-[radial-gradient(ellipse_at_top,rgba(34,211,238,0.08)_0%,rgba(139,92,246,0.05)_38%,transparent_72%)]"
      />

      {showSplash && (
        <SplashScreen
          key={splashKey}
          appName={APP_NAME}
          tagline={APP_TAGLINE}
          onComplete={() => setShowSplash(false)}
        />
      )}

      <CorexSocialHeader
        activeTab={activeTab}
        onSelectTab={handleSelectTab}
        onOpenSearch={() => setSearchOpen(true)}
        onOpenMessenger={() => handleOpenMessenger()}
        unreadChatsCount={unreadChatsCount}
        notifications={notifications}
        onMarkNotificationRead={handleMarkNotificationRead}
        onMarkAllNotificationsRead={handleMarkAllNotificationsRead}
        pendingRequestsCount={pendingRequestsCount}
        titleActive={!showSplash}
        titleRevealKey={headerRevealKey}
        onReplaySplash={handleReplaySplash}
        onReplayHeader={handleReplayHeader}
        syncStatus={rt.syncStatus}
        isLiveMode={isLiveMode}
        currentUser={currentUser}
        onOpenAuth={() => {
          rt.setSignInError(null);
          setAuthModalOpen(true);
        }}
      />

      <main className="relative z-10">
        {activeTab === 'home' && (
          <div className="max-w-[1280px] mx-auto px-3 sm:px-6 pt-4 sm:pt-6 flex items-start gap-6">
            {/* Desktop Left Navigation & Profile Summary */}
            {!zenMode && (
              <aside className="hidden lg:flex flex-col gap-3 w-[236px] shrink-0 sticky top-20">
                <button
                  type="button"
                  onClick={() => handleViewProfile(currentUser.id)}
                  className="w-full p-3.5 rounded-2xl bg-[var(--cx-surface)] border border-[var(--cx-border)] hover:border-cyan-400/40 flex items-center gap-3 text-left transition-colors cursor-pointer"
                >
                  <CorexAvatar
                    name={currentUser.name}
                    gradient={currentUser.avatarGradient}
                    src={currentUser.avatarUrl}
                    size="md"
                    online={selfOnline}
                  />
                  <div className="min-w-0">
                    <div className="text-sm font-semibold text-[var(--cx-text)] truncate">
                      {currentUser.name}
                    </div>
                    <div className="text-xs text-[var(--cx-text-secondary)] truncate">
                      {currentUser.friendsCount} friends
                    </div>
                  </div>
                </button>

                <div className="rounded-2xl bg-[var(--cx-surface)] border border-[var(--cx-border)] p-2 space-y-1">
                  {[
                    { id: 'home' as const, label: 'News Feed', icon: Home },
                    { id: 'friends' as const, label: 'Friends', icon: Users, badge: pendingRequestsCount },
                    { id: 'reels' as const, label: 'Watch & Reels', icon: Film },
                    { id: 'groups' as const, label: 'Communities', icon: UsersRound },
                    { id: 'profile' as const, label: 'Saved & Profile', icon: Bookmark },
                  ].map((item) => {
                    const Icon = item.icon;
                    const active = activeTab === item.id;
                    return (
                      <button
                        key={item.label}
                        type="button"
                        onClick={() => handleSelectTab(item.id)}
                        className={`w-full min-h-[42px] px-3 rounded-xl flex items-center justify-between text-xs font-medium transition-colors cursor-pointer ${
                          active
                            ? 'bg-[#06B6D4]/15 text-[#22D3EE]'
                            : 'text-[var(--cx-text)] hover:bg-[var(--cx-surface-hover)]'
                        }`}
                      >
                        <span className="inline-flex items-center gap-2.5">
                          <Icon className="w-4 h-4 text-[#22D3EE]" />
                          {item.label}
                        </span>
                        {item.badge ? (
                          <span className="min-w-[18px] h-[18px] px-1 rounded-full bg-[#06B6D4] text-[#090A0F] text-[10px] font-bold flex items-center justify-center tabular-nums">
                            {item.badge}
                          </span>
                        ) : null}
                      </button>
                    );
                  })}
                </div>

                <button
                  type="button"
                  onClick={handleReplaySplash}
                  className="w-full min-h-[40px] px-3.5 rounded-xl bg-[var(--cx-surface)] border border-[var(--cx-border)] hover:border-cyan-400/40 text-xs font-medium text-[var(--cx-text-secondary)] hover:text-[var(--cx-text)] flex items-center justify-center gap-2 transition-colors cursor-pointer"
                >
                  <Play className="w-3.5 h-3.5 text-[#22D3EE]" />
                  <span>Replay Intro Splash</span>
                </button>
              </aside>
            )}

            {/* Center Feed */}
            <div
              className={`flex-1 min-w-0 ${
                zenMode ? 'max-w-[700px]' : 'max-w-[660px]'
              } mx-auto space-y-4`}
            >
              {zenMode ? (
                <div className="rounded-2xl bg-[var(--cx-surface)] border border-cyan-400/30 px-4 py-3 flex items-center justify-between gap-3">
                  <div className="flex items-center gap-2.5">
                    <div className="w-8 h-8 rounded-xl bg-[#06B6D4]/15 border border-cyan-400/30 flex items-center justify-center">
                      <Eye className="w-4 h-4 text-[#22D3EE]" />
                    </div>
                    <div>
                      <div className="font-display font-bold text-sm text-[var(--cx-text)]">
                        Zen Focus Mode
                      </div>
                      <div className="text-[11px] text-[var(--cx-text-secondary)]">
                        Distraction-free stream with sidebars & stories tucked away
                      </div>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => setZenMode(false)}
                    className="min-h-[34px] px-3 rounded-xl bg-[#06B6D4]/20 hover:bg-[#06B6D4]/30 border border-cyan-400/35 text-xs font-semibold text-[#22D3EE] cursor-pointer"
                  >
                    Exit Zen
                  </button>
                </div>
              ) : (
                <CorexStoriesBar
                  currentUser={currentUser}
                  stories={stories}
                  onAddStory={handleAddStory}
                  onReplyToStory={handleReplyToStory}
                  onReactStory={handleReactStory}
                  onDeleteStory={handleDeleteStory}
                  onViewProfile={handleViewProfile}
                />
              )}

              {/* Home Smart Child Bar */}
              <div
                role="tablist"
                aria-label="Home feed discovery modes"
                className="flex items-center gap-1.5 overflow-x-auto cx-scroll pb-0.5"
              >
                {[
                  { id: 'for_you' as const, label: 'For You', icon: Sparkles },
                  { id: 'trending' as const, label: 'Trending', icon: Flame },
                  { id: 'polls' as const, label: 'Polls & Debates', icon: BarChart3 },
                  { id: 'media' as const, label: 'Media & Photos', icon: ImageIcon },
                ].map((tab) => {
                  const Icon = tab.icon;
                  const active = homeFilter === tab.id;
                  return (
                    <button
                      key={tab.id}
                      type="button"
                      role="tab"
                      aria-selected={active}
                      onClick={() => setHomeFilter(tab.id)}
                      className={`min-h-[36px] px-3 rounded-xl text-xs font-semibold border inline-flex items-center gap-1.5 whitespace-nowrap transition-colors cursor-pointer ${
                        active
                          ? 'bg-[#06B6D4]/20 text-[#22D3EE] border-cyan-400/35'
                          : 'bg-[var(--cx-surface)] text-[var(--cx-text-secondary)] border-[var(--cx-border)] hover:text-[var(--cx-text)]'
                      }`}
                    >
                      <Icon className="w-3.5 h-3.5" />
                      <span>{tab.label}</span>
                      <span className="text-[10px] opacity-75 tabular-nums">
                        {homeCounts[tab.id]}
                      </span>
                    </button>
                  );
                })}
              </div>

              <CorexPostComposer
                currentUser={currentUser}
                focusSignal={composerFocusSignal}
                onPublishPost={(payload) => handlePublishPost(payload)}
                onViewProfile={handleViewProfile}
              />

              <div className="space-y-4">
                {displayedHomePosts.length === 0 ? (
                  <div className="rounded-2xl bg-[var(--cx-surface)] border border-[var(--cx-border)] p-10 text-center space-y-2.5">
                    <div className="font-display font-semibold text-sm text-[var(--cx-text)]">
                      No posts match this filter yet
                    </div>
                    <button
                      type="button"
                      onClick={() => setHomeFilter('for_you')}
                      className="min-h-[36px] px-3.5 rounded-xl bg-[#06B6D4]/20 border border-cyan-400/35 text-xs font-semibold text-[#22D3EE] cursor-pointer"
                    >
                      Show All Posts
                    </button>
                  </div>
                ) : (
                  displayedHomePosts.map((post) => (
                    <CorexPostCard
                      key={post.id}
                      post={post}
                      currentUser={currentUser}
                      users={users}
                      chats={chats}
                      isSaved={savedIds.has(post.id)}
                      doubleTapEnabled={smartPrefs.doubleTapLikeEnabled}
                      density={smartPrefs.density}
                      onReact={handleReactPost}
                      onAddComment={handleAddComment}
                      onDeleteComment={handleDeleteComment}
                      onVotePoll={handleVotePoll}
                      onToggleSave={handleToggleSave}
                      onDeleteOrHidePost={handleDeleteOrHidePost}
                      onRepost={handleRepost}
                      onShareToMessenger={handleSharePostToMessenger}
                      onViewProfile={handleViewProfile}
                      onOpenGroup={handleOpenGroupFromFeed}
                      onToggleComments={handleTogglePostComments}
                    />
                  ))
                )}
              </div>
            </div>

            {/* Desktop Right Sidebar: Online Contacts + Groups */}
            {!zenMode && (
              <aside className="hidden xl:flex flex-col gap-4 w-[256px] shrink-0 sticky top-20">
              <div className="rounded-2xl bg-[var(--cx-surface)] border border-[var(--cx-border)] p-3.5 space-y-2.5">
                <div className="flex items-center justify-between">
                  <h2 className="font-display font-semibold text-xs uppercase tracking-wider text-[var(--cx-text-secondary)]">
                    Active Contacts
                  </h2>
                  <button
                    type="button"
                    onClick={() => handleOpenMessenger()}
                    className="text-xs font-medium text-[#22D3EE] hover:underline cursor-pointer"
                  >
                    Open Chat
                  </button>
                </div>

                <div className="space-y-1">
                  {onlineContacts.map((contact) => (
                    <button
                      key={contact.id}
                      type="button"
                      onClick={() => handleOpenMessenger(contact.id)}
                      className="w-full p-2 rounded-xl hover:bg-[var(--cx-surface-hover)] flex items-center justify-between gap-2.5 text-left transition-colors cursor-pointer"
                    >
                      <div className="flex items-center gap-2.5 min-w-0">
                        <CorexAvatar
                          name={contact.name}
                          gradient={contact.avatarGradient}
                          src={contact.avatarUrl}
                          size="sm"
                          online
                        />
                        <div className="min-w-0">
                          <div className="text-xs font-semibold text-[var(--cx-text)] truncate">
                            {contact.name}
                          </div>
                          <div className="text-[11px] text-[var(--cx-text-secondary)] truncate">
                            {contact.location}
                          </div>
                        </div>
                      </div>
                      <MessageCircle className="w-3.5 h-3.5 text-[#22D3EE] shrink-0" />
                    </button>
                  ))}
                </div>
              </div>

              <div className="rounded-2xl bg-[var(--cx-surface)] border border-[var(--cx-border)] p-3.5 space-y-2.5">
                <div className="flex items-center justify-between">
                  <h2 className="font-display font-semibold text-xs uppercase tracking-wider text-[var(--cx-text-secondary)]">
                    Communities
                  </h2>
                  <button
                    type="button"
                    onClick={() => handleSelectTab('groups')}
                    className="text-xs font-medium text-[#22D3EE] hover:underline cursor-pointer"
                  >
                    See all
                  </button>
                </div>

                <div className="space-y-1.5">
                  {groups.slice(0, 3).map((group) => (
                    <button
                      key={group.id}
                      type="button"
                      onClick={() => handleOpenGroupFromFeed(group.id)}
                      className="w-full p-2 rounded-xl hover:bg-[var(--cx-surface-hover)] flex items-center gap-2.5 text-left transition-colors cursor-pointer"
                    >
                      <img
                        src={group.coverUrl}
                        alt={group.name}
                        referrerPolicy="no-referrer"
                        className="w-9 h-9 rounded-lg object-cover shrink-0 border border-white/10"
                      />
                      <div className="min-w-0">
                        <div className="text-xs font-semibold text-[var(--cx-text)] truncate">
                          {group.name}
                        </div>
                        <div className="text-[11px] text-[var(--cx-text-secondary)] truncate">
                          {group.membersCount.toLocaleString()} members
                        </div>
                      </div>
                    </button>
                  ))}
                </div>
              </div>
            {/* Desktop Right Sidebar End */}
            </aside>
            )}
          </div>
        )}

        {activeTab === 'friends' && (
          <CorexFriendsView
            users={users}
            currentUserId={currentUser.id}
            notes={notes}
            onReactToNote={handleReactToNote}
            onReplyToNote={handleReplyToNote}
            onAcceptRequest={handleAcceptFriendRequest}
            onDeleteRequest={handleDeleteFriendRequest}
            onToggleAddFriend={handleToggleAddFriend}
            onOpenChat={(userId) => handleOpenMessenger(userId)}
            onViewProfile={handleViewProfile}
          />
        )}

        {activeTab === 'reels' && (
          <CorexReelsView
            reels={reels}
            currentUser={currentUser}
            users={users}
            chats={chats}
            groups={groups}
            doubleTapEnabled={smartPrefs.doubleTapLikeEnabled}
            onToggleLike={handleToggleReelLike}
            onToggleSave={handleToggleReelSave}
            onAddComment={handleAddReelComment}
            onShareReel={handleShareReel}
            onCreateReel={handleCreateReel}
            onViewProfile={handleViewProfile}
          />
        )}

        {activeTab === 'groups' && (
          <CorexGroupsView
            groups={groups}
            users={users}
            selectedGroupId={selectedGroupId}
            onSelectGroup={handleSelectGroup}
            onToggleJoin={handleToggleJoinGroup}
            onCreateGroup={handleCreateGroup}
            onUpdateGroup={handleUpdateGroup}
            posts={posts}
            currentUser={currentUser}
            savedIds={savedIds}
            doubleTapEnabled={smartPrefs.doubleTapLikeEnabled}
            density={smartPrefs.density}
            onPublishGroupPost={(group, payload) => handlePublishPost(payload, group)}
            onReact={handleReactPost}
            onAddComment={handleAddComment}
            onDeleteComment={handleDeleteComment}
            onVotePoll={handleVotePoll}
            onToggleSave={handleToggleSave}
            onDeleteOrHidePost={handleDeleteOrHidePost}
            onRepost={handleRepost}
            onShareToMessenger={handleSharePostToMessenger}
            chats={chats}
            onToggleComments={handleTogglePostComments}
            onViewProfile={handleViewProfile}
            onSendChannelMessage={handleSendGroupChannelMessage}
            onDeleteChannelMessage={handleDeleteGroupChannelMessage}
            onAddChannel={handleAddGroupChannel}
            onCreateEvent={handleCreateGroupEvent}
            onRsvpEvent={handleRsvpGroupEvent}
            onDeleteEvent={handleDeleteGroupEvent}
            onAddResource={handleAddGroupResource}
            onDeleteResource={handleDeleteGroupResource}
            onApproveMember={handleApproveGroupMember}
            onDeclineOrRemoveMember={handleDeclineOrRemoveGroupMember}
            onUpdateMemberRole={handleUpdateGroupMemberRole}
            onInviteFriend={handleInviteFriendToGroup}
            onTogglePinPost={handleTogglePinGroupPost}
            onApprovePendingPost={handleApprovePendingPost}
            onDeclinePendingPost={handleDeclinePendingPost}
          />
        )}

        {activeTab === 'profile' && (
          <CorexProfileView
            profileUser={viewedProfileUser}
            currentUser={currentUser}
            posts={posts}
            notes={notes}
            onReactToNote={handleReactToNote}
            onReplyToNote={handleReplyToNote}
            savedIds={savedIds}
            themeMode={themeMode}
            doubleTapEnabled={smartPrefs.doubleTapLikeEnabled}
            onToggleDoubleTap={() =>
              setSmartPrefs((prev) => ({
                ...prev,
                doubleTapLikeEnabled: !prev.doubleTapLikeEnabled,
              }))
            }
            floatingBarEnabled={smartPrefs.floatingBarEnabled}
            onToggleFloatingBar={() =>
              setSmartPrefs((prev) => ({
                ...prev,
                floatingBarEnabled: !prev.floatingBarEnabled,
              }))
            }
            aiBarEnabled={smartPrefs.aiBarEnabled}
            onToggleAiBar={() =>
              setSmartPrefs((prev) => ({
                ...prev,
                aiBarEnabled: !prev.aiBarEnabled,
              }))
            }
            density={smartPrefs.density}
            onChangeDensity={(density) => setSmartPrefs((prev) => ({ ...prev, density }))}
            motionMode={smartPrefs.motionMode}
            onChangeMotionMode={(motionMode) => setSmartPrefs((prev) => ({ ...prev, motionMode }))}
            savedFolders={smartPrefs.savedFolders}
            savedPostFolderMap={smartPrefs.savedPostFolderMap}
            onCreateSavedFolder={handleCreateSavedFolder}
            onAssignSavedFolder={handleAssignSavedFolder}
            requestedSubTab={requestedProfileSubTab}
            onToggleTheme={handleToggleTheme}
            onUpdateProfile={handleUpdateProfile}
            onPublishPost={(payload) => handlePublishPost(payload)}
            onReact={handleReactPost}
            onAddComment={handleAddComment}
            onDeleteComment={handleDeleteComment}
            onVotePoll={handleVotePoll}
            onToggleSave={handleToggleSave}
            onDeleteOrHidePost={handleDeleteOrHidePost}
            onRepost={handleRepost}
            onShareToMessenger={handleSharePostToMessenger}
            users={users}
            chats={chats}
            onOpenChat={(userId) => handleOpenMessenger(userId)}
            onViewProfile={handleViewProfile}
            onReplaySplash={handleReplaySplash}
            onResetSession={handleResetSession}
            isLiveMode={isLiveMode}
            syncStatus={rt.syncStatus}
            userEmail={rt.fbUser?.email || undefined}
            onOpenAuth={() => {
              rt.setSignInError(null);
              setAuthModalOpen(true);
            }}
            onSignOut={() => void rt.handleSignOut()}
            onSeedStarter={() => void rt.handleSeedStarter()}
          />
        )}
      </main>

      <CorexSearchModal
        open={searchOpen}
        onClose={() => setSearchOpen(false)}
        users={users}
        posts={posts}
        groups={groups}
        onNavigateTab={handleSelectTab}
      />

      <CorexMessengerDrawer
        open={messengerOpen}
        onClose={() => setMessengerOpen(false)}
        currentUser={currentUser}
        users={users}
        chats={chats}
        notes={notes}
        activeThreadId={activeChatUserId}
        onSelectThread={handleSelectChatThread}
        onSendMessage={handleSendMessage}
        onToggleMessageReaction={handleToggleMessageReaction}
        onEditMessage={handleEditMessage}
        onDeleteMessage={handleDeleteMessage}
        onForwardMessage={handleForwardMessage}
        onUpdateThread={handleUpdateThread}
        onDeleteThread={handleDeleteThread}
        onCreateGroupChat={handleCreateGroupChat}
        onAcceptRequestThread={handleAcceptRequestThread}
        onSaveSelfNote={handleSaveSelfNote}
        onClearSelfNote={handleClearSelfNote}
        onReactToNote={handleReactToNote}
        onReplyToNote={handleReplyToNote}
        onLogCall={handleLogCall}
        typingThreadId={typingUserId}
        onTypingChange={handleTypingChange}
        onViewProfile={(userId) => {
          setMessengerOpen(false);
          handleViewProfile(userId);
        }}
        syncStatus={rt.syncStatus}
        isLiveMode={isLiveMode}
        onOpenAuth={() => {
          setMessengerOpen(false);
          rt.setSignInError(null);
          setAuthModalOpen(true);
        }}
      />

      <CorexAuthModal
        open={authModalOpen}
        loading={rt.authLoading}
        error={rt.signInError}
        onGoogleSignIn={() => void rt.handleGoogleSignIn()}
        onContinueLocal={() => {
          setDismissedAuthModal(true);
          setAuthModalOpen(false);
        }}
      />

      <CorexMobileNav
        activeTab={activeTab}
        onSelectTab={(tab) => handleSelectTab(tab)}
        pendingRequestsCount={pendingRequestsCount}
      />

      {smartPrefs.aiBarEnabled &&
        activeTab !== 'reels' &&
        !messengerOpen &&
        !searchOpen &&
        !showSplash &&
        !authModalOpen &&
        !aiDrawerOpen && (
          <CorexAiBar
            activeModel={aiModel}
            aiSpeed={aiSpeed}
            floatingCommandBarVisible={smartPrefs.floatingBarEnabled}
            isStreaming={aiStreaming}
            onOpenDrawer={() => setAiDrawerOpen(true)}
            onSubmitPrompt={(p) => void handleAskAi(p)}
            onQuickAction={handleQuickAiAction}
          />
        )}

      {smartPrefs.floatingBarEnabled &&
        activeTab !== 'reels' &&
        !messengerOpen &&
        !searchOpen &&
        !showSplash &&
        !aiDrawerOpen && (
          <CorexSmartCommandBar
            themeMode={themeMode}
            selfOnline={selfOnline}
            zenMode={zenMode}
            homeFilter={homeFilter}
            unreadChatsCount={unreadChatsCount}
            onQuickPost={() => handleQuickComposer('post')}
            onQuickPoll={() => handleQuickComposer('poll')}
            onOpenMessenger={() => handleOpenMessenger()}
            onToggleTheme={handleToggleTheme}
            onTogglePresence={handleTogglePresence}
            onToggleZenMode={() => setZenMode((z) => !z)}
            onChangeHomeFilter={(filter) => {
              setHomeFilter(filter);
              if (activeTab !== 'home') handleSelectTab('home');
            }}
            onReplaySplash={handleReplaySplash}
            onOpenSmartLab={handleOpenSmartLab}
            onOpenAiAssistant={() => setAiDrawerOpen(true)}
          />
        )}

      <CorexAiDrawer
        open={aiDrawerOpen}
        onClose={() => setAiDrawerOpen(false)}
        mode={aiMode}
        onChangeMode={setAiMode}
        activeModel={aiModel}
        onChangeModel={setAiModel}
        aiSpeed={aiSpeed}
        onChangeSpeed={setAiSpeed}
        messages={aiMessages}
        isStreaming={aiStreaming}
        userName={currentUser.name}
        onSendPrompt={(prompt, overrideMode) => void handleAskAi(prompt, overrideMode)}
        onStopStreaming={handleStopAiStreaming}
        onRegenerateLast={handleRegenerateAi}
        onClearHistory={handleClearAiHistory}
        onInsertDraft={handleInsertAiDraft}
        onPublishDraft={handlePublishAiDraft}
      />
    </div>
  );
}

export default function App() {
  return (
    <ErrorBoundary>
      <CorexSocialShell />
    </ErrorBoundary>
  );
}
