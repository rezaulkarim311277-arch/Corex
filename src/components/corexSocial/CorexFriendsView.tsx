import { useState } from 'react';
import { BadgeCheck, MessageCircle, Search, UserCheck, UserPlus, X } from 'lucide-react';
import type { CorexNote, CorexUser } from '../../data/corexSocialData';
import { CorexAvatar } from './CorexAvatar';
import { CorexProfileNoteCard } from './messenger/CorexNoteInteractBar';

interface CorexFriendsViewProps {
  users: CorexUser[];
  currentUserId?: string;
  notes?: CorexNote[];
  onReactToNote?: (noteUserId: string, emoji: string) => void;
  onReplyToNote?: (
    noteUserId: string,
    replyText: string,
    alsoSendToMessenger?: boolean
  ) => void;
  onAcceptRequest: (userId: string) => void;
  onDeleteRequest: (userId: string) => void;
  onToggleAddFriend: (userId: string) => void;
  onOpenChat: (userId: string) => void;
  onViewProfile: (userId: string) => void;
}

export function CorexFriendsView({
  users,
  currentUserId,
  notes = [],
  onReactToNote,
  onReplyToNote,
  onAcceptRequest,
  onDeleteRequest,
  onToggleAddFriend,
  onOpenChat,
  onViewProfile,
}: CorexFriendsViewProps) {
  const [tab, setTab] = useState<'requests' | 'discover' | 'all'>('requests');
  const [search, setSearch] = useState('');

  const requests = users.filter((u) => u.relation === 'incoming_request');
  const suggestions = users.filter(
    (u) => u.relation === 'suggestion' || u.relation === 'outgoing_request'
  );
  const friends = users.filter((u) => u.relation === 'friend');

  const q = search.trim().toLowerCase();
  const filteredFriends = q
    ? friends.filter(
        (f) => f.name.toLowerCase().includes(q) || f.location.toLowerCase().includes(q)
      )
    : friends;

  return (
    <section className="max-w-[1040px] mx-auto px-3 sm:px-6 py-5 sm:py-7 space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="font-display font-bold text-2xl text-[var(--cx-text)]">Friends</h1>
          <p className="text-xs sm:text-sm text-[var(--cx-text-secondary)]">
            {friends.length} connected · {requests.length} pending requests
          </p>
        </div>

        <div className="flex items-center gap-1 p-1 rounded-xl bg-[var(--cx-surface)] border border-[var(--cx-border)]">
          {[
            { id: 'requests' as const, label: `Requests (${requests.length})` },
            { id: 'discover' as const, label: 'People You May Know' },
            { id: 'all' as const, label: `All Friends (${friends.length})` },
          ].map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => setTab(item.id)}
              className={`min-h-[38px] px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap ${
                tab === item.id
                  ? 'bg-[#06B6D4]/20 text-[#22D3EE] border border-cyan-400/30'
                  : 'text-[var(--cx-text-secondary)] hover:text-[var(--cx-text)]'
              }`}
            >
              {item.label}
            </button>
          ))}
        </div>
      </div>

      {tab === 'requests' && (
        <div className="space-y-3">
          {requests.length === 0 ? (
            <div className="rounded-2xl bg-[var(--cx-surface)] border border-[var(--cx-border)] p-10 text-center space-y-2">
              <UserCheck className="w-8 h-8 text-[#22D3EE] mx-auto" />
              <div className="font-display font-semibold text-base text-[var(--cx-text)]">
                No pending friend requests
              </div>
              <p className="text-xs text-[var(--cx-text-secondary)]">
                Switch to People You May Know to connect with more creators.
              </p>
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
              {requests.map((person) => (
                <div
                  key={person.id}
                  className="rounded-2xl bg-[var(--cx-surface)] border border-[var(--cx-border)] p-4 flex flex-col justify-between gap-4"
                >
                  <button
                    type="button"
                    onClick={() => onViewProfile(person.id)}
                    className="flex items-center gap-3 text-left cursor-pointer"
                  >
                    <CorexAvatar
                      name={person.name}
                      gradient={person.avatarGradient}
                      src={person.avatarUrl}
                      size="lg"
                      online={person.isOnline}
                    />
                    <div className="min-w-0">
                      <div className="flex items-center gap-1 font-display font-semibold text-sm text-[var(--cx-text)] truncate">
                        <span className="truncate">{person.name}</span>
                        {person.verified && <BadgeCheck className="w-3.5 h-3.5 text-[#22D3EE]" />}
                      </div>
                      <div className="text-xs text-[var(--cx-text-secondary)] truncate">
                        {person.location}
                      </div>
                      <p className="text-xs text-[var(--cx-text-secondary)] line-clamp-2 mt-1">
                        {person.bio}
                      </p>
                    </div>
                  </button>

                  <div className="grid grid-cols-2 gap-2">
                    <button
                      type="button"
                      onClick={() => onAcceptRequest(person.id)}
                      className="min-h-[40px] rounded-xl bg-gradient-to-r from-[#06B6D4] to-[#0891B2] hover:brightness-110 text-white text-xs font-semibold cursor-pointer"
                    >
                      Accept
                    </button>
                    <button
                      type="button"
                      onClick={() => onDeleteRequest(person.id)}
                      className="min-h-[40px] rounded-xl bg-[var(--cx-input-bg)] border border-[var(--cx-border)] hover:border-white/25 text-xs font-semibold text-[var(--cx-text-secondary)] hover:text-[var(--cx-text)] cursor-pointer"
                    >
                      Delete
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {tab === 'discover' && (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {suggestions.map((person) => {
            const requested = person.relation === 'outgoing_request';
            return (
              <div
                key={person.id}
                className="rounded-2xl bg-[var(--cx-surface)] border border-[var(--cx-border)] p-4 flex flex-col justify-between gap-4"
              >
                <button
                  type="button"
                  onClick={() => onViewProfile(person.id)}
                  className="flex items-center gap-3 text-left cursor-pointer"
                >
                  <CorexAvatar
                    name={person.name}
                    gradient={person.avatarGradient}
                    src={person.avatarUrl}
                    size="lg"
                    online={person.isOnline}
                  />
                  <div className="min-w-0">
                    <div className="flex items-center gap-1 font-display font-semibold text-sm text-[var(--cx-text)] truncate">
                      <span className="truncate">{person.name}</span>
                      {person.verified && <BadgeCheck className="w-3.5 h-3.5 text-[#22D3EE]" />}
                    </div>
                    <div className="text-xs text-[var(--cx-text-secondary)] truncate">
                      {person.location} · {person.friendsCount} friends
                    </div>
                    <p className="text-xs text-[var(--cx-text-secondary)] line-clamp-2 mt-1">
                      {person.bio}
                    </p>
                  </div>
                </button>

                <button
                  type="button"
                  onClick={() => onToggleAddFriend(person.id)}
                  className={`min-h-[40px] w-full rounded-xl text-xs font-semibold inline-flex items-center justify-center gap-1.5 cursor-pointer transition-colors ${
                    requested
                      ? 'bg-[var(--cx-input-bg)] border border-[var(--cx-border)] text-[var(--cx-text-secondary)]'
                      : 'bg-gradient-to-r from-[#06B6D4] to-[#0891B2] hover:brightness-110 text-white'
                  }`}
                >
                  {requested ? (
                    <>
                      <X className="w-3.5 h-3.5" />
                      <span>Cancel Request</span>
                    </>
                  ) : (
                    <>
                      <UserPlus className="w-3.5 h-3.5" />
                      <span>Add Friend</span>
                    </>
                  )}
                </button>
              </div>
            );
          })}
        </div>
      )}

      {tab === 'all' && (
        <div className="space-y-4">
          <div className="flex items-center gap-2.5 rounded-xl bg-[var(--cx-surface)] border border-[var(--cx-border)] px-3.5 min-h-[42px] max-w-sm">
            <Search className="w-4 h-4 text-[var(--cx-text-secondary)]" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Filter friends..."
              className="flex-1 bg-transparent text-sm text-[var(--cx-text)] placeholder-[var(--cx-text-secondary)] outline-none"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {filteredFriends.map((friend) => {
              const friendNote = notes.find((n) => n.userId === friend.id);
              return (
                <div
                  key={friend.id}
                  className="rounded-2xl bg-[var(--cx-surface)] border border-[var(--cx-border)] p-3.5 space-y-3"
                >
                  <div className="flex items-center justify-between gap-3">
                    <button
                      type="button"
                      onClick={() => onViewProfile(friend.id)}
                      className="flex items-center gap-3 min-w-0 text-left cursor-pointer"
                    >
                      <CorexAvatar
                        name={friend.name}
                        gradient={friend.avatarGradient}
                        src={friend.avatarUrl}
                        size="md"
                        online={friend.isOnline}
                        storyRing={Boolean(friendNote)}
                      />
                      <div className="min-w-0">
                        <div className="flex items-center gap-1 text-sm font-semibold text-[var(--cx-text)] truncate">
                          <span className="truncate">{friend.name}</span>
                          {friend.verified && <BadgeCheck className="w-3.5 h-3.5 text-[#22D3EE]" />}
                        </div>
                        <div className="text-xs text-[var(--cx-text-secondary)] truncate">
                          {friend.location}
                        </div>
                      </div>
                    </button>

                    <button
                      type="button"
                      onClick={() => onOpenChat(friend.id)}
                      className="min-h-[38px] px-3 rounded-xl bg-[var(--cx-input-bg)] border border-[var(--cx-border)] hover:border-cyan-400/50 text-xs font-semibold text-[#22D3EE] inline-flex items-center gap-1.5 shrink-0 cursor-pointer"
                    >
                      <MessageCircle className="w-3.5 h-3.5" />
                      <span>Message</span>
                    </button>
                  </div>

                  {friendNote && currentUserId && onReactToNote && onReplyToNote && (
                    <CorexProfileNoteCard
                      note={friendNote}
                      userName={friend.name}
                      currentUserId={currentUserId}
                      onReactToNote={onReactToNote}
                      onReplyToNote={onReplyToNote}
                    />
                  )}
                </div>
              );
            })}
          </div>
        </div>
      )}
    </section>
  );
}
