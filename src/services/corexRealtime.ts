import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { onAuthStateChanged, type User } from 'firebase/auth';
import {
  collection,
  doc,
  getDoc,
  getDocs,
  limit,
  onSnapshot,
  query,
  where,
} from 'firebase/firestore';
import { ASSETS } from '../constants/assets';
import type {
  CorexChatThread,
  CorexComment,
  CorexGroup,
  CorexGroupChannelMessage,
  CorexGroupEvent,
  CorexGroupMember,
  CorexGroupResource,
  CorexMessage,
  CorexMessageReaction,
  CorexNote,
  CorexNoteReply,
  CorexNotification,
  CorexPost,
  CorexReel,
  CorexStory,
  CorexUser,
  SocialTab,
} from '../data/corexSocialData';
import { auth, db, logOutUser, signInWithGoogle } from '../firebase';
import type {
  ChatMessage,
  CommentItem,
  Conversation,
  Friendship,
  Group,
  GroupChannelMessage,
  GroupEvent,
  GroupMember,
  GroupResource,
  MessengerNote,
  NoteReplyDoc,
  NotificationItem,
  Post,
  PostReaction,
  ReactionType,
  ReelComment,
  ReelDoc,
  Story,
  UserPrivateInfo,
  UserProfile,
} from '../types';
import {
  deleteStory,
  ensureUserProfile,
  formatRelativeTime,
  markConversationRead,
  populateStarterFeed,
  setUserOnlineStatus,
} from './fbService';

export const STORY_TTL_MS = 24 * 60 * 60 * 1000;

export type CloudSyncStatus = 'local' | 'connecting' | 'synced' | 'error';

const AVATAR_GRADIENTS = [
  'from-[#06B6D4] to-[#7C3AED]',
  'from-[#22D3EE] to-[#0284C7]',
  'from-[#8B5CF6] to-[#4F46E5]',
  'from-[#06B6D4] to-[#10B981]',
  'from-[#F59E0B] to-[#EA580C]',
  'from-[#EC4899] to-[#8B5CF6]',
  'from-[#14B8A6] to-[#0891B2]',
];

const REEL_PALETTES: [string, string, string][] = [
  ['#22D3EE', '#F59E0B', '#090A0F'],
  ['#06B6D4', '#8B5CF6', '#090A0F'],
  ['#38BDF8', '#6366F1', '#090A0F'],
];

const REEL_MOTIFS: CorexReel['motif'][] = ['waves', 'aurora', 'city', 'pulse'];

export function pickGradientForUid(uid: string): string {
  let hash = 0;
  for (let i = 0; i < uid.length; i++) {
    hash = (hash * 31 + uid.charCodeAt(i)) >>> 0;
  }
  return AVATAR_GRADIENTS[hash % AVATAR_GRADIENTS.length];
}

function toMillis(ts?: { toMillis?: () => number } | null): number {
  if (!ts || typeof ts.toMillis !== 'function') return 0;
  return ts.toMillis();
}

function makeHandle(displayName: string, uid: string): string {
  const slug = displayName
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '.')
    .replace(/^\.+|\.+$/g, '')
    .slice(0, 18);
  return `@${slug || 'corex'}.${uid.slice(0, 4).toLowerCase()}`;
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

function formatMessageTime(ts?: { toDate?: () => Date } | null): string {
  if (!ts || typeof ts.toDate !== 'function') return 'Just now';
  const date = ts.toDate();
  const diffSec = Math.max(0, Math.floor((Date.now() - date.getTime()) / 1000));
  if (diffSec < 60) return 'Just now';
  const now = new Date();
  const sameDay =
    date.getDate() === now.getDate() &&
    date.getMonth() === now.getMonth() &&
    date.getFullYear() === now.getFullYear();
  if (sameDay) {
    return date.toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' });
  }
  return date.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
}

interface UseCorexRealtimeParams {
  activeConvId: string | null;
  messengerOpen: boolean;
  expandedPostIds: string[];
  activeReelId: string | null;
  selectedGroupId?: string | null;
}

