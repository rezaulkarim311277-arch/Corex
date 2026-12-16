import { useState } from 'react';
import {
  Archive,
  BadgeCheck,
  Bell,
  BellOff,
  Check,
  Image as ImageIcon,
  Palette,
  Pencil,
  Pin,
  Play,
  Search,
  Trash2,
  Users,
  X,
} from 'lucide-react';
import type { CorexChatThread, CorexUser } from '../../../data/corexSocialData';
import { isVideoMediaUrl } from '../../../utils/mediaUpload';
import { CorexAvatar } from '../CorexAvatar';
import {
  COREX_CHAT_THEMES,
  COREX_QUICK_EMOJI_OPTIONS,
} from './messengerConstants';

interface CorexChatInfoPanelProps {
  currentUserId: string;
  thread: CorexChatThread;
  peer: CorexUser | null;
  users: CorexUser[];
  onClose: () => void;
  onUpdateThread: (threadId: string, patch: Partial<CorexChatThread>) => void;
  onDeleteThread: (threadId: string) => void;
  onJumpToMessage: (messageId: string) => void;
  onOpenLightbox: (url: string) => void;
  onViewProfile: (userId: string) => void;
}

export function CorexChatInfoPanel({
  currentUserId,
  thread,
  peer,
  users,
  onClose,
  onUpdateThread,
  onDeleteThread,
  onJumpToMessage,
  onOpenLightbox,
  onViewProfile,
}: CorexChatInfoPanelProps) {
  const [inChatSearch, setInChatSearch] = useState('');
  const [editingNickname, setEditingNickname] = useState(false);
  const [nicknameDraft, setNicknameDraft] = useState(
    thread.nickname || thread.groupName || peer?.name || ''
  );

  const isGroup = thread.kind === 'group';
  const displayName =
    thread.nickname || thread.groupName || peer?.name || 'Conversation';

  const sharedMedia = thread.messages.filter(
    (m) => !m.unsent && !m.hiddenForSelf && m.mediaUrl
  );

  const groupMembers = isGroup
    ? users.filter((u) => thread.memberIds?.includes(u.id))
    : [];

  const q = inChatSearch.trim().toLowerCase();
  const searchHits = q
    ? thread.messages.filter(
        (m) =>
          !m.unsent &&
          !m.hiddenForSelf &&
          m.text.toLowerCase().includes(q)
      )
    : [];

  const activeThemeColor = thread.themeColor || '#06B6D4';
  const activeQuickEmoji = thread.quickEmoji || '👍';

  return (
    <aside className="w-full lg:w-[300px] h-full border-l border-[var(--cx-border)] bg-[var(--cx-surface)] flex flex-col shrink-0 overflow-hidden">
      <div className="h-14 px-4 border-b border-[var(--cx-border)] flex items-center justify-between shrink-0">
        <span className="font-display font-semibold text-sm text-[var(--cx-text)]">
          Chat Details
        </span>
        <button
          type="button"
          onClick={onClose}
          aria-label="Close chat details"
          className="min-h-[34px] min-w-[34px] rounded-xl hover:bg-[var(--cx-surface-hover)] flex items-center justify-center text-[var(--cx-text-secondary)] hover:text-[var(--cx-text)] cursor-pointer"
        >
          <X className="w-4 h-4" />
        </button>
      </div>

      <div className="flex-1 overflow-y-auto cx-scroll p-4 space-y-5">
        {/* Identity Header */}
        <div className="flex flex-col items-center text-center space-y-2">
          <CorexAvatar
            name={displayName}
            gradient={peer?.avatarGradient || 'from-[#8B5CF6] to-[#06B6D4]'}
            src={thread.groupAvatarUrl || peer?.avatarUrl}
            size="lg"
            online={peer?.isOnline}
          />
          <div>
            <div className="text-sm font-bold text-[var(--cx-text)] inline-flex items-center gap-1">
              <span>{displayName}</span>
              {peer?.verified && <BadgeCheck className="w-3.5 h-3.5 text-[#22D3EE]" />}
            </div>
            <div className="text-xs text-[var(--cx-text-secondary)]">
              {isGroup
                ? `${groupMembers.length} members`
                : peer?.lastActiveLabel || (peer?.isOnline ? 'Active now' : 'Offline')}
            </div>
          </div>

          <div className="flex items-center gap-2 pt-1">
            {!isGroup && peer && (
              <button
                type="button"
                onClick={() => onViewProfile(peer.id)}
                className="min-h-[36px] px-3 rounded-xl bg-[var(--cx-input-bg)] border border-[var(--cx-border)] hover:border-cyan-400/50 text-xs font-medium text-[var(--cx-text)] cursor-pointer"
              >
                Profile
              </button>
            )}
            <button
              type="button"
              onClick={() => onUpdateThread(thread.id, { muted: !thread.muted })}
              className="min-h-[36px] px-3 rounded-xl bg-[var(--cx-input-bg)] border border-[var(--cx-border)] hover:border-cyan-400/50 text-xs font-medium text-[var(--cx-text)] inline-flex items-center gap-1.5 cursor-pointer"
            >
              {thread.muted ? (
                <>
                  <BellOff className="w-3.5 h-3.5 text-amber-400" />
                  <span>Muted</span>
                </>
              ) : (
                <>
                  <Bell className="w-3.5 h-3.5 text-[#22D3EE]" />
                  <span>Mute</span>
                </>
              )}
            </button>
            <button
              type="button"
              onClick={() => onUpdateThread(thread.id, { pinned: !thread.pinned })}
              className="min-h-[36px] px-3 rounded-xl bg-[var(--cx-input-bg)] border border-[var(--cx-border)] hover:border-cyan-400/50 text-xs font-medium text-[var(--cx-text)] inline-flex items-center gap-1.5 cursor-pointer"
            >
              <Pin className={`w-3.5 h-3.5 ${thread.pinned ? 'text-[#22D3EE]' : ''}`} />
              <span>{thread.pinned ? 'Pinned' : 'Pin'}</span>
            </button>
          </div>
        </div>

        {/* Search Inside Conversation */}
        <div className="space-y-2 pt-2 border-t border-[var(--cx-border)]">
          <div className="flex items-center gap-1.5 text-xs font-semibold text-[var(--cx-text)]">
            <Search className="w-3.5 h-3.5 text-[#22D3EE]" />
            <span>Search in Conversation</span>
          </div>
          <input
            type="text"
            value={inChatSearch}
            onChange={(e) => setInChatSearch(e.target.value)}
            placeholder="Find a keyword..."
            className="w-full min-h-[36px] rounded-xl bg-[var(--cx-input-bg)] border border-[var(--cx-border)] px-3 text-xs text-[var(--cx-text)] outline-none focus:border-cyan-400/60"
          />
          {q && (
            <div className="space-y-1 max-h-32 overflow-y-auto cx-scroll">
              {searchHits.length === 0 ? (
                <p className="text-[11px] text-[var(--cx-text-secondary)]">
                  No matching messages.
                </p>
              ) : (
                searchHits.map((hit) => (
                  <button
                    key={hit.id}
                    type="button"
                    onClick={() => onJumpToMessage(hit.id)}
                    className="w-full p-2 rounded-lg bg-[var(--cx-input-bg)] hover:bg-[var(--cx-surface-hover)] text-left cursor-pointer"
                  >
                    <div className="text-[11px] font-semibold text-[#22D3EE]">
                      {hit.senderName || (hit.senderId === currentUserId ? 'You' : peer?.name)}
                      {' · '}
                      {hit.createdAtLabel}
                    </div>
                    <div className="text-xs text-[var(--cx-text)] truncate">{hit.text}</div>
                  </button>
                ))
              )}
            </div>
          )}
        </div>

        {/* Customize Nickname / Group Name */}
        <div className="space-y-2 pt-2 border-t border-[var(--cx-border)]">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-[var(--cx-text)] inline-flex items-center gap-1.5">
              <Pencil className="w-3.5 h-3.5 text-[#22D3EE]" />
              {isGroup ? 'Group Name' : 'Nickname'}
            </span>
            <button
              type="button"
              onClick={() => {
                setNicknameDraft(
                  thread.nickname || thread.groupName || peer?.name || ''
                );
                setEditingNickname(!editingNickname);
              }}
              className="text-[11px] font-medium text-[#22D3EE] hover:underline cursor-pointer"
            >
              {editingNickname ? 'Cancel' : 'Edit'}
            </button>
          </div>
          {editingNickname ? (
            <form
              onSubmit={(e) => {
                e.preventDefault();
                if (isGroup) {
                  onUpdateThread(thread.id, {
                    groupName: nicknameDraft.trim() || thread.groupName,
                  });
                } else {
                  onUpdateThread(thread.id, {
                    nickname: nicknameDraft.trim() || undefined,
                  });
                }
                setEditingNickname(false);
              }}
              className="flex items-center gap-1.5"
            >
              <input
                type="text"
                value={nicknameDraft}
                onChange={(e) => setNicknameDraft(e.target.value)}
                className="flex-1 min-h-[34px] rounded-lg bg-[var(--cx-input-bg)] border border-[var(--cx-border)] px-2.5 text-xs text-[var(--cx-text)] outline-none focus:border-cyan-400/60"
              />
              <button
                type="submit"
                className="min-h-[34px] px-2.5 rounded-lg bg-[#06B6D4] text-[#090A0F] text-xs font-semibold cursor-pointer"
              >
                Save
              </button>
            </form>
          ) : (
            <p className="text-xs text-[var(--cx-text-secondary)]">
              {thread.nickname || thread.groupName || 'No custom nickname set'}
            </p>
          )}
        </div>

        {/* Customize Chat Theme Accent */}
        <div className="space-y-2 pt-2 border-t border-[var(--cx-border)]">
          <div className="flex items-center gap-1.5 text-xs font-semibold text-[var(--cx-text)]">
            <Palette className="w-3.5 h-3.5 text-[#22D3EE]" />
            <span>Chat Theme Accent</span>
          </div>
          <div className="grid grid-cols-6 gap-2">
            {COREX_CHAT_THEMES.map((theme) => {
              const active = activeThemeColor === theme.color;
              return (
                <button
                  key={theme.id}
                  type="button"
                  title={theme.label}
                  onClick={() => onUpdateThread(thread.id, { themeColor: theme.color })}
                  style={{ background: theme.gradient }}
                  className={`h-8 rounded-lg flex items-center justify-center transition-transform cursor-pointer ${
                    active ? 'ring-2 ring-white scale-105' : 'opacity-80 hover:opacity-100'
                  }`}
                >
                  {active && <Check className="w-3.5 h-3.5 text-white" />}
                </button>
              );
            })}
          </div>
        </div>

        {/* Quick Reaction Emoji */}
        <div className="space-y-2 pt-2 border-t border-[var(--cx-border)]">
          <span className="text-xs font-semibold text-[var(--cx-text)] block">
            Quick Emoji Button
          </span>
          <div className="flex items-center gap-1.5">
            {COREX_QUICK_EMOJI_OPTIONS.map((em) => (
              <button
                key={em}
                type="button"
                onClick={() => onUpdateThread(thread.id, { quickEmoji: em })}
                className={`min-h-[34px] flex-1 rounded-lg border text-base flex items-center justify-center cursor-pointer ${
                  activeQuickEmoji === em
                    ? 'bg-[#06B6D4]/20 border-cyan-400/70'
                    : 'bg-[var(--cx-input-bg)] border-[var(--cx-border)] hover:border-cyan-400/40'
                }`}
              >
                {em}
              </button>
            ))}
          </div>
        </div>

        {/* Group Members */}
        {isGroup && (
          <div className="space-y-2 pt-2 border-t border-[var(--cx-border)]">
            <div className="flex items-center gap-1.5 text-xs font-semibold text-[var(--cx-text)]">
              <Users className="w-3.5 h-3.5 text-[#22D3EE]" />
              <span>Members ({groupMembers.length})</span>
            </div>
            <div className="space-y-1.5">
              {groupMembers.map((member) => (
                <button
                  key={member.id}
                  type="button"
                  onClick={() => onViewProfile(member.id)}
                  className="w-full p-1.5 rounded-xl hover:bg-[var(--cx-surface-hover)] flex items-center gap-2.5 text-left cursor-pointer"
                >
                  <CorexAvatar
                    name={member.name}
                    gradient={member.avatarGradient}
                    src={member.avatarUrl}
                    size="xs"
                    online={member.isOnline}
                  />
                  <span className="text-xs font-medium text-[var(--cx-text)] truncate">
                    {member.id === currentUserId ? `${member.name} (You)` : member.name}
                  </span>
                </button>
              ))}
            </div>
          </div>
        )}

        {/* Shared Photos & Media */}
        <div className="space-y-2 pt-2 border-t border-[var(--cx-border)]">
          <div className="flex items-center justify-between text-xs font-semibold text-[var(--cx-text)]">
            <span className="inline-flex items-center gap-1.5">
              <ImageIcon className="w-3.5 h-3.5 text-[#22D3EE]" />
              <span>Shared Media</span>
            </span>
            <span className="text-[11px] font-mono-num text-[var(--cx-text-secondary)]">
              {sharedMedia.length}
            </span>
          </div>
          {sharedMedia.length === 0 ? (
            <p className="text-[11px] text-[var(--cx-text-secondary)]">
              Photos shared in this thread will appear here.
            </p>
          ) : (
            <div className="grid grid-cols-3 gap-1.5">
              {sharedMedia.map((m) => {
                const isVid = m.type === 'video' || isVideoMediaUrl(m.mediaUrl);
                return (
                  <button
                    key={m.id}
                    type="button"
                    onClick={() => m.mediaUrl && onOpenLightbox(m.mediaUrl)}
                    className="relative aspect-square rounded-lg overflow-hidden bg-black border border-white/10 hover:border-cyan-400/60 cursor-pointer"
                  >
                    {isVid ? (
                      <>
                        <video
                          src={m.mediaUrl}
                          muted
                          playsInline
                          preload="metadata"
                          className="w-full h-full object-cover"
                        />
                        <span className="absolute inset-0 flex items-center justify-center bg-black/30">
                          <span className="w-7 h-7 rounded-full bg-black/70 border border-white/25 flex items-center justify-center text-white">
                            <Play className="w-3 h-3 fill-white ml-0.5" />
                          </span>
                        </span>
                      </>
                    ) : (
                      <img
                        src={m.mediaUrl}
                        alt={m.text || 'Shared photo'}
                        referrerPolicy="no-referrer"
                        className="w-full h-full object-cover"
                      />
                    )}
                  </button>
                );
              })}
            </div>
          )}
        </div>

        {/* Privacy / Management Actions */}
        <div className="space-y-1.5 pt-2 border-t border-[var(--cx-border)]">
          <button
            type="button"
            onClick={() => onUpdateThread(thread.id, { archived: !thread.archived })}
            className="w-full min-h-[38px] px-3 rounded-xl bg-[var(--cx-input-bg)] border border-[var(--cx-border)] hover:border-cyan-400/50 text-xs font-medium text-[var(--cx-text)] flex items-center gap-2 cursor-pointer"
          >
            <Archive className="w-3.5 h-3.5 text-[var(--cx-text-secondary)]" />
            <span>{thread.archived ? 'Unarchive Chat' : 'Archive Chat'}</span>
          </button>

          <button
            type="button"
            onClick={() => onDeleteThread(thread.id)}
            className="w-full min-h-[38px] px-3 rounded-xl bg-red-500/10 border border-red-400/25 hover:bg-red-500/20 text-xs font-medium text-red-400 flex items-center gap-2 cursor-pointer"
          >
            <Trash2 className="w-3.5 h-3.5" />
            <span>{isGroup ? 'Leave & Delete Group' : 'Delete Conversation'}</span>
          </button>
        </div>
      </div>
    </aside>
  );
}
