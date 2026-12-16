import { useState } from 'react';
import {
  Award,
  Calendar,
  Check,
  ExternalLink,
  FileText,
  Globe,
  Hash,
  Image as ImageIcon,
  Link2,
  Lock,
  MapPin,
  Plus,
  Search,
  Send,
  Settings2,
  Shield,
  ShieldCheck,
  Sparkles,
  Trash2,
  UserPlus,
  Users,
  Video,
  X,
} from 'lucide-react';
import { GALLERY_PRESETS } from '../../../constants/assets';
import type {
  CorexGroup,
  CorexGroupChannelMessage,
  CorexGroupEvent,
  CorexGroupMember,
  CorexGroupResource,
  CorexPost,
  CorexUser,
} from '../../../data/corexSocialData';
import type { GroupEventCategory, GroupRole, GroupRsvpStatus } from '../../../types';
import { CorexAvatar } from '../CorexAvatar';

interface CommunityChatsPanelProps {
  group: CorexGroup;
  currentUser: CorexUser;
  canParticipate: boolean;
  isStaff: boolean;
  onJoinAction: () => void;
  onSendChannelMessage: (channelId: string, text: string, mediaUrl?: string) => void;
  onDeleteChannelMessage: (messageId: string) => void;
  onAddChannel: (channelName: string) => void;
  onViewProfile: (userId: string) => void;
}

