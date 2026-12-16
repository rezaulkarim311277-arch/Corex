import type { User } from 'firebase/auth';
import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  runTransaction,
  serverTimestamp,
  setDoc,
  updateDoc,
  writeBatch,
  increment,
  type Timestamp,
} from 'firebase/firestore';
import { ASSETS } from '../constants/assets';
import { db, handleFirestoreError, OperationType } from '../firebase';
import {
  MAX_LENGTHS,
  type ChatMessage,
  type ChatMessageType,
  type Conversation,
  type Friendship,
  type Group,
  type GroupEvent,
  type GroupEventCategory,
  type GroupMemberStatus,
  type GroupRole,
  type GroupRsvpStatus,
  type MessengerNote,
  type NotificationItem,
  type Post,
  type PostVisibility,
  type ReactionSummary,
  type ReactionType,
  type ReelCategory,
  type ReelDoc,
  type Story,
  type StoryFontStyle,
  type StoryPrivacy,
  type StoryTextAlign,
  type UserPrivateInfo,
  type UserProfile,
} from '../types';

export function clampStr(val: string | null | undefined, max: number): string {
  return (val ?? '').trim().slice(0, max);
}

export function sanitizeMediaUrl(url?: string | null, fallback = ''): string {
  const trimmed = (url ?? '').trim();
  if (!trimmed) return fallback;
  // Firestore rules enforce max 500 chars on standard URL fields (disallow oversized blobs)
  if (trimmed.length > MAX_LENGTHS.URL) {
    return fallback;
  }
  return trimmed;
}

export function sanitizeAvatarUrl(url?: string | null, fallback = ''): string {
  const trimmed = (url ?? '').trim();
  if (!trimmed) return fallback;
  if (trimmed.length > MAX_LENGTHS.AVATAR_URL) {
    return fallback;
  }
  return trimmed;
}

export function getPairId(uid1: string, uid2: string): string {
  return uid1 < uid2 ? `${uid1}_${uid2}` : `${uid2}_${uid1}`;
}

export function makeId(prefix = 'id'): string {
  const rand = Math.random().toString(36).slice(2, 10);
  return `${prefix}_${Date.now()}_${rand}`.replace(/[^a-zA-Z0-9_-]/g, '');
}

export function formatRelativeTime(ts?: Timestamp | null): string {
  if (!ts) return 'Just now';
  const date = ts.toDate ? ts.toDate() : new Date();
  const diffSec = Math.max(0, Math.floor((Date.now() - date.getTime()) / 1000));
  if (diffSec < 60) return 'Just now';
  const diffMin = Math.floor(diffSec / 60);
  if (diffMin < 60) return `${diffMin}m`;
  const diffHr = Math.floor(diffMin / 60);
  if (diffHr < 24) return `${diffHr}h`;
  const diffDay = Math.floor(diffHr / 24);
  if (diffDay < 7) return `${diffDay}d`;
  return date.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
}

export async function ensureUserProfile(
  fbUser: User
): Promise<{ profile: UserProfile; privateInfo: UserPrivateInfo }> {
  const uid = fbUser.uid;
  const userRef = doc(db, 'users', uid);
  const privRef = doc(db, 'users', uid, 'private', 'info');

  let profile: UserProfile | null = null;
  let privateInfo: UserPrivateInfo | null = null;

  try {
    const snap = await getDoc(userRef);
    if (snap.exists()) {
      profile = snap.data() as UserProfile;
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, `users/${uid}`);
  }

  try {
    const privSnap = await getDoc(privRef);
    if (privSnap.exists()) {
      privateInfo = privSnap.data() as UserPrivateInfo;
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, `users/${uid}/private/info`);
  }

  if (!profile) {
    const displayName = clampStr(
      fbUser.displayName ||
        fbUser.email?.split('@')[0] ||
        fbUser.phoneNumber ||
        'Corex Creator',
      MAX_LENGTHS.DISPLAY_NAME
    );
    const newProfile: Omit<UserProfile, 'createdAt' | 'updatedAt'> & {
      createdAt: ReturnType<typeof serverTimestamp>;
      updatedAt: ReturnType<typeof serverTimestamp>;
    } = {
      uid,
      displayName,
      photoURL: sanitizeAvatarUrl(fbUser.photoURL),
      coverURL: ASSETS.COVER_CITY_SKYLINE,
      bio: 'Building & sharing moments on Corex.',
      location: 'Dhaka · San Francisco',
      work: 'Digital Creator',
      education: 'Corex Studio',
      relationshipStatus: 'Prefer not to say',
      isOnline: true,
      isPublicProfile: true,
      friendsCount: 0,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    };
    try {
      await setDoc(userRef, newProfile);
      const fresh = await getDoc(userRef);
      profile = fresh.data() as UserProfile;
    } catch (error) {
      handleFirestoreError(error, OperationType.CREATE, `users/${uid}`);
    }
  } else {
    // Update online status softly
    try {
      await updateDoc(userRef, {
        isOnline: true,
        updatedAt: serverTimestamp(),
      });
    } catch {
      // ignore non-fatal presence refresh
    }
  }

  if (!privateInfo) {
    const newPriv = {
      uid,
      email: clampStr(fbUser.email || fbUser.phoneNumber || '', 200),
      theme: 'dark' as const,
      seededStarter: false,
      updatedAt: serverTimestamp(),
    };
    try {
      await setDoc(privRef, newPriv);
      const freshPriv = await getDoc(privRef);
      privateInfo = freshPriv.data() as UserPrivateInfo;
    } catch (error) {
      handleFirestoreError(error, OperationType.CREATE, `users/${uid}/private/info`);
    }
  }

  return {
    profile: profile!,
    privateInfo: privateInfo!,
  };
}

export async function setUserOnlineStatus(uid: string, isOnline: boolean) {
  try {
    await updateDoc(doc(db, 'users', uid), {
      isOnline,
      updatedAt: serverTimestamp(),
    });
  } catch {
    // ignore non-fatal presence update (e.g. during unload)
  }
}

export async function updateThemePreference(uid: string, theme: 'light' | 'dark') {
  const privRef = doc(db, 'users', uid, 'private', 'info');
  try {
    await updateDoc(privRef, {
      theme,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `users/${uid}/private/info`);
  }
}

export async function updateUserProfileDetails(
  uid: string,
  updates: Partial<
    Pick<
      UserProfile,
      'displayName' | 'photoURL' | 'coverURL' | 'bio' | 'location' | 'work' | 'education' | 'relationshipStatus'
    >
  >
) {
  const userRef = doc(db, 'users', uid);
  const payload: Record<string, unknown> = {
    updatedAt: serverTimestamp(),
  };
  if (updates.displayName !== undefined) {
    payload.displayName = clampStr(updates.displayName, MAX_LENGTHS.DISPLAY_NAME) || 'User';
  }
  if (updates.photoURL !== undefined) payload.photoURL = sanitizeAvatarUrl(updates.photoURL);
  if (updates.coverURL !== undefined) {
    payload.coverURL = sanitizeMediaUrl(updates.coverURL, ASSETS.COVER_CITY_SKYLINE);
  }
  if (updates.bio !== undefined) payload.bio = clampStr(updates.bio, MAX_LENGTHS.BIO);
  if (updates.location !== undefined) payload.location = clampStr(updates.location, MAX_LENGTHS.LOCATION);
  if (updates.work !== undefined) payload.work = clampStr(updates.work, MAX_LENGTHS.WORK);
  if (updates.education !== undefined) payload.education = clampStr(updates.education, MAX_LENGTHS.EDUCATION);
  if (updates.relationshipStatus !== undefined) payload.relationshipStatus = updates.relationshipStatus;

  try {
    await updateDoc(userRef, payload);
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `users/${uid}`);
  }
}

