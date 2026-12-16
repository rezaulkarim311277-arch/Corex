import { useMemo, useState } from 'react';
import { MessageCircle, Music2, Send, Smile } from 'lucide-react';
import type { CorexNote } from '../../../data/corexSocialData';
import { CorexAvatar } from '../CorexAvatar';

export const NOTE_QUICK_REACTIONS = ['❤️', '😂', '🔥', '👍', '😍', '😮'] as const;

export const NOTE_REPLY_CHIPS = [
  'Love this! ❤️',
  'Same vibe 🔥',
  "Let's catch up!",
  'Drop the link! 🎵',
] as const;

interface CorexNoteInteractBarProps {
  note: CorexNote;
  currentUserId: string;
  authorFirstName: string;
  isSelf?: boolean;
  compact?: boolean;
  onReactToNote: (noteUserId: string, emoji: string) => void;
  onReplyToNote: (
    noteUserId: string,
    replyText: string,
    alsoSendToMessenger?: boolean
  ) => void;
  onAfterSend?: () => void;
}

export function CorexNoteInteractBar({
  note,
  currentUserId,
  authorFirstName,
  isSelf = false,
  compact = false,
  onReactToNote,
  onReplyToNote,
  onAfterSend,
}: CorexNoteInteractBarProps) {
  const [replyText, setReplyText] = useState('');
  const [sendToChat, setSendToChat] = useState(!isSelf);
  const [showPicker, setShowPicker] = useState(!compact);
  const [showReplies, setShowReplies] = useState(!compact);

  const reactionSummary = useMemo(() => {
    const raw = note.reactions || {};
    const counts = new Map<string, number>();
    Object.values(raw).forEach((em) => {
      counts.set(em, (counts.get(em) || 0) + 1);
    });
    return {
      myEmoji: raw[currentUserId] || null,
      entries: Array.from(counts.entries()).sort((a, b) => b[1] - a[1]),
      total: Object.keys(raw).length,
    };
  }, [note.reactions, currentUserId]);

  const replies = note.replies || [];
  const totalReplies = Math.max(replies.length, note.repliesCount || 0);

  function submitReply(textToSend: string) {
    const clean = textToSend.trim();
    if (!clean) return;
    onReplyToNote(note.userId, clean, !isSelf && sendToChat);
    setReplyText('');
    setShowReplies(true);
    onAfterSend?.();
  }

  return (
    <div className="space-y-2.5 text-left">
      {/* Reactions Summary & Picker Row */}
      <div className="space-y-2">
        <div className="flex flex-wrap items-center justify-between gap-1.5">
          <div className="flex flex-wrap items-center gap-1">
            {reactionSummary.entries.map(([emoji, count]) => {
              const mine = reactionSummary.myEmoji === emoji;
              return (
                <button
                  key={emoji}
                  type="button"
                  onClick={() => onReactToNote(note.userId, emoji)}
                  className={`min-h-[26px] px-2 rounded-full border text-[11px] font-semibold inline-flex items-center gap-1 transition-colors cursor-pointer ${
                    mine
                      ? 'bg-[#06B6D4]/20 border-cyan-400/50 text-[#22D3EE]'
                      : 'bg-[var(--cx-input-bg)] border-[var(--cx-border)] text-[var(--cx-text)] hover:border-cyan-400/35'
                  }`}
                >
                  <span>{emoji}</span>
                  <span className="tabular-nums">{count}</span>
                </button>
              );
            })}

            {compact && (
              <button
                type="button"
                onClick={() => setShowPicker((v) => !v)}
                className="min-h-[26px] px-2 rounded-full bg-[var(--cx-input-bg)] border border-[var(--cx-border)] hover:border-cyan-400/40 text-[11px] font-medium text-[var(--cx-text-secondary)] hover:text-[#22D3EE] inline-flex items-center gap-1 cursor-pointer"
              >
                <Smile className="w-3 h-3" />
                <span>React</span>
              </button>
            )}
          </div>

          {compact && (
            <button
              type="button"
              onClick={() => setShowReplies((v) => !v)}
              className="text-[11px] font-medium text-[#22D3EE] hover:underline inline-flex items-center gap-1 cursor-pointer"
            >
              <MessageCircle className="w-3 h-3" />
              <span>
                {totalReplies > 0
                  ? `${totalReplies} ${totalReplies === 1 ? 'reply' : 'replies'}`
                  : 'Reply'}
              </span>
            </button>
          )}
        </div>

        {showPicker && (
          <div className="flex items-center justify-between gap-1 px-2 py-1 rounded-xl bg-[var(--cx-input-bg)] border border-[var(--cx-border)]">
            {NOTE_QUICK_REACTIONS.map((emoji) => {
              const active = reactionSummary.myEmoji === emoji;
              return (
                <button
                  key={emoji}
                  type="button"
                  aria-label={`React ${emoji} to note`}
                  onClick={() => onReactToNote(note.userId, emoji)}
                  className={`w-8 h-8 rounded-lg flex items-center justify-center text-base transition-transform hover:scale-125 cursor-pointer ${
                    active ? 'bg-[#06B6D4]/25 ring-1 ring-[#22D3EE] scale-110' : ''
                  }`}
                >
                  {emoji}
                </button>
              );
            })}
          </div>
        )}
      </div>

      {/* Replies List + Quick Reply Chips + Input */}
      {showReplies && (
        <div className="space-y-2.5 pt-1 border-t border-[var(--cx-border)]">
          {/* Replies Feed */}
          {replies.length === 0 ? (
            <div className="py-2 text-center text-[11px] text-[var(--cx-text-secondary)]">
              No replies yet — react or drop a quick note reply below.
            </div>
          ) : (
            <div className="max-h-40 overflow-y-auto cx-scroll space-y-2 pr-1">
              {replies.map((rep) => (
                <div
                  key={rep.id}
                  className="flex items-start gap-2 rounded-xl bg-[var(--cx-input-bg)]/80 border border-[var(--cx-border)] px-2.5 py-2"
                >
                  <CorexAvatar
                    name={rep.authorName}
                    gradient={rep.authorGradient}
                    src={rep.authorAvatarUrl}
                    size="xs"
                  />
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-[11px] font-semibold text-[var(--cx-text)] truncate">
                        {rep.authorName}
                      </span>
                      <span className="text-[10px] text-[var(--cx-text-secondary)] shrink-0">
                        {rep.createdAtLabel}
                      </span>
                    </div>
                    <p className="text-xs text-[var(--cx-text)]/90 break-words mt-0.5">
                      {rep.text}
                    </p>
                  </div>
                </div>
              ))}
            </div>
          )}

          {/* Quick Reply Suggestion Chips */}
          {!isSelf && (
            <div className="flex items-center gap-1.5 overflow-x-auto cx-scroll pb-0.5">
              {NOTE_REPLY_CHIPS.map((chip) => (
                <button
                  key={chip}
                  type="button"
                  onClick={() => submitReply(chip)}
                  className="min-h-[26px] px-2.5 rounded-full bg-[var(--cx-input-bg)] hover:bg-[#06B6D4]/15 border border-[var(--cx-border)] hover:border-cyan-400/40 text-[11px] font-medium text-[var(--cx-text)] whitespace-nowrap cursor-pointer shrink-0 transition-colors"
                >
                  {chip}
                </button>
              ))}
            </div>
          )}

          {/* Reply Input */}
          <form
            onSubmit={(e) => {
              e.preventDefault();
              submitReply(replyText);
            }}
            className="space-y-1.5"
          >
            <div className="flex items-center gap-1.5">
              <input
                type="text"
                value={replyText}
                onChange={(e) => setReplyText(e.target.value)}
                maxLength={240}
                placeholder={
                  isSelf
                    ? 'Add a comment on your own note...'
                    : `Reply to ${authorFirstName}'s note...`
                }
                className="flex-1 min-h-[38px] rounded-xl bg-[var(--cx-input-bg)] border border-[var(--cx-border)] px-3 text-xs text-[var(--cx-text)] placeholder:text-[var(--cx-text-secondary)] outline-none focus:border-cyan-400/60"
              />
              <button
                type="submit"
                disabled={!replyText.trim()}
                aria-label="Send note reply"
                className="min-h-[38px] px-3 rounded-xl bg-[#06B6D4] hover:bg-[#22D3EE] disabled:opacity-40 text-[#090A0F] text-xs font-semibold inline-flex items-center gap-1 cursor-pointer shrink-0"
              >
                <Send className="w-3.5 h-3.5" />
                <span>Send</span>
              </button>
            </div>

            {!isSelf && (
              <label className="inline-flex items-center gap-1.5 text-[11px] text-[var(--cx-text-secondary)] cursor-pointer select-none">
                <input
                  type="checkbox"
                  checked={sendToChat}
                  onChange={(e) => setSendToChat(e.target.checked)}
                  className="accent-[#06B6D4] rounded cursor-pointer"
                />
                <span>Also send to {authorFirstName}'s Messenger chat</span>
              </label>
            )}
          </form>
        </div>
      )}
    </div>
  );
}