export function CommunityChatsPanel({
  group,
  currentUser,
  canParticipate,
  isStaff,
  onJoinAction,
  onSendChannelMessage,
  onDeleteChannelMessage,
  onAddChannel,
  onViewProfile,
}: CommunityChatsPanelProps) {
  const channels = group.channels?.length ? group.channels : ['general'];
  const [activeChannel, setActiveChannel] = useState(channels[0]);
  const [draft, setDraft] = useState('');
  const [mediaUrl, setMediaUrl] = useState<string | undefined>(undefined);
  const [showMediaPicker, setShowMediaPicker] = useState(false);
  const [addingChannel, setAddingChannel] = useState(false);
  const [newChannelName, setNewChannelName] = useState('');

  const safeActiveChannel = channels.includes(activeChannel) ? activeChannel : channels[0];
  const messages: CorexGroupChannelMessage[] = (group.channelMessages || []).filter(
    (m) => m.channelId === safeActiveChannel
  );

  const memberRoleMap = new Map<string, GroupRole>();
  (group.members || []).forEach((m) => memberRoleMap.set(m.userId, m.role));

  function handleSend(e: React.FormEvent) {
    e.preventDefault();
    if (!draft.trim() && !mediaUrl) return;
    onSendChannelMessage(safeActiveChannel, draft.trim(), mediaUrl);
    setDraft('');
    setMediaUrl(undefined);
    setShowMediaPicker(false);
  }

  function handleCreateChannel(e: React.FormEvent) {
    e.preventDefault();
    const cleaned = newChannelName
      .trim()
      .toLowerCase()
      .replace(/[^a-z0-9-_]/g, '-')
      .replace(/^-+|-+$/g, '');
    if (!cleaned) return;
    onAddChannel(cleaned);
    setActiveChannel(cleaned);
    setNewChannelName('');
    setAddingChannel(false);
  }

  return (
    <div className="rounded-2xl bg-[var(--cx-surface)] border border-[var(--cx-border)] overflow-hidden grid grid-cols-1 md:grid-cols-[220px_1fr] min-h-[440px]">
      {/* Channel List */}
      <div className="border-b md:border-b-0 md:border-r border-[var(--cx-border)] p-3 space-y-2 bg-[var(--cx-input-bg)]/40">
        <div className="flex items-center justify-between px-1">
          <span className="text-[11px] font-semibold uppercase tracking-wider text-[var(--cx-text-secondary)]">
            Channels
          </span>
          {isStaff && channels.length < 8 && (
            <button
              type="button"
              onClick={() => setAddingChannel((v) => !v)}
              title="Add channel"
              className="w-6 h-6 rounded-lg hover:bg-[var(--cx-surface-hover)] text-[#22D3EE] flex items-center justify-center cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" />
            </button>
          )}
        </div>

        {addingChannel && (
          <form onSubmit={handleCreateChannel} className="flex items-center gap-1.5">
            <input
              type="text"
              value={newChannelName}
              onChange={(e) => setNewChannelName(e.target.value)}
              placeholder="channel-name"
              maxLength={28}
              className="flex-1 min-w-0 min-h-[34px] rounded-lg bg-[var(--cx-surface)] border border-[var(--cx-border)] px-2.5 text-xs text-[var(--cx-text)] outline-none"
            />
            <button
              type="submit"
              className="min-h-[34px] px-2.5 rounded-lg bg-[#06B6D4] text-[#090A0F] text-xs font-semibold cursor-pointer"
            >
              Add
            </button>
          </form>
        )}

        <div className="flex md:flex-col gap-1.5 overflow-x-auto cx-scroll pb-1 md:pb-0">
          {channels.map((ch) => {
            const active = ch === safeActiveChannel;
            const count = (group.channelMessages || []).filter((m) => m.channelId === ch).length;
            return (
              <button
                key={ch}
                type="button"
                onClick={() => setActiveChannel(ch)}
                className={`min-h-[38px] px-3 rounded-xl flex items-center justify-between gap-2 text-xs font-medium whitespace-nowrap transition-colors cursor-pointer ${
                  active
                    ? 'bg-[#06B6D4]/15 text-[#22D3EE] border border-cyan-400/35'
                    : 'text-[var(--cx-text-secondary)] hover:text-[var(--cx-text)] hover:bg-[var(--cx-surface-hover)] border border-transparent'
                }`}
              >
                <span className="inline-flex items-center gap-1.5 truncate">
                  <Hash className="w-3.5 h-3.5 shrink-0" />
                  <span className="truncate">{ch}</span>
                </span>
                {count > 0 && (
                  <span className="text-[10px] tabular-nums opacity-75">{count}</span>
                )}
              </button>
            );
          })}
        </div>
      </div>

      {/* Active Channel Thread */}
      <div className="flex flex-col min-h-[380px] max-h-[540px]">
        <div className="px-4 py-3 border-b border-[var(--cx-border)] flex items-center justify-between gap-2">
          <div className="flex items-center gap-2 min-w-0">
            <Hash className="w-4 h-4 text-[#22D3EE] shrink-0" />
            <div className="min-w-0">
              <div className="font-display font-semibold text-sm text-[var(--cx-text)] truncate">
                {safeActiveChannel}
              </div>
              <div className="text-[11px] text-[var(--cx-text-secondary)] truncate">
                {safeActiveChannel === 'help-desk'
                  ? 'Troubleshooting, Q&A, and member guidance'
                  : safeActiveChannel === 'showcase'
                  ? 'Share shipped projects, frames, and design studies'
                  : 'General community updates and live lounge'}
              </div>
            </div>
          </div>
          <span className="text-[11px] text-[var(--cx-text-secondary)] tabular-nums shrink-0">
            {messages.length} {messages.length === 1 ? 'message' : 'messages'}
          </span>
        </div>

        <div className="flex-1 p-4 space-y-3 overflow-y-auto cx-scroll">
          {messages.length === 0 ? (
            <div className="h-full min-h-[200px] flex flex-col items-center justify-center text-center text-xs text-[var(--cx-text-secondary)] gap-1.5">
              <Hash className="w-6 h-6 text-[#22D3EE] opacity-70" />
              <div className="font-semibold text-[var(--cx-text)]">
                Welcome to #{safeActiveChannel}
              </div>
              <p className="max-w-xs">
                Start a live topic thread with {group.name} members below.
              </p>
            </div>
          ) : (
            messages.map((msg) => {
              const isSelf = msg.senderId === currentUser.id;
              const role = memberRoleMap.get(msg.senderId);
              const canDelete = isSelf || isStaff;
              return (
                <div key={msg.id} className="group flex items-start gap-2.5">
                  <button
                    type="button"
                    onClick={() => onViewProfile(msg.senderId)}
                    className="cursor-pointer shrink-0 mt-0.5"
                  >
                    <CorexAvatar
                      name={msg.senderName}
                      gradient={msg.senderGradient}
                      src={msg.senderAvatarUrl}
                      size="sm"
                    />
                  </button>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-1.5 flex-wrap">
                      <button
                        type="button"
                        onClick={() => onViewProfile(msg.senderId)}
                        className="text-xs font-semibold text-[var(--cx-text)] hover:text-[#22D3EE] cursor-pointer"
                      >
                        {msg.senderName}
                      </button>
                      {(role === 'admin' || role === 'moderator') && (
                        <span className="text-[10px] font-semibold text-[#22D3EE]">
                          · {role === 'admin' ? 'Admin' : 'Mod'}
                        </span>
                      )}
                      <span className="text-[10px] text-[var(--cx-text-secondary)]">
                        {msg.createdAtLabel}
                      </span>
                    </div>
                    <p className="text-xs sm:text-sm text-[var(--cx-text)] mt-0.5 break-words leading-relaxed">
                      {msg.text}
                    </p>
                    {msg.mediaUrl && (
                      <img
                        src={msg.mediaUrl}
                        alt="Channel attachment"
                        referrerPolicy="no-referrer"
                        className="mt-2 max-w-xs max-h-52 rounded-xl object-cover border border-[var(--cx-border)]"
                      />
                    )}
                  </div>
                  {canDelete && (
                    <button
                      type="button"
                      aria-label="Delete message"
                      onClick={() => onDeleteChannelMessage(msg.id)}
                      className="opacity-70 md:opacity-0 md:group-hover:opacity-100 p-1.5 rounded-lg hover:bg-red-500/10 text-[var(--cx-text-secondary)] hover:text-red-400 transition-opacity cursor-pointer"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  )}
                </div>
              );
            })
          )}
        </div>

        {/* Channel Composer */}
        <div className="p-3 border-t border-[var(--cx-border)] bg-[var(--cx-input-bg)]/35 space-y-2">
          {!canParticipate ? (
            <div className="flex flex-wrap items-center justify-between gap-2 px-2 py-1 text-xs text-[var(--cx-text-secondary)]">
              <span>Join {group.name} to message in #{safeActiveChannel}.</span>
              <button
                type="button"
                onClick={onJoinAction}
                className="min-h-[34px] px-3.5 rounded-lg bg-[#06B6D4] hover:bg-[#22D3EE] text-[#090A0F] font-semibold cursor-pointer"
              >
                {group.privacy === 'private' ? 'Request to Join' : 'Join Community'}
              </button>
            </div>
          ) : (
            <>
              {showMediaPicker && (
                <div className="grid grid-cols-6 gap-1.5 pb-1">
                  {GALLERY_PRESETS.map((p) => (
                    <button
                      key={p.url}
                      type="button"
                      onClick={() => setMediaUrl((curr) => (curr === p.url ? undefined : p.url))}
                      className={`h-10 rounded-lg overflow-hidden border-2 cursor-pointer ${
                        mediaUrl === p.url ? 'border-[#22D3EE]' : 'border-transparent opacity-80'
                      }`}
                    >
                      <img src={p.url} alt={p.label} referrerPolicy="no-referrer" className="w-full h-full object-cover" />
                    </button>
                  ))}
                </div>
              )}

              {mediaUrl && (
                <div className="flex items-center gap-2 text-xs text-[#22D3EE]">
                  <span>Photo attached</span>
                  <button
                    type="button"
                    onClick={() => setMediaUrl(undefined)}
                    className="text-red-400 hover:underline cursor-pointer"
                  >
                    Remove
                  </button>
                </div>
              )}

              <form onSubmit={handleSend} className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setShowMediaPicker((v) => !v)}
                  title="Attach photo"
                  className={`min-h-[40px] min-w-[40px] rounded-xl border flex items-center justify-center cursor-pointer ${
                    showMediaPicker || mediaUrl
                      ? 'bg-[#06B6D4]/15 border-cyan-400/50 text-[#22D3EE]'
                      : 'bg-[var(--cx-surface)] border-[var(--cx-border)] text-[var(--cx-text-secondary)] hover:text-[var(--cx-text)]'
                  }`}
                >
                  <ImageIcon className="w-4 h-4" />
                </button>
                <input
                  type="text"
                  maxLength={1200}
                  value={draft}
                  onChange={(e) => setDraft(e.target.value)}
                  placeholder={`Message #${safeActiveChannel}...`}
                  className="flex-1 min-h-[40px] rounded-xl bg-[var(--cx-surface)] border border-[var(--cx-border)] focus:border-cyan-400/50 px-3.5 text-sm text-[var(--cx-text)] outline-none"
                />
                <button
                  type="submit"
                  disabled={!draft.trim() && !mediaUrl}
                  aria-label="Send channel message"
                  className="min-h-[40px] min-w-[40px] rounded-xl bg-[#06B6D4] hover:bg-[#22D3EE] text-[#090A0F] flex items-center justify-center disabled:opacity-40 cursor-pointer"
                >
                  <Send className="w-4 h-4" />
                </button>
              </form>
            </>
          )}
        </div>
      </div>
    </div>
  );
}