export async function populateStarterFeed(profile: UserProfile) {
  const privRef = doc(db, 'users', profile.uid, 'private', 'info');
  const privSnap = await getDoc(privRef);
  if (privSnap.exists() && privSnap.data().seededStarter === true) {
    return;
  }

  const batch = writeBatch(db);

  // 2 starter posts (<= 10 docs total across starter pack)
  const p1Id = makeId('post');
  batch.set(doc(db, 'posts', p1Id), {
    authorId: profile.uid,
    authorName: clampStr(profile.displayName, MAX_LENGTHS.DISPLAY_NAME),
    authorPhoto: sanitizeMediaUrl(profile.photoURL),
    content:
      'Morning hike through the highland valley before sunrise. Subtle dark-studio contrast and crisp mountain air!',
    mediaUrl: ASSETS.FEED_MOUNTAIN_VALLEY,
    mediaType: 'image',
    feeling: 'blessed 😇',
    visibility: 'public',
    likesCount: 0,
    commentsCount: 0,
    sharesCount: 0,
    reactionSummary: {},
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  });

  const p2Id = makeId('post');
  batch.set(doc(db, 'posts', p2Id), {
    authorId: profile.uid,
    authorName: clampStr(profile.displayName, MAX_LENGTHS.DISPLAY_NAME),
    authorPhoto: sanitizeMediaUrl(profile.photoURL),
    content:
      'Golden hour skyline view by the waterfront tonight. Drop a ❤️ if you love late-night city edits.',
    mediaUrl: ASSETS.COVER_CITY_SKYLINE,
    mediaType: 'image',
    feeling: 'happy 😊',
    visibility: 'public',
    likesCount: 0,
    commentsCount: 0,
    sharesCount: 0,
    reactionSummary: {},
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  });

  // 2 starter stories
  const s1Id = makeId('story');
  batch.set(doc(db, 'stories', s1Id), {
    authorId: profile.uid,
    authorName: clampStr(profile.displayName, MAX_LENGTHS.DISPLAY_NAME),
    authorPhoto: sanitizeMediaUrl(profile.photoURL),
    mediaUrl: ASSETS.STORY_COASTAL_SUNSET,
    caption: 'Sunset waves at the cliffs',
    isPublic: true,
    createdAt: serverTimestamp(),
  });

  const s2Id = makeId('story');
  batch.set(doc(db, 'stories', s2Id), {
    authorId: profile.uid,
    authorName: clampStr(profile.displayName, MAX_LENGTHS.DISPLAY_NAME),
    authorPhoto: sanitizeMediaUrl(profile.photoURL),
    mediaUrl: ASSETS.STORY_MORNING_CAFE,
    caption: 'Morning coffee & studio notes',
    isPublic: true,
    createdAt: serverTimestamp(),
  });

  // 1 starter group + creator membership
  const g1Id = makeId('grp');
  batch.set(doc(db, 'groups', g1Id), {
    name: 'Dark Studio Creators',
    description: 'Share golden hour shots, 60fps UI studies, and creative workflows with Corex builders.',
    category: 'Creators',
    coverUrl: ASSETS.FEED_MOUNTAIN_VALLEY,
    icon: '🎨',
    accentColor: '#06B6D4',
    creatorId: profile.uid,
    privacy: 'public',
    requirePostApproval: false,
    rules: [
      'Share constructive design feedback with specific motion or contrast notes.',
      'No spam or uncredited reposts.',
    ],
    channels: ['general', 'critique-room', 'motion-lab'],
    membersCount: 1,
    isDiscoverable: true,
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  });
  batch.set(doc(db, 'groups', g1Id, 'members', profile.uid), {
    groupId: g1Id,
    userId: profile.uid,
    userName: clampStr(profile.displayName, MAX_LENGTHS.DISPLAY_NAME) || 'Creator',
    userPhoto: sanitizeMediaUrl(profile.photoURL),
    role: 'admin',
    status: 'active',
    joinedAt: serverTimestamp(),
  });

  // 2 starter Reels
  const r1Id = makeId('reel');
  batch.set(doc(db, 'reels', r1Id), {
    authorId: profile.uid,
    authorName: clampStr(profile.displayName, MAX_LENGTHS.DISPLAY_NAME),
    authorPhoto: sanitizeMediaUrl(profile.photoURL),
    title: 'Golden Hour Over the Atlantic Cliffs — 60fps Studio Cut',
    category: 'Travel',
    posterUrl: ASSETS.STORY_COASTAL_SUNSET,
    audioTitle: 'Corex Ambient · Coastal Horizon',
    durationSec: 26,
    likesCount: 0,
    commentsCount: 0,
    sharesCount: 0,
    isPublic: true,
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  });

  const r2Id = makeId('reel');
  batch.set(doc(db, 'reels', r2Id), {
    authorId: profile.uid,
    authorName: clampStr(profile.displayName, MAX_LENGTHS.DISPLAY_NAME),
    authorPhoto: sanitizeMediaUrl(profile.photoURL),
    title: 'Midnight Skyline Reflections in 4K',
    category: 'Design',
    posterUrl: ASSETS.COVER_CITY_SKYLINE,
    audioTitle: 'Neon Rain · Studio Lo-Fi',
    durationSec: 22,
    likesCount: 0,
    commentsCount: 0,
    sharesCount: 0,
    isPublic: true,
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  });

  batch.update(privRef, {
    seededStarter: true,
    updatedAt: serverTimestamp(),
  });

  try {
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, 'starter_pack');
  }
}

export async function createPost(
  author: UserProfile,
  data: {
    content: string;
    mediaUrl?: string;
    mediaType: 'none' | 'image' | 'video';
    feeling?: string;
    visibility: PostVisibility;
    groupId?: string;
    groupName?: string;
    isPinned?: boolean;
    moderationStatus?: 'approved' | 'pending';
    poll?: {
      question: string;
      options: { id: string; label: string }[];
    };
    sharedFrom?: {
      authorName: string;
      content: string;
      mediaUrl?: string;
    };
    repostOriginalId?: string;
  }
) {
  const postId = makeId('post');
  const postRef = doc(db, 'posts', postId);
  const cleanMedia = sanitizeMediaUrl(data.mediaUrl);
  const payload: Record<string, unknown> = {
    authorId: author.uid,
    authorName: clampStr(author.displayName, MAX_LENGTHS.DISPLAY_NAME),
    authorPhoto: sanitizeMediaUrl(author.photoURL),
    content: clampStr(data.content, MAX_LENGTHS.POST_CONTENT),
    mediaType: cleanMedia ? data.mediaType : 'none',
    visibility: data.visibility,
    likesCount: 0,
    commentsCount: 0,
    sharesCount: 0,
    reactionSummary: {},
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  };
  if (cleanMedia) {
    payload.mediaUrl = cleanMedia;
  }
  if (data.feeling && data.feeling.trim()) {
    payload.feeling = clampStr(data.feeling, MAX_LENGTHS.FEELING);
  }
  if (data.groupId && data.groupName) {
    payload.groupId = data.groupId;
    payload.groupName = clampStr(data.groupName, 100);
    if (typeof data.isPinned === 'boolean') {
      payload.isPinned = data.isPinned;
    }
    if (data.moderationStatus) {
      payload.moderationStatus = data.moderationStatus;
    }
  }
  if (data.poll && data.poll.options.length >= 2) {
    payload.poll = {
      question: clampStr(data.poll.question, 200) || 'Community Poll',
      options: data.poll.options.slice(0, 4).map((opt) => ({
        id: opt.id,
        label: clampStr(opt.label, 60) || 'Option',
      })),
    };
    payload.pollVotes = {};
  }
  if (data.sharedFrom) {
    const sfMedia = sanitizeMediaUrl(data.sharedFrom.mediaUrl);
    const sharedPayload: Record<string, unknown> = {
      authorName: clampStr(data.sharedFrom.authorName, MAX_LENGTHS.DISPLAY_NAME) || 'Creator',
      content: clampStr(data.sharedFrom.content, MAX_LENGTHS.POST_CONTENT),
    };
    if (sfMedia) sharedPayload.mediaUrl = sfMedia;
    payload.sharedFrom = sharedPayload;
  }

  try {
    if (data.repostOriginalId) {
      const batch = writeBatch(db);
      batch.set(postRef, payload);
      batch.update(doc(db, 'posts', data.repostOriginalId), {
        sharesCount: increment(1),
        updatedAt: serverTimestamp(),
      });
      await batch.commit();
    } else {
      await setDoc(postRef, payload);
    }
    return postId;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, `posts/${postId}`);
  }
}

export async function voteOnPostPoll(
  postId: string,
  uid: string,
  optionId: string,
  existingVotes?: Record<string, string>
) {
  try {
    await updateDoc(doc(db, 'posts', postId), {
      pollVotes: {
        ...(existingVotes || {}),
        [uid]: optionId,
      },
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `posts/${postId}`);
  }
}

export async function updatePost(
  postId: string,
  updates: {
    content: string;
    visibility: PostVisibility;
    feeling?: string;
    mediaUrl?: string;
    mediaType: 'none' | 'image' | 'video';
  }
) {
  const postRef = doc(db, 'posts', postId);
  const payload: Record<string, unknown> = {
    content: clampStr(updates.content, MAX_LENGTHS.POST_CONTENT),
    visibility: updates.visibility,
    mediaType: updates.mediaType,
    updatedAt: serverTimestamp(),
  };
  if (updates.mediaUrl !== undefined) {
    payload.mediaUrl = clampStr(updates.mediaUrl, MAX_LENGTHS.URL);
  }
  if (updates.feeling !== undefined) {
    payload.feeling = clampStr(updates.feeling, MAX_LENGTHS.FEELING);
  }
  try {
    await updateDoc(postRef, payload);
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `posts/${postId}`);
  }
}

