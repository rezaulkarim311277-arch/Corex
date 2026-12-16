import { useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import {
  AlertTriangle,
  ArrowUp,
  Brain,
  Check,
  Copy,
  FilePlus2,
  RefreshCw,
  Send,
  Sparkles,
  Square,
  Trash2,
  X,
  Zap,
} from 'lucide-react';
import {
  AI_MODES,
  COREX_AI_MODELS,
  QUICK_AI_ACTIONS,
  cleanDraftForPost,
  extractPollFromAiText,
  type AiChatMessage,
  type AiMode,
  type AiSpeed,
  type CorexAiModelId,
  type QuickAiAction,
} from './ai/corexAiUtils';

interface CorexAiDrawerProps {
  open: boolean;
  onClose: () => void;
  mode: AiMode;
  onChangeMode: (mode: AiMode) => void;
  activeModel: CorexAiModelId;
  onChangeModel: (model: CorexAiModelId) => void;
  aiSpeed: AiSpeed;
  onChangeSpeed: (speed: AiSpeed) => void;
  messages: AiChatMessage[];
  isStreaming: boolean;
  userName: string;
  onSendPrompt: (prompt: string, overrideMode?: AiMode) => void;
  onStopStreaming: () => void;
  onRegenerateLast: () => void;
  onClearHistory: () => void;
  onInsertDraft: (text: string, poll?: { question: string; options: string[] } | null) => void;
  onPublishDraft: (text: string, poll?: { question: string; options: string[] } | null) => void;
}

function renderInlineFormatting(text: string): React.ReactNode[] {
  const tokens = text.split(/(\*\*[^*]+\*\*|`[^`]+`)/g);
  return tokens.map((part, idx) => {
    if (part.startsWith('**') && part.endsWith('**') && part.length > 4) {
      return (
        <strong key={idx} className="font-semibold text-white">
          {part.slice(2, -2)}
        </strong>
      );
    }
    if (part.startsWith('`') && part.endsWith('`') && part.length > 2) {
      return (
        <code
          key={idx}
          className="px-1.5 py-0.5 rounded bg-white/[0.08] text-[#22D3EE] text-[12px] font-mono"
        >
          {part.slice(1, -1)}
        </code>
      );
    }
    return <span key={idx}>{part}</span>;
  });
}

function FormattedAiMessage({ text }: { text: string }) {
  const lines = text.split('\n');
  return (
    <div className="space-y-1.5 text-[13.5px] leading-relaxed text-slate-200">
      {lines.map((rawLine, idx) => {
        const trimmed = rawLine.trim();
        if (!trimmed) {
          return <div key={idx} className="h-1" />;
        }
        if (/^#{1,3}\s+/.test(trimmed)) {
          const headingText = trimmed.replace(/^#{1,3}\s+/, '');
          return (
            <div key={idx} className="font-display font-bold text-sm text-[#22D3EE] pt-1">
              {renderInlineFormatting(headingText)}
            </div>
          );
        }
        const bulletMatch = trimmed.match(/^[-*•]\s+(.+)$/);
        if (bulletMatch) {
          return (
            <div key={idx} className="flex items-start gap-2 pl-1">
              <span className="mt-2 w-1.5 h-1.5 rounded-full bg-[#22D3EE] shrink-0" />
              <span className="flex-1">{renderInlineFormatting(bulletMatch[1])}</span>
            </div>
          );
        }
        const numMatch = trimmed.match(/^(\d+[.)])\s+(.+)$/);
        if (numMatch) {
          return (
            <div key={idx} className="flex items-start gap-2 pl-1">
              <span className="text-xs font-bold text-[#22D3EE] shrink-0 mt-0.5 tabular-nums">
                {numMatch[1]}
              </span>
              <span className="flex-1">{renderInlineFormatting(numMatch[2])}</span>
            </div>
          );
        }
        return <p key={idx}>{renderInlineFormatting(trimmed)}</p>;
      })}
    </div>
  );
}

export function CorexAiDrawer({
  open,
  onClose,
  mode,
  onChangeMode,
  activeModel,
  onChangeModel,
  aiSpeed,
  onChangeSpeed,
  messages,
  isStreaming,
  userName,
  onSendPrompt,
  onStopStreaming,
  onRegenerateLast,
  onClearHistory,
  onInsertDraft,
  onPublishDraft,
}: CorexAiDrawerProps) {
  const [input, setInput] = useState('');
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [publishedId, setPublishedId] = useState<string | null>(null);
  const scrollRef = useRef<HTMLDivElement | null>(null);
  const textareaRef = useRef<HTMLTextAreaElement | null>(null);

  const activeModeMeta = AI_MODES.find((m) => m.id === mode) || AI_MODES[0];
  const activeModelMeta =
    COREX_AI_MODELS.find((m) => m.id === activeModel) || COREX_AI_MODELS[0];

  useEffect(() => {
    if (!open) return;
    window.setTimeout(() => {
      textareaRef.current?.focus();
    }, 100);
  }, [open]);

  useEffect(() => {
    if (!open) return;
    const el = scrollRef.current;
    if (el) {
      el.scrollTop = el.scrollHeight;
    }
  }, [open, messages, isStreaming]);

  useEffect(() => {
    if (!open) return;
    function onKeyDown(e: KeyboardEvent) {
      if (e.key === 'Escape') onClose();
    }
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open, onClose]);

  function handleSubmit(e?: React.FormEvent) {
    e?.preventDefault();
    const clean = input.trim();
    if (!clean || isStreaming) return;
    setInput('');
    onSendPrompt(clean);
  }

  function handleQuickTap(action: QuickAiAction) {
    if (isStreaming) return;
    onChangeMode(action.mode);
    onSendPrompt(action.prompt, action.mode);
  }

  async function handleCopy(id: string, text: string) {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedId(id);
      window.setTimeout(() => setCopiedId((c) => (c === id ? null : c)), 1600);
    } catch {
      // Ignore clipboard failure
    }
  }

  const firstName = userName.split(' ')[0] || 'Creator';

  return (
    <AnimatePresence>
      {open && (
        <div
          className="fixed inset-0 z-50 flex items-end sm:items-center justify-center sm:p-4 bg-black/75 backdrop-blur-sm"
          onClick={onClose}
        >
          <motion.div
            initial={{ opacity: 0, y: 24, scale: 0.985 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 18, scale: 0.985 }}
            transition={{ duration: 0.2, ease: [0.22, 1, 0.36, 1] }}
            role="dialog"
            aria-modal="true"
            aria-label="Corex AI Assistant Workspace"
            onClick={(e) => e.stopPropagation()}
            className="relative w-full sm:max-w-2xl h-[88vh] sm:h-[82vh] max-h-[780px] rounded-t-3xl sm:rounded-3xl bg-[#0B0D14]/96 backdrop-blur-2xl border border-cyan-400/25 shadow-[0_24px_84px_rgba(0,0,0,0.72),0_0_40px_rgba(6,182,212,0.16)] flex flex-col overflow-hidden"
          >
            {/* Top specular rim highlight */}
            <div
              aria-hidden="true"
              className="absolute inset-x-10 top-0 h-[1px] bg-gradient-to-r from-transparent via-cyan-300/60 to-transparent pointer-events-none"
            />

            {/* Executive Header */}
            <div className="px-4 sm:px-5 py-3.5 border-b border-white/[0.08] flex flex-wrap items-center justify-between gap-2.5 bg-gradient-to-r from-[#06B6D4]/[0.08] via-transparent to-[#8B5CF6]/[0.08]">
              <div className="flex items-center gap-3 min-w-0">
                <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-[#06B6D4]/25 to-[#8B5CF6]/20 border border-cyan-400/35 flex items-center justify-center shrink-0 shadow-[0_0_16px_rgba(34,211,238,0.15)]">
                  <Sparkles className="w-4 h-4 text-[#22D3EE]" />
                </div>
                <div className="min-w-0">
                  <div className="flex items-center gap-2">
                    <h2 className="font-display font-bold text-sm sm:text-base text-white tracking-tight truncate">
                      Corex AI
                    </h2>
                    <span className="px-2 py-0.5 rounded-md bg-white/[0.05] border border-white/10 text-[10px] font-semibold text-[#22D3EE]">
                      {activeModelMeta.series}
                    </span>
                  </div>
                  <p className="text-[11px] text-slate-400 truncate">
                    {activeModeMeta.description}
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-1.5 ml-auto flex-wrap">
                {/* Fast / Deep Response Speed Toggle */}
                <div
                  role="group"
                  aria-label="AI Response Speed"
                  className="inline-flex p-0.5 rounded-xl bg-[#090A0F] border border-white/10"
                >
                  <button
                    type="button"
                    onClick={() => onChangeSpeed('fast')}
                    title="Fast low-latency replies"
                    className={`min-h-[30px] px-2.5 rounded-lg text-[11px] font-semibold inline-flex items-center gap-1 transition-colors cursor-pointer ${
                      aiSpeed === 'fast'
                        ? 'bg-[#06B6D4]/20 text-[#22D3EE]'
                        : 'text-slate-400 hover:text-white'
                    }`}
                  >
                    <Zap className="w-3 h-3" />
                    <span>Fast</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => onChangeSpeed('deep')}
                    title="Deep reasoning replies"
                    className={`min-h-[30px] px-2.5 rounded-lg text-[11px] font-semibold inline-flex items-center gap-1 transition-colors cursor-pointer ${
                      aiSpeed === 'deep'
                        ? 'bg-[#8B5CF6]/25 text-violet-300'
                        : 'text-slate-400 hover:text-white'
                    }`}
                  >
                    <Brain className="w-3 h-3" />
                    <span>Deep</span>
                  </button>
                </div>

                {/* Model Selector */}
                <select
                  aria-label="Select Gemini Model"
                  value={activeModel}
                  onChange={(e) => onChangeModel(e.target.value as CorexAiModelId)}
                  className="min-h-[34px] px-2.5 rounded-xl bg-[#090A0F] border border-cyan-400/30 text-xs font-semibold text-[#22D3EE] outline-none cursor-pointer"
                >
                  {COREX_AI_MODELS.map((m) => (
                    <option key={m.id} value={m.id} className="bg-[#090A0F] text-white">
                      {m.label}
                    </option>
                  ))}
                </select>

                {messages.length > 0 && (
                  <button
                    type="button"
                    onClick={onClearHistory}
                    disabled={isStreaming}
                    title="Clear conversation"
                    aria-label="Clear conversation"
                    className="w-8 h-8 rounded-xl bg-white/[0.04] hover:bg-white/[0.1] border border-white/10 text-slate-300 hover:text-white flex items-center justify-center transition-colors disabled:opacity-40 cursor-pointer"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                )}

                <button
                  type="button"
                  onClick={onClose}
                  aria-label="Close Corex AI"
                  className="w-8 h-8 rounded-xl bg-white/[0.04] hover:bg-white/[0.1] border border-white/10 text-slate-300 hover:text-white flex items-center justify-center transition-colors cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            </div>

            {/* Segmented Mode Switcher */}
            <div className="px-4 sm:px-5 py-2.5 border-b border-white/[0.08] flex items-center gap-1.5 overflow-x-auto cx-scroll bg-[#090A0F]/65">
              {AI_MODES.map((m) => {
                const active = mode === m.id;
                return (
                  <button
                    key={m.id}
                    type="button"
                    onClick={() => onChangeMode(m.id)}
                    className={`shrink-0 min-h-[32px] px-3 rounded-xl text-xs font-semibold border transition-all cursor-pointer ${
                      active
                        ? 'bg-[#06B6D4]/18 border-cyan-400/45 text-[#22D3EE] shadow-[0_0_12px_rgba(34,211,238,0.12)]'
                        : 'bg-white/[0.02] border-white/[0.08] text-slate-300 hover:text-white hover:border-white/20'
                    }`}
                  >
                    {m.label}
                  </button>
                );
              })}
            </div>

            {/* Conversation Stream */}
            <div
              ref={scrollRef}
              className="flex-1 overflow-y-auto cx-scroll px-4 sm:px-5 py-4 space-y-4"
            >
              {messages.length === 0 ? (
                <div className="py-5 space-y-5">
                  <div className="rounded-2xl bg-gradient-to-br from-[#10131D] to-[#0B0D14] border border-cyan-400/20 p-4 sm:p-5 space-y-2.5">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="inline-flex items-center gap-2 text-xs font-semibold text-[#22D3EE]">
                        <Sparkles className="w-3.5 h-3.5" />
                        <span>{activeModelMeta.label}</span>
                      </div>
                      <span className="inline-flex items-center gap-1 text-[11px] font-medium text-emerald-300">
                        <Zap className="w-3 h-3" />
                        <span>
                          {aiSpeed === 'fast' ? 'Low-latency Fast Mode' : 'Deep Reasoning Mode'}
                        </span>
                      </span>
                    </div>
                    <h3 className="font-display font-bold text-base sm:text-lg text-white tracking-tight">
                      Hello {firstName}, how can Corex AI assist you?
                    </h3>
                    <p className="text-xs sm:text-sm text-slate-400 leading-relaxed">
                      Draft ready-to-publish posts or polls, summarize your feed, study faster, or
                      plan community events with instant streaming.
                    </p>
                  </div>

                  <div className="space-y-2">
                    <div className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                      Quick Workflows
                    </div>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                      {QUICK_AI_ACTIONS.map((action) => (
                        <button
                          key={action.id}
                          type="button"
                          onClick={() => handleQuickTap(action)}
                          className="p-3 rounded-2xl bg-[#10131D]/90 hover:bg-[#161B28] border border-white/[0.08] hover:border-cyan-400/40 text-left transition-all cursor-pointer space-y-1 group"
                        >
                          <div className="text-xs font-semibold text-white group-hover:text-[#22D3EE] transition-colors flex items-center gap-1.5">
                            <span>{action.emoji}</span>
                            <span>{action.label}</span>
                          </div>
                          <div className="text-[11px] text-slate-400 line-clamp-2 leading-snug">
                            {action.prompt}
                          </div>
                        </button>
                      ))}
                    </div>
                  </div>
                </div>
              ) : (
                messages.map((msg, idx) => {
                  const isLastAssistant =
                    msg.role === 'assistant' && idx === messages.length - 1;
                  const msgModelLabel =
                    COREX_AI_MODELS.find((m) => m.id === msg.modelId)?.shortLabel ||
                    activeModelMeta.shortLabel;
                  const parsedPoll =
                    msg.role === 'assistant' && !msg.error && msg.text
                      ? extractPollFromAiText(msg.text)
                      : null;
                  const showDraftActions =
                    msg.role === 'assistant' &&
                    !msg.error &&
                    msg.text.trim().length > 0 &&
                    (!isStreaming || !isLastAssistant) &&
                    (msg.mode === 'creator' || Boolean(parsedPoll));

                  if (msg.role === 'user') {
                    return (
                      <div key={msg.id} className="flex justify-end">
                        <div className="max-w-[85%] rounded-2xl rounded-br-md bg-gradient-to-r from-[#06B6D4] to-[#0891B2] px-3.5 py-2.5 text-xs sm:text-sm font-medium text-[#090A0F] shadow-[0_6px_20px_rgba(6,182,212,0.2)]">
                          {msg.text}
                        </div>
                      </div>
                    );
                  }

                  return (
                    <div key={msg.id} className="space-y-2">
                      <div
                        className={`rounded-2xl p-3.5 sm:p-4 border ${
                          msg.error
                            ? 'bg-red-500/10 border-red-400/35'
                            : 'bg-[#10131D]/90 border-white/[0.09] border-l-2 border-l-cyan-400/50'
                        }`}
                      >
                        <div className="flex items-center justify-between gap-2 mb-2">
                          <div className="flex items-center gap-1.5">
                            {msg.error ? (
                              <AlertTriangle className="w-3.5 h-3.5 text-red-400" />
                            ) : (
                              <Sparkles className="w-3.5 h-3.5 text-[#22D3EE]" />
                            )}
                            <span className="text-[11px] font-semibold text-[#22D3EE]">
                              Corex AI · {msgModelLabel}
                            </span>
                            {!msg.error && (
                              <span className="text-[10px] px-1.5 py-0.5 rounded bg-white/[0.05] text-slate-400">
                                {aiSpeed === 'fast' ? 'Fast' : 'Deep'}
                              </span>
                            )}
                          </div>
                          <span className="text-[10px] text-slate-500">
                            {msg.createdAtLabel}
                          </span>
                        </div>

                        {msg.text ? (
                          <FormattedAiMessage text={msg.text} />
                        ) : (
                          <div className="flex items-center gap-2 text-xs text-slate-400 py-1">
                            <span className="flex items-center gap-1">
                              <span className="w-1.5 h-1.5 rounded-full bg-[#22D3EE] animate-bounce" />
                              <span
                                className="w-1.5 h-1.5 rounded-full bg-[#22D3EE] animate-bounce"
                                style={{ animationDelay: '0.12s' }}
                              />
                              <span
                                className="w-1.5 h-1.5 rounded-full bg-[#22D3EE] animate-bounce"
                                style={{ animationDelay: '0.24s' }}
                              />
                            </span>
                            <span>Generating with {msgModelLabel}...</span>
                          </div>
                        )}

                        {isStreaming && isLastAssistant && msg.text && (
                          <span
                            aria-hidden="true"
                            className="inline-block w-1.5 h-4 ml-1 align-middle bg-[#22D3EE] animate-pulse"
                          />
                        )}

                        {!msg.error && msg.text && (!isStreaming || !isLastAssistant) && (
                          <div className="mt-3 pt-2.5 border-t border-white/[0.08] flex flex-wrap items-center gap-1.5">
                            <button
                              type="button"
                              onClick={() => void handleCopy(msg.id, msg.text)}
                              className="min-h-[28px] px-2.5 rounded-lg bg-white/[0.04] hover:bg-white/[0.1] text-[11px] font-medium text-slate-300 inline-flex items-center gap-1 cursor-pointer"
                            >
                              {copiedId === msg.id ? (
                                <>
                                  <Check className="w-3 h-3 text-emerald-400" />
                                  <span className="text-emerald-300">Copied</span>
                                </>
                              ) : (
                                <>
                                  <Copy className="w-3 h-3" />
                                  <span>Copy</span>
                                </>
                              )}
                            </button>

                            {isLastAssistant && (
                              <button
                                type="button"
                                onClick={onRegenerateLast}
                                className="min-h-[28px] px-2.5 rounded-lg bg-white/[0.04] hover:bg-white/[0.1] text-[11px] font-medium text-slate-300 inline-flex items-center gap-1 cursor-pointer"
                              >
                                <RefreshCw className="w-3 h-3" />
                                <span>Regenerate</span>
                              </button>
                            )}

                            {showDraftActions && (
                              <>
                                <button
                                  type="button"
                                  onClick={() =>
                                    onInsertDraft(cleanDraftForPost(msg.text), parsedPoll)
                                  }
                                  className="min-h-[28px] px-2.5 rounded-lg bg-[#06B6D4]/15 hover:bg-[#06B6D4]/25 border border-cyan-400/35 text-[11px] font-semibold text-[#22D3EE] inline-flex items-center gap-1 cursor-pointer"
                                >
                                  <FilePlus2 className="w-3 h-3" />
                                  <span>Use in Composer</span>
                                </button>

                                <button
                                  type="button"
                                  onClick={() => {
                                    onPublishDraft(cleanDraftForPost(msg.text), parsedPoll);
                                    setPublishedId(msg.id);
                                  }}
                                  disabled={publishedId === msg.id}
                                  className="min-h-[28px] px-2.5 rounded-lg bg-gradient-to-r from-[#06B6D4] to-[#0891B2] text-[#090A0F] text-[11px] font-bold inline-flex items-center gap-1 disabled:opacity-60 cursor-pointer"
                                >
                                  {publishedId === msg.id ? (
                                    <>
                                      <Check className="w-3 h-3" />
                                      <span>Published</span>
                                    </>
                                  ) : (
                                    <>
                                      <Send className="w-3 h-3" />
                                      <span>Publish Post</span>
                                    </>
                                  )}
                                </button>
                              </>
                            )}
                          </div>
                        )}
                      </div>
                    </div>
                  );
                })
              )}
            </div>

            {/* Composer Footer */}
            <form
              onSubmit={handleSubmit}
              className="p-3 sm:p-4 border-t border-white/[0.08] bg-[#090A0F]/85 space-y-2"
            >
              <div className="flex items-end gap-2">
                <textarea
                  ref={textareaRef}
                  rows={2}
                  value={input}
                  onChange={(e) => setInput(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' && !e.shiftKey) {
                      e.preventDefault();
                      handleSubmit();
                    }
                  }}
                  placeholder={activeModeMeta.placeholder}
                  className="flex-1 rounded-2xl bg-[#10131D] border border-white/15 focus:border-cyan-400/55 px-3.5 py-2.5 text-xs sm:text-sm text-white placeholder-slate-400 outline-none resize-none transition-colors"
                />

                {isStreaming ? (
                  <button
                    type="button"
                    onClick={onStopStreaming}
                    aria-label="Stop generating"
                    className="h-10 px-3.5 rounded-xl bg-red-500/20 hover:bg-red-500/30 border border-red-400/40 text-xs font-semibold text-red-300 inline-flex items-center gap-1.5 shrink-0 cursor-pointer"
                  >
                    <Square className="w-3.5 h-3.5 fill-current" />
                    <span>Stop</span>
                  </button>
                ) : (
                  <button
                    type="submit"
                    disabled={!input.trim()}
                    aria-label="Send message"
                    className="w-10 h-10 rounded-xl bg-gradient-to-r from-[#06B6D4] to-[#0891B2] hover:brightness-110 text-[#090A0F] flex items-center justify-center shrink-0 disabled:opacity-40 cursor-pointer shadow-[0_4px_14px_rgba(6,182,212,0.3)]"
                  >
                    <ArrowUp className="w-4 h-4 stroke-[2.5]" />
                  </button>
                )}
              </div>
            </form>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
}
