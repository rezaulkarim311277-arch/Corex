import { ASSETS } from '../constants/assets';
import type { ReactionType } from '../types';

export type SocialTab = 'home' | 'friends' | 'reels' | 'groups' | 'profile';

export type CommunityPostTopic = 'Announcements' | 'Discussion' | 'Q&A' | 'Resources';

export interface CorexUser {
  id: string;
  name: string;
  handle: string;
  bio: string;
  location: string;
  verified: boolean;
  isOnline: boolean;
  lastActiveLabel?: string;
  avatarGradient: string;
  avatarUrl?: string;
  coverUrl: string;
  friendsCount: number;
  relation: 'self' | 'friend' | 'incoming_request' | 'outgoing_request' | 'suggestion';
  badge?: 'Top Contributor' | 'Founder' | 'Rising Creator';
  streakDays?: number;
}

export interface CorexMessageReaction {
  emoji: string;
  count: number;
  bySelf: boolean;
}

export interface CorexMessage {
  id: string;
  senderId: string;
  senderName?: string;
  text: string;
  createdAtLabel: string;
  type?: 'text' | 'image' | 'video' | 'file' | 'voice' | 'sticker' | 'call';
  mediaUrl?: string;
  fileName?: string;
  fileSize?: string;
  voiceDurationSec?: number;
  stickerEmoji?: string;
  stickerLabel?: string;
  stickerBg?: string;
  status?: 'Sent' | 'Delivered' | 'Seen';
  edited?: boolean;
  unsent?: boolean;
  hiddenForSelf?: boolean;
  forwarded?: boolean;
  replyTo?: {
    id: string;
    senderName: string;
    text: string;
  };
  reactions?: CorexMessageReaction[];
  reaction?: string;
}

export interface CorexChatThread {
  id: string;
  kind?: 'direct' | 'group' | 'request';
  userId: string;
  groupName?: string;
  groupAvatarUrl?: string;
  memberIds?: string[];
  unreadCount: number;
  pinned?: boolean;
  muted?: boolean;
  archived?: boolean;
  themeColor?: string;
  quickEmoji?: string;
  nickname?: string;
  lastMessagePreview?: string;
  lastUpdatedLabel?: string;
  messages: CorexMessage[];
}

export interface CorexNoteReply {
  id: string;
  authorId: string;
  authorName: string;
  authorGradient: string;
  authorAvatarUrl?: string;
  text: string;
  createdAtLabel: string;
}

export interface CorexNoteReaction {
  emoji: string;
  count: number;
  bySelf: boolean;
}

export interface CorexNote {
  id: string;
  userId: string;
  text: string;
  emoji: string;
  song?: string;
  songUrl?: string;
  songArtist?: string;
  songArtwork?: string;
  createdAtLabel: string;
  reactions?: Record<string, string>;
  replies?: CorexNoteReply[];
  repliesCount?: number;
}

export interface CorexStoryReaction {
  emoji: string;
  count: number;
  bySelf: boolean;
}

export interface CorexStory {
  id: string;
  authorId: string;
  authorName: string;
  authorVerified: boolean;
  authorGradient: string;
  authorAvatarUrl?: string;
  mediaUrl?: string;
  mediaType?: 'none' | 'image' | 'video';
  bgGradient?: string;
  caption: string;
  fontStyle?: 'display' | 'serif' | 'mono' | 'neon';
  textAlign?: 'left' | 'center' | 'right';
  sticker?: string;
  privacy?: 'public' | 'friends' | 'close_friends';
  reactions?: Record<string, string>;
  createdAtLabel: string;
  expiresAtMs?: number;
  viewed?: boolean;
}

export interface CorexPollOption {
  id: string;
  label: string;
  votes: number;
}

export interface CorexComment {
  id: string;
  authorId: string;
  authorName: string;
  authorVerified: boolean;
  authorGradient: string;
  authorAvatarUrl?: string;
  text: string;
  createdAtLabel: string;
  parentId?: string;
}

export interface CorexPost {
  id: string;
  authorId: string;
  authorName: string;
  authorVerified: boolean;
  authorGradient: string;
  authorAvatarUrl?: string;
  groupId?: string;
  groupName?: string;
  topic?: CommunityPostTopic;
  isPinned?: boolean;
  moderationStatus?: 'approved' | 'pending';
  authorBadge?: 'Top Contributor' | 'Founder' | 'Rising Creator';
  authorStreakDays?: number;
  content: string;
  mediaUrl?: string;
  mediaType?: 'none' | 'image' | 'video';
  feeling?: string;
  privacy: 'public' | 'friends';
  createdAtLabel: string;
  myReaction: ReactionType | null;
  reactionCounts: Record<ReactionType, number>;
  comments: CorexComment[];
  commentsCountTotal?: number;
  sharesCount: number;
  poll?: {
    question: string;
    options: CorexPollOption[];
    votedOptionId: string | null;
  };
  sharedFrom?: {
    authorName: string;
    content: string;
    mediaUrl?: string;
  };
}

export interface CorexNotification {
  id: string;
  actorName: string;
  actorGradient: string;
  text: string;
  createdAtLabel: string;
  read: boolean;
  targetTab: SocialTab;
  targetPostId?: string;
  targetGroupId?: string;
}

export interface CorexGroupMember {
  userId: string;
  name: string;
  handle: string;
  avatarGradient: string;
  avatarUrl?: string;
  role: 'admin' | 'moderator' | 'member';
  status: 'active' | 'pending';
  joinedAtLabel: string;
}

export interface CorexGroupChannelMessage {
  id: string;
  channelId: string;
  senderId: string;
  senderName: string;
  senderGradient: string;
  senderAvatarUrl?: string;
  text: string;
  mediaUrl?: string;
  createdAtLabel: string;
}

export interface CorexGroupEvent {
  id: string;
  title: string;
  description: string;
  dateTimeLabel: string;
  location: string;
  category: 'Meetup' | 'Workshop' | 'Livestream' | 'AMA';
  coverUrl: string;
  hostId: string;
  hostName: string;
  rsvps: Record<string, 'going' | 'interested' | 'cant_go'>;
}