export async function deletePost(postId: string) {
  try {
    await deleteDoc(doc(db, 'posts', postId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, `posts/${postId}`);
  }
}

export async function togglePostReaction(
  post: Post,
  nextReaction: ReactionType | null,
  _previousReaction: ReactionType | null,
  actor: UserProfile
) {
  const postRef = doc(db, 'posts', post.id);
  const reactRef = doc(db, 'posts', post.id, 'reactions', actor.uid);

  try {
    let createdNotif = false;
    await runTransaction(db, async (tx) => {
      const postSnap = await tx.get(postRef);
      if (!postSnap.exists()) return;
      const postData = postSnap.data() as Post;

      const reactSnap = await tx.get(reactRef);
      const actualPrev: ReactionType | null = reactSnap.exists()
        ? ((reactSnap.data() as { type?: ReactionType }).type ?? null)
        : null;

      // Enforce at most 1 reaction per user per post; ignore duplicate identical taps
      if (nextReaction && actualPrev === nextReaction) return;
      if (!nextReaction && !actualPrev) return;

      const summary: ReactionSummary = { ...(postData.reactionSummary || {}) };
      if (actualPrev) {
        const nextPrevCount = Math.max(0, (summary[actualPrev] || 1) - 1);
        if (nextPrevCount === 0) delete summary[actualPrev];
        else summary[actualPrev] = nextPrevCount;
      }

      if (nextReaction) {
        summary[nextReaction] = (summary[nextReaction] || 0) + 1;
        tx.set(reactRef, {
          postId: post.id,
          userId: actor.uid,
          userName: clampStr(actor.displayName, MAX_LENGTHS.DISPLAY_NAME) || 'User',
          type: nextReaction,
          updatedAt: serverTimestamp(),
        });
      } else if (actualPrev) {
        tx.delete(reactRef);
      }

      const total = Object.values(summary).reduce(
        (acc, val) => acc + (typeof val === 'number' && val > 0 ? val : 0),
        0
      );

      tx.update(postRef, {
        likesCount: total,
        reactionSummary: summary,
        updatedAt: serverTimestamp(),
      });

      if (!actualPrev && nextReaction && postData.authorId !== actor.uid) {
        createdNotif = true;
        const notifId = makeId('notif');
        tx.set(doc(db, 'notifications', notifId), {
          recipientId: postData.authorId,
          actorId: actor.uid,
          actorName: clampStr(actor.displayName, MAX_LENGTHS.DISPLAY_NAME) || 'User',
          actorPhoto: sanitizeMediaUrl(actor.photoURL),
          type: 'like',
          text: clampStr(`reacted ${nextReaction} to your post.`, MAX_LENGTHS.NOTIFICATION_TEXT),
          targetPostId: post.id,
          read: false,
          createdAt: serverTimestamp(),
        });
      }
    });
    void createdNotif;
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, `posts/${post.id}/reactions/${actor.uid}`);
  }
}

export async function addPostComment(
  post: Post,
  text: string,
  author: UserProfile,
  parentCommentId?: string
) {
  const trimmed = clampStr(text, MAX_LENGTHS.COMMENT_TEXT);
  if (!trimmed) return;

  const commentId = makeId('cmt');
  const batch = writeBatch(db);
  const commentRef = doc(db, 'posts', post.id, 'comments', commentId);
  const postRef = doc(db, 'posts', post.id);

  const commentPayload: Record<string, unknown> = {
    postId: post.id,
    authorId: author.uid,
    authorName: clampStr(author.displayName, MAX_LENGTHS.DISPLAY_NAME),
    authorPhoto: sanitizeMediaUrl(author.photoURL),
    text: trimmed,
    createdAt: serverTimestamp(),
  };
  if (parentCommentId) {
    commentPayload.parentCommentId = parentCommentId;
  }

  batch.set(commentRef, commentPayload);
  batch.update(postRef, {
    commentsCount: increment(1),
    updatedAt: serverTimestamp(),
  });

  if (post.authorId !== author.uid) {
    const notifId = makeId('notif');
    batch.set(doc(db, 'notifications', notifId), {
      recipientId: post.authorId,
      actorId: author.uid,
      actorName: clampStr(author.displayName, MAX_LENGTHS.DISPLAY_NAME),
      actorPhoto: sanitizeMediaUrl(author.photoURL),
      type: 'comment',
      text: clampStr(`commented on your post: "${trimmed.slice(0, 80)}"`, MAX_LENGTHS.NOTIFICATION_TEXT),
      targetPostId: post.id,
      read: false,
      createdAt: serverTimestamp(),
    });
  }

  try {
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, `posts/${post.id}/comments/${commentId}`);
  }
}

export async function deletePostComment(postId: string, commentId: string) {
  try {
    await deleteDoc(doc(db, 'posts', postId, 'comments', commentId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, `posts/${postId}/comments/${commentId}`);
  }
}

export async function sharePostToFeed(post: Post, actor: UserProfile) {
  const batch = writeBatch(db);
  const newPostId = makeId('post');
  const sharedText = post.content
    ? `Shared from ${post.authorName}:\n"${post.content}"`
    : `Shared a post from ${post.authorName}`;

  const payload: Record<string, unknown> = {
    authorId: actor.uid,
    authorName: clampStr(actor.displayName, MAX_LENGTHS.DISPLAY_NAME),
    authorPhoto: sanitizeMediaUrl(actor.photoURL),
    content: clampStr(sharedText, MAX_LENGTHS.POST_CONTENT),
    mediaType: post.mediaType,
    visibility: 'public',
    likesCount: 0,
    commentsCount: 0,
    sharesCount: 0,
    reactionSummary: {},
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  };
  if (post.mediaUrl) payload.mediaUrl = clampStr(post.mediaUrl, MAX_LENGTHS.URL);

  batch.set(doc(db, 'posts', newPostId), payload);
  batch.update(doc(db, 'posts', post.id), {
    sharesCount: increment(1),
    updatedAt: serverTimestamp(),
  });

  if (post.authorId !== actor.uid) {
    const notifId = makeId('notif');
    batch.set(doc(db, 'notifications', notifId), {
      recipientId: post.authorId,
      actorId: actor.uid,
      actorName: clampStr(actor.displayName, MAX_LENGTHS.DISPLAY_NAME),
      actorPhoto: sanitizeMediaUrl(actor.photoURL),
      type: 'share',
      text: clampStr(`shared your post.`, MAX_LENGTHS.NOTIFICATION_TEXT),
      targetPostId: post.id,
      read: false,
      createdAt: serverTimestamp(),
    });
  }

  try {
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, `posts/${post.id}`);
  }
}

export async function incrementPostShareCount(postId: string) {
  try {
    await updateDoc(doc(db, 'posts', postId), {
      sharesCount: increment(1),
      updatedAt: serverTimestamp(),
    });
  } catch {
    // Non-fatal if curated or missing
  }
}

export async function toggleSavePost(uid: string, postId: string, currentlySaved: boolean) {
  const ref = doc(db, 'users', uid, 'saved', postId);
  try {
    if (currentlySaved) {
      await deleteDoc(ref);
    } else {
      await setDoc(ref, {
        userId: uid,
        postId,
        savedAt: serverTimestamp(),
      });
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, `users/${uid}/saved/${postId}`);
  }
}

export async function createStory(
  author: UserProfile,
  data: {
    mediaUrl?: string;
    mediaType?: 'none' | 'image' | 'video';
    bgGradient?: string;
    caption?: string;
    fontStyle?: StoryFontStyle;
    textAlign?: StoryTextAlign;
    sticker?: string;
    privacy?: StoryPrivacy;
  }
) {
  const storyId = makeId('story');
  const cleanMedia = sanitizeMediaUrl(data.mediaUrl);
  const payload: Record<string, unknown> = {
    authorId: author.uid,
    authorName: clampStr(author.displayName, MAX_LENGTHS.DISPLAY_NAME),
    authorPhoto: sanitizeMediaUrl(author.photoURL),
    isPublic: true,
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  };
  if (cleanMedia) {
    payload.mediaUrl = cleanMedia;
    payload.mediaType = data.mediaType || 'image';
  }
  if (data.bgGradient) payload.bgGradient = clampStr(data.bgGradient, 160);
  if (data.caption) payload.caption = clampStr(data.caption, MAX_LENGTHS.STORY_CAPTION);
  if (data.fontStyle) payload.fontStyle = data.fontStyle;
  if (data.textAlign) payload.textAlign = data.textAlign;
  if (data.sticker) payload.sticker = clampStr(data.sticker, 40);
  if (data.privacy) payload.privacy = data.privacy;

  try {
    await setDoc(doc(db, 'stories', storyId), payload);
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, `stories/${storyId}`);
  }
}