interface CorexProfileNoteCardProps {
  note: CorexNote;
  userName: string;
  currentUserId: string;
  isSelf?: boolean;
  onReactToNote: (noteUserId: string, emoji: string) => void;
  onReplyToNote: (
    noteUserId: string,
    replyText: string,
    alsoSendToMessenger?: boolean
  ) => void;
}

export function CorexProfileNoteCard({
  note,
  userName,
  currentUserId,
  isSelf = false,
  onReactToNote,
  onReplyToNote,
}: CorexProfileNoteCardProps) {
  const firstName = userName.split(' ')[0] || 'User';
  return (
    <div className="rounded-xl bg-[var(--cx-input-bg)]/65 border border-cyan-400/25 p-3 space-y-2.5">
      <div className="flex items-start justify-between gap-2">
        <div className="min-w-0">
          <div className="flex items-center gap-1.5 text-xs font-semibold text-[var(--cx-text)]">
            <span>{note.emoji}</span>
            <span className="break-words">{note.text}</span>
          </div>
          {note.song && (
            <div className="mt-1 text-[11px] text-[#22D3EE] inline-flex items-center gap-1 max-w-full">
              <Music2 className="w-3 h-3 shrink-0" />
              <span className="truncate">{note.song}</span>
            </div>
          )}
        </div>
        <span className="text-[10px] text-[var(--cx-text-secondary)] shrink-0">
          {note.createdAtLabel}
        </span>
      </div>

      <CorexNoteInteractBar
        note={note}
        currentUserId={currentUserId}
        authorFirstName={firstName}
        isSelf={isSelf}
        compact
        onReactToNote={onReactToNote}
        onReplyToNote={onReplyToNote}
      />
    </div>
  );
}
