import type { ReactionType } from '../types';

export const ASSETS = {
  STORY_COASTAL_SUNSET: '/src/assets/images/story_coastal_sunset_1796969256796.jpg',
  STORY_MORNING_CAFE: '/src/assets/images/story_morning_cafe_1796969256845.jpg',
  COVER_CITY_SKYLINE: '/src/assets/images/cover_city_skyline_1796969256826.jpg',
  FEED_MOUNTAIN_VALLEY: '/src/assets/images/feed_mountain_valley_1796969258480.jpg',
  MARKET_CAMERA_KIT: '/src/assets/images/market_camera_kit_1796969256074.jpg',
  MARKET_STUDIO_HEADPHONES: '/src/assets/images/market_studio_headphones_1796969256079.jpg',
} as const;

export const GALLERY_PRESETS = [
  { label: 'Coastal Sunset', url: ASSETS.STORY_COASTAL_SUNSET },
  { label: 'Morning Cafe', url: ASSETS.STORY_MORNING_CAFE },
  { label: 'City Skyline', url: ASSETS.COVER_CITY_SKYLINE },
  { label: 'Mountain Valley', url: ASSETS.FEED_MOUNTAIN_VALLEY },
  { label: 'Camera Kit', url: ASSETS.MARKET_CAMERA_KIT },
  { label: 'Studio Headphones', url: ASSETS.MARKET_STUDIO_HEADPHONES },
] as const;

export interface ReactionMeta {
  type: ReactionType;
  label: string;
  emoji: string;
  color: string;
}

export const REACTIONS: ReactionMeta[] = [
  { type: 'like', label: 'Like', emoji: '👍', color: '#1877F2' },
  { type: 'love', label: 'Love', emoji: '❤️', color: '#F33E58' },
  { type: 'care', label: 'Care', emoji: '🥰', color: '#F7B125' },
  { type: 'haha', label: 'Haha', emoji: '😂', color: '#F7B125' },
  { type: 'wow', label: 'Wow', emoji: '😮', color: '#F7B125' },
  { type: 'sad', label: 'Sad', emoji: '😢', color: '#F7B125' },
  { type: 'angry', label: 'Angry', emoji: '😡', color: '#E9710F' },
];

export const FEELINGS = [
  'happy 😊',
  'blessed 😇',
  'loved 🥰',
  'excited 🤩',
  'grateful 🙏',
  'motivated 💪',
  'relaxed ☕',
  'traveling ✈️',
  'celebrating 🎉',
] as const;

export const STORY_GRADIENTS = [
  'linear-gradient(135deg, #1877F2 0%, #0A52B5 100%)',
  'linear-gradient(135deg, #FF512F 0%, #DD2476 100%)',
  'linear-gradient(135deg, #11998E 0%, #38EF7D 100%)',
  'linear-gradient(135deg, #4776E6 0%, #8E54E9 100%)',
  'linear-gradient(135deg, #F7971E 0%, #FFD200 100%)',
  'linear-gradient(135deg, #232526 0%, #414345 100%)',
] as const;

export interface WatchReel {
  id: string;
  creatorName: string;
  title: string;
  category: 'For You' | 'Travel' | 'Tech' | 'Music';
  durationSec: number;
  viewsLabel: string;
  likes: number;
  comments: number;
  posterUrl: string;
  palette: [string, string, string];
  motif: 'waves' | 'aurora' | 'city' | 'pulse';
}

export const WATCH_REELS: WatchReel[] = [
  {
    id: 'reel-coastal-waves',
    creatorName: 'Travel & Nature Daily',
    title: 'Golden Hour Along the Atlantic Cliffs — 4K Timelapse',
    category: 'Travel',
    durationSec: 28,
    viewsLabel: '1.2M views',
    likes: 48200,
    comments: 1340,
    posterUrl: ASSETS.STORY_COASTAL_SUNSET,
    palette: ['#F59E0B', '#EA580C', '#0F172A'],
    motif: 'waves',
  },
  {
    id: 'reel-mountain-sunrise',
    creatorName: 'Alpine Explorers',
    title: 'Morning Mist Drifting Through the Highland Valley',
    category: 'For You',
    durationSec: 34,
    viewsLabel: '845K views',
    likes: 31900,
    comments: 820,
    posterUrl: ASSETS.FEED_MOUNTAIN_VALLEY,
    palette: ['#10B981', '#059669', '#064E3B'],
    motif: 'aurora',
  },
  {
    id: 'reel-city-night',
    creatorName: 'Urban Architecture Hub',
    title: 'Waterfront Skyline Reflections From Dusk to Twilight',
    category: 'Tech',
    durationSec: 22,
    viewsLabel: '510K views',
    likes: 19400,
    comments: 495,
    posterUrl: ASSETS.COVER_CITY_SKYLINE,
    palette: ['#3B82F6', '#1D4ED8', '#090D16'],
    motif: 'city',
  },
  {
    id: 'reel-cafe-lofi',
    creatorName: 'Acoustic Mornings',
    title: 'Sunday Espresso & Vinyl Sessions in the Rain',
    category: 'Music',
    durationSec: 40,
    viewsLabel: '690K views',
    likes: 27300,
    comments: 612,
    posterUrl: ASSETS.STORY_MORNING_CAFE,
    palette: ['#D97706', '#78350F', '#1C1917'],
    motif: 'pulse',
  },
];