export async function toggleStoryReaction(
  story: Story,
  emoji: string,
  actor: UserProfile
) {
  const nextReactions: Record<string, string> = { ...(story.reactions || {}) };
  if (nextReactions[actor.uid] === emoji) {
    delete nextReactions[actor.uid];
  } else {
    nextReactions[actor.uid] = clampStr(emoji, 16) || '❤️';
  }
  try {
    await updateDoc(doc(db, 'stories', story.id), {
      reactions: nextReactions,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `stories/${story.id}`);
  }
}

export async function deleteStory(storyId: string) {
  try {
    await deleteDoc(doc(db, 'stories', storyId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, `stories/${storyId}`);
  }
}

export async function sendFriendRequest(me: UserProfile, target: UserProfile) {
  const fid = getPairId(me.uid, target.uid);
  const users: [string, string] = me.uid < target.uid ? [me.uid, target.uid] : [target.uid, me.uid];
  const batch = writeBatch(db);
  batch.set(doc(db, 'friendships', fid), {
    users,
    requesterId: me.uid,
    receiverId: target.uid,
    status: 'pending',
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  });
  batch.set(doc(db, 'notifications', makeId('notif')), {
    recipientId: target.uid,
    actorId: me.uid,
    actorName: clampStr(me.displayName, MAX_LENGTHS.DISPLAY_NAME),
    actorPhoto: sanitizeMediaUrl(me.photoURL),
    type: 'friend_request',
    text: 'sent you a friend request.',
    read: false,
    createdAt: serverTimestamp(),
  });

  try {
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, `friendships/${fid}`);
  }
}

export async function acceptFriendRequest(friendship: Friendship, me: UserProfile) {
  const batch = writeBatch(db);
  batch.update(doc(db, 'friendships', friendship.id), {
    status: 'accepted',
    updatedAt: serverTimestamp(),
  });
  batch.set(doc(db, 'notifications', makeId('notif')), {
    recipientId: friendship.requesterId,
    actorId: me.uid,
    actorName: clampStr(me.displayName, MAX_LENGTHS.DISPLAY_NAME),
    actorPhoto: sanitizeMediaUrl(me.photoURL),
    type: 'friend_accept',
    text: 'accepted your friend request.',
    read: false,
    createdAt: serverTimestamp(),
  });
  try {
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `friendships/${friendship.id}`);
  }
}

