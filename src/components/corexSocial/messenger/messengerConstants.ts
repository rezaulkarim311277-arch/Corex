import { ASSETS } from '../../../constants/assets';

export interface CorexChatTheme {
  id: string;
  label: string;
  color: string;
  gradient: string;
}

export const COREX_CHAT_THEMES: CorexChatTheme[] = [
  {
    id: 'cyan',
    label: 'Corex Cyan',
    color: '#06B6D4',
    gradient: 'linear-gradient(135deg, #06B6D4 0%, #0891B2 100%)',
  },
  {
    id: 'violet',
    label: 'Electric Violet',
    color: '#8B5CF6',
    gradient: 'linear-gradient(135deg, #8B5CF6 0%, #6D28D9 100%)',
  },
  {
    id: 'emerald',
    label: 'Emerald Pulse',
    color: '#10B981',
    gradient: 'linear-gradient(135deg, #10B981 0%, #059669 100%)',
  },
  {
    id: 'amber',
    label: 'Amber Sunset',
    color: '#F59E0B',
    gradient: 'linear-gradient(135deg, #F59E0B 0%, #D97706 100%)',
  },
  {
    id: 'rose',
    label: 'Studio Rose',
    color: '#EC4899',
    gradient: 'linear-gradient(135deg, #EC4899 0%, #BE185D 100%)',
  },
  {
    id: 'slate',
    label: 'Obsidian Slate',
    color: '#475569',
    gradient: 'linear-gradient(135deg, #334155 0%, #1E293B 100%)',
  },
];

export const COREX_QUICK_EMOJI_OPTIONS = ['👍', '❤️', '🔥', '🚀', '⚡', '😂'] as const;

export interface CorexGifCard {
  id: string;
  label: string;
  caption: string;
  emoji: string;
  bg: string;
  posterUrl?: string;
}

export const COREX_CHAT_GIFS: CorexGifCard[] = [
  {
    id: 'gif-ship',
    label: 'Shipped!',
    caption: 'LIVE IN PROD',
    emoji: '🚀',
    bg: 'from-[#06B6D4] via-[#0284C7] to-[#1E1B4B]',
    posterUrl: ASSETS.COVER_CITY_SKYLINE,
  },
  {
    id: 'gif-fire',
    label: 'Pure Fire',
    caption: 'LOOKS INSANE',
    emoji: '🔥',
    bg: 'from-[#F97316] via-[#EA580C] to-[#7C2D12]',
    posterUrl: ASSETS.STORY_COASTAL_SUNSET,
  },
  {
    id: 'gif-vibes',
    label: 'Studio Flow',
    caption: 'DEEP FOCUS',
    emoji: '🎧',
    bg: 'from-[#8B5CF6] via-[#6D28D9] to-[#090A0F]',
    posterUrl: ASSETS.MARKET_STUDIO_HEADPHONES,
  },
  {
    id: 'gif-coffee',
    label: 'Coffee Break',
    caption: 'RECHARGING',
    emoji: '☕',
    bg: 'from-[#D97706] via-[#92400E] to-[#1C1917]',
    posterUrl: ASSETS.STORY_MORNING_CAFE,
  },
];

export function formatCallDuration(seconds: number): string {
  const mins = Math.floor(seconds / 60);
  const secs = seconds % 60;
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}

export function formatVoiceDuration(seconds: number): string {
  const mins = Math.floor(seconds / 60);
  const secs = Math.max(1, Math.floor(seconds % 60));
  return `${mins}:${String(secs).padStart(2, '0')}`;
}
