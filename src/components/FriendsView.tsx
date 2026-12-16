import { useState } from 'react';
import { Check, MessageCircle, Search, UserCheck, UserMinus, UserPlus, Users, X } from 'lucide-react';
import {
  acceptFriendRequest,
  getPairId,
  removeFriendship,
  sendFriendRequest,
} from '../services/fbService';
import type { Friendship, UserProfile } from '../types';
import { Avatar } from './Avatar';

interface FriendsViewProps {
  currentUser: UserProfile;
  allUsers: UserProfile[];
  friendships: Friendship[];
  onViewProfile: (uid: string) => void;
  onOpenChat: (user: UserProfile) => void;
}

export function FriendsView({
  currentUser,
  allUsers,
  friendships,
  onViewProfile,
  onOpenChat,
}: FriendsViewProps) {
  const [subTab, setSubTab] = useState<'home' | 'requests' | 'suggestions' | 'all'>('home');
  const [search, setSearch] = useState('');

  const usersById: Record<string, UserProfile> = {};
  allUsers.forEach((u) => {
    usersById[u.uid] = u;
  });

  const friendshipByPair: Record<string, Friendship> = {};
  friendships.forEach((f) => {
    friendshipByPair[f.id] = f;
  });

  const incomingRequests = friendships.filter(
    (f) => f.status === 'pending' && f.receiverId === currentUser.uid
  );

  const acceptedFriends = friendships
    .filter((f) => f.status === 'accepted')
    .map((f) => {
      const otherUid = f.users.find((id) => id !== currentUser.uid) || '';
      return { friendship: f, user: usersById[otherUid] };
    })
    .filter((item) => Boolean(item.user));

  const suggestions = allUsers.filter((u) => {
    if (u.uid === currentUser.uid) return false;
    const fid = getPairId(currentUser.uid, u.uid);
    return !friendshipByPair[fid];
  });

  const outgoingPending = friendships.filter(
    (f) => f.status === 'pending' && f.requesterId === currentUser.uid
  );

  const q = search.trim().toLowerCase();

  return (
    <div className="max-w-6xl mx-auto grid grid-cols-1 md:grid-cols-12 gap-5 px-3 sm:px-4 py-5">
      {/* Left sub-navigation */}
      <aside className="md:col-span-4 lg:col-span-3 bg-white dark:bg-[#242526] rounded-xl border border-[#E4E6EB] dark:border-[#3E4042] p-3 h-fit">
        <h2 className="font-display font-bold text-2xl text-[#050505] dark:text-[#E4E6EB] px-2 mb-3">
          Friends
        </h2>
        <div className="space-y-1">
          {[
            { id: 'home' as const, label: 'Home', icon: Users },
            {
              id: 'requests' as const,
              label: `Friend Requests (${incomingRequests.length})`,
              icon: UserPlus,
            },
            {
              id: 'suggestions' as const,
              label: `Suggestions (${suggestions.length})`,
              icon: UserCheck,
            },
            {
              id: 'all' as const,
              label: `All Friends (${acceptedFriends.length})`,
              icon: Users,
            },
          ].map((item) => {
            const Icon = item.icon;
            const active = subTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setSubTab(item.id)}
                className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-semibold text-left cursor-pointer ${
                  active
                    ? 'bg-[#E7F3FF] dark:bg-[#263951] text-[#1877F2]'
                    : 'hover:bg-[#F2F3F5] dark:hover:bg-[#3A3B3C] text-[#050505] dark:text-[#E4E6EB]'
                }`}
              >
                <Icon className="w-5 h-5 shrink-0" />
                <span className="truncate">{item.label}</span>
              </button>
            );
          })}
        </div>
      </aside>

      {/* Main Content */}
      <div className="md:col-span-8 lg:col-span-9 space-y-6">
        <div className="bg-white dark:bg-[#242526] rounded-xl border border-[#E4E6EB] dark:border-[#3E4042] px-4 py-2.5 flex items-center gap-2.5">
          <Search className="w-4 h-4 text-[#65676B]" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search friends or people..."
            className="flex-1 bg-transparent text-sm outline-none text-[#050505] dark:text-[#E4E6EB]"
          />
        </div>

        {/* Friend Requests Section */}
        {(subTab === 'home' || subTab === 'requests') && (
          <section className="space-y-3">
            <h3 className="font-display font-bold text-lg text-[#050505] dark:text-[#E4E6EB]">
              Friend Requests
            </h3>
            {incomingRequests.length === 0 ? (
              <div className="bg-white dark:bg-[#242526] rounded-xl border border-[#E4E6EB] dark:border-[#3E4042] p-6 text-center text-sm text-[#65676B] dark:text-[#B0B3B8]">
                No pending friend requests right now.
              </div>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                {incomingRequests.map((req) => {
                  const sender = usersById[req.requesterId];
                  if (!sender) return null;
                  if (q && !sender.displayName.toLowerCase().includes(q)) return null;
                  return (
                    <div
                      key={req.id}
                      className="bg-white dark:bg-[#242526] rounded-xl border border-[#E4E6EB] dark:border-[#3E4042] overflow-hidden shadow-sm flex flex-col"
                    >
                      <button
                        type="button"
                        onClick={() => onViewProfile(sender.uid)}
                        className="h-40 bg-[#E4E6EB] dark:bg-[#3A3B3C] flex items-center justify-center overflow-hidden cursor-pointer"
                      >
                        {sender.photoURL ? (
                          <img
                            src={sender.photoURL}
                            alt={sender.displayName}
                            referrerPolicy="no-referrer"
                            className="w-full h-full object-cover"
                          />
                        ) : (
                          <Avatar src="" name={sender.displayName} size="xl" />
                        )}
                      </button>
                      <div className="p-3 space-y-2.5 flex-1 flex flex-col justify-between">
                        <div>
                          <button
                            type="button"
                            onClick={() => onViewProfile(sender.uid)}
                            className="font-semibold text-base text-[#050505] dark:text-[#E4E6EB] hover:underline cursor-pointer text-left"
                          >
                            {sender.displayName}
                          </button>
                          <div className="text-xs text-[#65676B] dark:text-[#B0B3B8]">
                            {sender.location || 'Facebook Member'}
                          </div>
                        </div>
                        <div className="space-y-1.5">
                          <button
                            type="button"
                            onClick={() => acceptFriendRequest(req, currentUser)}
                            className="w-full py-2 rounded-lg bg-[#1877F2] hover:bg-[#166FE5] text-white text-sm font-semibold flex items-center justify-center gap-1.5 cursor-pointer"
                          >
                            <Check className="w-4 h-4" /> Confirm
                          </button>
                          <button
                            type="button"
                            onClick={() => removeFriendship(req.id)}
                            className="w-full py-2 rounded-lg bg-[#E4E6EB] dark:bg-[#3A3B3C] hover:brightness-95 text-[#050505] dark:text-[#E4E6EB] text-sm font-semibold flex items-center justify-center gap-1.5 cursor-pointer"
                          >
                            <X className="w-4 h-4" /> Delete
                          </button>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </section>
        )}

        {/* Sent Requests */}
        {subTab === 'requests' && outgoingPending.length > 0 && (
          <section className="space-y-3">
            <h3 className="font-display font-bold text-lg text-[#050505] dark:text-[#E4E6EB]">
              Sent Requests
            </h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
              {outgoingPending.map((req) => {
                const target = usersById[req.receiverId];
                if (!target) return null;
                return (
                  <div
                    key={req.id}
                    className="bg-white dark:bg-[#242526] rounded-xl border border-[#E4E6EB] dark:border-[#3E4042] p-3 flex items-center justify-between gap-3"
                  >
                    <div className="flex items-center gap-2.5 min-w-0">
                      <Avatar src={target.photoURL} name={target.displayName} size="md" />
                      <div className="min-w-0">
                        <div className="text-sm font-semibold truncate">{target.displayName}</div>
                        <div className="text-xs text-[#65676B]">Request sent</div>
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => removeFriendship(req.id)}
                      className="px-3 py-1.5 rounded-lg bg-[#E4E6EB] dark:bg-[#3A3B3C] text-xs font-semibold cursor-pointer"
                    >
                      Cancel
                    </button>
                  </div>
                );
              })}
            </div>
          </section>
        )}

        {/* Suggestions Section */}
        {(subTab === 'home' || subTab === 'suggestions') && (
          <section className="space-y-3">
            <h3 className="font-display font-bold text-lg text-[#050505] dark:text-[#E4E6EB]">
              People You May Know
            </h3>
            {suggestions.length === 0 ? (
              <div className="bg-white dark:bg-[#242526] rounded-xl border border-[#E4E6EB] dark:border-[#3E4042] p-6 text-center text-sm text-[#65676B] dark:text-[#B0B3B8]">
                When more people sign in to Facebook, you will see friend suggestions here.
              </div>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                {suggestions
                  .filter((u) => !q || u.displayName.toLowerCase().includes(q))
                  .map((person) => (
                    <div
                      key={person.uid}
                      className="bg-white dark:bg-[#242526] rounded-xl border border-[#E4E6EB] dark:border-[#3E4042] overflow-hidden shadow-sm flex flex-col"
                    >
                      <button
                        type="button"
                        onClick={() => onViewProfile(person.uid)}
                        className="h-40 bg-[#E4E6EB] dark:bg-[#3A3B3C] flex items-center justify-center overflow-hidden cursor-pointer"
                      >
                        {person.photoURL ? (
                          <img
                            src={person.photoURL}
                            alt={person.displayName}
                            referrerPolicy="no-referrer"
                            className="w-full h-full object-cover"
                          />
                        ) : (
                          <Avatar src="" name={person.displayName} size="xl" />
                        )}
                      </button>
                      <div className="p-3 space-y-2.5 flex-1 flex flex-col justify-between">
                        <div>
                          <button
                            type="button"
                            onClick={() => onViewProfile(person.uid)}
                            className="font-semibold text-base text-[#050505] dark:text-[#E4E6EB] hover:underline cursor-pointer text-left"
                          >
                            {person.displayName}
                          </button>
                          <div className="text-xs text-[#65676B] dark:text-[#B0B3B8] truncate">
                            {person.work || person.location || 'Facebook Member'}
                          </div>
                        </div>
                        <div className="space-y-1.5">
                          <button
                            type="button"
                            onClick={() => sendFriendRequest(currentUser, person)}
                            className="w-full py-2 rounded-lg bg-[#E7F3FF] dark:bg-[#263951] text-[#1877F2] hover:brightness-95 text-sm font-semibold flex items-center justify-center gap-1.5 cursor-pointer"
                          >
                            <UserPlus className="w-4 h-4" /> Add Friend
                          </button>
                          <button
                            type="button"
                            onClick={() => onOpenChat(person)}
                            className="w-full py-2 rounded-lg bg-[#E4E6EB] dark:bg-[#3A3B3C] hover:brightness-95 text-[#050505] dark:text-[#E4E6EB] text-sm font-semibold flex items-center justify-center gap-1.5 cursor-pointer"
                          >
                            <MessageCircle className="w-4 h-4" /> Message
                          </button>
                        </div>
                      </div>
                    </div>
                  ))}
              </div>
            )}
          </section>
        )}

        {/* All Friends Section */}
        {(subTab === 'home' || subTab === 'all') && (
          <section className="space-y-3">
            <h3 className="font-display font-bold text-lg text-[#050505] dark:text-[#E4E6EB]">
              All Friends ({acceptedFriends.length})
            </h3>
            {acceptedFriends.length === 0 ? (
              <div className="bg-white dark:bg-[#242526] rounded-xl border border-[#E4E6EB] dark:border-[#3E4042] p-6 text-center text-sm text-[#65676B] dark:text-[#B0B3B8]">
                You haven't added any friends yet.
              </div>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {acceptedFriends
                  .filter(({ user }) => !q || user.displayName.toLowerCase().includes(q))
                  .map(({ friendship, user }) => (
                    <div
                      key={friendship.id}
                      className="bg-white dark:bg-[#242526] rounded-xl border border-[#E4E6EB] dark:border-[#3E4042] p-3 flex items-center justify-between gap-3"
                    >
                      <button
                        type="button"
                        onClick={() => onViewProfile(user.uid)}
                        className="flex items-center gap-3 min-w-0 text-left cursor-pointer"
                      >
                        <Avatar src={user.photoURL} name={user.displayName} size="lg" online={user.isOnline} />
                        <div className="min-w-0">
                          <div className="font-semibold text-sm text-[#050505] dark:text-[#E4E6EB] truncate">
                            {user.displayName}
                          </div>
                          <div className="text-xs text-[#65676B] dark:text-[#B0B3B8] truncate">
                            {user.location || 'Friends'}
                          </div>
                        </div>
                      </button>
                      <div className="flex items-center gap-1.5 shrink-0">
                        <button
                          type="button"
                          onClick={() => onOpenChat(user)}
                          title="Message"
                          className="p-2 rounded-lg bg-[#E7F3FF] dark:bg-[#263951] text-[#1877F2] cursor-pointer"
                        >
                          <MessageCircle className="w-4 h-4" />
                        </button>
                        <button
                          type="button"
                          onClick={() => removeFriendship(friendship.id)}
                          title="Unfriend"
                          className="p-2 rounded-lg bg-[#E4E6EB] dark:bg-[#3A3B3C] text-[#65676B] hover:text-red-600 cursor-pointer"
                        >
                          <UserMinus className="w-4 h-4" />
                        </button>
                      </div>
                    </div>
                  ))}
              </div>
            )}
          </section>
        )}
      </div>
    </div>
  );
}
