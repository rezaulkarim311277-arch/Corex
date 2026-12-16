import type { Timestamp } from 'firebase/firestore';

export type ReactionType = 'like' | 'love' | 'care' | 'haha' | 'wow' | 'sad' | 'angry';

export type PostVisibility = 'public' | 'friends' | 'only_me';

export type AppTab =
  | 'home'
  | 'friends'
  | 'watch'
  | 'marketplace'
  | 'groups'
  | 'messenger'
  | 'profile'
  | 'saved'
  | 'memories'
  | 'events';

export const MAX_LENGTHS = {
  DISPLAY_NAME: 80,
  URL: 500,
  AVATAR_URL: 16000,
  BIO: 300,
  LOCATION: 100,
  WORK: 120,
  EDUCATION: 120,
  POST_CONTENT: 3000,
  FEELING: 60,
  COMMENT_TEXT: 1000,
  STORY_CAPTION: 240,
  MESSAGE_TEXT: 1500,
  GROUP_NAME: 80,
  GROUP_DESC: 500,
  LISTING_TITLE: 100,
  LISTING_DESC: 1000,
  NOTIFICATION_TEXT: 200,
} as const;

export const RELATIONSHIP_OPTIONS = [
  'Single',
  'In a relationship',
  'Engaged',
  'Married',
  'Complicated',
  'Prefer not to say',
] as const;

export type RelationshipStatus = (typeof RELATIONSHIP_OPTIONS)[number];

export interface UserProfile {
  uid: string;
  displayName: string;
  photoURL: string;
  coverURL: string;
  bio: string;
  location?: string;
  work?: string;
  education?: string;
  relationshipStatus?: RelationshipStatus;
  isOnline: boolean;
  isPublicProfile: boolean;
  friendsCount: number;
  createdAt?: Timestamp;
  updatedAt?: Timestamp;
}

export interface UserPrivateInfo {
  uid: string;
  email: string;
  theme: 'light' | 'dark';
  seededStarter: boolean;
  updatedAt?: Timestamp;
}

export type ReactionSummary = Partial<Record<ReactionType, number>>;

export interface Post {
  id: string;
  authorId: string;
  authorName: string;
  authorPhoto: string;
  content: string;
  mediaUrl?: string;
  mediaType: 'none' | 'image' | 'video';
  feeling?: string;
  visibility: PostVisibility;
  groupId?: string;
  groupName?: string;
  isPinned?: boolean;
  moderationStatus?: 'approved' | 'pending';
  likesCount: number;
  commentsCount: number;
  sharesCount: number;
  reactionSummary?: ReactionSummary;
  poll?: {
    question: string;
    options: { id: string; label: string; votes?: number }[];
  };
  pollVotes?: Record<string, string>;
  sharedFrom?: {
    authorName: string;
    content: string;
    mediaUrl?: string;
  };
  createdAt?: Timestamp;
  updatedAt?: Timestamp;
}

export interface PostReaction {
  id: string;
  postId: string;
  userId: string;
  userName: string;
  type: ReactionType;
  updatedAt?: Timestamp;
}

export interface CommentItem {
  id: string;
  postId: string;
  authorId: string;
  authorName: string;
  authorPhoto: string;
  text: string;
  parentCommentId?: string;
  createdAt?: Timestamp;
}

export type StoryFontStyle = 'display' | 'serif' | 'mono' | 'neon';
export type StoryTextAlign = 'left' | 'center' | 'right';
export type StoryPrivacy = 'public' | 'friends' | 'close_friends';

export interface Story {
  id: string;
  authorId: string;
  authorName: string;
  authorPhoto: string;
  mediaUrl?: string;
  mediaType?: 'none' | 'image' | 'video';
  bgGradient?: string;
  caption?: string;
  fontStyle?: StoryFontStyle;
  textAlign?: StoryTextAlign;
  sticker?: string;
  privacy?: StoryPrivacy;
  reactions?: Record<string, string>;
  isPublic: boolean;
  createdAt?: Timestamp;
  updatedAt?: Timestamp;
}

export interface Friendship {
  id: string;
  users: [string, string];
  requesterId: string;
  receiverId: string;
  status: 'pending' | 'accepted';
  createdAt?: Timestamp;
  updatedAt?: Timestamp;
}

export interface Conversation {
  id: string;
  participants: string[];
  participantNames: Record<string, string>;
  participantPhotos: Record<string, string>;
  isGroup?: boolean;
  groupName?: string;
  groupAvatarUrl?: string;
  themeColor?: string;
  quickEmoji?: string;
  nicknames?: Record<string, string>;
  unreadBy?: Record<string, boolean>;
  typingBy?: Record<string, boolean>;
  mutedBy?: Record<string, boolean>;
  pinnedBy?: Record<string, boolean>;
  archivedBy?: Record<string, boolean>;
  lastMessage: string;
  lastSenderId: string;
  createdAt?: Timestamp;
  updatedAt?: Timestamp;
}