export async function removeFriendship(friendshipId: string) {
  try {
    await deleteDoc(doc(db, 'friendships', friendshipId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, `friendships/${friendshipId}`);
  }
}

export async function fetchUserProfileById(uid: string): Promise<UserProfile | null> {
  const cleanUid = uid.trim();
  if (!cleanUid || !/^[a-zA-Z0-9_-]{1,128}$/.test(cleanUid)) return null;
  try {
    const snap = await getDoc(doc(db, 'users', cleanUid));
    if (!snap.exists()) return null;
    return snap.data() as UserProfile;
  } catch {
    return null;
  }
}

export async function ensureConversation(me: UserProfile, other: UserProfile): Promise<string> {
  const convId = getPairId(me.uid, other.uid);
  const convRef = doc(db, 'conversations', convId);
  try {
    const snap = await getDoc(convRef);
    if (!snap.exists()) {
      const participants: [string, string] =
        me.uid < other.uid ? [me.uid, other.uid] : [other.uid, me.uid];
      await setDoc(convRef, {
        participants,
        participantNames: {
          [me.uid]: clampStr(me.displayName, MAX_LENGTHS.DISPLAY_NAME) || 'User',
          [other.uid]: clampStr(other.displayName, MAX_LENGTHS.DISPLAY_NAME) || 'User',
        },
        participantPhotos: {
          [me.uid]: sanitizeMediaUrl(me.photoURL),
          [other.uid]: sanitizeMediaUrl(other.photoURL),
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
        lastMessage: 'Started a conversation',
        lastSenderId: me.uid,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }
    return convId;
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, `conversations/${convId}`);
  }
  return convId;
}

export async function createGroupConversation(
  me: UserProfile,
  members: UserProfile[],
  groupName: string,
  groupAvatarUrl?: string
): Promise<string> {
  const uniqueMap = new Map<string, UserProfile>();
  uniqueMap.set(me.uid, me);
  members.forEach((m) => {
    if (m.uid && m.uid !== me.uid) uniqueMap.set(m.uid, m);
  });
  const allMembers = Array.from(uniqueMap.values()).slice(0, 20);
  const convId = makeId('grpchat');
  const participantNames: Record<string, string> = {};
  const participantPhotos: Record<string, string> = {};
  const unreadBy: Record<string, boolean> = {};

  allMembers.forEach((m) => {
    participantNames[m.uid] = clampStr(m.displayName, MAX_LENGTHS.DISPLAY_NAME) || 'User';
    participantPhotos[m.uid] = sanitizeMediaUrl(m.photoURL);
    if (m.uid !== me.uid) unreadBy[m.uid] = true;
  });

  const cleanGroupName =
    clampStr(groupName, MAX_LENGTHS.GROUP_NAME) ||
    clampStr(
      allMembers
        .filter((m) => m.uid !== me.uid)
        .map((m) => m.displayName.split(' ')[0])
        .slice(0, 3)
        .join(', '),
      MAX_LENGTHS.GROUP_NAME
    ) ||
    'Group Chat';

  const cleanAvatar = sanitizeMediaUrl(groupAvatarUrl, ASSETS.COVER_CITY_SKYLINE);

  try {
    const batch = writeBatch(db);
    batch.set(doc(db, 'conversations', convId), {
      participants: allMembers.map((m) => m.uid),
      participantNames,
      participantPhotos,
      isGroup: true,
      groupName: cleanGroupName,
      groupAvatarUrl: cleanAvatar,
      themeColor: '#8B5CF6',
      quickEmoji: '🚀',
      nicknames: {},
      unreadBy,
      typingBy: {},
      mutedBy: {},
      pinnedBy: { [me.uid]: true },
      archivedBy: {},
      lastMessage: `${me.displayName} created group "${cleanGroupName}"`.slice(0, 500),
      lastSenderId: me.uid,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    const initMsgId = makeId('msg');
    batch.set(doc(db, 'conversations', convId, 'messages', initMsgId), {
      conversationId: convId,
      senderId: me.uid,
      text: `Created group "${cleanGroupName}"`,
      msgType: 'text',
      reactions: {},
      seenBy: { [me.uid]: true },
      deleted: false,
      createdAt: serverTimestamp(),
    });
    await batch.commit();
    return convId;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, `conversations/${convId}`);
  }
  return convId;
}

export async function sendRichChatMessage(
  conversation: Conversation,
  me: UserProfile,
  payload: {
    text: string;
    msgType?: ChatMessageType;
    mediaUrl?: string;
    fileName?: string;
    fileSize?: string;
    audioDurationSec?: number;
    stickerEmoji?: string;
    stickerLabel?: string;
    stickerBg?: string;
    forwarded?: boolean;
    replyTo?: { id: string; text: string; sender: string };
  }
) {
  const msgType: ChatMessageType = payload.msgType ?? 'text';
  const fallbackText =
    msgType === 'video'
      ? 'Video'
      : msgType === 'image'
      ? 'Photo'
      : msgType === 'file'
      ? payload.fileName || 'Attachment'
      : msgType === 'sticker'
      ? payload.stickerLabel || 'Sticker'
      : '';
  const cleanText = clampStr(payload.text || fallbackText, MAX_LENGTHS.MESSAGE_TEXT);
  if (!cleanText) return;

  const msgId = makeId('msg');
  const batch = writeBatch(db);
  const cleanMedia = sanitizeMediaUrl(payload.mediaUrl);

  const msgDoc: Record<string, unknown> = {
    conversationId: conversation.id,
    senderId: me.uid,
    text: cleanText,
    msgType,
    reactions: {},
    seenBy: { [me.uid]: true },
    deleted: false,
    createdAt: serverTimestamp(),
  };

  if (cleanMedia) msgDoc.mediaUrl = cleanMedia;
  if (payload.fileName) msgDoc.fileName = clampStr(payload.fileName, 120);
  if (payload.fileSize) msgDoc.fileSize = clampStr(payload.fileSize, 32);
  if (typeof payload.audioDurationSec === 'number') {
    msgDoc.audioDurationSec = Math.max(0, Math.min(300, Math.round(payload.audioDurationSec)));
  }
  if (payload.stickerEmoji) msgDoc.stickerEmoji = clampStr(payload.stickerEmoji, 16);
  if (payload.stickerLabel) msgDoc.stickerLabel = clampStr(payload.stickerLabel, 40);
  if (payload.stickerBg) msgDoc.stickerBg = clampStr(payload.stickerBg, 80);
  if (payload.forwarded) msgDoc.forwarded = true;
  if (payload.replyTo) {
    msgDoc.replyToId = payload.replyTo.id;
    msgDoc.replyToText = clampStr(payload.replyTo.text, 300) || 'Message';
    msgDoc.replyToSender = clampStr(payload.replyTo.sender, 80) || 'Member';
  }

  let preview = cleanText;
  if (msgType === 'video') preview = payload.text ? `🎬 ${cleanText}` : '🎬 Sent a video';
  else if (msgType === 'image') preview = payload.text ? `📷 ${cleanText}` : '📷 Sent a photo';
  else if (msgType === 'file') preview = `📎 ${payload.fileName || cleanText}`;
  else if (msgType === 'sticker') preview = `${payload.stickerEmoji || '✨'} ${payload.stickerLabel || cleanText}`;
  else if (msgType === 'voice') preview = `🎤 Voice message (${msgDoc.audioDurationSec ?? 0}s)`;
  else if (msgType === 'call') preview = `📞 ${cleanText}`;

  const nextUnread: Record<string, boolean> = { ...(conversation.unreadBy || {}) };
  conversation.participants.forEach((pid) => {
    nextUnread[pid] = pid !== me.uid;
  });

  const nextTyping: Record<string, boolean> = { ...(conversation.typingBy || {}), [me.uid]: false };

  batch.set(doc(db, 'conversations', conversation.id, 'messages', msgId), msgDoc);
  batch.update(doc(db, 'conversations', conversation.id), {
    lastMessage: clampStr(preview, 500),
    lastSenderId: me.uid,
    participantNames: {
      ...(conversation.participantNames || {}),
      [me.uid]: clampStr(me.displayName, MAX_LENGTHS.DISPLAY_NAME) || 'User',
    },
    participantPhotos: {
      ...(conversation.participantPhotos || {}),
      [me.uid]: sanitizeMediaUrl(me.photoURL),
    },
    unreadBy: nextUnread,
    typingBy: nextTyping,
    updatedAt: serverTimestamp(),
  });

  try {
    await batch.commit();
  } catch (error) {
    handleFirestoreError(
      error,
      OperationType.CREATE,
      `conversations/${conversation.id}/messages/${msgId}`
    );
  }
}

export async function sendChatMessage(
  conversationId: string,
  me: UserProfile,
  other: UserProfile,
  text: string
) {
  const trimmed = clampStr(text, MAX_LENGTHS.MESSAGE_TEXT);
  if (!trimmed) return;

  await ensureConversation(me, other);

  const msgId = makeId('msg');
  const batch = writeBatch(db);
  batch.set(doc(db, 'conversations', conversationId, 'messages', msgId), {
    conversationId,
    senderId: me.uid,
    text: trimmed,
    msgType: 'text',
    reactions: {},
    seenBy: { [me.uid]: true },
    deleted: false,
    createdAt: serverTimestamp(),
  });
  batch.update(doc(db, 'conversations', conversationId), {
    lastMessage: clampStr(trimmed, 500),
    lastSenderId: me.uid,
    participantNames: {
      [me.uid]: clampStr(me.displayName, MAX_LENGTHS.DISPLAY_NAME) || 'User',
      [other.uid]: clampStr(other.displayName, MAX_LENGTHS.DISPLAY_NAME) || 'User',
    },
    participantPhotos: {
      [me.uid]: sanitizeMediaUrl(me.photoURL),
      [other.uid]: sanitizeMediaUrl(other.photoURL),
    },
    unreadBy: {
      [me.uid]: false,
      [other.uid]: true,
    },
    typingBy: {
      [me.uid]: false,
    },
    updatedAt: serverTimestamp(),
  });

  try {
    await batch.commit();
  } catch (error) {
    handleFirestoreError(
      error,
      OperationType.CREATE,
      `conversations/${conversationId}/messages/${msgId}`
    );
  }
}

export async function reactToMessage(
  conversationId: string,
  message: ChatMessage,
  emoji: string,
  uid: string
) {
  const nextReactions: Record<string, string> = { ...(message.reactions || {}) };
  if (nextReactions[uid] === emoji) {
    delete nextReactions[uid];
  } else {
    nextReactions[uid] = emoji;
  }
  try {
    await updateDoc(doc(db, 'conversations', conversationId, 'messages', message.id), {
      reactions: nextReactions,
    });
  } catch (error) {
    handleFirestoreError(
      error,
      OperationType.UPDATE,
      `conversations/${conversationId}/messages/${message.id}`
    );
  }
}

export async function editChatMessage(
  conversationId: string,
  messageId: string,
  nextText: string
) {
  const clean = clampStr(nextText, MAX_LENGTHS.MESSAGE_TEXT);
  if (!clean) return;
  try {
    await updateDoc(doc(db, 'conversations', conversationId, 'messages', messageId), {
      text: clean,
      edited: true,
    });
  } catch (error) {
    handleFirestoreError(
      error,
      OperationType.UPDATE,
      `conversations/${conversationId}/messages/${messageId}`
    );
  }
}

export async function hideChatMessageForSelf(
  conversationId: string,
  message: ChatMessage,
  uid: string
) {
  try {
    await updateDoc(doc(db, 'conversations', conversationId, 'messages', message.id), {
      hiddenBy: { ...(message.hiddenBy || {}), [uid]: true },
    });
  } catch (error) {
    handleFirestoreError(
      error,
      OperationType.UPDATE,
      `conversations/${conversationId}/messages/${message.id}`
    );
  }
}

export async function unsendChatMessage(conversationId: string, messageId: string) {
  try {
    await updateDoc(doc(db, 'conversations', conversationId, 'messages', messageId), {
      deleted: true,
      text: 'Message unsent',
    });
  } catch (error) {
    handleFirestoreError(
      error,
      OperationType.UPDATE,
      `conversations/${conversationId}/messages/${messageId}`
    );
  }
}

export async function markConversationRead(
  conversation: Conversation,
  uid: string,
  unreadMessages: ChatMessage[]
) {
  const needsConvRead = Boolean(conversation.unreadBy?.[uid]);
  const msgsToMark = unreadMessages
    .filter((m) => m.senderId !== uid && !m.seenBy?.[uid])
    .slice(-15);

  if (!needsConvRead && msgsToMark.length === 0) return;

  const batch = writeBatch(db);
  if (needsConvRead) {
    batch.update(doc(db, 'conversations', conversation.id), {
      unreadBy: { ...(conversation.unreadBy || {}), [uid]: false },
      updatedAt: serverTimestamp(),
    });
  }
  msgsToMark.forEach((m) => {
    batch.update(doc(db, 'conversations', conversation.id, 'messages', m.id), {
      seenBy: { ...(m.seenBy || {}), [uid]: true },
    });
  });

  try {
    await batch.commit();
  } catch {
    // non-fatal read receipt sync
  }
}

export async function setConversationTyping(
  conversation: Conversation,
  uid: string,
  isTyping: boolean
) {
  if (Boolean(conversation.typingBy?.[uid]) === isTyping) return;
  try {
    await updateDoc(doc(db, 'conversations', conversation.id), {
      typingBy: { ...(conversation.typingBy || {}), [uid]: isTyping },
      updatedAt: serverTimestamp(),
    });
  } catch {
    // non-fatal typing sync
  }
}

export async function updateConversationCustomization(
  conversationId: string,
  updates: {
    groupName?: string;
    groupAvatarUrl?: string;
    themeColor?: string;
    quickEmoji?: string;
    nicknames?: Record<string, string>;
    mutedBy?: Record<string, boolean>;
    pinnedBy?: Record<string, boolean>;
    archivedBy?: Record<string, boolean>;
    unreadBy?: Record<string, boolean>;
  }
) {
  const payload: Record<string, unknown> = {
    updatedAt: serverTimestamp(),
  };
  if (updates.groupName !== undefined) {
    payload.groupName = clampStr(updates.groupName, MAX_LENGTHS.GROUP_NAME) || 'Group Chat';
  }
  if (updates.groupAvatarUrl !== undefined) {
    payload.groupAvatarUrl = sanitizeMediaUrl(updates.groupAvatarUrl, ASSETS.COVER_CITY_SKYLINE);
  }
  if (updates.themeColor !== undefined) {
    payload.themeColor = clampStr(updates.themeColor, 20) || '#06B6D4';
  }
  if (updates.quickEmoji !== undefined) {
    payload.quickEmoji = clampStr(updates.quickEmoji, 16) || '👍';
  }
  if (updates.nicknames !== undefined) payload.nicknames = updates.nicknames;
  if (updates.mutedBy !== undefined) payload.mutedBy = updates.mutedBy;
  if (updates.pinnedBy !== undefined) payload.pinnedBy = updates.pinnedBy;
  if (updates.archivedBy !== undefined) payload.archivedBy = updates.archivedBy;
  if (updates.unreadBy !== undefined) payload.unreadBy = updates.unreadBy;

  try {
    await updateDoc(doc(db, 'conversations', conversationId), payload);
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `conversations/${conversationId}`);
  }
}

export async function deleteConversation(conversationId: string) {
  try {
    await deleteDoc(doc(db, 'conversations', conversationId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, `conversations/${conversationId}`);
  }
}

export async function markNotificationRead(notificationId: string) {
  try {
    await updateDoc(doc(db, 'notifications', notificationId), { read: true });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `notifications/${notificationId}`);
  }
}

export async function markAllNotificationsRead(items: NotificationItem[]) {
  const unread = items.filter((n) => !n.read);
  if (unread.length === 0) return;
  const batch = writeBatch(db);
  unread.slice(0, 30).forEach((n) => {
    batch.update(doc(db, 'notifications', n.id), { read: true });
  });
  try {
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, 'notifications');
  }
}

export async function createGroup(
  me: UserProfile,
  data: {
    name: string;
    description: string;
    category: string;
    coverUrl: string;
    privacy: 'public' | 'private';
    icon?: string;
    accentColor?: string;
    requirePostApproval?: boolean;
    rules?: string[];
    channels?: string[];
  }
) {
  const groupId = makeId('grp');
  const cleanName = clampStr(data.name, MAX_LENGTHS.GROUP_NAME);
  if (cleanName.length < 2) return;
  const cleanCategory = clampStr(data.category, 40) || 'Creators';
  const cleanRules = (data.rules || [])
    .map((r) => clampStr(r, 180))
    .filter(Boolean)
    .slice(0, 12);
  const cleanChannels = (data.channels && data.channels.length > 0 ? data.channels : ['general', 'introductions'])
    .map((c) => c.toLowerCase().replace(/[^a-z0-9-_]/g, '-').replace(/^-+|-+$/g, '').slice(0, 32))
    .filter(Boolean)
    .slice(0, 8);

  const batch = writeBatch(db);
  batch.set(doc(db, 'groups', groupId), {
    name: cleanName,
    description: clampStr(data.description, MAX_LENGTHS.GROUP_DESC),
    category: cleanCategory.length >= 2 ? cleanCategory : 'Creators',
    coverUrl: sanitizeMediaUrl(data.coverUrl, ASSETS.FEED_MOUNTAIN_VALLEY) || ASSETS.FEED_MOUNTAIN_VALLEY,
    icon: clampStr(data.icon || '⚡', 16),
    accentColor: clampStr(data.accentColor || '#06B6D4', 20),
    creatorId: me.uid,
    privacy: data.privacy,
    requirePostApproval: Boolean(data.requirePostApproval),
    rules: cleanRules,
    channels: cleanChannels.length > 0 ? cleanChannels : ['general'],
    membersCount: 1,
    isDiscoverable: true,
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  });
  batch.set(doc(db, 'groups', groupId, 'members', me.uid), {
    groupId,
    userId: me.uid,
    userName: clampStr(me.displayName, MAX_LENGTHS.DISPLAY_NAME) || 'Creator',
    userPhoto: sanitizeMediaUrl(me.photoURL),
    role: 'admin',
    status: 'active',
    joinedAt: serverTimestamp(),
  });
  const welcomeMsgId = makeId('gmsg');
  batch.set(doc(db, 'groups', groupId, 'messages', welcomeMsgId), {
    groupId,
    channelId: cleanChannels[0] || 'general',
    senderId: me.uid,
    senderName: clampStr(me.displayName, MAX_LENGTHS.DISPLAY_NAME) || 'Creator',
    senderPhoto: sanitizeMediaUrl(me.photoURL),
    text: `Welcome to ${cleanName}! Introduce yourself or share what you are building.`,
    createdAt: serverTimestamp(),
  });
  try {
    await batch.commit();
    return groupId;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, `groups/${groupId}`);
  }
}

export async function updateGroupSettings(
  groupId: string,
  updates: {
    name?: string;
    description?: string;
    category?: string;
    coverUrl?: string;
    icon?: string;
    accentColor?: string;
    privacy?: 'public' | 'private';
    requirePostApproval?: boolean;
    rules?: string[];
    channels?: string[];
  }
) {
  const payload: Record<string, unknown> = {
    updatedAt: serverTimestamp(),
  };
  if (updates.name !== undefined) {
    const clean = clampStr(updates.name, MAX_LENGTHS.GROUP_NAME);
    if (clean.length >= 2) payload.name = clean;
  }
  if (updates.description !== undefined) {
    payload.description = clampStr(updates.description, MAX_LENGTHS.GROUP_DESC);
  }
  if (updates.category !== undefined) {
    const cat = clampStr(updates.category, 40);
    if (cat.length >= 2) payload.category = cat;
  }
  if (updates.coverUrl !== undefined) {
    payload.coverUrl = sanitizeMediaUrl(updates.coverUrl, ASSETS.FEED_MOUNTAIN_VALLEY) || ASSETS.FEED_MOUNTAIN_VALLEY;
  }
  if (updates.icon !== undefined) payload.icon = clampStr(updates.icon, 16) || '⚡';
  if (updates.accentColor !== undefined) payload.accentColor = clampStr(updates.accentColor, 20) || '#06B6D4';
  if (updates.privacy !== undefined) payload.privacy = updates.privacy;
  if (updates.requirePostApproval !== undefined) payload.requirePostApproval = Boolean(updates.requirePostApproval);
  if (updates.rules !== undefined) {
    payload.rules = updates.rules.map((r) => clampStr(r, 180)).filter(Boolean).slice(0, 12);
  }
  if (updates.channels !== undefined) {
    const clean = updates.channels
      .map((c) => c.toLowerCase().replace(/[^a-z0-9-_]/g, '-').replace(/^-+|-+$/g, '').slice(0, 32))
      .filter(Boolean)
      .slice(0, 8);
    if (clean.length > 0) payload.channels = clean;
  }

  try {
    await updateDoc(doc(db, 'groups', groupId), payload);
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `groups/${groupId}`);
  }
}