export interface CorexGroupResource {
  id: string;
  uploaderId: string;
  uploaderName: string;
  title: string;
  kind: 'image' | 'video' | 'file' | 'link';
  url: string;
  fileSize?: string;
  createdAtLabel: string;
}

export interface CorexGroup {
  id: string;
  name: string;
  category: string;
  description: string;
  coverUrl: string;
  icon?: string;
  accentColor?: string;
  privacy: 'public' | 'private';
  creatorId?: string;
  requirePostApproval?: boolean;
  rules: string[];
  channels: string[];
  membersCount: number;
  joined: boolean;
  membershipStatus?: 'active' | 'pending' | 'none';
  myRole?: 'admin' | 'moderator' | 'member' | null;
  createdAtLabel?: string;
  unreadActivityCount?: number;
  members?: CorexGroupMember[];
  channelMessages?: CorexGroupChannelMessage[];
  events?: CorexGroupEvent[];
  resources?: CorexGroupResource[];
}

export interface CorexReel {
  id: string;
  authorId: string;
  authorName: string;
  authorVerified: boolean;
  authorGradient: string;
  authorAvatarUrl?: string;
  title: string;
  audioName: string;
  category: 'For You' | 'Design' | 'Travel' | 'Tech';
  durationSec: number;
  posterUrl: string;
  videoUrl?: string;
  palette: [string, string, string];
  motif: 'waves' | 'aurora' | 'city' | 'pulse';
  likesCount: number;
  liked: boolean;
  saved: boolean;
  sharesCount: number;
  comments: { id: string; authorName: string; text: string; createdAtLabel: string }[];
}

export const INITIAL_SELF_USER: CorexUser = {
  id: 'u-self',
  name: 'Rezaul Karim',
  handle: '@rezaul.corex',
  bio: 'Product designer & creative technologist building ultra-fast dark studio interfaces.',
  location: 'Dhaka · San Francisco',
  verified: true,
  isOnline: true,
  avatarGradient: 'from-[#06B6D4] to-[#7C3AED]',
  coverUrl: ASSETS.COVER_CITY_SKYLINE,
  friendsCount: 418,
  relation: 'self',
  badge: 'Top Contributor',
  streakDays: 14,
};

export const INITIAL_USERS: CorexUser[] = [
  INITIAL_SELF_USER,
  {
    id: 'u-maya',
    name: 'Maya Lin',
    handle: '@mayalin.studio',
    bio: 'Motion director exploring procedural light & real-time WebGL.',
    location: 'Tokyo',
    verified: true,
    isOnline: true,
    lastActiveLabel: 'Active now',
    avatarGradient: 'from-[#22D3EE] to-[#0284C7]',
    coverUrl: ASSETS.STORY_COASTAL_SUNSET,
    friendsCount: 892,
    relation: 'friend',
    badge: 'Top Contributor',
    streakDays: 21,
  },
  {
    id: 'u-arjun',
    name: 'Arjun Mehta',
    handle: '@arjun.dev',
    bio: 'Systems engineer · Low-latency UI & distributed state.',
    location: 'Bengaluru',
    verified: true,
    isOnline: true,
    lastActiveLabel: 'Active now',
    avatarGradient: 'from-[#8B5CF6] to-[#4F46E5]',
    coverUrl: ASSETS.FEED_MOUNTAIN_VALLEY,
    friendsCount: 640,
    relation: 'friend',
    badge: 'Top Contributor',
    streakDays: 11,
  },
  {
    id: 'u-elena',
    name: 'Elena Vance',
    handle: '@elenavance',
    bio: 'Photographer & visual storyteller chasing coastal horizons.',
    location: 'Lisbon',
    verified: false,
    isOnline: false,
    lastActiveLabel: 'Active 14m ago',
    avatarGradient: 'from-[#06B6D4] to-[#10B981]',
    coverUrl: ASSETS.STORY_MORNING_CAFE,
    friendsCount: 315,
    relation: 'friend',
    badge: 'Rising Creator',
    streakDays: 7,
  },
  {
    id: 'u-liam',
    name: 'Liam Thorne',
    handle: '@liam.audio',
    bio: 'Sound designer & analog synth builder.',
    location: 'Berlin',
    verified: true,
    isOnline: true,
    lastActiveLabel: 'Active now',
    avatarGradient: 'from-[#F59E0B] to-[#EA580C]',
    coverUrl: ASSETS.MARKET_STUDIO_HEADPHONES,
    friendsCount: 512,
    relation: 'incoming_request',
  },
  {
    id: 'u-zara',
    name: 'Zara Noor',
    handle: '@zaranoor',
    bio: 'Architectural lighting & minimalist spaces.',
    location: 'Dubai',
    verified: false,
    isOnline: true,
    lastActiveLabel: 'Active 5m ago',
    avatarGradient: 'from-[#EC4899] to-[#8B5CF6]',
    coverUrl: ASSETS.COVER_CITY_SKYLINE,
    friendsCount: 274,
    relation: 'incoming_request',
  },
  {
    id: 'u-noah',
    name: 'Noah Sterling',
    handle: '@noah.lens',
    bio: 'Camera gear collector & street filmmaker.',
    location: 'Toronto',
    verified: true,
    isOnline: false,
    lastActiveLabel: 'Active 1h ago',
    avatarGradient: 'from-[#14B8A6] to-[#0891B2]',
    coverUrl: ASSETS.MARKET_CAMERA_KIT,
    friendsCount: 730,
    relation: 'suggestion',
  },
  {
    id: 'u-sara',
    name: 'Sara Kovács',
    handle: '@sarakovacs',
    bio: 'Typography geek & editorial designer.',
    location: 'Budapest',
    verified: false,
    isOnline: true,
    lastActiveLabel: 'Active now',
    avatarGradient: 'from-[#6366F1] to-[#22D3EE]',
    coverUrl: ASSETS.FEED_MOUNTAIN_VALLEY,
    friendsCount: 198,
    relation: 'suggestion',
  },
];

