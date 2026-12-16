export type AiMode = 'general' | 'creator' | 'study' | 'community';

export type AiSpeed = 'fast' | 'deep';

export type CorexAiModelId =
  | 'gemini-4-hydrogen'
  | 'gemini-3-flash-preview'
  | 'gemini-3.1-pro-preview'
  | 'gemini-3.5-flash-lite';

export interface CorexAiModelOption {
  id: CorexAiModelId;
  label: string;
  shortLabel: string;
  series: 'Gemini 4' | 'Gemini 3';
  description: string;
}

export const COREX_AI_MODELS: CorexAiModelOption[] = [
  {
    id: 'gemini-4-hydrogen',
    label: 'Gemini 4 Hydrogen',
    shortLabel: 'Gemini 4',
    series: 'Gemini 4',
    description: 'Ultra-fast balanced Corex intelligence',
  },
  {
    id: 'gemini-3-flash-preview',
    label: 'Gemini 3 Flash',
    shortLabel: 'Gemini 3 Flash',
    series: 'Gemini 3',
    description: 'Snappy Gemini 3 model for daily tasks & drafting',
  },
  {
    id: 'gemini-3.1-pro-preview',
    label: 'Gemini 3.1 Pro',
    shortLabel: 'Gemini 3.1 Pro',
    series: 'Gemini 3',
    description: 'High-precision Gemini 3 model for study & strategy',
  },
  {
    id: 'gemini-3.5-flash-lite',
    label: 'Gemini 3.5 Flash Lite',
    shortLabel: 'Gemini 3.5 Lite',
    series: 'Gemini 3',
    description: 'Instant zero-delay lightweight responses',
  },
];

export const AI_MODEL_KEY = 'corex_ai_model_v1';
export const AI_SPEED_KEY = 'corex_ai_speed_v1';

export function loadAiModel(): CorexAiModelId {
  try {
    const raw = localStorage.getItem(AI_MODEL_KEY);
    if (
      raw === 'gemini-4-hydrogen' ||
      raw === 'gemini-3-flash-preview' ||
      raw === 'gemini-3.1-pro-preview' ||
      raw === 'gemini-3.5-flash-lite'
    ) {
      return raw;
    }
  } catch {
    // Ignore storage errors
  }
  return 'gemini-4-hydrogen';
}

export function saveAiModel(model: CorexAiModelId) {
  try {
    localStorage.setItem(AI_MODEL_KEY, model);
  } catch {
    // Ignore storage errors
  }
}

export function loadAiSpeed(): AiSpeed {
  try {
    const raw = localStorage.getItem(AI_SPEED_KEY);
    if (raw === 'deep') return 'deep';
  } catch {
    // Ignore storage errors
  }
  return 'fast';
}

export function saveAiSpeed(speed: AiSpeed) {
  try {
    localStorage.setItem(AI_SPEED_KEY, speed);
  } catch {
    // Ignore storage errors
  }
}

export interface AiModeOption {
  id: AiMode;
  label: string;
  shortLabel: string;
  description: string;
  placeholder: string;
}

export const AI_MODES: AiModeOption[] = [
  {
    id: 'general',
    label: 'General Smart',
    shortLabel: 'Smart',
    description: 'Fast answers, summaries, and everyday Corex help',
    placeholder: 'Ask Corex AI anything...',
  },
  {
    id: 'creator',
    label: 'Post & Caption Creator',
    shortLabel: 'Creator',
    description: 'Craft engaging posts, hooks, captions, and polls',
    placeholder: 'Describe a post, photo caption, or poll topic...',
  },
  {
    id: 'study',
    label: 'Study & Notes',
    shortLabel: 'Study',
    description: 'Clear explanations, flashcards, and structured notes',
    placeholder: 'Ask to explain a topic, summarize notes, or quiz you...',
  },
  {
    id: 'community',
    label: 'Community Pro',
    shortLabel: 'Community',
    description: 'Group ideas, event prompts, rules, and discussions',
    placeholder: 'Ask for community themes, events, or icebreakers...',
  },
];

export interface QuickAiAction {
  id: string;
  label: string;
  emoji: string;
  mode: AiMode;
  prompt: string;
}

export const QUICK_AI_ACTIONS: QuickAiAction[] = [
  {
    id: 'draft-post',
    label: 'Draft Post',
    emoji: '✨',
    mode: 'creator',
    prompt:
      'Write a sharp, authentic social post I can publish on Corex today about building creative momentum and sharing progress. Include a strong opening hook and 2-3 concise sentences.',
  },
  {
    id: 'create-poll',
    label: 'Create Poll',
    emoji: '📊',
    mode: 'creator',
    prompt:
      'Create an engaging community poll question with 3 short, crisp voting options (each under 40 characters) for tech and creative friends on Corex.',
  },
  {
    id: 'study-helper',
    label: 'Study Helper',
    emoji: '📚',
    mode: 'study',
    prompt:
      'Give me a 5-step smart study sprint framework with active recall tips and a quick memory checklist I can use right now.',
  },
  {
    id: 'group-ideas',
    label: 'Group Ideas',
    emoji: '💡',
    mode: 'community',
    prompt:
      'Suggest 4 interactive weekly thread and event ideas to spark lively conversations in a Corex creator or study community.',
  },
  {
    id: 'summarize-feed',
    label: 'Summarize Feed',
    emoji: '⚡',
    mode: 'general',
    prompt:
      'Summarize the top themes, active discussions, and standout posts currently happening in my Corex feed in crisp bullet points.',
  },
];

export interface AiChatMessage {
  id: string;
  role: 'user' | 'assistant';
  text: string;
  createdAtLabel: string;
  mode?: AiMode;
  modelId?: CorexAiModelId;
  error?: boolean;
}

export interface CorexAiContextPayload {
  userName: string;
  activeTab: string;
  activeGroupName?: string;
  recentPosts: Array<{
    authorName: string;
    content: string;
    groupName?: string;
    likesCount: number;
    commentsCount: number;
  }>;
  groupsSummary: Array<{
    name: string;
    category: string;
    membersCount: number;
  }>;
}

export function extractPollFromAiText(text: string): {
  question: string;
  options: string[];
} | null {
  const lines = text
    .split('\n')
    .map((l) => l.trim())
    .filter(Boolean);
  if (lines.length < 3) return null;

  const optionLines: string[] = [];
  let questionCandidate = '';

  for (const line of lines) {
    const bulletMatch = line.match(/^(?:[-*•]|\d+[.)]|[A-Da-d][.)])\s+(.+)$/);
    if (bulletMatch) {
      const cleaned = bulletMatch[1].replace(/\*\*/g, '').trim();
      if (cleaned.length > 0 && cleaned.length <= 60) {
        optionLines.push(cleaned);
      }
    } else if (!questionCandidate && line.includes('?')) {
      questionCandidate = line.replace(/\*\*/g, '').replace(/^Question:\s*/i, '').trim();
    }
  }

  if (optionLines.length >= 2) {
    return {
      question:
        questionCandidate ||
        lines[0].replace(/\*\*/g, '').replace(/^Poll:\s*/i, '').slice(0, 140),
      options: optionLines.slice(0, 4),
    };
  }
  return null;
}

export function cleanDraftForPost(text: string): string {
  return text
    .replace(/^#{1,4}\s+/gm, '')
    .replace(/\*\*/g, '')
    .trim();
}
