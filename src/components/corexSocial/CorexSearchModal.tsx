import { useEffect, useRef, useState } from 'react';
import { FileText, Search, UsersRound, X } from 'lucide-react';
import type { CorexGroup, CorexPost, CorexUser, SocialTab } from '../../data/corexSocialData';
import { CorexAvatar } from './CorexAvatar';

interface CorexSearchModalProps {
  open: boolean;
  onClose: () => void;
  users: CorexUser[];
  posts: CorexPost[];
  groups: CorexGroup[];
  onNavigateTab: (tab: SocialTab, profileUserId?: string, groupId?: string) => void;
}

export function CorexSearchModal({
  open,
  onClose,
  users,
  posts,
  groups,
  onNavigateTab,
}: CorexSearchModalProps) {
  const [query, setQuery] = useState('');
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (!open) return;
    setTimeout(() => inputRef.current?.focus(), 40);
    function onKey(e: KeyboardEvent) {
      if (e.key === 'Escape') onClose();
    }
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, onClose]);

  if (!open) return null;

  const q = query.trim().toLowerCase();
  const matchedUsers = q
    ? users.filter(
        (u) => u.name.toLowerCase().includes(q) || u.handle.toLowerCase().includes(q)
      )
    : users.slice(0, 4);

  const matchedGroups = q
    ? groups.filter(
        (g) => g.name.toLowerCase().includes(q) || g.category.toLowerCase().includes(q)
      )
    : groups.slice(0, 3);

  const matchedPosts = q
    ? posts.filter(
        (p) =>
          p.content.toLowerCase().includes(q) || p.authorName.toLowerCase().includes(q)
      )
    : posts.slice(0, 3);

  return (
    <div
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
      className="fixed inset-0 z-50 bg-black/70 backdrop-blur-sm flex items-start justify-center p-4 pt-16 sm:pt-24"
    >
      <div className="w-full max-w-xl rounded-2xl bg-[var(--cx-surface)] border border-[var(--cx-border)] shadow-2xl overflow-hidden">
        <div className="flex items-center gap-3 px-4 py-3 border-b border-[var(--cx-border)]">
          <Search className="w-4 h-4 text-[#22D3EE] shrink-0" />
          <input
            ref={inputRef}
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search people, posts, or groups..."
            className="flex-1 bg-transparent text-sm text-[var(--cx-text)] placeholder-[var(--cx-text-secondary)] outline-none"
          />
          {query && (
            <button
              type="button"
              onClick={() => setQuery('')}
              className="text-xs text-[var(--cx-text-secondary)] hover:text-[var(--cx-text)] cursor-pointer"
            >
              Clear
            </button>
          )}
          <button
            type="button"
            aria-label="Close search"
            onClick={onClose}
            className="min-h-[36px] min-w-[36px] rounded-lg hover:bg-[var(--cx-surface-hover)] text-[var(--cx-text-secondary)] flex items-center justify-center cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-3 max-h-[65vh] overflow-y-auto cx-scroll space-y-4">
          {matchedUsers.length === 0 && matchedGroups.length === 0 && matchedPosts.length === 0 ? (
            <div className="py-10 text-center text-sm text-[var(--cx-text-secondary)]">
              No results found for "{query}".
            </div>
          ) : (
            <>
              {matchedUsers.length > 0 && (
                <div>
                  <div className="px-2 pb-1.5 text-xs font-medium text-[var(--cx-text-secondary)]">
                    People
                  </div>
                  <div className="space-y-1">
                    {matchedUsers.slice(0, 4).map((u) => (
                      <button
                        key={u.id}
                        type="button"
                        onClick={() => {
                          onNavigateTab('profile', u.id);
                          onClose();
                        }}
                        className="w-full flex items-center gap-3 p-2 rounded-xl hover:bg-[var(--cx-surface-hover)] text-left transition-colors cursor-pointer"
                      >
                        <CorexAvatar
                          name={u.name}
                          gradient={u.avatarGradient}
                          src={u.avatarUrl}
                          size="sm"
                          online={u.isOnline}
                        />
                        <div className="min-w-0">
                          <div className="text-sm font-semibold text-[var(--cx-text)] truncate">
                            {u.name}
                          </div>
                          <div className="text-xs text-[var(--cx-text-secondary)] truncate">
                            {u.handle} · {u.location}
                          </div>
                        </div>
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {matchedGroups.length > 0 && (
                <div>
                  <div className="px-2 pb-1.5 text-xs font-medium text-[var(--cx-text-secondary)]">
                    Groups
                  </div>
                  <div className="space-y-1">
                    {matchedGroups.slice(0, 3).map((g) => (
                      <button
                        key={g.id}
                        type="button"
                        onClick={() => {
                          onNavigateTab('groups', undefined, g.id);
                          onClose();
                        }}
                        className="w-full flex items-center gap-3 p-2 rounded-xl hover:bg-[var(--cx-surface-hover)] text-left transition-colors cursor-pointer"
                      >
                        <div className="w-9 h-9 rounded-xl bg-[#06B6D4]/15 text-[#22D3EE] flex items-center justify-center shrink-0">
                          <UsersRound className="w-4 h-4" />
                        </div>
                        <div className="min-w-0">
                          <div className="text-sm font-semibold text-[var(--cx-text)] truncate">
                            {g.name}
                          </div>
                          <div className="text-xs text-[var(--cx-text-secondary)] tabular-nums truncate">
                            {g.category} · {g.membersCount.toLocaleString()} members
                          </div>
                        </div>
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {matchedPosts.length > 0 && (
                <div>
                  <div className="px-2 pb-1.5 text-xs font-medium text-[var(--cx-text-secondary)]">
                    Posts
                  </div>
                  <div className="space-y-1">
                    {matchedPosts.slice(0, 3).map((p) => (
                      <button
                        key={p.id}
                        type="button"
                        onClick={() => {
                          onNavigateTab('home');
                          onClose();
                        }}
                        className="w-full flex items-start gap-3 p-2 rounded-xl hover:bg-[var(--cx-surface-hover)] text-left transition-colors cursor-pointer"
                      >
                        <div className="w-9 h-9 rounded-xl bg-[var(--cx-input-bg)] border border-[var(--cx-border)] text-[var(--cx-text-secondary)] flex items-center justify-center shrink-0">
                          <FileText className="w-4 h-4" />
                        </div>
                        <div className="min-w-0">
                          <div className="text-xs font-semibold text-[var(--cx-text)]">
                            {p.authorName} · {p.createdAtLabel}
                          </div>
                          <div className="text-xs text-[var(--cx-text-secondary)] line-clamp-2">
                            {p.content}
                          </div>
                        </div>
                      </button>
                    ))}
                  </div>
                </div>
              )}
            </>
          )}
        </div>
      </div>
    </div>
  );
}