export async function joinGroup(group: Group, me: UserProfile) {
  const isPrivate = group.privacy === 'private';
  const batch = writeBatch(db);
  batch.set(doc(db, 'groups', group.id, 'members', me.uid), {
    groupId: group.id,
    userId: me.uid,
    userName: clampStr(me.displayName, MAX_LENGTHS.DISPLAY_NAME) || 'Member',
    userPhoto: sanitizeMediaUrl(me.photoURL),
    role: 'member',
    status: isPrivate ? 'pending' : 'active',
    joinedAt: serverTimestamp(),
  });
  if (!isPrivate) {
    batch.update(doc(db, 'groups', group.id), {
      membersCount: increment(1),
      updatedAt: serverTimestamp(),
    });
  }
  if (group.creatorId && group.creatorId !== me.uid) {
    batch.set(doc(db, 'notifications', makeId('notif')), {
      recipientId: group.creatorId,
      actorId: me.uid,
      actorName: clampStr(me.displayName, MAX_LENGTHS.DISPLAY_NAME) || 'Member',
      actorPhoto: sanitizeMediaUrl(me.photoURL),
      type: 'group_join',
      text: clampStr(
        isPrivate ? `requested to join ${group.name}.` : `joined ${group.name}.`,
        MAX_LENGTHS.NOTIFICATION_TEXT
      ),
      targetGroupId: group.id,
      read: false,
      createdAt: serverTimestamp(),
    });
  }
  try {
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, `groups/${group.id}`);
  }
}

export async function leaveGroup(
  group: Group,
  uid: string,
  currentStatus: GroupMemberStatus | 'none' = 'active'
) {
  if (currentStatus === 'pending') {
    try {
      await deleteDoc(doc(db, 'groups', group.id, 'members', uid));
    } catch (error) {
      handleFirestoreError(error, OperationType.DELETE, `groups/${group.id}/members/${uid}`);
    }
    return;
  }

  const batch = writeBatch(db);
  batch.delete(doc(db, 'groups', group.id, 'members', uid));
  batch.update(doc(db, 'groups', group.id), {
    membersCount: Math.max(1, (group.membersCount || 1) - 1),
    updatedAt: serverTimestamp(),
  });
  try {
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, `groups/${group.id}`);
  }
}