interface CommunityEventsPanelProps {
  group: CorexGroup;
  currentUserId: string;
  canParticipate: boolean;
  isStaff: boolean;
  onOpenCreateEvent: () => void;
  onRsvpEvent: (eventId: string, status: GroupRsvpStatus) => void;
  onDeleteEvent: (eventId: string) => void;
}

export function CommunityEventsPanel({
  group,
  currentUserId,
  canParticipate,
  isStaff,
  onOpenCreateEvent,
  onRsvpEvent,
  onDeleteEvent,
}: CommunityEventsPanelProps) {
  const events: CorexGroupEvent[] = group.events || [];

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="font-display font-bold text-base sm:text-lg text-[var(--cx-text)]">
            Upcoming Events & Sessions
          </h2>
          <p className="text-xs text-[var(--cx-text-secondary)]">
            Workshops, live AMAs, and meetups hosted by {group.name}
          </p>
        </div>
        {canParticipate && (
          <button
            type="button"
            onClick={onOpenCreateEvent}
            className="min-h-[38px] px-4 rounded-xl bg-gradient-to-r from-[#06B6D4] to-[#0891B2] hover:brightness-110 text-white text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            <span>Create Event</span>
          </button>
        )}
      </div>

      {events.length === 0 ? (
        <div className="rounded-2xl bg-[var(--cx-surface)] border border-[var(--cx-border)] p-8 text-center space-y-2">
          <Calendar className="w-7 h-7 text-[#22D3EE] mx-auto opacity-75" />
          <div className="text-sm font-semibold text-[var(--cx-text)]">No upcoming events yet</div>
          <p className="text-xs text-[var(--cx-text-secondary)] max-w-sm mx-auto">
            Schedule a workshop, critique session, or study sprint for members to RSVP.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {events.map((ev) => {
            const myRsvp = ev.rsvps?.[currentUserId];
            const goingCount = Object.values(ev.rsvps || {}).filter((v) => v === 'going').length;
            const interestedCount = Object.values(ev.rsvps || {}).filter(
              (v) => v === 'interested'
            ).length;
            const canDelete = ev.hostId === currentUserId || isStaff;

            return (
              <div
                key={ev.id}
                className="rounded-2xl bg-[var(--cx-surface)] border border-[var(--cx-border)] overflow-hidden flex flex-col justify-between"
              >
                <div>
                  <div className="h-32 relative bg-[#090A0F]">
                    <img
                      src={ev.coverUrl}
                      alt={ev.title}
                      referrerPolicy="no-referrer"
                      className="w-full h-full object-cover"
                    />
                    <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/25 to-transparent" />
                    <div className="absolute bottom-2.5 left-3 right-3 flex items-center justify-between gap-2 text-xs text-white">
                      <span className="font-semibold text-[#22D3EE]">
                        {ev.category} · {ev.dateTimeLabel}
                      </span>
                      {canDelete && (
                        <button
                          type="button"
                          aria-label="Delete event"
                          onClick={() => onDeleteEvent(ev.id)}
                          className="p-1.5 rounded-lg bg-black/50 hover:bg-red-500/80 text-white cursor-pointer"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      )}
                    </div>
                  </div>

                  <div className="p-4 space-y-1.5">
                    <h3 className="font-display font-bold text-base text-[var(--cx-text)]">
                      {ev.title}
                    </h3>
                    <div className="flex items-center gap-1.5 text-xs text-[var(--cx-text-secondary)]">
                      <MapPin className="w-3.5 h-3.5 text-[#22D3EE] shrink-0" />
                      <span className="truncate">{ev.location}</span>
                    </div>
                    <p className="text-xs text-[var(--cx-text-secondary)] line-clamp-2 leading-relaxed">
                      {ev.description}
                    </p>
                    <div className="text-[11px] text-[var(--cx-text-secondary)] pt-1 tabular-nums">
                      Hosted by <span className="font-semibold text-[var(--cx-text)]">{ev.hostName}</span> ·{' '}
                      {goingCount} going · {interestedCount} interested
                    </div>
                  </div>
                </div>

                <div className="p-4 pt-0 grid grid-cols-3 gap-1.5">
                  {(
                    [
                      { status: 'going', label: 'Going' },
                      { status: 'interested', label: 'Interested' },
                      { status: 'cant_go', label: "Can't go" },
                    ] as const
                  ).map((opt) => {
                    const active = myRsvp === opt.status;
                    return (
                      <button
                        key={opt.status}
                        type="button"
                        onClick={() => onRsvpEvent(ev.id, opt.status)}
                        className={`min-h-[36px] rounded-xl border text-xs font-semibold transition-colors cursor-pointer flex items-center justify-center gap-1 ${
                          active
                            ? opt.status === 'cant_go'
                              ? 'bg-red-500/15 border-red-400/40 text-red-300'
                              : 'bg-[#06B6D4]/20 border-cyan-400/50 text-[#22D3EE]'
                            : 'bg-[var(--cx-input-bg)] border-[var(--cx-border)] text-[var(--cx-text-secondary)] hover:text-[var(--cx-text)]'
                        }`}
                      >
                        {active && <Check className="w-3 h-3" />}
                        <span>{opt.label}</span>
                      </button>
                    );
                  })}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}

interface CommunityMediaPanelProps {
  group: CorexGroup;
  posts: CorexPost[];
  currentUserId: string;
  canParticipate: boolean;
  isStaff: boolean;
  onOpenAddResource: () => void;
  onDeleteResource: (resourceId: string) => void;
}

export function CommunityMediaPanel({
  group,
  posts,
  currentUserId,
  canParticipate,
  isStaff,
  onOpenAddResource,
  onDeleteResource,
}: CommunityMediaPanelProps) {
  const [filter, setFilter] = useState<'all' | 'media' | 'files'>('all');
  const [previewImg, setPreviewImg] = useState<{ url: string; title: string } | null>(null);

  const directResources: CorexGroupResource[] = group.resources || [];

  // Aggregate media from community feed posts + channel messages
  const derivedPostImages = posts
    .filter((p) => p.mediaUrl && p.moderationStatus !== 'pending')
    .map((p) => ({
      id: `post-media-${p.id}`,
      uploaderId: p.authorId,
      uploaderName: p.authorName,
      title: p.content.slice(0, 60) || 'Community Post Photo',
      kind: 'image' as const,
      url: p.mediaUrl!,
      createdAtLabel: p.createdAtLabel,
      derived: true,
    }));

  const derivedChatImages = (group.channelMessages || [])
    .filter((m) => m.mediaUrl)
    .map((m) => ({
      id: `chat-media-${m.id}`,
      uploaderId: m.senderId,
      uploaderName: m.senderName,
      title: `From #${m.channelId}`,
      kind: 'image' as const,
      url: m.mediaUrl!,
      createdAtLabel: m.createdAtLabel,
      derived: true,
    }));

  const combined = [
    ...directResources.map((r) => ({ ...r, derived: false })),
    ...derivedPostImages,
    ...derivedChatImages,
  ].filter((item) => {
    if (filter === 'media') return item.kind === 'image' || item.kind === 'video';
    if (filter === 'files') return item.kind === 'file' || item.kind === 'link';
    return true;
  });

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-1.5">
          {(
            [
              { id: 'all', label: 'All' },
              { id: 'media', label: 'Photos & Video' },
              { id: 'files', label: 'Files & Links' },
            ] as const
          ).map((f) => (
            <button
              key={f.id}
              type="button"
              onClick={() => setFilter(f.id)}
              className={`min-h-[36px] px-3.5 rounded-xl border text-xs font-semibold cursor-pointer ${
                filter === f.id
                  ? 'bg-[#06B6D4]/15 border-cyan-400/50 text-[#22D3EE]'
                  : 'bg-[var(--cx-surface)] border-[var(--cx-border)] text-[var(--cx-text-secondary)] hover:text-[var(--cx-text)]'
              }`}
            >
              {f.label}
            </button>
          ))}
        </div>

        {canParticipate && (
          <button
            type="button"
            onClick={onOpenAddResource}
            className="min-h-[38px] px-4 rounded-xl bg-gradient-to-r from-[#06B6D4] to-[#0891B2] hover:brightness-110 text-white text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            <span>Add Media / File</span>
          </button>
        )}
      </div>

      {combined.length === 0 ? (
        <div className="rounded-2xl bg-[var(--cx-surface)] border border-[var(--cx-border)] p-8 text-center space-y-2">
          <ImageIcon className="w-7 h-7 text-[#22D3EE] mx-auto opacity-75" />
          <div className="text-sm font-semibold text-[var(--cx-text)]">No media or files shared yet</div>
          <p className="text-xs text-[var(--cx-text-secondary)]">
            Photos posted in Discussion or Channels appear here automatically alongside shared files.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3.5">
          {combined.map((item) => {
            const canDelete = !item.derived && (item.uploaderId === currentUserId || isStaff);
            if (item.kind === 'image') {
              return (
                <div
                  key={item.id}
                  className="rounded-2xl bg-[var(--cx-surface)] border border-[var(--cx-border)] overflow-hidden group relative"
                >
                  <button
                    type="button"
                    onClick={() => setPreviewImg({ url: item.url, title: item.title })}
                    className="w-full h-44 bg-[#090A0F] block overflow-hidden cursor-zoom-in"
                  >
                    <img
                      src={item.url}
                      alt={item.title}
                      referrerPolicy="no-referrer"
                      className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                    />
                  </button>
                  <div className="p-3 flex items-center justify-between gap-2">
                    <div className="min-w-0">
                      <div className="text-xs font-semibold text-[var(--cx-text)] truncate">
                        {item.title}
                      </div>
                      <div className="text-[11px] text-[var(--cx-text-secondary)] truncate">
                        {item.uploaderName} · {item.createdAtLabel}
                      </div>
                    </div>
                    {canDelete && (
                      <button
                        type="button"
                        aria-label="Delete media"
                        onClick={() => onDeleteResource(item.id)}
                        className="p-1.5 rounded-lg hover:bg-red-500/10 text-[var(--cx-text-secondary)] hover:text-red-400 cursor-pointer shrink-0"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    )}
                  </div>
                </div>
              );
            }

            const Icon = item.kind === 'video' ? Video : item.kind === 'file' ? FileText : Link2;
            return (
              <div
                key={item.id}
                className="rounded-2xl bg-[var(--cx-surface)] border border-[var(--cx-border)] p-4 flex flex-col justify-between gap-3"
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="w-10 h-10 rounded-xl bg-[#06B6D4]/15 border border-cyan-400/30 flex items-center justify-center text-[#22D3EE] shrink-0">
                    <Icon className="w-5 h-5" />
                  </div>
                  {canDelete && (
                    <button
                      type="button"
                      aria-label="Delete resource"
                      onClick={() => onDeleteResource(item.id)}
                      className="p-1.5 rounded-lg hover:bg-red-500/10 text-[var(--cx-text-secondary)] hover:text-red-400 cursor-pointer"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  )}
                </div>
                <div className="min-w-0">
                  <div className="text-sm font-semibold text-[var(--cx-text)] truncate">
                    {item.title}
                  </div>
                  <div className="text-[11px] text-[var(--cx-text-secondary)] mt-0.5">
                    {item.uploaderName} · {item.fileSize || item.kind.toUpperCase()} · {item.createdAtLabel}
                  </div>
                </div>
                <a
                  href={item.url}
                  target="_blank"
                  rel="noreferrer"
                  className="min-h-[34px] px-3 rounded-xl bg-[var(--cx-input-bg)] border border-[var(--cx-border)] hover:border-cyan-400/50 text-xs font-semibold text-[#22D3EE] inline-flex items-center justify-center gap-1.5"
                >
                  <span>Open Resource</span>
                  <ExternalLink className="w-3.5 h-3.5" />
                </a>
              </div>
            );
          })}
        </div>
      )}

      {previewImg && (
        <div
          onClick={(e) => {
            if (e.target === e.currentTarget) setPreviewImg(null);
          }}
          className="fixed inset-0 z-50 bg-black/90 backdrop-blur-md flex flex-col justify-between p-4 sm:p-6"
        >
          <div className="flex items-center justify-between text-white">
            <span className="text-sm font-semibold truncate">{previewImg.title}</span>
            <button
              type="button"
              onClick={() => setPreviewImg(null)}
              className="w-10 h-10 rounded-full bg-white/15 hover:bg-white/25 flex items-center justify-center cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
          <div className="flex-1 flex items-center justify-center min-h-0 py-4">
            <img
              src={previewImg.url}
              alt={previewImg.title}
              referrerPolicy="no-referrer"
              className="max-w-full max-h-full object-contain rounded-xl"
            />
          </div>
        </div>
      )}
    </div>
  );
}

interface CommunityMembersPanelProps {
  group: CorexGroup;
  currentUserId: string;
  isStaff: boolean;
  onViewProfile: (userId: string) => void;
  onOpenInvite: () => void;
  onApproveMember: (userId: string) => void;
  onDeclineOrRemoveMember: (userId: string, wasActive: boolean) => void;
  onUpdateRole: (userId: string, role: GroupRole) => void;
}

export function CommunityMembersPanel({
  group,
  currentUserId,
  isStaff,
  onViewProfile,
  onOpenInvite,
  onApproveMember,
  onDeclineOrRemoveMember,
  onUpdateRole,
}: CommunityMembersPanelProps) {
  const [search, setSearch] = useState('');

  const allMembers: CorexGroupMember[] = group.members || [];
  const pending = allMembers.filter((m) => m.status === 'pending');
  const active = allMembers.filter((m) => m.status !== 'pending');

  const q = search.trim().toLowerCase();
  const filteredActive = active.filter(
    (m) => !q || m.name.toLowerCase().includes(q) || m.handle.toLowerCase().includes(q)
  );
  const staffList = filteredActive.filter((m) => m.role === 'admin' || m.role === 'moderator');
  const regularList = filteredActive.filter((m) => m.role === 'member');

  function renderMemberRow(m: CorexGroupMember, idx: number) {
    const isCreator = group.creatorId === m.userId;
    const isSelf = m.userId === currentUserId;
    const isTopContributor = m.role === 'admin' || m.role === 'moderator' || idx === 0;
    return (
      <div
        key={m.userId}
        className="flex flex-wrap items-center justify-between gap-3 p-3 rounded-xl bg-[var(--cx-input-bg)] border border-[var(--cx-border)]"
      >
        <button
          type="button"
          onClick={() => onViewProfile(m.userId)}
          className="flex items-center gap-3 min-w-0 text-left cursor-pointer"
        >
          <CorexAvatar name={m.name} gradient={m.avatarGradient} src={m.avatarUrl} size="sm" />
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-1.5 text-sm font-semibold text-[var(--cx-text)]">
              <span className="truncate">{m.name}</span>
              {m.role !== 'member' && (
                <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-[#06B6D4]/15 border border-cyan-400/30 text-[10px] font-semibold text-[#22D3EE] shrink-0">
                  <Shield className="w-2.5 h-2.5" />
                  {m.role === 'admin' ? 'Admin' : 'Moderator'}
                </span>
              )}
              {isTopContributor && (
                <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-[#8B5CF6]/15 border border-violet-400/30 text-[10px] font-semibold text-[#C4B5FD] shrink-0">
                  <Award className="w-2.5 h-2.5" />
                  Top Contributor
                </span>
              )}
            </div>
            <div className="text-[11px] text-[var(--cx-text-secondary)] truncate">
              {m.handle} · {m.joinedAtLabel}
            </div>
          </div>
        </button>

        {isStaff && !isCreator && !isSelf && (
          <div className="flex items-center gap-1.5 shrink-0">
            <button
              type="button"
              onClick={() => onUpdateRole(m.userId, m.role === 'moderator' ? 'member' : 'moderator')}
              className="min-h-[32px] px-2.5 rounded-lg bg-[var(--cx-surface)] border border-[var(--cx-border)] hover:border-cyan-400/50 text-[11px] font-semibold text-[var(--cx-text)] cursor-pointer"
            >
              {m.role === 'moderator' ? 'Set Member' : 'Make Mod'}
            </button>
            <button
              type="button"
              onClick={() => onDeclineOrRemoveMember(m.userId, true)}
              className="min-h-[32px] px-2.5 rounded-lg bg-[var(--cx-surface)] border border-[var(--cx-border)] hover:bg-red-500/10 text-[11px] font-semibold text-red-400 cursor-pointer"
            >
              Remove
            </button>
          </div>
        )}
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex-1 min-w-[200px] flex items-center gap-2 rounded-xl bg-[var(--cx-surface)] border border-[var(--cx-border)] px-3.5 min-h-[42px]">
          <Search className="w-4 h-4 text-[var(--cx-text-secondary)]" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search community members..."
            className="w-full bg-transparent text-sm text-[var(--cx-text)] outline-none"
          />
        </div>
        <button
          type="button"
          onClick={onOpenInvite}
          className="min-h-[42px] px-4 rounded-xl bg-[#06B6D4]/15 border border-cyan-400/35 hover:bg-[#06B6D4]/25 text-xs font-semibold text-[#22D3EE] inline-flex items-center gap-1.5 cursor-pointer"
        >
          <UserPlus className="w-4 h-4" />
          <span>Invite Friends</span>
        </button>
      </div>

      {isStaff && pending.length > 0 && (
        <div className="rounded-2xl bg-[var(--cx-surface)] border border-amber-400/30 p-4 space-y-2.5">
          <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-amber-300">
            <ShieldCheck className="w-4 h-4" />
            <span>Pending Join Requests ({pending.length})</span>
          </div>
          {pending.map((m) => (
            <div
              key={m.userId}
              className="flex flex-wrap items-center justify-between gap-3 p-3 rounded-xl bg-[var(--cx-input-bg)] border border-[var(--cx-border)]"
            >
              <div className="flex items-center gap-2.5 min-w-0">
                <CorexAvatar name={m.name} gradient={m.avatarGradient} src={m.avatarUrl} size="sm" />
                <div className="min-w-0">
                  <div className="text-sm font-semibold text-[var(--cx-text)] truncate">{m.name}</div>
                  <div className="text-[11px] text-[var(--cx-text-secondary)] truncate">
                    {m.handle} · {m.joinedAtLabel}
                  </div>
                </div>
              </div>
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => onDeclineOrRemoveMember(m.userId, false)}
                  className="min-h-[34px] px-3 rounded-lg bg-[var(--cx-surface)] border border-[var(--cx-border)] text-xs font-semibold text-red-400 cursor-pointer"
                >
                  Decline
                </button>
                <button
                  type="button"
                  onClick={() => onApproveMember(m.userId)}
                  className="min-h-[34px] px-3.5 rounded-lg bg-[#06B6D4] hover:bg-[#22D3EE] text-[#090A0F] text-xs font-semibold cursor-pointer"
                >
                  Approve
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      <div className="rounded-2xl bg-[var(--cx-surface)] border border-[var(--cx-border)] p-4 space-y-4">
        <div className="space-y-2">
          <div className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-[var(--cx-text-secondary)]">
            <Shield className="w-3.5 h-3.5 text-[#22D3EE]" />
            <span>Admins & Moderators ({staffList.length})</span>
          </div>
          {staffList.length === 0 ? (
            <div className="text-xs text-[var(--cx-text-secondary)] py-2">No matching leaders found.</div>
          ) : (
            <div className="space-y-2">{staffList.map(renderMemberRow)}</div>
          )}
        </div>

        <div className="pt-2 border-t border-[var(--cx-border)] space-y-2">
          <div className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-[var(--cx-text-secondary)]">
            <Users className="w-3.5 h-3.5 text-[#22D3EE]" />
            <span>Members ({regularList.length} shown · {group.membersCount.toLocaleString()} total)</span>
          </div>
          {regularList.length === 0 ? (
            <div className="text-xs text-[var(--cx-text-secondary)] py-2">
              No additional member profiles match your filter.
            </div>
          ) : (
            <div className="space-y-2">{regularList.map(renderMemberRow)}</div>
          )}
        </div>
      </div>
    </div>
  );
}

interface CommunityAboutPanelProps {
  group: CorexGroup;
  posts: CorexPost[];
  isStaff: boolean;
  onEditInfo: () => void;
  onViewProfile: (userId: string) => void;
}

export function CommunityAboutPanel({
  group,
  posts,
  isStaff,
  onEditInfo,
  onViewProfile,
}: CommunityAboutPanelProps) {
  const contributorScores = new Map<
    string,
    { userId: string; name: string; gradient: string; avatarUrl?: string; role: string; points: number }
  >();

  (group.members || [])
    .filter((m) => m.status !== 'pending')
    .forEach((m) => {
      contributorScores.set(m.userId, {
        userId: m.userId,
        name: m.name,
        gradient: m.avatarGradient,
        avatarUrl: m.avatarUrl,
        role: m.role === 'admin' ? 'Admin' : m.role === 'moderator' ? 'Moderator' : 'Member',
        points: m.role === 'admin' ? 12 : m.role === 'moderator' ? 9 : 4,
      });
    });

  posts.forEach((p) => {
    const existing = contributorScores.get(p.authorId);
    const reactionTotal = Object.values(p.reactionCounts).reduce((a, b) => a + b, 0);
    const boost = 5 + Math.min(10, Math.round(reactionTotal / 10));
    if (existing) {
      existing.points += boost;
    } else {
      contributorScores.set(p.authorId, {
        userId: p.authorId,
        name: p.authorName,
        gradient: p.authorGradient,
        avatarUrl: p.authorAvatarUrl,
        role: 'Contributor',
        points: boost,
      });
    }
  });

  const topContributors = Array.from(contributorScores.values())
    .sort((a, b) => b.points - a.points)
    .slice(0, 4);

  return (
    <div className="grid grid-cols-1 md:grid-cols-[1.2fr_1fr] gap-4">
      <div className="space-y-4">
        <div className="rounded-2xl bg-[var(--cx-surface)] border border-[var(--cx-border)] p-5 space-y-4">
          <div className="flex items-center justify-between gap-2">
            <h2 className="font-display font-bold text-base text-[var(--cx-text)]">
              About This Community
            </h2>
            {isStaff && (
              <button
                type="button"
                onClick={onEditInfo}
                className="min-h-[34px] px-3 rounded-xl bg-[var(--cx-input-bg)] border border-[var(--cx-border)] hover:border-cyan-400/50 text-xs font-semibold text-[#22D3EE] inline-flex items-center gap-1.5 cursor-pointer"
              >
                <Settings2 className="w-3.5 h-3.5" />
                <span>Edit Info & Rules</span>
              </button>
            )}
          </div>

          <p className="text-sm text-[var(--cx-text-secondary)] leading-relaxed">
            {group.description}
          </p>

          <div className="pt-2 border-t border-[var(--cx-border)] space-y-3 text-xs sm:text-sm">
            <div className="flex items-start gap-2.5">
              {group.privacy === 'private' ? (
                <Lock className="w-4 h-4 text-[#A78BFA] mt-0.5 shrink-0" />
              ) : (
                <Globe className="w-4 h-4 text-[#22D3EE] mt-0.5 shrink-0" />
              )}
              <div>
                <div className="font-semibold text-[var(--cx-text)]">
                  {group.privacy === 'private' ? 'Private Community' : 'Public Community'}
                </div>
                <div className="text-xs text-[var(--cx-text-secondary)]">
                  {group.privacy === 'private'
                    ? 'Only approved members can view discussions, chat channels, events, and shared files.'
                    : 'Anyone on Corex can discover this community, view discussions, and join.'}
                </div>
              </div>
            </div>

            <div className="flex items-start gap-2.5">
              <Sparkles className="w-4 h-4 text-[#22D3EE] mt-0.5 shrink-0" />
              <div>
                <div className="font-semibold text-[var(--cx-text)]">
                  {group.requirePostApproval ? 'Post approval enabled' : 'Open member posting'}
                </div>
                <div className="text-xs text-[var(--cx-text-secondary)]">
                  {group.requirePostApproval
                    ? 'Posts from non-moderator members are reviewed before publishing.'
                    : 'Active members can publish discussions directly to the community feed.'}
                </div>
              </div>
            </div>

            <div className="flex items-center gap-2.5 text-xs text-[var(--cx-text-secondary)]">
              <Users className="w-4 h-4 text-[#22D3EE] shrink-0" />
              <span>
                {group.membersCount.toLocaleString()} members · {group.category} ·{' '}
                {group.createdAtLabel || 'Active on Corex'}
              </span>
            </div>
          </div>
        </div>

        {/* Top Contributors Highlight Card */}
        <div className="rounded-2xl bg-[var(--cx-surface)] border border-[var(--cx-border)] p-5 space-y-3">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <Award className="w-4 h-4 text-[#22D3EE]" />
              <h2 className="font-display font-bold text-base text-[var(--cx-text)]">
                Top Contributors
              </h2>
            </div>
            <span className="text-[11px] text-[var(--cx-text-secondary)]">Active members</span>
          </div>

          {topContributors.length === 0 ? (
            <p className="text-xs text-[var(--cx-text-secondary)]">
              Publish posts and feedback to earn Top Contributor recognition.
            </p>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              {topContributors.map((c, idx) => (
                <button
                  key={c.userId}
                  type="button"
                  onClick={() => onViewProfile(c.userId)}
                  className="p-3 rounded-xl bg-[var(--cx-input-bg)] border border-[var(--cx-border)] hover:border-cyan-400/40 flex items-center gap-2.5 text-left transition-colors cursor-pointer"
                >
                  <CorexAvatar name={c.name} gradient={c.gradient} src={c.avatarUrl} size="sm" />
                  <div className="min-w-0 flex-1">
                    <div className="text-xs font-semibold text-[var(--cx-text)] truncate">
                      {c.name}
                    </div>
                    <div className="text-[11px] text-[#22D3EE] truncate">
                      #{idx + 1} · {c.role}
                    </div>
                  </div>
                  <span className="font-mono-num text-[11px] text-[var(--cx-text-secondary)] shrink-0">
                    {c.points} pts
                  </span>
                </button>
              ))}
            </div>
          )}
        </div>
      </div>

      <div className="rounded-2xl bg-[var(--cx-surface)] border border-[var(--cx-border)] p-5 space-y-3 h-fit">
        <h2 className="font-display font-bold text-base text-[var(--cx-text)]">
          Community Rules ({group.rules?.length || 0})
        </h2>
        {!group.rules || group.rules.length === 0 ? (
          <p className="text-xs text-[var(--cx-text-secondary)]">
            Be respectful, stay on topic, and follow Corex community guidelines.
          </p>
        ) : (
          <ol className="space-y-2.5">
            {group.rules.map((rule, idx) => (
              <li
                key={`${idx}-${rule.slice(0, 12)}`}
                className="p-3 rounded-xl bg-[var(--cx-input-bg)] border border-[var(--cx-border)] text-xs sm:text-sm text-[var(--cx-text)] flex items-start gap-2.5"
              >
                <span className="font-mono-num font-bold text-[#22D3EE] shrink-0">
                  {idx + 1}.
                </span>
                <span className="leading-relaxed">{rule}</span>
              </li>
            ))}
          </ol>
        )}
      </div>
    </div>
  );
}