export const INITIAL_STORIES: CorexStory[] = [
  {
    id: 'st-maya',
    authorId: 'u-maya',
    authorName: 'Maya Lin',
    authorVerified: true,
    authorGradient: 'from-[#22D3EE] to-[#0284C7]',
    mediaUrl: ASSETS.STORY_COASTAL_SUNSET,
    caption: 'Golden hour test shoot by the cliffs — zero filters.',
    createdAtLabel: '24m ago',
  },
  {
    id: 'st-arjun',
    authorId: 'u-arjun',
    authorName: 'Arjun Mehta',
    authorVerified: true,
    authorGradient: 'from-[#8B5CF6] to-[#4F46E5]',
    mediaUrl: ASSETS.COVER_CITY_SKYLINE,
    caption: 'Late-night skyline view from the studio.',
    createdAtLabel: '1h ago',
  },
  {
    id: 'st-elena',
    authorId: 'u-elena',
    authorName: 'Elena Vance',
    authorVerified: false,
    authorGradient: 'from-[#06B6D4] to-[#10B981]',
    mediaUrl: ASSETS.STORY_MORNING_CAFE,
    caption: 'Morning pour-over before editing.',
    createdAtLabel: '3h ago',
  },
  {
    id: 'st-noah',
    authorId: 'u-noah',
    authorName: 'Noah Sterling',
    authorVerified: true,
    authorGradient: 'from-[#14B8A6] to-[#0891B2]',
    bgGradient: 'linear-gradient(135deg, #090A0F 0%, #0E7490 55%, #4C1D95 100%)',
    caption: 'New 35mm cinema lens arrived today. First reel drops tonight!',
    createdAtLabel: '5h ago',
  },
];

export const INITIAL_POSTS: CorexPost[] = [
  {
    id: 'post-1',
    authorId: 'u-maya',
    authorName: 'Maya Lin',
    authorVerified: true,
    authorGradient: 'from-[#22D3EE] to-[#0284C7]',
    authorBadge: 'Top Contributor',
    authorStreakDays: 21,
    content:
      'Just wrapped our dark-studio motion study above the highland valley. Subtle rim lighting and clean contrast beat flashy effects every single time.',
    mediaUrl: ASSETS.FEED_MOUNTAIN_VALLEY,
    feeling: 'inspired ✨',
    privacy: 'public',
    createdAtLabel: '28m ago',
    myReaction: null,
    reactionCounts: { like: 84, love: 41, care: 9, haha: 2, wow: 18, sad: 0, angry: 0 },
    comments: [
      {
        id: 'c-101',
        authorId: 'u-arjun',
        authorName: 'Arjun Mehta',
        authorVerified: true,
        authorGradient: 'from-[#8B5CF6] to-[#4F46E5]',
        text: 'The atmospheric depth in the ridge shadow looks unreal.',
        createdAtLabel: '19m ago',
      },
      {
        id: 'c-102',
        authorId: 'u-maya',
        authorName: 'Maya Lin',
        authorVerified: true,
        authorGradient: 'from-[#22D3EE] to-[#0284C7]',
        text: 'Appreciate it Arjun! Rendering at 60fps made all the difference.',
        createdAtLabel: '12m ago',
        parentId: 'c-101',
      },
    ],
    sharesCount: 14,
  },
  {
    id: 'post-2',
    authorId: 'u-arjun',
    authorName: 'Arjun Mehta',
    authorVerified: true,
    authorGradient: 'from-[#8B5CF6] to-[#4F46E5]',
    authorBadge: 'Top Contributor',
    authorStreakDays: 11,
    groupId: 'grp-design',
    groupName: 'Dark Studio Creators',
    topic: 'Announcements',
    isPinned: true,
    moderationStatus: 'approved',
    content: 'Quick community poll for our next Corex release — which workspace feature should ship first?',
    privacy: 'public',
    createdAtLabel: '2h ago',
    myReaction: 'like',
    reactionCounts: { like: 52, love: 12, care: 4, haha: 1, wow: 7, sad: 0, angry: 0 },
    poll: {
      question: 'Next flagship Corex feature priority',
      votedOptionId: null,
      options: [
        { id: 'opt-1', label: 'Collaborative real-time boards', votes: 68 },
        { id: 'opt-2', label: 'AI-assisted media timeline', votes: 49 },
        { id: 'opt-3', label: 'Custom shader theme presets', votes: 37 },
      ],
    },
    comments: [
      {
        id: 'c-201',
        authorId: 'u-elena',
        authorName: 'Elena Vance',
        authorVerified: false,
        authorGradient: 'from-[#06B6D4] to-[#10B981]',
        text: 'Voted for custom shader presets — the obsidian mist theme is already my favorite.',
        createdAtLabel: '1h ago',
      },
    ],
    sharesCount: 6,
  },
  {
    id: 'post-grp-design-announce-2',
    authorId: 'u-self',
    authorName: 'Rezaul Karim',
    authorVerified: true,
    authorGradient: 'from-[#06B6D4] to-[#7C3AED]',
    authorBadge: 'Top Contributor',
    authorStreakDays: 14,
    groupId: 'grp-design',
    groupName: 'Dark Studio Creators',
    topic: 'Announcements',
    isPinned: true,
    moderationStatus: 'approved',
    content: 'Friday Critique Night starts at 7:30 PM! Drop your latest dark UI screens in #showcase or share motion links below.',
    privacy: 'public',
    createdAtLabel: '4h ago',
    myReaction: null,
    reactionCounts: { like: 31, love: 15, care: 2, haha: 0, wow: 4, sad: 0, angry: 0 },
    comments: [],
    sharesCount: 5,
  },
  {
    id: 'post-grp-design-qa',
    authorId: 'u-maya',
    authorName: 'Maya Lin',
    authorVerified: true,
    authorGradient: 'from-[#22D3EE] to-[#0284C7]',
    authorBadge: 'Top Contributor',
    authorStreakDays: 21,
    groupId: 'grp-design',
    groupName: 'Dark Studio Creators',
    topic: 'Q&A',
    moderationStatus: 'approved',
    content: 'How are you tuning backdrop-blur opacity on #090A0F cards without muddying cyan border highlights?',
    privacy: 'public',
    createdAtLabel: '1h ago',
    myReaction: null,
    reactionCounts: { like: 24, love: 5, care: 1, haha: 0, wow: 3, sad: 0, angry: 0 },
    comments: [
      {
        id: 'c-qa-1',
        authorId: 'u-self',
        authorName: 'Rezaul Karim',
        authorVerified: true,
        authorGradient: 'from-[#06B6D4] to-[#7C3AED]',
        text: 'Use bg-[#10121A]/75 with a 1px cyan-400/25 border and subtle radial rim highlight.',
        createdAtLabel: '40m ago',
      },
    ],
    sharesCount: 2,
  },
  {
    id: 'post-grp-design-res',
    authorId: 'u-elena',
    authorName: 'Elena Vance',
    authorVerified: false,
    authorGradient: 'from-[#06B6D4] to-[#10B981]',
    authorBadge: 'Rising Creator',
    authorStreakDays: 7,
    groupId: 'grp-design',
    groupName: 'Dark Studio Creators',
    topic: 'Resources',
    moderationStatus: 'approved',
    content: 'Shared our coastal twilight color grading reference frames and dark glass elevation swatches for anyone prototyping hero cards.',
    mediaUrl: ASSETS.STORY_COASTAL_SUNSET,
    privacy: 'public',
    createdAtLabel: '3h ago',
    myReaction: null,
    reactionCounts: { like: 42, love: 19, care: 3, haha: 0, wow: 9, sad: 0, angry: 0 },
    comments: [],
    sharesCount: 11,
  },
  {
    id: 'post-grp-pending-1',
    authorId: 'u-noah',
    authorName: 'Noah Sterling',
    authorVerified: true,
    authorGradient: 'from-[#14B8A6] to-[#0891B2]',
    groupId: 'grp-design',
    groupName: 'Dark Studio Creators',
    topic: 'Discussion',
    moderationStatus: 'pending',
    content: 'Testing a new 35mm anamorphic color LUT on obsidian dark UI cards — feedback welcome before I publish the preset pack.',
    mediaUrl: ASSETS.MARKET_CAMERA_KIT,
    privacy: 'public',
    createdAtLabel: '38m ago',
    myReaction: null,
    reactionCounts: { like: 0, love: 0, care: 0, haha: 0, wow: 0, sad: 0, angry: 0 },
    comments: [],
    sharesCount: 0,
  },
  {
    id: 'post-grp-tech-1',
    authorId: 'u-arjun',
    authorName: 'Arjun Mehta',
    authorVerified: true,
    authorGradient: 'from-[#8B5CF6] to-[#4F46E5]',
    authorBadge: 'Top Contributor',
    authorStreakDays: 11,
    groupId: 'grp-tech',
    groupName: 'Corex Systems & Tech',
    topic: 'Announcements',
    isPinned: true,
    moderationStatus: 'approved',
    content: 'Benchmarked optimistic UI updates alongside Firestore real-time listeners: under 18ms local paint latency with smooth 60fps scroll.',
    privacy: 'public',
    createdAtLabel: '3h ago',
    myReaction: null,
    reactionCounts: { like: 39, love: 14, care: 2, haha: 0, wow: 12, sad: 0, angry: 0 },
    comments: [],
    sharesCount: 9,
  },
  {
    id: 'post-3',
    authorId: 'u-elena',
    authorName: 'Elena Vance',
    authorVerified: false,
    authorGradient: 'from-[#06B6D4] to-[#10B981]',
    content:
      'Dialed in the new studio desk setup with acoustic headphones and espresso on standby. Clean surfaces help me ship twice as fast.',
    mediaUrl: ASSETS.MARKET_STUDIO_HEADPHONES,
    feeling: 'relaxed ☕',
    privacy: 'friends',
    createdAtLabel: '5h ago',
    myReaction: null,
    reactionCounts: { like: 63, love: 29, care: 5, haha: 0, wow: 11, sad: 0, angry: 0 },
    comments: [],
    sharesCount: 4,
  },
];