export type ChatMessageType = 'text' | 'image' | 'video' | 'file' | 'sticker' | 'voice' | 'call';

export interface ChatMessage {
  id: string;
  conversationId: string;
  senderId: string;
  text: string;
  msgType?: ChatMessageType;
  mediaUrl?: string;
  fileName?: string;
  fileSize?: string;
  audioDurationSec?: number;
  stickerEmoji?: string;
  stickerLabel?: string;
  stickerBg?: string;
  replyToId?: string;
  replyToText?: string;
  replyToSender?: string;
  reactions?: Record<string, string>;
  seenBy?: Record<string, boolean>;
  hiddenBy?: Record<string, boolean>;
  edited?: boolean;
  forwarded?: boolean;
  deleted?: boolean;
  createdAt?: Timestamp;
}

export interface NotificationItem {
  id: string;
  recipientId: string;
  actorId: string;
  actorName: string;
  actorPhoto: string;
  type:
    | 'like'
    | 'comment'
    | 'friend_request'
    | 'friend_accept'
    | 'share'
    | 'group_join'
    | 'group_invite'
    | 'group_event'
    | 'group_post'
    | 'group_approved'
    | 'message';
  text: string;
  targetPostId?: string;
  targetGroupId?: string;
  read: boolean;
  createdAt?: Timestamp;
}

export type GroupRole = 'admin' | 'moderator' | 'member';
export type GroupMemberStatus = 'active' | 'pending';
export type GroupEventCategory = 'Meetup' | 'Workshop' | 'Livestream' | 'AMA';
export type GroupRsvpStatus = 'going' | 'interested' | 'cant_go';

export interface Group {
  id: string;
  name: string;
  description: string;
  category: string;
  coverUrl: string;
  icon?: string;
  accentColor?: string;
  creatorId: string;
  privacy: 'public' | 'private';
  requirePostApproval?: boolean;
  rules?: string[];
  channels?: string[];
  membersCount: number;
  isDiscoverable: boolean;
  createdAt?: Timestamp;
  updatedAt?: Timestamp;
}

export interface GroupMember {
  id: string;
  groupId: string;
  userId: string;
  userName?: string;
  userPhoto?: string;
  role: GroupRole;
  status?: GroupMemberStatus;
  joinedAt?: Timestamp;
}

export interface GroupChannelMessage {
  id: string;
  groupId: string;
  channelId: string;
  senderId: string;
  senderName: string;
  senderPhoto: string;
  text: string;
  mediaUrl?: string;
  createdAt?: Timestamp;
}

export interface GroupEvent {
  id: string;
  groupId: string;
  title: string;
  description: string;
  dateTimeLabel: string;
  location: string;
  category: GroupEventCategory;
  coverUrl: string;
  hostId: string;
  hostName: string;
  hostPhoto: string;
  rsvps: Record<string, GroupRsvpStatus>;
  createdAt?: Timestamp;
  updatedAt?: Timestamp;
}

export interface GroupResource {
  id: string;
  groupId: string;
  uploaderId: string;
  uploaderName: string;
  title: string;
  kind: 'image' | 'video' | 'file' | 'link';
  url: string;
  fileSize?: string;
  createdAt?: Timestamp;
}

export interface MarketplaceListing {
  id: string;
  sellerId: string;
  sellerName: string;
  sellerPhoto: string;
  title: string;
  price: number;
  currency: string;
  category: string;
  condition: 'New' | 'Used - Like New' | 'Used - Good' | 'Used - Fair';
  location: string;
  description: string;
  imageUrl: string;
  status: 'available' | 'sold';
  createdAt?: Timestamp;
  updatedAt?: Timestamp;
}

export interface SavedPost {
  id: string;
  userId: string;
  postId: string;
  savedAt?: Timestamp;
}

export interface MessengerNote {
  id: string;
  uid: string;
  authorName: string;
  authorPhoto: string;
  text: string;
  emoji?: string;
  musicTrack?: string;
  reactions?: Record<string, string>;
  repliesCount?: number;
  isPublic: boolean;
  createdAt?: Timestamp;
  updatedAt?: Timestamp;
}

export interface NoteReplyDoc {
  id: string;
  noteUid: string;
  authorId: string;
  authorName: string;
  authorPhoto: string;
  text: string;
  createdAt?: Timestamp;
}

export type ReelCategory = 'For You' | 'Design' | 'Travel' | 'Tech' | 'Music' | 'Comedy' | 'Lifestyle';

export interface ReelDoc {
  id: string;
  authorId: string;
  authorName: string;
  authorPhoto: string;
  title: string;
  category: ReelCategory;
  posterUrl: string;
  videoUrl?: string;
  audioTitle: string;
  durationSec: number;
  likesCount: number;
  commentsCount: number;
  sharesCount: number;
  isPublic: boolean;
  createdAt?: Timestamp;
  updatedAt?: Timestamp;
}

export interface ReelComment {
  id: string;
  reelId: string;
  authorId: string;
  authorName: string;
  authorPhoto: string;
  text: string;
  createdAt?: Timestamp;
}

