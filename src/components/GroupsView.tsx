import { useEffect, useState } from 'react';
import { ArrowLeft, Globe, Lock, Plus, UsersRound, X } from 'lucide-react';
import { doc, getDoc } from 'firebase/firestore';
import { GALLERY_PRESETS } from '../constants/assets';
import { db } from '../firebase';
import { createGroup, joinGroup, leaveGroup } from '../services/fbService';
import { MAX_LENGTHS, type Group, type Post, type UserProfile } from '../types';
import { CreatePostBox } from './CreatePostBox';
import { PostCard } from './PostCard';

interface GroupsViewProps {
  currentUser: UserProfile;
  groups: Group[];
  posts: Post[];
  savedIds: Set<string>;
  selectedGroupId: string | null;
  onSelectGroup: (groupId: string | null) => void;
  onViewProfile: (uid: string) => void;
}

export function GroupsView({
  currentUser,
  groups,
  posts,
  savedIds,
  selectedGroupId,
  onSelectGroup,
  onViewProfile,
}: GroupsViewProps) {
  const [memberStatus, setMemberStatus] = useState<Record<string, boolean>>({});
  const [showCreate, setShowCreate] = useState(false);
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [category, setCategory] = useState('Community');
  const [privacy, setPrivacy] = useState<'public' | 'private'>('public');
  const [coverUrl, setCoverUrl] = useState<string>(GALLERY_PRESETS[3].url);
  const [submitting, setSubmitting] = useState(false);

  // Check current user's membership across discovered groups
  useEffect(() => {
    let active = true;
    async function loadMemberships() {
      const entries = await Promise.all(
        groups.map(async (g) => {
          try {
            const snap = await getDoc(doc(db, 'groups', g.id, 'members', currentUser.uid));
            return [g.id, snap.exists()] as const;
          } catch {
            return [g.id, false] as const;
          }
        })
      );
      if (active) {
        setMemberStatus(Object.fromEntries(entries));
      }
    }
    if (groups.length > 0) loadMemberships();
    return () => {
      active = false;
    };
  }, [groups, currentUser.uid]);

  const activeGroup = selectedGroupId ? groups.find((g) => g.id === selectedGroupId) : null;

  async function handleCreateGroup(e: React.FormEvent) {
    e.preventDefault();
    if (!name.trim()) return;
    setSubmitting(true);
    try {
      const id = await createGroup(currentUser, {
        name,
        description,
        category,
        coverUrl,
        privacy,
      });
      setName('');
      setDescription('');
      setShowCreate(false);
      if (id) onSelectGroup(id);
    } finally {
      setSubmitting(false);
    }
  }

  async function handleToggleJoin(group: Group) {
    const joined = Boolean(memberStatus[group.id]);
    if (joined) {
      await leaveGroup(group, currentUser.uid);
      setMemberStatus((prev) => ({ ...prev, [group.id]: false }));
    } else {
      await joinGroup(group, currentUser);
      setMemberStatus((prev) => ({ ...prev, [group.id]: true }));
    }
  }

  if (activeGroup) {
    const groupPosts = posts.filter((p) => p.groupId === activeGroup.id);
    const isJoined = Boolean(memberStatus[activeGroup.id]);

    return (
      <div className="max-w-4xl mx-auto pb-10">
        <div className="bg-white dark:bg-[#242526] border-b border-[#E4E6EB] dark:border-[#3E4042]">
          <div className="h-52 sm:h-72 w-full relative overflow-hidden bg-[#E4E6EB]">
            <img
              src={activeGroup.coverUrl}
              alt={activeGroup.name}
              referrerPolicy="no-referrer"
              className="w-full h-full object-cover"
            />
            <button
              type="button"
              onClick={() => onSelectGroup(null)}
              className="absolute top-4 left-4 px-3.5 py-2 rounded-lg bg-black/60 hover:bg-black/75 text-white text-xs font-semibold flex items-center gap-1.5 cursor-pointer"
            >
              <ArrowLeft className="w-4 h-4" /> All Groups
            </button>
          </div>
          <div className="p-4 sm:p-6 flex flex-wrap items-center justify-between gap-4">
            <div>
              <h2 className="font-display font-bold text-2xl text-[#050505] dark:text-[#E4E6EB]">
                {activeGroup.name}
              </h2>
              <div className="text-sm text-[#65676B] dark:text-[#B0B3B8] flex items-center gap-2 mt-1">
                {activeGroup.privacy === 'public' ? (
                  <Globe className="w-4 h-4" />
                ) : (
                  <Lock className="w-4 h-4" />
                )}
                <span className="capitalize">{activeGroup.privacy} group</span>
                <span>·</span>
                <span className="tabular-nums">{activeGroup.membersCount} members</span>
              </div>
            </div>

            <button
              type="button"
              onClick={() => handleToggleJoin(activeGroup)}
              className={`px-5 py-2.5 rounded-lg font-semibold text-sm cursor-pointer ${
                isJoined
                  ? 'bg-[#E4E6EB] dark:bg-[#3A3B3C] text-[#050505] dark:text-[#E4E6EB]'
                  : 'bg-[#1877F2] hover:bg-[#166FE5] text-white'
              }`}
            >
              {isJoined ? 'Joined ✓' : 'Join group'}
            </button>
          </div>
        </div>

        <div className="max-w-2xl mx-auto px-3 sm:px-4 mt-5 space-y-4">
          <div className="bg-white dark:bg-[#242526] rounded-xl border border-[#E4E6EB] dark:border-[#3E4042] p-4">
            <h4 className="font-semibold text-sm mb-1">About</h4>
            <p className="text-sm text-[#65676B] dark:text-[#B0B3B8]">{activeGroup.description}</p>
          </div>

          <CreatePostBox
            currentUser={currentUser}
            groupContext={{ id: activeGroup.id, name: activeGroup.name }}
            onViewProfile={onViewProfile}
          />

          {groupPosts.length === 0 ? (
            <div className="bg-white dark:bg-[#242526] rounded-xl border border-[#E4E6EB] dark:border-[#3E4042] p-8 text-center text-sm text-[#65676B] dark:text-[#B0B3B8]">
              No posts in this group yet. Start the conversation above!
            </div>
          ) : (
            groupPosts.map((post) => (
              <PostCard
                key={post.id}
                post={post}
                currentUser={currentUser}
                isSaved={savedIds.has(post.id)}
                onViewProfile={onViewProfile}
              />
            ))
          )}
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-6xl mx-auto px-3 sm:px-4 py-5 space-y-5">
      <div className="bg-white dark:bg-[#242526] rounded-xl border border-[#E4E6EB] dark:border-[#3E4042] p-4 flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-full bg-[#1877F2]/10 text-[#1877F2] flex items-center justify-center">
            <UsersRound className="w-5 h-5" />
          </div>
          <div>
            <h2 className="font-display font-bold text-xl text-[#050505] dark:text-[#E4E6EB]">
              Groups
            </h2>
            <p className="text-xs text-[#65676B] dark:text-[#B0B3B8]">
              Discover communities, join discussions, and create your own group
            </p>
          </div>
        </div>
        <button
          type="button"
          onClick={() => setShowCreate(true)}
          className="px-4 py-2 rounded-lg bg-[#1877F2] hover:bg-[#166FE5] text-white text-sm font-semibold flex items-center gap-1.5 cursor-pointer"
        >
          <Plus className="w-4 h-4" /> Create new group
        </button>
      </div>

      {groups.length === 0 ? (
        <div className="bg-white dark:bg-[#242526] rounded-xl border border-[#E4E6EB] dark:border-[#3E4042] p-10 text-center space-y-3">
          <UsersRound className="w-10 h-10 text-[#1877F2] mx-auto" />
          <div className="font-semibold text-base">No groups yet</div>
          <p className="text-sm text-[#65676B] dark:text-[#B0B3B8]">
            Create a community group for photography, gaming, coding, or local meetups.
          </p>
          <button
            type="button"
            onClick={() => setShowCreate(true)}
            className="px-5 py-2 rounded-lg bg-[#1877F2] text-white text-sm font-semibold cursor-pointer"
          >
            Create group
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {groups.map((g) => {
            const joined = Boolean(memberStatus[g.id]);
            return (
              <div
                key={g.id}
                className="bg-white dark:bg-[#242526] rounded-xl border border-[#E4E6EB] dark:border-[#3E4042] overflow-hidden shadow-sm flex flex-col justify-between"
              >
                <button
                  type="button"
                  onClick={() => onSelectGroup(g.id)}
                  className="text-left cursor-pointer"
                >
                  <div className="h-36 bg-[#E4E6EB] dark:bg-[#3A3B3C] overflow-hidden">
                    <img
                      src={g.coverUrl}
                      alt={g.name}
                      referrerPolicy="no-referrer"
                      className="w-full h-full object-cover hover:scale-105 transition-transform duration-200"
                    />
                  </div>
                  <div className="p-4 space-y-1">
                    <h3 className="font-display font-bold text-base text-[#050505] dark:text-[#E4E6EB] line-clamp-1">
                      {g.name}
                    </h3>
                    <div className="text-xs text-[#65676B] dark:text-[#B0B3B8] tabular-nums">
                      {g.category} · {g.membersCount} {g.membersCount === 1 ? 'member' : 'members'}
                    </div>
                    <p className="text-xs text-[#65676B] dark:text-[#B0B3B8] line-clamp-2 pt-1">
                      {g.description}
                    </p>
                  </div>
                </button>
                <div className="px-4 pb-4 flex gap-2">
                  <button
                    type="button"
                    onClick={() => handleToggleJoin(g)}
                    className={`flex-1 py-2 rounded-lg text-sm font-semibold cursor-pointer ${
                      joined
                        ? 'bg-[#E4E6EB] dark:bg-[#3A3B3C] text-[#050505] dark:text-[#E4E6EB]'
                        : 'bg-[#E7F3FF] dark:bg-[#263951] text-[#1877F2]'
                    }`}
                  >
                    {joined ? 'Joined' : 'Join group'}
                  </button>
                  <button
                    type="button"
                    onClick={() => onSelectGroup(g.id)}
                    className="px-4 py-2 rounded-lg bg-[#F0F2F5] dark:bg-[#3A3B3C] text-sm font-semibold cursor-pointer"
                  >
                    Visit
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Create Group Modal */}
      {showCreate && (
        <div className="fixed inset-0 z-50 bg-black/60 flex items-center justify-center p-4">
          <div className="bg-white dark:bg-[#242526] rounded-xl max-w-md w-full border border-[#E4E6EB] dark:border-[#3E4042] shadow-2xl overflow-hidden">
            <div className="flex items-center justify-between px-4 py-3 border-b border-[#E4E6EB] dark:border-[#3E4042]">
              <h3 className="font-display font-bold text-lg">Create Group</h3>
              <button
                type="button"
                onClick={() => setShowCreate(false)}
                className="w-8 h-8 rounded-full bg-[#E4E6EB] dark:bg-[#3A3B3C] flex items-center justify-center cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <form onSubmit={handleCreateGroup} className="p-4 space-y-3">
              <div className="grid grid-cols-6 gap-1.5">
                {GALLERY_PRESETS.map((p) => (
                  <button
                    key={p.url}
                    type="button"
                    onClick={() => setCoverUrl(p.url)}
                    className={`h-11 rounded-lg overflow-hidden border-2 cursor-pointer ${
                      coverUrl === p.url ? 'border-[#1877F2]' : 'border-transparent'
                    }`}
                  >
                    <img
                      src={p.url}
                      alt={p.label}
                      referrerPolicy="no-referrer"
                      className="w-full h-full object-cover"
                    />
                  </button>
                ))}
              </div>
              <input
                type="text"
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                maxLength={MAX_LENGTHS.GROUP_NAME}
                placeholder="Group name"
                className="w-full rounded-lg border border-[#CED0D4] dark:border-[#3E4042] px-3 py-2 text-sm bg-transparent outline-none"
              />
              <div className="grid grid-cols-2 gap-2">
                <input
                  type="text"
                  required
                  value={category}
                  onChange={(e) => setCategory(e.target.value)}
                  maxLength={40}
                  placeholder="Category"
                  className="rounded-lg border border-[#CED0D4] dark:border-[#3E4042] px-3 py-2 text-sm bg-transparent outline-none"
                />
                <select
                  value={privacy}
                  onChange={(e) => setPrivacy(e.target.value as 'public' | 'private')}
                  className="rounded-lg border border-[#CED0D4] dark:border-[#3E4042] px-3 py-2 text-sm bg-white dark:bg-[#242526] outline-none"
                >
                  <option value="public">Public</option>
                  <option value="private">Private</option>
                </select>
              </div>
              <textarea
                rows={3}
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                maxLength={MAX_LENGTHS.GROUP_DESC}
                placeholder="What is this group about?"
                className="w-full rounded-lg border border-[#CED0D4] dark:border-[#3E4042] px-3 py-2 text-sm bg-transparent outline-none"
              />
              <button
                type="submit"
                disabled={submitting}
                className="w-full py-2.5 rounded-lg bg-[#1877F2] hover:bg-[#166FE5] text-white font-semibold text-sm cursor-pointer disabled:opacity-50"
              >
                {submitting ? 'Creating...' : 'Create'}
              </button>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