export const INITIAL_CHATS: Record<string, CorexChatThread> = {
  'u-maya': {
    id: 'u-maya',
    kind: 'direct',
    userId: 'u-maya',
    unreadCount: 1,
    pinned: true,
    themeColor: '#06B6D4',
    quickEmoji: '👍',
    messages: [
      {
        id: 'm-1',
        senderId: 'u-maya',
        senderName: 'Maya Lin',
        text: 'Hey! Did you see the updated volumetric smoke intro on Corex?',
        createdAtLabel: '10:14 AM',
        type: 'text',
      },
      {
        id: 'm-2',
        senderId: 'u-self',
        senderName: 'Rezaul Karim',
        text: 'Yes! That 2.8s mist reveal into the cyan header looks super sharp.',
        createdAtLabel: '10:15 AM',
        type: 'text',
        status: 'Seen',
        reactions: [{ emoji: '🔥', count: 1, bySelf: false }],
      },
      {
        id: 'm-2b',
        senderId: 'u-maya',
        senderName: 'Maya Lin',
        text: 'Cliffside color pass before final grade:',
        mediaUrl: ASSETS.STORY_COASTAL_SUNSET,
        createdAtLabel: '10:16 AM',
        type: 'image',
      },
      {
        id: 'm-3',
        senderId: 'u-maya',
        senderName: 'Maya Lin',
        text: 'Let me know when you push the new feed cards — would love to test them live!',
        createdAtLabel: '10:18 AM',
        type: 'text',
      },
    ],
  },
  'grp-chat-studio': {
    id: 'grp-chat-studio',
    kind: 'group',
    userId: 'grp-chat-studio',
    groupName: 'Corex Design Core',
    groupAvatarUrl: ASSETS.COVER_CITY_SKYLINE,
    memberIds: ['u-self', 'u-maya', 'u-arjun', 'u-elena'],
    unreadCount: 2,
    pinned: true,
    themeColor: '#8B5CF6',
    quickEmoji: '🚀',
    messages: [
      {
        id: 'gm-1',
        senderId: 'u-arjun',
        senderName: 'Arjun Mehta',
        text: 'Just benchmarked the chat scroll — locked at 60fps across mobile & desktop.',
        createdAtLabel: '9:40 AM',
        type: 'text',
      },
      {
        id: 'gm-2',
        senderId: 'u-elena',
        senderName: 'Elena Vance',
        text: 'Uploaded the studio skyline cover and camera stills to shared media.',
        mediaUrl: ASSETS.COVER_CITY_SKYLINE,
        createdAtLabel: '9:52 AM',
        type: 'image',
        reactions: [{ emoji: '❤️', count: 2, bySelf: true }],
      },
      {
        id: 'gm-3',
        senderId: 'u-maya',
        senderName: 'Maya Lin',
        text: 'Voice check before our 11 AM motion sync!',
        createdAtLabel: '10:05 AM',
        type: 'voice',
        voiceDurationSec: 9,
      },
    ],
  },
  'u-arjun': {
    id: 'u-arjun',
    kind: 'direct',
    userId: 'u-arjun',
    unreadCount: 0,
    themeColor: '#06B6D4',
    quickEmoji: '⚡',
    messages: [
      {
        id: 'm-4',
        senderId: 'u-arjun',
        senderName: 'Arjun Mehta',
        text: 'Dropped a quick community poll in Dark Studio Creators.',
        createdAtLabel: 'Yesterday',
        type: 'text',
      },
      {
        id: 'm-4b',
        senderId: 'u-self',
        senderName: 'Rezaul Karim',
        text: 'Nice, just voted! Sending the shader spec PDF over too.',
        createdAtLabel: 'Yesterday',
        type: 'text',
        status: 'Delivered',
      },
    ],
  },
  'u-elena': {
    id: 'u-elena',
    kind: 'direct',
    userId: 'u-elena',
    unreadCount: 0,
    themeColor: '#10B981',
    quickEmoji: '❤️',
    messages: [
      {
        id: 'm-5',
        senderId: 'u-elena',
        senderName: 'Elena Vance',
        text: 'Sending over the coastal sunset RAW stills soon!',
        createdAtLabel: 'Yesterday',
        type: 'text',
      },
    ],
  },
  'u-noah': {
    id: 'u-noah',
    kind: 'request',
    userId: 'u-noah',
    unreadCount: 1,
    themeColor: '#06B6D4',
    quickEmoji: '👍',
    messages: [
      {
        id: 'm-6',
        senderId: 'u-noah',
        senderName: 'Noah Sterling',
        text: 'Hey Rezaul! Saw your Corex studio reels — would love to collab on a 35mm night shoot.',
        createdAtLabel: '35m ago',
        type: 'text',
      },
    ],
  },
};