export const MESSENGER_THEMES = [
  { id: 'classic', label: 'Classic Blue', color: '#0084FF', accent: '#E7F3FF' },
  { id: 'berry', label: 'Berry', color: '#E1306C', accent: '#FCE7F3' },
  { id: 'sunset', label: 'Sunset', color: '#FF5E3A', accent: '#FFEDD5' },
  { id: 'emerald', label: 'Emerald', color: '#10B981', accent: '#D1FAE5' },
  { id: 'violet', label: 'Violet', color: '#7C3AED', accent: '#EDE9FE' },
  { id: 'slate', label: 'Monochrome', color: '#334155', accent: '#F1F5F9' },
] as const;

export const MESSENGER_QUICK_EMOJIS = ['👍', '❤️', '😂', '🔥', '🎉', '🙏', '😮', '🥰'] as const;

export const MESSAGE_REACTIONS = ['❤️', '😆', '😮', '😢', '😡', '👍'] as const;

export interface StickerPackItem {
  id: string;
  label: string;
  emoji: string;
  bg: string;
  category: 'Mood' | 'Vibes' | 'Celebrate';
}

export const MESSENGER_STICKERS: StickerPackItem[] = [
  { id: 'stk-wave', label: 'Hey!', emoji: '👋', bg: 'from-sky-400 to-blue-600', category: 'Mood' },
  { id: 'stk-love', label: 'Love it', emoji: '💖', bg: 'from-pink-400 to-rose-600', category: 'Mood' },
  { id: 'stk-lol', label: 'Haha!', emoji: '🤣', bg: 'from-amber-400 to-orange-500', category: 'Mood' },
  { id: 'stk-cool', label: 'Cool', emoji: '😎', bg: 'from-indigo-400 to-purple-600', category: 'Mood' },
  { id: 'stk-fire', label: 'Lit!', emoji: '🔥', bg: 'from-orange-500 to-red-600', category: 'Vibes' },
  { id: 'stk-100', label: '100%', emoji: '💯', bg: 'from-red-500 to-rose-600', category: 'Vibes' },
  { id: 'stk-coffee', label: 'Coffee?', emoji: '☕', bg: 'from-amber-600 to-stone-700', category: 'Vibes' },
  { id: 'stk-sparkle', label: 'Amazing', emoji: '✨', bg: 'from-violet-400 to-fuchsia-600', category: 'Vibes' },
  { id: 'stk-party', label: 'Congrats', emoji: '🎉', bg: 'from-emerald-400 to-teal-600', category: 'Celebrate' },
  { id: 'stk-clap', label: 'Bravo', emoji: '👏', bg: 'from-blue-400 to-cyan-600', category: 'Celebrate' },
  { id: 'stk-rocket', label: 'Let’s Go', emoji: '🚀', bg: 'from-indigo-500 to-blue-700', category: 'Celebrate' },
  { id: 'stk-hug', label: 'Hugs', emoji: '🤗', bg: 'from-yellow-400 to-amber-500', category: 'Celebrate' },
];

export const NOTE_EMOJIS = ['💭', '🎵', '☕', '🔥', '✨', '😎', '🥰', '🎉', '😴', '💻'] as const;

export const MESSENGER_NOTE_SONGS = [
  'Midnight Rain · Acoustic Vibes',
  'Dhaka City Lights · Synthwave',
  'Sunday Espresso · Lo-Fi Chill',
  'Ocean Horizon · Ambient Mix',
  'Golden Hour Drive · Indie Pop',
] as const;