export async function approveGroupMember(group: Group, targetUid: string, actor: UserProfile) {
  const batch = writeBatch(db);
  batch.update(doc(db, 'groups', group.id, 'members', targetUid), {
    status: 'active',
  });
  batch.update(doc(db, 'groups', group.id), {
    membersCount: increment(1),
    updatedAt: serverTimestamp(),
  });
  if (targetUid !== actor.uid) {
    batch.set(doc(db, 'notifications', makeId('notif')), {
      recipientId: targetUid,
      actorId: actor.uid,
      actorName: clampStr(actor.displayName, MAX_LENGTHS.DISPLAY_NAME) || 'Admin',
      actorPhoto: sanitizeMediaUrl(actor.photoURL),
      type: 'group_approved',
      text: clampStr(`approved your request to join ${group.name}.`, MAX_LENGTHS.NOTIFICATION_TEXT),
      targetGroupId: group.id,
      read: false,
      createdAt: serverTimestamp(),
    });
  }
  try {
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `groups/${group.id}/members/${targetUid}`);
  }
}

export async function declineOrRemoveGroupMember(
  group: Group,
  targetUid: string,
  wasActive: boolean
) {
  if (!wasActive) {
    try {
      await deleteDoc(doc(db, 'groups', group.id, 'members', targetUid));
    } catch (error) {
      handleFirestoreError(error, OperationType.DELETE, `groups/${group.id}/members/${targetUid}`);
    }
    return;
  }

  const batch = writeBatch(db);
  batch.delete(doc(db, 'groups', group.id, 'members', targetUid));
  batch.update(doc(db, 'groups', group.id), {
    membersCount: Math.max(1, (group.membersCount || 1) - 1),
    updatedAt: serverTimestamp(),
  });
  try {
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, `groups/${group.id}/members/${targetUid}`);
  }
}

export async function updateGroupMemberRole(
  groupId: string,
  targetUid: string,
  role: GroupRole
) {
  try {
    await updateDoc(doc(db, 'groups', groupId, 'members', targetUid), { role });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `groups/${groupId}/members/${targetUid}`);
  }
}

export async function inviteFriendToGroup(group: Group, friendUid: string, actor: UserProfile) {
  const notifId = makeId('notif');
  try {
    await setDoc(doc(db, 'notifications', notifId), {
      recipientId: friendUid,
      actorId: actor.uid,
      actorName: clampStr(actor.displayName, MAX_LENGTHS.DISPLAY_NAME) || 'Friend',
      actorPhoto: sanitizeMediaUrl(actor.photoURL),
      type: 'group_invite',
      text: clampStr(`invited you to join ${group.name}.`, MAX_LENGTHS.NOTIFICATION_TEXT),
      targetGroupId: group.id,
      read: false,
      createdAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, `notifications/${notifId}`);
  }
}

export async function pinOrModerateGroupPost(
  postId: string,
  updates: { isPinned?: boolean; moderationStatus?: 'approved' | 'pending' }
) {
  const payload: Record<string, unknown> = {
    updatedAt: serverTimestamp(),
  };
  if (updates.isPinned !== undefined) payload.isPinned = updates.isPinned;
  if (updates.moderationStatus !== undefined) payload.moderationStatus = updates.moderationStatus;
  try {
    await updateDoc(doc(db, 'posts', postId), payload);
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `posts/${postId}`);
  }
}

export async function sendGroupChannelMessage(
  groupId: string,
  channelId: string,
  me: UserProfile,
  text: string,
  mediaUrl?: string
) {
  const cleanText = clampStr(text, 1200);
  const cleanMedia = sanitizeMediaUrl(mediaUrl);
  if (!cleanText && !cleanMedia) return;
  const msgId = makeId('gmsg');
  const payload: Record<string, unknown> = {
    groupId,
    channelId: clampStr(channelId, 40) || 'general',
    senderId: me.uid,
    senderName: clampStr(me.displayName, MAX_LENGTHS.DISPLAY_NAME) || 'Member',
    senderPhoto: sanitizeMediaUrl(me.photoURL),
    text: cleanText || 'Shared a photo',
    createdAt: serverTimestamp(),
  };
  if (cleanMedia) payload.mediaUrl = cleanMedia;
  try {
    await setDoc(doc(db, 'groups', groupId, 'messages', msgId), payload);
    return msgId;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, `groups/${groupId}/messages/${msgId}`);
  }
}