export const INITIAL_NOTES: CorexNote[] = [
  {
    id: 'note-maya',
    userId: 'u-maya',
    text: 'Color grading till midnight',
    emoji: '🎬',
    song: 'Midnight Rain · Acoustic Vibes',
    createdAtLabel: '18m ago',
  },
  {
    id: 'note-arjun',
    userId: 'u-arjun',
    text: 'Zero-latency mode on ⚡',
    emoji: '💻',
    createdAtLabel: '42m ago',
  },
  {
    id: 'note-sara',
    userId: 'u-sara',
    text: 'Espresso & kerning tweaks',
    emoji: '☕',
    song: 'Sunday Espresso · Lo-Fi Chill',
    createdAtLabel: '1h ago',
  },
  {
    id: 'note-liam',
    userId: 'u-liam',
    text: 'Testing modular synth patch',
    emoji: '🎵',
    song: 'Dhaka City Lights · Synthwave',
    createdAtLabel: '2h ago',
  },
];

export const INITIAL_NOTIFICATIONS: CorexNotification[] = [
  {
    id: 'n-1',
    actorName: 'Maya Lin',
    actorGradient: 'from-[#22D3EE] to-[#0284C7]',
    text: 'sent you a message about the Corex dark studio launch.',
    createdAtLabel: '4m ago',
    read: false,
    targetTab: 'home',
  },
  {
    id: 'n-2',
    actorName: 'Liam Thorne',
    actorGradient: 'from-[#F59E0B] to-[#EA580C]',
    text: 'sent you a friend request.',
    createdAtLabel: '22m ago',
    read: false,
    targetTab: 'friends',
  },
  {
    id: 'n-3',
    actorName: 'Arjun Mehta',
    actorGradient: 'from-[#8B5CF6] to-[#4F46E5]',
    text: 'pinned a community poll in Dark Studio Creators.',
    createdAtLabel: '1h ago',
    read: false,
    targetTab: 'groups',
    targetGroupId: 'grp-design',
  },
];

