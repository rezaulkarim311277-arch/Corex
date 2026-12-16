import { useState } from 'react';
import { motion } from 'motion/react';
import { ArrowUp, ChevronDown, Maximize2, Sparkles, Zap } from 'lucide-react';
import {
  COREX_AI_MODELS,
  QUICK_AI_ACTIONS,
  type AiSpeed,
  type CorexAiModelId,
  type QuickAiAction,
} from './ai/corexAiUtils';

interface CorexAiBarProps {
  activeModel: CorexAiModelId;
  aiSpeed: AiSpeed;
  floatingCommandBarVisible: boolean;
  isStreaming: boolean;
  onOpenDrawer: () => void;
  onSubmitPrompt: (prompt: string) => void;
  onQuickAction: (action: QuickAiAction) => void;
}

export function CorexAiBar({
  activeModel,
  aiSpeed,
  floatingCommandBarVisible,
  isStreaming,
  onOpenDrawer,
  onSubmitPrompt,
  onQuickAction,
}: CorexAiBarProps) {
  const [prompt, setPrompt] = useState('');
  const [minimized, setMinimized] = useState(false);

  const modelMeta =
    COREX_AI_MODELS.find((m) => m.id === activeModel) || COREX_AI_MODELS[0];

  const bottomPositionClass = floatingCommandBarVisible
    ? 'bottom-[128px] md:bottom-[76px]'
    : 'bottom-[74px] md:bottom-5';

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    const clean = prompt.trim();
    if (!clean) {
      onOpenDrawer();
      return;
    }
    setPrompt('');
    onSubmitPrompt(clean);
  }

  if (minimized) {
    return (
      <div
        className={`fixed ${bottomPositionClass} right-4 sm:right-6 z-30 pointer-events-none flex justify-end`}
      >
        <button
          type="button"
          onClick={() => setMinimized(false)}
          aria-label="Expand Corex Smart AI Bar"
          className="pointer-events-auto relative group inline-flex items-center gap-2 min-h-[40px] px-3.5 rounded-2xl bg-[#0B0D14]/92 backdrop-blur-2xl border border-cyan-400/35 shadow-[0_10px_28px_rgba(0,0,0,0.55),0_0_20px_rgba(34,211,238,0.16)] text-xs font-semibold text-white hover:border-cyan-300/60 transition-all cursor-pointer"
        >
          <span className="w-2 h-2 rounded-full bg-[#22D3EE] shadow-[0_0_8px_#22D3EE] animate-pulse" />
          <Sparkles className="w-3.5 h-3.5 text-[#22D3EE]" />
          <span className="font-display tracking-tight">Corex AI</span>
          <span className="text-[10px] px-1.5 py-0.5 rounded-md bg-white/[0.06] border border-white/10 text-[#22D3EE] font-medium">
            {modelMeta.shortLabel}
          </span>
        </button>
      </div>
    );
  }

  return (
    <motion.div
      initial={{ opacity: 0, y: 14 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.22, ease: [0.22, 1, 0.36, 1] }}
      className={`fixed ${bottomPositionClass} left-1/2 -translate-x-1/2 z-30 w-[calc(100%-1.5rem)] max-w-xl pointer-events-none flex flex-col items-center gap-1.5`}
    >
      {/* Sleek Quick 1-Tap Smart Action Strip */}
      <div
        aria-label="Corex AI quick actions"
        className="pointer-events-auto w-full flex items-center gap-1.5 overflow-x-auto cx-scroll px-0.5 pb-0.5"
      >
        {QUICK_AI_ACTIONS.map((action) => (
          <button
            key={action.id}
            type="button"
            onClick={() => onQuickAction(action)}
            className="shrink-0 min-h-[28px] px-2.5 rounded-xl bg-[#0B0D14]/88 hover:bg-[#131724] backdrop-blur-xl border border-white/10 hover:border-cyan-400/45 text-[11px] font-medium text-slate-300 hover:text-white inline-flex items-center gap-1.5 shadow-[0_4px_14px_rgba(0,0,0,0.4)] transition-all cursor-pointer"
          >
            <span className="text-[11px]">{action.emoji}</span>
            <span>{action.label}</span>
          </button>
        ))}
      </div>

      {/* Executive Obsidian Glass Smart AI Bar */}
      <div className="pointer-events-auto relative w-full group">
        <div
          aria-hidden="true"
          className="absolute inset-x-4 -top-[1px] h-[1px] bg-gradient-to-r from-transparent via-cyan-300/60 to-transparent pointer-events-none"
        />

        <form
          onSubmit={handleSubmit}
          className="relative flex items-center gap-1.5 p-1.5 rounded-2xl bg-[#0B0D14]/92 backdrop-blur-2xl border border-cyan-400/30 group-focus-within:border-cyan-400/65 shadow-[0_14px_42px_rgba(0,0,0,0.6),0_0_28px_rgba(6,182,212,0.14)] transition-colors"
        >
          <button
            type="button"
            onClick={onOpenDrawer}
            aria-label="Open Corex AI Workspace"
            className="shrink-0 w-9 h-9 rounded-xl bg-gradient-to-br from-[#06B6D4]/20 to-[#8B5CF6]/20 border border-cyan-400/35 flex items-center justify-center text-[#22D3EE] hover:brightness-115 transition-all cursor-pointer"
          >
            <Sparkles className={`w-4 h-4 ${isStreaming ? 'animate-spin' : ''}`} />
          </button>

          <input
            type="text"
            value={prompt}
            onChange={(e) => setPrompt(e.target.value)}
            placeholder="Ask Corex AI anything..."
            aria-label="Ask Corex AI anything"
            className="flex-1 min-w-0 bg-transparent px-1.5 py-1.5 text-xs sm:text-sm text-white placeholder-slate-400 outline-none"
          />

          <button
            type="button"
            onClick={onOpenDrawer}
            title={`Model: ${modelMeta.label} (${aiSpeed === 'fast' ? 'Fast' : 'Deep'})`}
            className="hidden sm:inline-flex items-center gap-1 px-2 py-1 rounded-lg bg-white/[0.04] hover:bg-white/[0.09] border border-white/10 text-[10px] font-semibold text-slate-200 transition-colors cursor-pointer shrink-0"
          >
            {aiSpeed === 'fast' && <Zap className="w-2.5 h-2.5 text-[#22D3EE]" />}
            <span className="text-[#22D3EE]">{modelMeta.shortLabel}</span>
          </button>

          <button
            type="button"
            onClick={onOpenDrawer}
            aria-label="Expand AI Assistant Workspace"
            title="Open AI Workspace"
            className="shrink-0 w-8 h-8 rounded-xl bg-white/[0.04] hover:bg-white/[0.1] text-slate-300 hover:text-white flex items-center justify-center transition-colors cursor-pointer"
          >
            <Maximize2 className="w-3.5 h-3.5" />
          </button>

          <button
            type="button"
            onClick={() => setMinimized(true)}
            aria-label="Minimize Smart AI Bar"
            title="Minimize AI Bar"
            className="shrink-0 w-8 h-8 rounded-xl bg-white/[0.04] hover:bg-white/[0.1] text-slate-400 hover:text-white flex items-center justify-center transition-colors cursor-pointer"
          >
            <ChevronDown className="w-3.5 h-3.5" />
          </button>

          <button
            type="submit"
            aria-label={prompt.trim() ? 'Send prompt to Corex AI' : 'Open Corex AI'}
            className="shrink-0 w-9 h-9 rounded-xl bg-gradient-to-r from-[#06B6D4] to-[#0891B2] hover:brightness-110 text-[#090A0F] flex items-center justify-center shadow-[0_4px_14px_rgba(6,182,212,0.35)] transition-all active:scale-95 cursor-pointer"
          >
            <ArrowUp className="w-4 h-4 stroke-[2.5]" />
          </button>
        </form>
      </div>
    </motion.div>
  );
}