export function useCorexRealtime({
  activeConvId,
  messengerOpen,
  expandedPostIds,
  activeReelId,
  selectedGroupId = null,
}: UseCorexRealtimeParams) {
  const [authReady, setAuthReady] = useState(false);
  const [fbUser, setFbUser] = useState<User | null>(null);
  const [myProfile, setMyProfile] = useState<UserProfile | null>(null);
  const [privateInfo, setPrivateInfo] = useState<UserPrivateInfo | null>(null);
  const [authLoading, setAuthLoading] = useState(false);
  const [signInError, setSignInError] = useState<string | null>(null);
  const [syncStatus, setSyncStatus] = useState<CloudSyncStatus>('local');
  const [syncError, setSyncError] = useState<string | null>(null);

  // Raw Firestore collections
  const [rawUsers, setRawUsers] = useState<UserProfile[]>([]);
  const [rawPosts, setRawPosts] = useState<Post[]>([]);
  const [postsLoaded, setPostsLoaded] = useState(false);
  const [rawStories, setRawStories] = useState<Story[]>([]);
  const [rawFriendships, setRawFriendships] = useState<Friendship[]>([]);
  const [rawConversations, setRawConversations] = useState<Conversation[]>([]);
  const [rawActiveMessages, setRawActiveMessages] = useState<ChatMessage[]>([]);
  const [rawNotes, setRawNotes] = useState<MessengerNote[]>([]);
  const [rawNotifications, setRawNotifications] = useState<NotificationItem[]>([]);
  const [rawGroups, setRawGroups] = useState<Group[]>([]);
  const [rawReels, setRawReels] = useState<ReelDoc[]>([]);
  const [savedPostIds, setSavedPostIds] = useState<string[]>([]);

  // Per-item subcollection caches
  const [postCommentsById, setPostCommentsById] = useState<Record<string, CommentItem[]>>({});
  const [myPostReactions, setMyPostReactions] = useState<Record<string, ReactionType>>({});
  const [myGroupMemberships, setMyGroupMemberships] = useState<Record<string, GroupMember>>({});
  const [rawGroupMembersById, setRawGroupMembersById] = useState<Record<string, GroupMember[]>>({});
  const [rawGroupMessagesById, setRawGroupMessagesById] = useState<
    Record<string, GroupChannelMessage[]>
  >({});
  const [rawGroupEventsById, setRawGroupEventsById] = useState<Record<string, GroupEvent[]>>({});
  const [rawGroupResourcesById, setRawGroupResourcesById] = useState<
    Record<string, GroupResource[]>
  >({});
  const [likedReelIds, setLikedReelIds] = useState<Set<string>>(new Set());
  const [savedReelIds, setSavedReelIds] = useState<Set<string>>(new Set());
  const [reelCommentsById, setReelCommentsById] = useState<Record<string, ReelComment[]>>({});
  const [noteRepliesByUid, setNoteRepliesByUid] = useState<Record<string, NoteReplyDoc[]>>({});
  const [nowMs, setNowMs] = useState<number>(() => Date.now());

  const autoSeededRef = useRef(false);

  useEffect(() => {
    const id = window.setInterval(() => setNowMs(Date.now()), 60_000);
    return () => window.clearInterval(id);
  }, []);

  // 1. Auth state listener & presence bootstrap
  useEffect(() => {
    const unsub = onAuthStateChanged(auth, async (user) => {
      setFbUser(user);
      if (!user) {
        setMyProfile(null);
        setPrivateInfo(null);
        setSyncStatus('local');
        setSyncError(null);
        setAuthReady(true);
        autoSeededRef.current = false;
        return;
      }

      setSyncStatus('connecting');
      setSyncError(null);
      try {
        const { profile, privateInfo: priv } = await ensureUserProfile(user);
        setMyProfile(profile);
        setPrivateInfo(priv);
        setSyncStatus('synced');
      } catch (err) {
        const msg = err instanceof Error ? err.message : 'Unable to sync Corex profile.';
        setSyncError(msg);
        setSyncStatus('error');
      } finally {
        setAuthReady(true);
      }
    });

    return () => unsub();
  }, []);

  // 2. Presence visibility + unload handling
  useEffect(() => {
    const uid = fbUser?.uid;
    if (!uid || !myProfile) return;

    function handleVisibility() {
      if (!uid) return;
      void setUserOnlineStatus(uid, document.visibilityState === 'visible');
    }
    function handleBeforeUnload() {
      if (!uid) return;
      void setUserOnlineStatus(uid, false);
    }

    document.addEventListener('visibilitychange', handleVisibility);
    window.addEventListener('beforeunload', handleBeforeUnload);
    return () => {
      document.removeEventListener('visibilitychange', handleVisibility);
      window.removeEventListener('beforeunload', handleBeforeUnload);
    };
  }, [fbUser?.uid, myProfile]);

  // 3. Real-time Firestore collection listeners (only attached once verified user profile is ready)
  useEffect(() => {
    if (!authReady || !fbUser || !myProfile) {
      setRawUsers([]);
      setRawPosts([]);
      setPostsLoaded(false);
      setRawStories([]);
      setRawFriendships([]);
      setRawConversations([]);
      setRawNotes([]);
      setRawNotifications([]);
      setRawGroups([]);
      setRawReels([]);
      setSavedPostIds([]);
      return;
    }

    const uid = fbUser.uid;
    setSyncStatus('connecting');

    const onListenerError = (label: string) => (err: Error) => {
      console.error(`Firestore listener error (${label}):`, err);
      setSyncStatus('error');
      setSyncError(err.message || `Sync interrupted on ${label}`);
    };

    const markSynced = () => {
      setSyncStatus((curr) => (curr === 'error' ? curr : 'synced'));
    };

    const unsubMyProfile = onSnapshot(
      doc(db, 'users', uid),
      (snap) => {
        if (snap.exists()) {
          setMyProfile({ uid: snap.id, ...snap.data() } as UserProfile);
          markSynced();
        }
      },
      () => {
        // fallback handled by users collection listener
      }
    );

    const unsubUsers = onSnapshot(
      query(collection(db, 'users'), where('isPublicProfile', '==', true), limit(100)),
      (snap) => {
        const list = snap.docs.map((d) => ({ uid: d.id, ...d.data() } as UserProfile));
        setRawUsers(list);
        const meDoc = list.find((u) => u.uid === uid);
        if (meDoc) setMyProfile(meDoc);
        markSynced();
      },
      onListenerError('users')
    );

    const unsubPosts = onSnapshot(
      query(collection(db, 'posts'), where('visibility', 'in', ['public', 'friends']), limit(50)),
      (snap) => {
        const list = snap.docs
          .map((d) => ({ id: d.id, ...d.data() } as Post))
          .sort((a, b) => toMillis(b.createdAt) - toMillis(a.createdAt));
        setRawPosts(list);
        setPostsLoaded(true);
        markSynced();
      },
      onListenerError('posts')
    );

    const unsubStories = onSnapshot(
      query(collection(db, 'stories'), where('isPublic', '==', true), limit(40)),
      (snap) => {
        const now = Date.now();
        const all = snap.docs.map((d) => ({ id: d.id, ...d.data() } as Story));
        all.forEach((s) => {
          const created = toMillis(s.createdAt);
          if (s.authorId === uid && created > 0 && now - created >= STORY_TTL_MS) {
            void deleteStory(s.id).catch(() => {});
          }
        });
        const active = all
          .filter((s) => {
            const created = toMillis(s.createdAt);
            return created === 0 || now - created < STORY_TTL_MS;
          })
          .sort((a, b) => toMillis(b.createdAt) - toMillis(a.createdAt));
        setRawStories(active);
      },
      onListenerError('stories')
    );

    const unsubFriendships = onSnapshot(
      query(collection(db, 'friendships'), where('users', 'array-contains', uid), limit(60)),
      (snap) => {
        setRawFriendships(snap.docs.map((d) => ({ id: d.id, ...d.data() } as Friendship)));
      },
      onListenerError('friendships')
    );

    const unsubConversations = onSnapshot(
      query(collection(db, 'conversations'), where('participants', 'array-contains', uid), limit(40)),
      (snap) => {
        const list = snap.docs
          .map((d) => ({ id: d.id, ...d.data() } as Conversation))
          .sort((a, b) => toMillis(b.updatedAt) - toMillis(a.updatedAt));
        setRawConversations(list);
        markSynced();
      },
      onListenerError('conversations')
    );

    const unsubNotes = onSnapshot(
      query(collection(db, 'notes'), where('isPublic', '==', true), limit(40)),
      (snap) => {
        const list = snap.docs
          .map((d) => ({ id: d.id, ...d.data() } as MessengerNote))
          .sort((a, b) => toMillis(b.updatedAt) - toMillis(a.updatedAt));
        setRawNotes(list);
      },
      onListenerError('notes')
    );

    const unsubNotifications = onSnapshot(
      query(collection(db, 'notifications'), where('recipientId', '==', uid), limit(40)),
      (snap) => {
        const list = snap.docs
          .map((d) => ({ id: d.id, ...d.data() } as NotificationItem))
          .sort((a, b) => toMillis(b.createdAt) - toMillis(a.createdAt));
        setRawNotifications(list);
      },
      onListenerError('notifications')
    );

    const unsubGroups = onSnapshot(
      query(collection(db, 'groups'), where('isDiscoverable', '==', true), limit(30)),
      (snap) => {
        const list = snap.docs
          .map((d) => ({ id: d.id, ...d.data() } as Group))
          .sort((a, b) => toMillis(b.createdAt) - toMillis(a.createdAt));
        setRawGroups(list);
      },
      onListenerError('groups')
    );

    const unsubReels = onSnapshot(
      query(collection(db, 'reels'), where('isPublic', '==', true), limit(30)),
      (snap) => {
        const list = snap.docs
          .map((d) => ({ id: d.id, ...d.data() } as ReelDoc))
          .sort((a, b) => toMillis(b.createdAt) - toMillis(a.createdAt));
        setRawReels(list);
      },
      onListenerError('reels')
    );

    const unsubSaved = onSnapshot(
      query(collection(db, 'users', uid, 'saved'), where('userId', '==', uid), limit(50)),
      (snap) => {
        setSavedPostIds(snap.docs.map((d) => d.id));
      },
      onListenerError('saved')
    );

    return () => {
      unsubMyProfile();
      unsubUsers();
      unsubPosts();
      unsubStories();
      unsubFriendships();
      unsubConversations();
      unsubNotes();
      unsubNotifications();
      unsubGroups();
      unsubReels();
      unsubSaved();
    };
  }, [authReady, fbUser, myProfile?.uid]);

  // 4. Optional first-time starter feed population when Firestore has 0 posts
  useEffect(() => {
    if (!authReady || !fbUser || !myProfile || !privateInfo || !postsLoaded) return;
    if (autoSeededRef.current || privateInfo.seededStarter || rawPosts.length > 0) return;

    autoSeededRef.current = true;
    void populateStarterFeed(myProfile)
      .then(() => {
        setPrivateInfo((prev) => (prev ? { ...prev, seededStarter: true } : prev));
      })
      .catch(() => {
        // non-fatal
      });
  }, [authReady, fbUser, myProfile, privateInfo, postsLoaded, rawPosts.length]);

  // 5. Real-time active conversation messages listener
  useEffect(() => {
    if (!authReady || !fbUser || !myProfile || !activeConvId) {
      setRawActiveMessages([]);
      return;
    }

    const convExists = rawConversations.some((c) => c.id === activeConvId);
    if (!convExists) {
      setRawActiveMessages([]);
      return;
    }

    const q = query(
      collection(db, 'conversations', activeConvId, 'messages'),
      where('conversationId', '==', activeConvId),
      limit(100)
    );

    const unsub = onSnapshot(
      q,
      (snap) => {
        const list = snap.docs
          .map((d) => ({ id: d.id, ...d.data() } as ChatMessage))
          .sort((a, b) => toMillis(a.createdAt) - toMillis(b.createdAt));
        setRawActiveMessages(list);
      },
      (err) => {
        console.error('Firestore message listener error:', err);
      }
    );

    return () => unsub();
  }, [authReady, fbUser, myProfile?.uid, activeConvId, rawConversations]);

  // 6. Auto-sync read receipts outside of onSnapshot whenever active thread is open
  useEffect(() => {
    if (!messengerOpen || !fbUser || !activeConvId) return;
    const conv = rawConversations.find((c) => c.id === activeConvId);
    if (!conv) return;

    const hasUnreadFlag = Boolean(conv.unreadBy?.[fbUser.uid]);
    const hasUnseenMsgs = rawActiveMessages.some(
      (m) => m.senderId !== fbUser.uid && !m.seenBy?.[fbUser.uid]
    );
    if (hasUnreadFlag || hasUnseenMsgs) {
      void markConversationRead(conv, fbUser.uid, rawActiveMessages);
    }
  }, [messengerOpen, fbUser, activeConvId, rawConversations, rawActiveMessages]);

  // 7. Bounded fetch of post comments & user's own reaction for visible posts
  const postSyncSignature = useMemo(() => {
    const expandedKey = expandedPostIds.slice().sort().join(',');
    const postCountsKey = rawPosts
      .slice(0, 50)
      .map((p) => {
        const sumKey = Object.entries(p.reactionSummary || {})
          .sort(([a], [b]) => a.localeCompare(b))
          .map(([k, v]) => `${k}=${v || 0}`)
          .join(',');
        return `${p.id}:${p.commentsCount}:${p.likesCount}:${sumKey}`;
      })
      .join('|');
    return `${expandedKey}__${postCountsKey}`;
  }, [expandedPostIds, rawPosts]);

  useEffect(() => {
    if (!authReady || !fbUser || rawPosts.length === 0) return;
    let cancelled = false;

    async function syncPostSubcollections() {
      const targetPosts = rawPosts.slice(0, 50);
      const commentEntries: Record<string, CommentItem[]> = {};
      const reactionEntries: Record<string, ReactionType | null> = {};

      await Promise.all(
        targetPosts.map(async (p) => {
          const shouldFetchComments = p.commentsCount > 0 || expandedPostIds.includes(p.id);
          if (shouldFetchComments) {
            try {
              const snap = await getDocs(
                query(collection(db, 'posts', p.id, 'comments'), where('postId', '==', p.id), limit(50))
              );
              commentEntries[p.id] = snap.docs
                .map((d) => ({ id: d.id, ...d.data() } as CommentItem))
                .sort((a, b) => toMillis(a.createdAt) - toMillis(b.createdAt));
            } catch {
              // ignore individual comment fetch failure
            }
          }
          const hasReactions =
            p.likesCount > 0 ||
            Object.values(p.reactionSummary || {}).some((v) => (v || 0) > 0);
          if (hasReactions) {
            try {
              const reactSnap = await getDoc(doc(db, 'posts', p.id, 'reactions', fbUser!.uid));
              if (reactSnap.exists()) {
                const data = reactSnap.data() as PostReaction;
                reactionEntries[p.id] = data.type;
              } else {
                reactionEntries[p.id] = null;
              }
            } catch {
              // ignore individual reaction fetch failure
            }
          } else {
            reactionEntries[p.id] = null;
          }
        })
      );

      if (cancelled) return;
      setPostCommentsById((prev) => ({ ...prev, ...commentEntries }));
      setMyPostReactions((prev) => {
        const next = { ...prev };
        Object.entries(reactionEntries).forEach(([pid, val]) => {
          if (val) next[pid] = val;
          else delete next[pid];
        });
        return next;
      });
    }

    void syncPostSubcollections();
    return () => {
      cancelled = true;
    };
  }, [authReady, fbUser, postSyncSignature]);

  // 8. Check user membership across discoverable groups
  const groupIdsKey = useMemo(() => rawGroups.map((g) => g.id).join(','), [rawGroups]);

  const refreshGroupMembership = useCallback(
    async (groupId: string) => {
      if (!fbUser) return;
      try {
        const snap = await getDoc(doc(db, 'groups', groupId, 'members', fbUser.uid));
        setMyGroupMemberships((prev) => {
          const next = { ...prev };
          if (snap.exists()) {
            next[groupId] = { id: snap.id, ...snap.data() } as GroupMember;
          } else {
            delete next[groupId];
          }
          return next;
        });
      } catch {
        // ignore
      }
    },
    [fbUser]
  );

  useEffect(() => {
    if (!authReady || !fbUser || rawGroups.length === 0) {
      setMyGroupMemberships({});
      return;
    }
    let cancelled = false;

    async function loadGroupMemberships() {
      const entries: Record<string, GroupMember> = {};
      await Promise.all(
        rawGroups.slice(0, 30).map(async (g) => {
          try {
            const snap = await getDoc(doc(db, 'groups', g.id, 'members', fbUser!.uid));
            if (snap.exists()) {
              entries[g.id] = { id: snap.id, ...snap.data() } as GroupMember;
            }
          } catch {
            // ignore
          }
        })
      );
      if (!cancelled) setMyGroupMemberships(entries);
    }

    void loadGroupMemberships();
    return () => {
      cancelled = true;
    };
  }, [authReady, fbUser, groupIdsKey]);

  // 8b. Real-time listeners for selected community (members, channel messages, events, resources)
  const selectedRawGroup = useMemo(
    () => (selectedGroupId ? rawGroups.find((g) => g.id === selectedGroupId) || null : null),
    [rawGroups, selectedGroupId]
  );

  const selectedGroupMembershipStatus = useMemo(() => {
    if (!selectedGroupId || !fbUser) return 'none';
    if (selectedRawGroup?.creatorId === fbUser.uid) return 'active';
    const mem = myGroupMemberships[selectedGroupId];
    if (!mem) return 'none';
    return mem.status === 'pending' ? 'pending' : 'active';
  }, [selectedGroupId, fbUser, selectedRawGroup?.creatorId, myGroupMemberships]);

  useEffect(() => {
    if (!authReady || !fbUser || !myProfile || !selectedGroupId || !selectedRawGroup) {
      return;
    }

    const uid = fbUser.uid;
    const canReadContent =
      selectedRawGroup.privacy === 'public' ||
      selectedRawGroup.creatorId === uid ||
      selectedGroupMembershipStatus === 'active';

    const unsubMembers = onSnapshot(
      query(
        collection(db, 'groups', selectedGroupId, 'members'),
        where('groupId', '==', selectedGroupId),
        limit(60)
      ),
      (snap) => {
        const list = snap.docs.map((d) => ({ id: d.id, ...d.data() } as GroupMember));
        setRawGroupMembersById((prev) => ({ ...prev, [selectedGroupId]: list }));
        const selfMem = list.find((m) => m.userId === uid);
        setMyGroupMemberships((prev) => {
          const next = { ...prev };
          if (selfMem) next[selectedGroupId] = selfMem;
          else delete next[selectedGroupId];
          return next;
        });
      },
      () => {
        // ignore non-fatal member listener errors
      }
    );

    if (!canReadContent) {
      setRawGroupMessagesById((prev) => ({ ...prev, [selectedGroupId]: [] }));
      setRawGroupEventsById((prev) => ({ ...prev, [selectedGroupId]: [] }));
      setRawGroupResourcesById((prev) => ({ ...prev, [selectedGroupId]: [] }));
      return () => {
        unsubMembers();
      };
    }

    const unsubMessages = onSnapshot(
      query(
        collection(db, 'groups', selectedGroupId, 'messages'),
        where('groupId', '==', selectedGroupId),
        limit(80)
      ),
      (snap) => {
        const list = snap.docs
          .map((d) => ({ id: d.id, ...d.data() } as GroupChannelMessage))
          .sort((a, b) => toMillis(a.createdAt) - toMillis(b.createdAt));
        setRawGroupMessagesById((prev) => ({ ...prev, [selectedGroupId]: list }));
      },
      () => {
        // ignore
      }
    );

    const unsubEvents = onSnapshot(
      query(
        collection(db, 'groups', selectedGroupId, 'events'),
        where('groupId', '==', selectedGroupId),
        limit(30)
      ),
      (snap) => {
        const list = snap.docs
          .map((d) => ({ id: d.id, ...d.data() } as GroupEvent))
          .sort((a, b) => toMillis(b.createdAt) - toMillis(a.createdAt));
        setRawGroupEventsById((prev) => ({ ...prev, [selectedGroupId]: list }));
      },
      () => {
        // ignore
      }
    );

    const unsubResources = onSnapshot(
      query(
        collection(db, 'groups', selectedGroupId, 'resources'),
        where('groupId', '==', selectedGroupId),
        limit(40)
      ),
      (snap) => {
        const list = snap.docs
          .map((d) => ({ id: d.id, ...d.data() } as GroupResource))
          .sort((a, b) => toMillis(b.createdAt) - toMillis(a.createdAt));
        setRawGroupResourcesById((prev) => ({ ...prev, [selectedGroupId]: list }));
      },
      () => {
        // ignore
      }
    );

    return () => {
      unsubMembers();
      unsubMessages();
      unsubEvents();
      unsubResources();
    };
  }, [
    authReady,
    fbUser,
    myProfile?.uid,
    selectedGroupId,
    selectedRawGroup?.id,
    selectedRawGroup?.privacy,
    selectedRawGroup?.creatorId,
    selectedGroupMembershipStatus,
  ]);

  // 9. Check reel likes & active reel comments
  const reelsSignature = useMemo(
    () => rawReels.map((r) => `${r.id}:${r.commentsCount}:${r.likesCount}`).join('|'),
    [rawReels]
  );

  useEffect(() => {
    if (!authReady || !fbUser || rawReels.length === 0) return;
    let cancelled = false;

    async function syncReelsMeta() {
      const liked = new Set<string>();
      const commentsMap: Record<string, ReelComment[]> = {};

      await Promise.all(
        rawReels.slice(0, 20).map(async (r) => {
          if (r.likesCount > 0) {
            try {
              const likeSnap = await getDoc(doc(db, 'reels', r.id, 'likes', fbUser!.uid));
              if (likeSnap.exists()) liked.add(r.id);
            } catch {
              // ignore
            }
          }
          if (r.commentsCount > 0 || r.id === activeReelId) {
            try {
              const cSnap = await getDocs(
                query(collection(db, 'reels', r.id, 'comments'), where('reelId', '==', r.id), limit(50))
              );
              commentsMap[r.id] = cSnap.docs
                .map((d) => ({ id: d.id, ...d.data() } as ReelComment))
                .sort((a, b) => toMillis(a.createdAt) - toMillis(b.createdAt));
            } catch {
              // ignore
            }
          }
        })
      );

      if (cancelled) return;
      setLikedReelIds(liked);
      setReelCommentsById((prev) => ({ ...prev, ...commentsMap }));
    }

    void syncReelsMeta();
    return () => {
      cancelled = true;
    };
  }, [authReady, fbUser, reelsSignature, activeReelId]);

  const refreshPostComments = useCallback(async (postId: string) => {
    try {
      const snap = await getDocs(
        query(collection(db, 'posts', postId, 'comments'), where('postId', '==', postId), limit(50))
      );
      const list = snap.docs
        .map((d) => ({ id: d.id, ...d.data() } as CommentItem))
        .sort((a, b) => toMillis(a.createdAt) - toMillis(b.createdAt));
      setPostCommentsById((prev) => ({ ...prev, [postId]: list }));
    } catch {
      // ignore
    }
  }, []);

  const refreshReelComments = useCallback(async (reelId: string) => {
    try {
      const snap = await getDocs(
        query(collection(db, 'reels', reelId, 'comments'), where('reelId', '==', reelId), limit(50))
      );
      const list = snap.docs
        .map((d) => ({ id: d.id, ...d.data() } as ReelComment))
        .sort((a, b) => toMillis(a.createdAt) - toMillis(b.createdAt));
      setReelCommentsById((prev) => ({ ...prev, [reelId]: list }));
    } catch {
      // ignore
    }
  }, []);

  const refreshNoteReplies = useCallback(async (noteUid: string) => {
    if (!noteUid) return;
    try {
      const snap = await getDocs(
        query(collection(db, 'notes', noteUid, 'replies'), where('noteUid', '==', noteUid), limit(40))
      );
      const list = snap.docs
        .map((d) => ({ id: d.id, ...d.data() } as NoteReplyDoc))
        .sort((a, b) => toMillis(a.createdAt) - toMillis(b.createdAt));
      setNoteRepliesByUid((prev) => ({ ...prev, [noteUid]: list }));
    } catch {
      // ignore
    }
  }, []);

  const notesSignature = useMemo(
    () => rawNotes.map((n) => `${n.uid}:${n.repliesCount || 0}`).join('|'),
    [rawNotes]
  );

  useEffect(() => {
    if (!authReady || !fbUser || rawNotes.length === 0) {
      setNoteRepliesByUid({});
      return;
    }
    let cancelled = false;
    async function syncNoteReplies() {
      const next: Record<string, NoteReplyDoc[]> = {};
      await Promise.all(
        rawNotes.slice(0, 20).map(async (n) => {
          if (!n.repliesCount || n.repliesCount <= 0) return;
          try {
            const snap = await getDocs(
              query(collection(db, 'notes', n.uid, 'replies'), where('noteUid', '==', n.uid), limit(40))
            );
            next[n.uid] = snap.docs
              .map((d) => ({ id: d.id, ...d.data() } as NoteReplyDoc))
              .sort((a, b) => toMillis(a.createdAt) - toMillis(b.createdAt));
          } catch {
            // ignore
          }
        })
      );
      if (!cancelled) setNoteRepliesByUid((prev) => ({ ...prev, ...next }));
    }
    void syncNoteReplies();
    return () => {
      cancelled = true;
    };
  }, [authReady, fbUser, notesSignature]);

  // --- Mappers to UI domain types ---
  const rawUsersById = useMemo(() => {
    const map: Record<string, UserProfile> = {};
    rawUsers.forEach((u) => {
      map[u.uid] = u;
    });
    if (myProfile) {
      map[myProfile.uid] = myProfile;
    }
    return map;
  }, [rawUsers, myProfile]);

  const rawFriendshipsByPeerId = useMemo(() => {
    const map: Record<string, Friendship> = {};
    if (!fbUser) return map;
    rawFriendships.forEach((f) => {
      const peerId = f.users.find((id) => id !== fbUser.uid);
      if (peerId) map[peerId] = f;
    });
    return map;
  }, [rawFriendships, fbUser]);

  const rawConversationsById = useMemo(() => {
    const map: Record<string, Conversation> = {};
    rawConversations.forEach((c) => {
      map[c.id] = c;
    });
    return map;
  }, [rawConversations]);

  const rawPostsById = useMemo(() => {
    const map: Record<string, Post> = {};
    rawPosts.forEach((p) => {
      map[p.id] = p;
    });
    return map;
  }, [rawPosts]);

  const rawGroupsById = useMemo(() => {
    const map: Record<string, Group> = {};
    rawGroups.forEach((g) => {
      map[g.id] = g;
    });
    return map;
  }, [rawGroups]);

  const rawReelsById = useMemo(() => {
    const map: Record<string, ReelDoc> = {};
    rawReels.forEach((r) => {
      map[r.id] = r;
    });
    return map;
  }, [rawReels]);

  const rawActiveMessagesById = useMemo(() => {
    const map: Record<string, ChatMessage> = {};
    rawActiveMessages.forEach((m) => {
      map[m.id] = m;
    });
    return map;
  }, [rawActiveMessages]);

  const rawNotesByUid = useMemo(() => {
    const map: Record<string, MessengerNote> = {};
    rawNotes.forEach((n) => {
      map[n.uid] = n;
    });
    return map;
  }, [rawNotes]);

  const rawStoriesById = useMemo(() => {
    const map: Record<string, Story> = {};
    rawStories.forEach((s) => {
      map[s.id] = s;
    });
    return map;
  }, [rawStories]);

  const users: CorexUser[] = useMemo(() => {
    if (!fbUser) return [];
    const uid = fbUser.uid;
    const list = Object.values(rawUsersById);
    const acceptedFriendCount = rawFriendships.filter((f) => f.status === 'accepted').length;

    return list.map((u) => {
      let relation: CorexUser['relation'] = 'suggestion';
      if (u.uid === uid) {
        relation = 'self';
      } else {
        const f = rawFriendshipsByPeerId[u.uid];
        if (f) {
          if (f.status === 'accepted') relation = 'friend';
          else if (f.receiverId === uid) relation = 'incoming_request';
          else relation = 'outgoing_request';
        }
      }

      const activeAge = u.isOnline
        ? 'Active now'
        : u.updatedAt
        ? `Active ${formatRelativeTime(u.updatedAt)} ago`
        : 'Offline';

      return {
        id: u.uid,
        name: u.displayName,
        handle: makeHandle(u.displayName, u.uid),
        bio: u.bio || 'Creator on Corex.',
        location: u.location || 'Global',
        verified: true,
        isOnline: Boolean(u.isOnline),
        lastActiveLabel: activeAge === 'Active Just now ago' ? 'Active recently' : activeAge,
        avatarGradient: pickGradientForUid(u.uid),
        avatarUrl: u.photoURL || undefined,
        coverUrl: u.coverURL || ASSETS.COVER_CITY_SKYLINE,
        friendsCount: u.uid === uid ? Math.max(u.friendsCount || 0, acceptedFriendCount) : u.friendsCount || 0,
        relation,
      };
    });
  }, [fbUser, rawUsersById, rawFriendships, rawFriendshipsByPeerId]);

  const stories: CorexStory[] = useMemo(() => {
    return rawStories
      .filter((s) => {
        const created = toMillis(s.createdAt);
        return created === 0 || nowMs - created < STORY_TTL_MS;
      })
      .map((s) => {
        const authorDoc = rawUsersById[s.authorId];
        return {
          id: s.id,
          authorId: s.authorId,
          authorName: authorDoc?.displayName || s.authorName,
          authorVerified: true,
          authorGradient: pickGradientForUid(s.authorId),
          authorAvatarUrl: authorDoc?.photoURL || s.authorPhoto || undefined,
          mediaUrl: s.mediaUrl || undefined,
          mediaType: s.mediaType,
          bgGradient: s.bgGradient || undefined,
          caption: s.caption || '',
          fontStyle: s.fontStyle,
          textAlign: s.textAlign,
          sticker: s.sticker,
          privacy: s.privacy,
          reactions: s.reactions || {},
          createdAtLabel: formatRelativeTime(s.createdAt),
        };
      });
  }, [rawStories, rawUsersById, nowMs]);

  const posts: CorexPost[] = useMemo(() => {
    const uid = fbUser?.uid || '';
    return rawPosts.map((p) => {
      const counts = emptyReactionCounts();
      if (p.reactionSummary) {
        (Object.keys(counts) as ReactionType[]).forEach((k) => {
          counts[k] = p.reactionSummary?.[k] || 0;
        });
      }

      const comments: CorexComment[] = (postCommentsById[p.id] || []).map((c) => {
        const cAuthor = rawUsersById[c.authorId];
        return {
          id: c.id,
          authorId: c.authorId,
          authorName: cAuthor?.displayName || c.authorName,
          authorVerified: true,
          authorGradient: pickGradientForUid(c.authorId),
          authorAvatarUrl: cAuthor?.photoURL || c.authorPhoto || undefined,
          text: c.text,
          createdAtLabel: formatRelativeTime(c.createdAt),
          parentId: c.parentCommentId,
        };
      });

      let mappedPoll: CorexPost['poll'] | undefined;
      if (p.poll) {
        const voteEntries = Object.values(p.pollVotes || {});
        mappedPoll = {
          question: p.poll.question,
          votedOptionId: uid ? p.pollVotes?.[uid] || null : null,
          options: p.poll.options.map((opt) => ({
            id: opt.id,
            label: opt.label,
            votes: voteEntries.filter((v) => v === opt.id).length,
          })),
        };
      }

      const postAuthor = rawUsersById[p.authorId];
      return {
        id: p.id,
        authorId: p.authorId,
        authorName: postAuthor?.displayName || p.authorName,
        authorVerified: true,
        authorGradient: pickGradientForUid(p.authorId),
        authorAvatarUrl: postAuthor?.photoURL || p.authorPhoto || undefined,
        groupId: p.groupId,
        groupName: p.groupName,
        isPinned: Boolean(p.isPinned),
        moderationStatus: p.moderationStatus,
        content: p.content,
        mediaUrl: p.mediaUrl || undefined,
        mediaType: p.mediaType,
        feeling: p.feeling,
        privacy: p.visibility === 'friends' ? 'friends' : 'public',
        createdAtLabel: formatRelativeTime(p.createdAt),
        myReaction: myPostReactions[p.id] || null,
        reactionCounts: counts,
        comments,
        commentsCountTotal: Math.max(p.commentsCount || 0, comments.length),
        sharesCount: p.sharesCount || 0,
        poll: mappedPoll,
        sharedFrom: p.sharedFrom,
      };
    });
  }, [fbUser?.uid, rawPosts, postCommentsById, myPostReactions, rawUsersById]);

  const chats: Record<string, CorexChatThread> = useMemo(() => {
    const uid = fbUser?.uid || '';
    const map: Record<string, CorexChatThread> = {};

    rawConversations.forEach((conv) => {
      const isGroup = Boolean(conv.isGroup) || conv.participants.length > 2;
      const peerUid = isGroup
        ? conv.id
        : conv.participants.find((p) => p !== uid) || conv.participants[0] || conv.id;
      const otherIds = conv.participants.filter((p) => p !== uid);

      const isActive = conv.id === activeConvId;
      const mappedMsgs: CorexMessage[] = isActive
        ? rawActiveMessages.map((m) => {
            // Convert reactions map { [uid]: emoji } to aggregated CorexMessageReaction[]
            const reactionGroups: Record<string, { count: number; bySelf: boolean }> = {};
            Object.entries(m.reactions || {}).forEach(([reactorUid, emoji]) => {
              if (!emoji) return;
              if (!reactionGroups[emoji]) {
                reactionGroups[emoji] = { count: 0, bySelf: false };
              }
              reactionGroups[emoji].count += 1;
              if (reactorUid === uid) reactionGroups[emoji].bySelf = true;
            });
            const reactions: CorexMessageReaction[] = Object.entries(reactionGroups).map(
              ([emoji, info]) => ({ emoji, count: info.count, bySelf: info.bySelf })
            );

            const seenByOther = otherIds.some((pid) => Boolean(m.seenBy?.[pid]));
            const senderName =
              rawUsersById[m.senderId]?.displayName ||
              conv.participantNames?.[m.senderId] ||
              'Member';

            return {
              id: m.id,
              senderId: m.senderId,
              senderName,
              text: m.text,
              createdAtLabel: formatMessageTime(m.createdAt),
              type: m.msgType || 'text',
              mediaUrl: m.mediaUrl || undefined,
              fileName: m.fileName,
              fileSize: m.fileSize,
              voiceDurationSec: m.audioDurationSec,
              stickerEmoji: m.stickerEmoji,
              stickerLabel: m.stickerLabel,
              stickerBg: m.stickerBg,
              status: m.senderId === uid ? (seenByOther ? 'Seen' : 'Delivered') : undefined,
              edited: Boolean(m.edited),
              unsent: Boolean(m.deleted),
              hiddenForSelf: Boolean(m.hiddenBy?.[uid]),
              forwarded: Boolean(m.forwarded),
              replyTo: m.replyToId
                ? {
                    id: m.replyToId,
                    senderName: m.replyToSender || 'Member',
                    text: m.replyToText || '',
                  }
                : undefined,
              reactions,
            };
          })
        : [];

      const nickname = !isGroup && peerUid ? conv.nicknames?.[peerUid] : undefined;

      map[conv.id] = {
        id: conv.id,
        kind: isGroup ? 'group' : 'direct',
        userId: peerUid,
        groupName: isGroup ? conv.groupName || 'Group Chat' : undefined,
        groupAvatarUrl: isGroup ? conv.groupAvatarUrl : undefined,
        memberIds: conv.participants,
        unreadCount: conv.unreadBy?.[uid] ? 1 : 0,
        pinned: Boolean(conv.pinnedBy?.[uid]),
        muted: Boolean(conv.mutedBy?.[uid]),
        archived: Boolean(conv.archivedBy?.[uid]),
        themeColor: conv.themeColor || '#06B6D4',
        quickEmoji: conv.quickEmoji || '👍',
        nickname,
        lastMessagePreview: conv.lastMessage,
        lastUpdatedLabel: formatMessageTime(conv.updatedAt),
        messages: mappedMsgs,
      };
    });

    return map;
  }, [fbUser?.uid, rawConversations, activeConvId, rawActiveMessages, rawUsersById]);

  const typingThreadId = useMemo(() => {
    const uid = fbUser?.uid || '';
    const typingConv = rawConversations.find((c) =>
      Object.entries(c.typingBy || {}).some(([id, active]) => id !== uid && active === true)
    );
    return typingConv?.id || null;
  }, [fbUser?.uid, rawConversations]);

  const notes: CorexNote[] = useMemo(() => {
    return rawNotes.map((n) => {
      const mappedReplies: CorexNoteReply[] = (noteRepliesByUid[n.uid] || []).map((r) => ({
        id: r.id,
        authorId: r.authorId,
        authorName: rawUsersById[r.authorId]?.displayName || r.authorName,
        authorGradient: pickGradientForUid(r.authorId),
        authorAvatarUrl: rawUsersById[r.authorId]?.photoURL || r.authorPhoto || undefined,
        text: r.text,
        createdAtLabel: formatRelativeTime(r.createdAt),
      }));
      return {
        id: n.id,
        userId: n.uid,
        text: n.text,
        emoji: n.emoji || '💭',
        song: n.musicTrack || undefined,
        createdAtLabel: formatRelativeTime(n.updatedAt || n.createdAt),
        reactions: n.reactions || {},
        replies: mappedReplies,
        repliesCount: Math.max(n.repliesCount || 0, mappedReplies.length),
      };
    });
  }, [rawNotes, noteRepliesByUid, rawUsersById]);

  const notifications: CorexNotification[] = useMemo(() => {
    return rawNotifications.map((n) => {
      let targetTab: SocialTab = 'home';
      if (n.type === 'friend_request' || n.type === 'friend_accept') targetTab = 'friends';
      else if (
        n.type === 'group_join' ||
        n.type === 'group_invite' ||
        n.type === 'group_event' ||
        n.type === 'group_post' ||
        n.type === 'group_approved'
      ) {
        targetTab = 'groups';
      }

      return {
        id: n.id,
        actorName: n.actorName,
        actorGradient: pickGradientForUid(n.actorId),
        text: n.text,
        createdAtLabel: formatRelativeTime(n.createdAt),
        read: Boolean(n.read),
        targetTab,
        targetPostId: n.targetPostId,
        targetGroupId: n.targetGroupId,
      };
    });
  }, [rawNotifications]);

  const groups: CorexGroup[] = useMemo(() => {
    const uid = fbUser?.uid || '';
    return rawGroups.map((g) => {
      const myMem = myGroupMemberships[g.id];
      const isCreator = Boolean(uid && g.creatorId === uid);
      const membershipStatus: 'active' | 'pending' | 'none' = isCreator
        ? 'active'
        : myMem
        ? myMem.status === 'pending'
          ? 'pending'
          : 'active'
        : 'none';
      const myRole = isCreator
        ? 'admin'
        : membershipStatus === 'active'
        ? myMem?.role || 'member'
        : null;

      const rawMembers = rawGroupMembersById[g.id] || [];
      const mappedMembers: CorexGroupMember[] = rawMembers.map((m) => {
        const userDoc = rawUsersById[m.userId];
        const displayName = userDoc?.displayName || m.userName || 'Corex Member';
        return {
          userId: m.userId,
          name: displayName,
          handle: makeHandle(displayName, m.userId),
          avatarGradient: pickGradientForUid(m.userId),
          avatarUrl: userDoc?.photoURL || m.userPhoto || undefined,
          role: m.userId === g.creatorId ? 'admin' : m.role || 'member',
          status: m.status === 'pending' ? 'pending' : 'active',
          joinedAtLabel: m.joinedAt ? formatRelativeTime(m.joinedAt) : 'Member',
        };
      });

      const mappedChannelMessages: CorexGroupChannelMessage[] = (
        rawGroupMessagesById[g.id] || []
      ).map((msg) => {
        const userDoc = rawUsersById[msg.senderId];
        return {
          id: msg.id,
          channelId: msg.channelId || 'general',
          senderId: msg.senderId,
          senderName: userDoc?.displayName || msg.senderName || 'Member',
          senderGradient: pickGradientForUid(msg.senderId),
          senderAvatarUrl: userDoc?.photoURL || msg.senderPhoto || undefined,
          text: msg.text,
          mediaUrl: msg.mediaUrl || undefined,
          createdAtLabel: formatMessageTime(msg.createdAt),
        };
      });

      const mappedEvents: CorexGroupEvent[] = (rawGroupEventsById[g.id] || []).map((ev) => ({
        id: ev.id,
        title: ev.title,
        description: ev.description,
        dateTimeLabel: ev.dateTimeLabel,
        location: ev.location,
        category: ev.category,
        coverUrl: ev.coverUrl || g.coverUrl || ASSETS.COVER_CITY_SKYLINE,
        hostId: ev.hostId,
        hostName: rawUsersById[ev.hostId]?.displayName || ev.hostName || 'Host',
        rsvps: ev.rsvps || {},
      }));

      const mappedResources: CorexGroupResource[] = (rawGroupResourcesById[g.id] || []).map(
        (res) => ({
          id: res.id,
          uploaderId: res.uploaderId,
          uploaderName: rawUsersById[res.uploaderId]?.displayName || res.uploaderName || 'Member',
          title: res.title,
          kind: res.kind,
          url: res.url,
          fileSize: res.fileSize,
          createdAtLabel: formatRelativeTime(res.createdAt),
        })
      );

      return {
        id: g.id,
        name: g.name,
        category: g.category,
        description: g.description,
        coverUrl: g.coverUrl || ASSETS.COVER_CITY_SKYLINE,
        icon: g.icon || '⚡',
        accentColor: g.accentColor || '#06B6D4',
        privacy: g.privacy || 'public',
        creatorId: g.creatorId,
        requirePostApproval: Boolean(g.requirePostApproval),
        rules: Array.isArray(g.rules) ? g.rules : [],
        channels: Array.isArray(g.channels) && g.channels.length > 0 ? g.channels : ['general'],
        membersCount: g.membersCount || 1,
        joined: membershipStatus === 'active',
        membershipStatus,
        myRole,
        createdAtLabel: g.createdAt ? `Created ${formatRelativeTime(g.createdAt)}` : 'Active community',
        members: mappedMembers,
        channelMessages: mappedChannelMessages,
        events: mappedEvents,
        resources: mappedResources,
      };
    });
  }, [
    fbUser?.uid,
    rawGroups,
    myGroupMemberships,
    rawGroupMembersById,
    rawGroupMessagesById,
    rawGroupEventsById,
    rawGroupResourcesById,
    rawUsersById,
  ]);

  const reels: CorexReel[] = useMemo(() => {
    return rawReels.map((r, idx) => {
      const cat =
        r.category === 'For You' ||
        r.category === 'Design' ||
        r.category === 'Travel' ||
        r.category === 'Tech'
          ? r.category
          : 'For You';
      const comments = (reelCommentsById[r.id] || []).map((c) => ({
        id: c.id,
        authorName: c.authorName,
        text: c.text,
        createdAtLabel: formatRelativeTime(c.createdAt),
      }));
      const reelAuthor = rawUsersById[r.authorId];
      return {
        id: r.id,
        authorId: r.authorId,
        authorName: reelAuthor?.displayName || r.authorName,
        authorVerified: true,
        authorGradient: pickGradientForUid(r.authorId),
        authorAvatarUrl: reelAuthor?.photoURL || r.authorPhoto || undefined,
        title: r.title,
        audioName: r.audioTitle,
        category: cat,
        durationSec: r.durationSec || 24,
        posterUrl: r.posterUrl,
        videoUrl: r.videoUrl,
        palette: REEL_PALETTES[idx % REEL_PALETTES.length],
        motif: REEL_MOTIFS[idx % REEL_MOTIFS.length],
        likesCount: r.likesCount || 0,
        liked: likedReelIds.has(r.id),
        saved: savedReelIds.has(r.id),
        sharesCount: r.sharesCount || 0,
        comments,
      };
    });
  }, [rawReels, likedReelIds, savedReelIds, reelCommentsById, rawUsersById]);

  const handleGoogleSignIn = useCallback(async () => {
    setAuthLoading(true);
    setSignInError(null);
    try {
      await signInWithGoogle();
    } catch (err) {
      const message =
        err instanceof Error
          ? err.message
              .replace(/^Firebase:\s*/i, '')
              .replace(/\s*\(auth\/[^)]+\)\.?$/i, '')
          : 'Google Sign-In did not complete.';
      setSignInError(message || 'Could not sign in with Google.');
    } finally {
      setAuthLoading(false);
    }
  }, []);

  const handleSignOut = useCallback(async () => {
    if (fbUser?.uid) {
      await setUserOnlineStatus(fbUser.uid, false);
    }
    await logOutUser();
  }, [fbUser?.uid]);

  const handleSeedStarter = useCallback(async () => {
    if (!myProfile) return;
    await populateStarterFeed(myProfile);
    setPrivateInfo((prev) => (prev ? { ...prev, seededStarter: true } : prev));
  }, [myProfile]);

  const toggleLocalReelSave = useCallback((reelId: string) => {
    setSavedReelIds((prev) => {
      const next = new Set(prev);
      if (next.has(reelId)) next.delete(reelId);
      else next.add(reelId);
      return next;
    });
  }, []);

  const updateLocalMyProfile = useCallback(
    (patch: Partial<UserProfile>) => {
      setMyProfile((prev) => (prev ? { ...prev, ...patch } : prev));
      if (fbUser?.uid) {
        setRawUsers((prev) =>
          prev.map((u) => (u.uid === fbUser.uid ? { ...u, ...patch } : u))
        );
      }
    },
    [fbUser?.uid]
  );

  const applyOptimisticPostReaction = useCallback(
    (postId: string, nextReaction: ReactionType | null) => {
      setMyPostReactions((prev) => {
        const next = { ...prev };
        if (nextReaction) next[postId] = nextReaction;
        else delete next[postId];
        return next;
      });
    },
    []
  );

  const isLiveMode = Boolean(authReady && fbUser && myProfile);

  return {
    authReady,
    fbUser,
    myProfile,
    privateInfo,
    isLiveMode,
    authLoading,
    signInError,
    setSignInError,
    syncStatus: isLiveMode ? syncStatus : ('local' as CloudSyncStatus),
    syncError,

    // Mapped UI state
    users,
    stories,
    posts,
    savedPostIds,
    chats,
    notes,
    notifications,
    groups,
    reels,
    typingThreadId,

    // Raw Firestore lookup maps
    rawUsersById,
    rawPostsById,
    rawConversationsById,
    rawActiveMessagesById,
    rawFriendshipsByPeerId,
    rawGroupsById,
    rawGroupEventsById,
    rawReelsById,
    rawNotifications,
    rawNotesByUid,
    rawStoriesById,

    // Actions
    handleGoogleSignIn,
    handleSignOut,
    handleSeedStarter,
    refreshPostComments,
    refreshReelComments,
    refreshGroupMembership,
    refreshNoteReplies,
    toggleLocalReelSave,
    updateLocalMyProfile,
    applyOptimisticPostReaction,
  };
}