export const INITIAL_GROUPS: CorexGroup[] = [
  {
    id: 'grp-design',
    name: 'Dark Studio Creators',
    category: 'Creators',
    description: 'High-craft interfaces, volumetric shaders, and 60fps product design critiques.',
    coverUrl: ASSETS.COVER_CITY_SKYLINE,
    icon: '🎨',
    accentColor: '#06B6D4',
    privacy: 'public',
    creatorId: 'u-self',
    requirePostApproval: false,
    rules: [
      'Share constructive design feedback with specific motion or contrast notes.',
      'Include frame-rate or color profile context when posting UI prototypes.',
      'No spam, self-promotion dumps, or uncredited reposts.',
    ],
    channels: ['general', 'help-desk', 'showcase'],
    membersCount: 14820,
    joined: true,
    membershipStatus: 'active',
    myRole: 'admin',
    createdAtLabel: 'Created Jan 2025',
    unreadActivityCount: 3,
    members: [
      {
        userId: 'u-self',
        name: 'Rezaul Karim',
        handle: '@rezaul.corex',
        avatarGradient: 'from-[#06B6D4] to-[#7C3AED]',
        role: 'admin',
        status: 'active',
        joinedAtLabel: 'Founder',
      },
      {
        userId: 'u-maya',
        name: 'Maya Lin',
        handle: '@mayalin.studio',
        avatarGradient: 'from-[#22D3EE] to-[#0284C7]',
        role: 'moderator',
        status: 'active',
        joinedAtLabel: 'Joined Feb 2025',
      },
      {
        userId: 'u-arjun',
        name: 'Arjun Mehta',
        handle: '@arjun.dev',
        avatarGradient: 'from-[#8B5CF6] to-[#4F46E5]',
        role: 'member',
        status: 'active',
        joinedAtLabel: 'Joined Mar 2025',
      },
      {
        userId: 'u-elena',
        name: 'Elena Vance',
        handle: '@elenavance',
        avatarGradient: 'from-[#06B6D4] to-[#10B981]',
        role: 'member',
        status: 'active',
        joinedAtLabel: 'Joined Apr 2025',
      },
      {
        userId: 'u-sara',
        name: 'Sara Kovács',
        handle: '@sarakovacs',
        avatarGradient: 'from-[#6366F1] to-[#22D3EE]',
        role: 'member',
        status: 'pending',
        joinedAtLabel: 'Requested 15m ago',
      },
    ],
    channelMessages: [
      {
        id: 'gcm-1',
        channelId: 'general',
        senderId: 'u-maya',
        senderName: 'Maya Lin',
        senderGradient: 'from-[#22D3EE] to-[#0284C7]',
        text: 'Welcome to the Friday motion & contrast thread! Drop what you are shipping this week.',
        createdAtLabel: '10:12 AM',
      },
      {
        id: 'gcm-2',
        channelId: 'general',
        senderId: 'u-arjun',
        senderName: 'Arjun Mehta',
        senderGradient: 'from-[#8B5CF6] to-[#4F46E5]',
        text: 'Just finished tuning spring curves on the mobile sheet drawer — butter smooth.',
        createdAtLabel: '10:18 AM',
      },
      {
        id: 'gcm-hd-1',
        channelId: 'help-desk',
        senderId: 'u-elena',
        senderName: 'Elena Vance',
        senderGradient: 'from-[#06B6D4] to-[#10B981]',
        text: 'Quick question: which backdrop blur strength works best over dark obsidian gradients?',
        createdAtLabel: '11:05 AM',
      },
      {
        id: 'gcm-hd-2',
        channelId: 'help-desk',
        senderId: 'u-self',
        senderName: 'Rezaul Karim',
        senderGradient: 'from-[#06B6D4] to-[#7C3AED]',
        text: 'Try backdrop-blur-xl with bg-[#10121A]/75 and a 1px cyan-400/25 border — super crisp!',
        createdAtLabel: '11:12 AM',
      },
      {
        id: 'gcm-3',
        channelId: 'showcase',
        senderId: 'u-elena',
        senderName: 'Elena Vance',
        senderGradient: 'from-[#06B6D4] to-[#10B981]',
        text: 'Here is a twilight skyline test banner — curious if the scrim contrast feels balanced.',
        mediaUrl: ASSETS.COVER_CITY_SKYLINE,
        createdAtLabel: 'Yesterday',
      },
    ],
    events: [
      {
        id: 'gev-1',
        title: '60fps Micro-Interactions & Dark Studio UI Workshop',
        description: 'Live Figma + React breakdown of volumetric mist transitions, spring physics, and contrast tuning.',
        dateTimeLabel: 'Fri · 7:30 PM',
        location: 'Corex Live Stage · Audio & Screen',
        category: 'Workshop',
        coverUrl: ASSETS.COVER_CITY_SKYLINE,
        hostId: 'u-maya',
        hostName: 'Maya Lin',
        rsvps: { 'u-self': 'going', 'u-maya': 'going', 'u-arjun': 'interested' },
      },
      {
        id: 'gev-2',
        title: 'Creator Portfolio Teardown & Live Q&A',
        description: 'Submit your case study in #critique-room for live layout and typography feedback.',
        dateTimeLabel: 'Mon · 8:00 PM',
        location: 'Dark Studio Voice Lounge',
        category: 'AMA',
        coverUrl: ASSETS.FEED_MOUNTAIN_VALLEY,
        hostId: 'u-self',
        hostName: 'Rezaul Karim',
        rsvps: { 'u-self': 'going', 'u-elena': 'going' },
      },
    ],
    resources: [
      {
        id: 'gres-1',
        uploaderId: 'u-self',
        uploaderName: 'Rezaul Karim',
        title: 'Corex Obsidian Design Tokens.json',
        kind: 'file',
        url: 'https://corex.studio/tokens/obsidian-v2.json',
        fileSize: '48 KB',
        createdAtLabel: '2d ago',
      },
      {
        id: 'gres-2',
        uploaderId: 'u-maya',
        uploaderName: 'Maya Lin',
        title: 'Coastal Horizon Color Grade LUT',
        kind: 'image',
        url: ASSETS.STORY_COASTAL_SUNSET,
        createdAtLabel: '4d ago',
      },
    ],
  },
  {
    id: 'grp-tech',
    name: 'Corex Systems & Tech',
    category: 'Tech',
    description: 'Low-latency web engineering, Firebase real-time sync patterns, and edge architecture.',
    coverUrl: ASSETS.FEED_MOUNTAIN_VALLEY,
    icon: '⚡',
    accentColor: '#8B5CF6',
    privacy: 'public',
    creatorId: 'u-arjun',
    requirePostApproval: false,
    rules: [
      'Back performance claims with reproducible benchmarks or profiling traces.',
      'Respect beginners and share clean minimal reproduction snippets.',
    ],
    channels: ['general', 'help-desk', 'showcase'],
    membersCount: 11290,
    joined: true,
    membershipStatus: 'active',
    myRole: 'member',
    createdAtLabel: 'Created Nov 2024',
    unreadActivityCount: 2,
    members: [
      {
        userId: 'u-arjun',
        name: 'Arjun Mehta',
        handle: '@arjun.dev',
        avatarGradient: 'from-[#8B5CF6] to-[#4F46E5]',
        role: 'admin',
        status: 'active',
        joinedAtLabel: 'Founder',
      },
      {
        userId: 'u-self',
        name: 'Rezaul Karim',
        handle: '@rezaul.corex',
        avatarGradient: 'from-[#06B6D4] to-[#7C3AED]',
        role: 'member',
        status: 'active',
        joinedAtLabel: 'Joined Jan 2025',
      },
    ],
    channelMessages: [
      {
        id: 'gcm-t1',
        channelId: 'general',
        senderId: 'u-arjun',
        senderName: 'Arjun Mehta',
        senderGradient: 'from-[#8B5CF6] to-[#4F46E5]',
        text: 'Anyone testing Firestore Enterprise read budgets on multi-tab listeners this week?',
        createdAtLabel: '1h ago',
      },
    ],
    events: [
      {
        id: 'gev-t1',
        title: 'Real-Time Sync Architecture Deep Dive',
        description: 'Optimistic local state, conflict resolution, and security rule hardening.',
        dateTimeLabel: 'Sat · 6:00 PM',
        location: 'Corex Engineering Room',
        category: 'Livestream',
        coverUrl: ASSETS.FEED_MOUNTAIN_VALLEY,
        hostId: 'u-arjun',
        hostName: 'Arjun Mehta',
        rsvps: { 'u-arjun': 'going', 'u-self': 'interested' },
      },
    ],
    resources: [
      {
        id: 'gres-t1',
        uploaderId: 'u-arjun',
        uploaderName: 'Arjun Mehta',
        title: 'Real-Time Listener Checklist.pdf',
        kind: 'file',
        url: 'https://corex.studio/docs/realtime-checklist.pdf',
        fileSize: '310 KB',
        createdAtLabel: '5d ago',
      },
    ],
  },
  {
    id: 'grp-study',
    name: 'Focus & Study Guild',
    category: 'Study',
    description: 'Quiet Pomodoro co-working sessions, visual note-taking workflows, and deep reading sprints.',
    coverUrl: ASSETS.STORY_MORNING_CAFE,
    icon: '📚',
    accentColor: '#10B981',
    privacy: 'private',
    creatorId: 'u-elena',
    requirePostApproval: true,
    rules: [
      'Post your sprint goal at the start of each 50-minute focus block.',
      'Keep chat channels calm and distraction-free during group sprints.',
    ],
    channels: ['general', 'help-desk', 'showcase'],
    membersCount: 4780,
    joined: false,
    membershipStatus: 'none',
    myRole: null,
    createdAtLabel: 'Created Mar 2025',
    unreadActivityCount: 1,
    members: [
      {
        userId: 'u-elena',
        name: 'Elena Vance',
        handle: '@elenavance',
        avatarGradient: 'from-[#06B6D4] to-[#10B981]',
        role: 'admin',
        status: 'active',
        joinedAtLabel: 'Founder',
      },
      {
        userId: 'u-sara',
        name: 'Sara Kovács',
        handle: '@sarakovacs',
        avatarGradient: 'from-[#6366F1] to-[#22D3EE]',
        role: 'moderator',
        status: 'active',
        joinedAtLabel: 'Joined Mar 2025',
      },
    ],
    channelMessages: [
      {
        id: 'gcm-s1',
        channelId: 'general',
        senderId: 'u-elena',
        senderName: 'Elena Vance',
        senderGradient: 'from-[#06B6D4] to-[#10B981]',
        text: 'Morning 50/10 focus sprint starts at the top of the hour — espresso ready!',
        createdAtLabel: '45m ago',
      },
    ],
    events: [
      {
        id: 'gev-s1',
        title: 'Sunday Morning Deep Work Sprint (2 Hours)',
        description: 'Silent camera-optional Pomodoro block with a 10-minute wrap-up debrief.',
        dateTimeLabel: 'Sun · 9:00 AM',
        location: 'Study Guild Lounge',
        category: 'Meetup',
        coverUrl: ASSETS.STORY_MORNING_CAFE,
        hostId: 'u-elena',
        hostName: 'Elena Vance',
        rsvps: { 'u-elena': 'going', 'u-sara': 'going' },
      },
    ],
    resources: [],
  },
  {
    id: 'grp-photo',
    name: 'Obsidian Lens Collective',
    category: 'Photography',
    description: 'Low-light cinematography, coastal sunsets, and minimalist architectural photography.',
    coverUrl: ASSETS.STORY_COASTAL_SUNSET,
    icon: '📷',
    accentColor: '#F59E0B',
    privacy: 'public',
    creatorId: 'u-noah',
    requirePostApproval: false,
    rules: [
      'Share camera body, lens focal length, and lighting conditions when possible.',
      'Only upload original photography you shot or edited yourself.',
    ],
    channels: ['general', 'help-desk', 'showcase'],
    membersCount: 9340,
    joined: true,
    membershipStatus: 'active',
    myRole: 'moderator',
    createdAtLabel: 'Created Dec 2024',
    unreadActivityCount: 0,
    members: [
      {
        userId: 'u-noah',
        name: 'Noah Sterling',
        handle: '@noah.lens',
        avatarGradient: 'from-[#14B8A6] to-[#0891B2]',
        role: 'admin',
        status: 'active',
        joinedAtLabel: 'Founder',
      },
      {
        userId: 'u-self',
        name: 'Rezaul Karim',
        handle: '@rezaul.corex',
        avatarGradient: 'from-[#06B6D4] to-[#7C3AED]',
        role: 'moderator',
        status: 'active',
        joinedAtLabel: 'Joined Jan 2025',
      },
    ],
    channelMessages: [],
    events: [],
    resources: [],
  },
  {
    id: 'grp-gear',
    name: 'Minimal Desk & Audio',
    category: 'Hardware',
    description: 'Clean studio setups, custom headphones, cinema rigs, and daily workflow tools.',
    coverUrl: ASSETS.MARKET_CAMERA_KIT,
    icon: '🎧',
    accentColor: '#EC4899',
    privacy: 'public',
    creatorId: 'u-liam',
    requirePostApproval: false,
    rules: [
      'Include a gear breakdown list when sharing desk setup photos.',
      'Keep marketplace links strictly in approved weekly threads.',
    ],
    channels: ['general', 'help-desk', 'showcase'],
    membersCount: 6150,
    joined: false,
    membershipStatus: 'none',
    myRole: null,
    createdAtLabel: 'Created Feb 2025',
    unreadActivityCount: 0,
    members: [
      {
        userId: 'u-liam',
        name: 'Liam Thorne',
        handle: '@liam.audio',
        avatarGradient: 'from-[#F59E0B] to-[#EA580C]',
        role: 'admin',
        status: 'active',
        joinedAtLabel: 'Founder',
      },
    ],
    channelMessages: [],
    events: [],
    resources: [],
  },
];