export async function deleteGroupChannelMessage(groupId: string, messageId: string) {
  try {
    await deleteDoc(doc(db, 'groups', groupId, 'messages', messageId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, `groups/${groupId}/messages/${messageId}`);
  }
}

export async function createGroupEvent(
  group: Group,
  me: UserProfile,
  data: {
    title: string;
    description: string;
    dateTimeLabel: string;
    location: string;
    category: GroupEventCategory;
    coverUrl?: string;
  }
) {
  const eventId = makeId('gev');
  const title = clampStr(data.title, 100);
  if (title.length < 2) return;
  try {
    await setDoc(doc(db, 'groups', group.id, 'events', eventId), {
      groupId: group.id,
      title,
      description: clampStr(data.description, 500),
      dateTimeLabel: clampStr(data.dateTimeLabel, 60) || 'Upcoming',
      location: clampStr(data.location, 120) || 'Corex Community Lounge',
      category: data.category,
      coverUrl: sanitizeMediaUrl(data.coverUrl, group.coverUrl) || group.coverUrl || ASSETS.COVER_CITY_SKYLINE,
      hostId: me.uid,
      hostName: clampStr(me.displayName, MAX_LENGTHS.DISPLAY_NAME) || 'Host',
      hostPhoto: sanitizeMediaUrl(me.photoURL),
      rsvps: { [me.uid]: 'going' },
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    return eventId;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, `groups/${group.id}/events/${eventId}`);
  }
}

export async function rsvpGroupEvent(
  groupId: string,
  event: GroupEvent,
  uid: string,
  status: GroupRsvpStatus
) {
  try {
    await updateDoc(doc(db, 'groups', groupId, 'events', event.id), {
      rsvps: {
        ...(event.rsvps || {}),
        [uid]: status,
      },
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `groups/${groupId}/events/${event.id}`);
  }
}

export async function deleteGroupEvent(groupId: string, eventId: string) {
  try {
    await deleteDoc(doc(db, 'groups', groupId, 'events', eventId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, `groups/${groupId}/events/${eventId}`);
  }
}

export async function addGroupResource(
  groupId: string,
  me: UserProfile,
  data: {
    title: string;
    kind: 'image' | 'video' | 'file' | 'link';
    url: string;
    fileSize?: string;
  }
) {
  const resId = makeId('gres');
  const cleanUrl = sanitizeMediaUrl(data.url);
  if (!cleanUrl) return;
  const payload: Record<string, unknown> = {
    groupId,
    uploaderId: me.uid,
    uploaderName: clampStr(me.displayName, MAX_LENGTHS.DISPLAY_NAME) || 'Member',
    title: clampStr(data.title, 100) || 'Community Resource',
    kind: data.kind,
    url: cleanUrl,
    createdAt: serverTimestamp(),
  };
  if (data.fileSize) payload.fileSize = clampStr(data.fileSize, 32);
  try {
    await setDoc(doc(db, 'groups', groupId, 'resources', resId), payload);
    return resId;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, `groups/${groupId}/resources/${resId}`);
  }
}

export async function deleteGroupResource(groupId: string, resourceId: string) {
  try {
    await deleteDoc(doc(db, 'groups', groupId, 'resources', resourceId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, `groups/${groupId}/resources/${resourceId}`);
  }
}

export async function createMarketplaceListing(
  me: UserProfile,
  data: {
    title: string;
    price: number;
    category: string;
    condition: 'New' | 'Used - Like New' | 'Used - Good' | 'Used - Fair';
    location: string;
    description: string;
    imageUrl: string;
  }
) {
  const listingId = makeId('item');
  try {
    await setDoc(doc(db, 'marketplace', listingId), {
      sellerId: me.uid,
      sellerName: clampStr(me.displayName, MAX_LENGTHS.DISPLAY_NAME),
      sellerPhoto: sanitizeMediaUrl(me.photoURL),
      title: clampStr(data.title, MAX_LENGTHS.LISTING_TITLE),
      price: Math.max(0, Number(data.price) || 0),
      currency: '$',
      category: clampStr(data.category, 40),
      condition: data.condition,
      location: clampStr(data.location, 80),
      description: clampStr(data.description, MAX_LENGTHS.LISTING_DESC),
      imageUrl: clampStr(data.imageUrl || ASSETS.MARKET_CAMERA_KIT, MAX_LENGTHS.URL),
      status: 'available',
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    return listingId;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, `marketplace/${listingId}`);
  }
}

export async function markListingSold(listingId: string) {
  try {
    await updateDoc(doc(db, 'marketplace', listingId), {
      status: 'sold',
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `marketplace/${listingId}`);
  }
}

export async function deleteListing(listingId: string) {
  try {
    await deleteDoc(doc(db, 'marketplace', listingId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, `marketplace/${listingId}`);
  }
}

export const groupCollection = (groupId: string) => collection(db, 'groups', groupId, 'members');

export async function saveMessengerNote(
  me: UserProfile,
  data: { text: string; emoji?: string; musicTrack?: string },
  existingNote?: MessengerNote | null
) {
  const cleanText = clampStr(data.text, 60);
  if (!cleanText) return;
  const noteRef = doc(db, 'notes', me.uid);
  const cleanEmoji = clampStr(data.emoji || '💭', 16);
  const cleanMusic = clampStr(data.musicTrack || '', 80);
  const cleanPhoto = sanitizeMediaUrl(me.photoURL);

  try {
    if (existingNote) {
      await updateDoc(noteRef, {
        authorName: clampStr(me.displayName, MAX_LENGTHS.DISPLAY_NAME) || 'User',
        authorPhoto: cleanPhoto,
        text: cleanText,
        emoji: cleanEmoji,
        musicTrack: cleanMusic,
        updatedAt: serverTimestamp(),
      });
    } else {
      const payload: Record<string, unknown> = {
        uid: me.uid,
        authorName: clampStr(me.displayName, MAX_LENGTHS.DISPLAY_NAME) || 'User',
        authorPhoto: cleanPhoto,
        text: cleanText,
        emoji: cleanEmoji,
        reactions: {},
        repliesCount: 0,
        isPublic: true,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      };
      if (cleanMusic) {
        payload.musicTrack = cleanMusic;
      }
      await setDoc(noteRef, payload);
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, `notes/${me.uid}`);
  }
}

export async function toggleNoteReaction(
  note: MessengerNote,
  emoji: string,
  actor: UserProfile
) {
  const nextReactions: Record<string, string> = { ...(note.reactions || {}) };
  if (nextReactions[actor.uid] === emoji) {
    delete nextReactions[actor.uid];
  } else {
    nextReactions[actor.uid] = clampStr(emoji, 16) || '❤️';
  }
  try {
    await updateDoc(doc(db, 'notes', note.uid), {
      reactions: nextReactions,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `notes/${note.uid}`);
  }
}

export async function addNoteReply(
  note: MessengerNote,
  text: string,
  actor: UserProfile
) {
  const cleanText = clampStr(text, 500);
  if (!cleanText) return;
  const replyId = makeId('nrep');
  const batch = writeBatch(db);
  batch.set(doc(db, 'notes', note.uid, 'replies', replyId), {
    noteUid: note.uid,
    authorId: actor.uid,
    authorName: clampStr(actor.displayName, MAX_LENGTHS.DISPLAY_NAME) || 'User',
    authorPhoto: sanitizeMediaUrl(actor.photoURL),
    text: cleanText,
    createdAt: serverTimestamp(),
  });
  batch.update(doc(db, 'notes', note.uid), {
    repliesCount: typeof note.repliesCount === 'number' ? note.repliesCount + 1 : 1,
    updatedAt: serverTimestamp(),
  });
  try {
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, `notes/${note.uid}/replies/${replyId}`);
  }
}

export async function deleteNoteReply(noteUid: string, replyId: string) {
  try {
    await deleteDoc(doc(db, 'notes', noteUid, 'replies', replyId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, `notes/${noteUid}/replies/${replyId}`);
  }
}

export async function deleteMessengerNote(uid: string) {
  try {
    await deleteDoc(doc(db, 'notes', uid));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, `notes/${uid}`);
  }
}

export async function createReel(
  me: UserProfile,
  data: {
    title: string;
    category: ReelCategory;
    posterUrl: string;
    videoUrl?: string;
    audioTitle: string;
    durationSec: number;
  }
) {
  const reelId = makeId('reel');
  const cleanPoster = sanitizeMediaUrl(data.posterUrl, ASSETS.STORY_COASTAL_SUNSET) || ASSETS.STORY_COASTAL_SUNSET;
  const cleanVideo = sanitizeMediaUrl(data.videoUrl);
  const payload: Record<string, unknown> = {
    authorId: me.uid,
    authorName: clampStr(me.displayName, MAX_LENGTHS.DISPLAY_NAME) || 'User',
    authorPhoto: sanitizeMediaUrl(me.photoURL),
    title: clampStr(data.title, 200) || 'New Reel',
    category: data.category,
    posterUrl: cleanPoster,
    audioTitle: clampStr(data.audioTitle || `Original audio · ${me.displayName}`, 80) || 'Original Audio',
    durationSec: Math.max(5, Math.min(90, Math.round(data.durationSec || 24))),
    likesCount: 0,
    commentsCount: 0,
    sharesCount: 0,
    isPublic: true,
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  };
  if (cleanVideo) {
    payload.videoUrl = cleanVideo;
  }
  try {
    await setDoc(doc(db, 'reels', reelId), payload);
    return reelId;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, `reels/${reelId}`);
    throw error;
  }
}

export async function deleteReel(reelId: string) {
  try {
    await deleteDoc(doc(db, 'reels', reelId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, `reels/${reelId}`);
  }
}

export async function toggleReelLike(reelId: string, uid: string, _currentlyLiked: boolean) {
  const likeRef = doc(db, 'reels', reelId, 'likes', uid);
  const reelRef = doc(db, 'reels', reelId);

  try {
    await runTransaction(db, async (tx) => {
      const reelSnap = await tx.get(reelRef);
      if (!reelSnap.exists()) return;
      const currentLikes = Math.max(0, Number((reelSnap.data() as ReelDoc).likesCount) || 0);
      const likeSnap = await tx.get(likeRef);
      if (likeSnap.exists()) {
        tx.delete(likeRef);
        tx.update(reelRef, {
          likesCount: Math.max(0, currentLikes - 1),
          updatedAt: serverTimestamp(),
        });
      } else {
        tx.set(likeRef, {
          reelId,
          userId: uid,
          createdAt: serverTimestamp(),
        });
        tx.update(reelRef, {
          likesCount: currentLikes + 1,
          updatedAt: serverTimestamp(),
        });
      }
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, `reels/${reelId}/likes/${uid}`);
  }
}

export async function addReelComment(reelId: string, author: UserProfile, text: string) {
  const clean = clampStr(text, 500);
  if (!clean) return;
  const commentId = makeId('rcmt');
  const batch = writeBatch(db);
  batch.set(doc(db, 'reels', reelId, 'comments', commentId), {
    reelId,
    authorId: author.uid,
    authorName: clampStr(author.displayName, MAX_LENGTHS.DISPLAY_NAME) || 'User',
    authorPhoto: sanitizeMediaUrl(author.photoURL),
    text: clean,
    createdAt: serverTimestamp(),
  });
  batch.update(doc(db, 'reels', reelId), {
    commentsCount: increment(1),
    updatedAt: serverTimestamp(),
  });
  try {
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, `reels/${reelId}/comments/${commentId}`);
  }
}

export async function shareReelToFeed(
  reel: Pick<ReelDoc, 'id' | 'authorName' | 'title' | 'posterUrl' | 'videoUrl'> & {
    isCurated?: boolean;
    customCaption?: string;
    groupId?: string;
    groupName?: string;
  },
  actor: UserProfile
) {
  const batch = writeBatch(db);
  const postId = makeId('post');
  const cleanMedia = sanitizeMediaUrl(
    reel.videoUrl || reel.posterUrl,
    ASSETS.STORY_COASTAL_SUNSET
  );
  const defaultBody = `Shared a Reel from ${reel.authorName}:\n"${reel.title}"`;
  const captionBody = reel.customCaption?.trim()
    ? `${reel.customCaption.trim()}\n\n${defaultBody}`
    : defaultBody;

  const postPayload: Record<string, unknown> = {
    authorId: actor.uid,
    authorName: clampStr(actor.displayName, MAX_LENGTHS.DISPLAY_NAME) || 'User',
    authorPhoto: sanitizeMediaUrl(actor.photoURL),
    content: clampStr(captionBody, MAX_LENGTHS.POST_CONTENT),
    mediaUrl: cleanMedia,
    mediaType: reel.videoUrl && cleanMedia === reel.videoUrl ? 'video' : 'image',
    visibility: 'public',
    likesCount: 0,
    commentsCount: 0,
    sharesCount: 0,
    reactionSummary: {},
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  };

  if (reel.groupId && reel.groupName) {
    postPayload.groupId = reel.groupId;
    postPayload.groupName = clampStr(reel.groupName, 100);
    postPayload.moderationStatus = 'approved';
  }

  batch.set(doc(db, 'posts', postId), postPayload);
  if (!reel.isCurated) {
    batch.update(doc(db, 'reels', reel.id), {
      sharesCount: increment(1),
      updatedAt: serverTimestamp(),
    });
  }
  try {
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, `reels/${reel.id}`);
  }
}