export const INITIAL_REELS: CorexReel[] = [
  {
    id: 'reel-1',
    authorId: 'u-maya',
    authorName: 'Maya Lin',
    authorVerified: true,
    authorGradient: 'from-[#22D3EE] to-[#0284C7]',
    title: 'Golden Hour Over the Atlantic Cliffs — 60fps Studio Cut',
    audioName: 'Corex Ambient · Coastal Horizon',
    category: 'Travel',
    durationSec: 26,
    posterUrl: ASSETS.STORY_COASTAL_SUNSET,
    palette: ['#22D3EE', '#F59E0B', '#090A0F'],
    motif: 'waves',
    likesCount: 2480,
    liked: false,
    saved: false,
    sharesCount: 184,
    comments: [
      { id: 'rc-1', authorName: 'Arjun Mehta', text: 'Color grading is spot on.', createdAtLabel: '14m ago' },
      { id: 'rc-1b', authorName: 'Elena Vance', text: 'Those cyan highlights over the surf look crisp.', createdAtLabel: '8m ago' },
    ],
  },
  {
    id: 'reel-2',
    authorId: 'u-arjun',
    authorName: 'Arjun Mehta',
    authorVerified: true,
    authorGradient: 'from-[#8B5CF6] to-[#4F46E5]',
    title: 'Highland Valley Mist Drifting at Dawn',
    audioName: 'Obsidian Synth · Morning Drift',
    category: 'For You',
    durationSec: 32,
    posterUrl: ASSETS.FEED_MOUNTAIN_VALLEY,
    palette: ['#06B6D4', '#8B5CF6', '#090A0F'],
    motif: 'aurora',
    likesCount: 1920,
    liked: true,
    saved: false,
    sharesCount: 96,
    comments: [
      { id: 'rc-2', authorName: 'Maya Lin', text: 'Atmospheric lighting goals.', createdAtLabel: '22m ago' },
    ],
  },
  {
    id: 'reel-3',
    authorId: 'u-elena',
    authorName: 'Elena Vance',
    authorVerified: false,
    authorGradient: 'from-[#06B6D4] to-[#10B981]',
    title: 'Midnight Skyline Reflections in 4K',
    audioName: 'Neon Rain · Studio Lo-Fi',
    category: 'Tech',
    durationSec: 21,
    posterUrl: ASSETS.COVER_CITY_SKYLINE,
    palette: ['#38BDF8', '#6366F1', '#090A0F'],
    motif: 'city',
    likesCount: 3140,
    liked: false,
    saved: true,
    sharesCount: 240,
    comments: [],
  },
  {
    id: 'reel-4',
    authorId: 'u-self',
    authorName: 'Rezaul Karim',
    authorVerified: true,
    authorGradient: 'from-[#06B6D4] to-[#7C3AED]',
    title: 'Glassmorphism & Volumetric Mist UI Breakdown in 20 Seconds',
    audioName: 'Corex Studio · Pulse 118 BPM',
    category: 'Design',
    durationSec: 24,
    posterUrl: ASSETS.MARKET_CAMERA_KIT,
    palette: ['#22D3EE', '#7C3AED', '#090A0F'],
    motif: 'pulse',
    likesCount: 4120,
    liked: false,
    saved: false,
    sharesCount: 312,
    comments: [
      { id: 'rc-4', authorName: 'Sara Kovács', text: 'The spring curve timing feels instant!', createdAtLabel: '1h ago' },
    ],
  },
  {
    id: 'reel-5',
    authorId: 'u-liam',
    authorName: 'Liam Thorne',
    authorVerified: true,
    authorGradient: 'from-[#F59E0B] to-[#EA580C]',
    title: 'Morning Pour-Over & Analog Synth Session in the Studio',
    audioName: 'Sunday Espresso · Vinyl Cut',
    category: 'For You',
    durationSec: 29,
    posterUrl: ASSETS.STORY_MORNING_CAFE,
    palette: ['#F59E0B', '#22D3EE', '#090A0F'],
    motif: 'pulse',
    likesCount: 1680,
    liked: false,
    saved: false,
    sharesCount: 74,
    comments: [],
  },
  {
    id: 'reel-6',
    authorId: 'u-noah',
    authorName: 'Noah Sterling',
    authorVerified: true,
    authorGradient: 'from-[#14B8A6] to-[#0891B2]',
    title: 'Acoustic Studio Monitor & Headphone Reference Check',
    audioName: 'Berlin Bassline · Sub Focus',
    category: 'Design',
    durationSec: 19,
    posterUrl: ASSETS.MARKET_STUDIO_HEADPHONES,
    palette: ['#14B8A6', '#8B5CF6', '#090A0F'],
    motif: 'aurora',
    likesCount: 2295,
    liked: false,
    saved: false,
    sharesCount: 138,
    comments: [],
  },
];

export const SIMULATED_REPLIES = [
  'Just checked it out — the cyan contrast against #090A0F looks ultra clean!',
  'Sounds great! Let’s sync up in the Dark Studio Creators group later today.',
  'Love that idea. Pushing a quick update from my end right now.',
  'Totally agree — smooth 60fps transitions make the whole feed feel native.',
] as const;
