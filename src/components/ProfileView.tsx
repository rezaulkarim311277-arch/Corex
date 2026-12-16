import { useState } from 'react';
import {
  Briefcase,
  Check,
  GraduationCap,
  Heart,
  MapPin,
  MessageCircle,
  Pencil,
  UserCheck,
  UserPlus,
  X,
} from 'lucide-react';
import { ASSETS, GALLERY_PRESETS } from '../constants/assets';
import {
  acceptFriendRequest,
  getPairId,
  removeFriendship,
  sendFriendRequest,
  updateUserProfileDetails,
} from '../services/fbService';
import {
  MAX_LENGTHS,
  RELATIONSHIP_OPTIONS,
  type Friendship,
  type Post,
  type RelationshipStatus,
  type UserProfile,
} from '../types';
import { Avatar } from './Avatar';
import { CreatePostBox } from './CreatePostBox';
import { PostCard } from './PostCard';

interface ProfileViewProps {
  profileUser: UserProfile;
  currentUser: UserProfile;
  allUsers: UserProfile[];
  posts: Post[];
  friendships: Friendship[];
  savedIds: Set<string>;
  onViewProfile: (uid: string) => void;
  onOpenChat: (user: UserProfile) => void;
}

export function ProfileView({
  profileUser,
  currentUser,
  allUsers,
  posts,
  friendships,
  savedIds,
  onViewProfile,
  onOpenChat,
}: ProfileViewProps) {
  const [subTab, setSubTab] = useState<'posts' | 'about' | 'friends' | 'photos'>('posts');
  const [editing, setEditing] = useState(false);

  // Edit state
  const [displayName, setDisplayName] = useState(profileUser.displayName);
  const [bio, setBio] = useState(profileUser.bio);
  const [work, setWork] = useState(profileUser.work || '');
  const [education, setEducation] = useState(profileUser.education || '');
  const [location, setLocation] = useState(profileUser.location || '');
  const [relationshipStatus, setRelationshipStatus] = useState<RelationshipStatus>(
    profileUser.relationshipStatus || 'Prefer not to say'
  );
  const [coverURL, setCoverURL] = useState(profileUser.coverURL || ASSETS.COVER_CITY_SKYLINE);
  const [saving, setSaving] = useState(false);

  const isMe = profileUser.uid === currentUser.uid;
  const userPosts = posts.filter((p) => p.authorId === profileUser.uid);
  const photoPosts = userPosts.filter((p) => p.mediaType === 'image' && p.mediaUrl);

  const pairId = getPairId(currentUser.uid, profileUser.uid);
  const relation = friendships.find((f) => f.id === pairId);

  const acceptedFriends = friendships
    .filter((f) => f.status === 'accepted' && f.users.includes(profileUser.uid))
    .map((f) => {
      const otherId = f.users.find((id) => id !== profileUser.uid);
      return allUsers.find((u) => u.uid === otherId);
    })
    .filter((u): u is UserProfile => Boolean(u));

  function openEditModal() {
    setDisplayName(profileUser.displayName);
    setBio(profileUser.bio);
    setWork(profileUser.work || '');
    setEducation(profileUser.education || '');
    setLocation(profileUser.location || '');
    setRelationshipStatus(profileUser.relationshipStatus || 'Prefer not to say');
    setCoverURL(profileUser.coverURL || ASSETS.COVER_CITY_SKYLINE);
    setEditing(true);
  }

  async function handleSaveProfile(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    try {
      await updateUserProfileDetails(currentUser.uid, {
        displayName,
        bio,
        work,
        education,
        location,
        relationshipStatus,
        coverURL,
      });
      setEditing(false);
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="pb-10">
      {/* Top Profile Header Card */}
      <div className="bg-white dark:bg-[#242526] border-b border-[#E4E6EB] dark:border-[#3E4042] shadow-xs">
        <div className="max-w-5xl mx-auto">
          {/* Cover Photo */}
          <div className="h-52 sm:h-80 w-full bg-[#E4E6EB] dark:bg-[#3A3B3C] sm:rounded-b-xl overflow-hidden relative">
            <img
              src={profileUser.coverURL || ASSETS.COVER_CITY_SKYLINE}
              alt={`${profileUser.displayName}'s cover`}
              referrerPolicy="no-referrer"
              className="w-full h-full object-cover"
            />
          </div>

          {/* Profile Info Row */}
          <div className="px-4 sm:px-8 pb-4">
            <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 -mt-12 sm:-mt-8 relative z-10">
              <div className="flex flex-col sm:flex-row sm:items-end gap-4">
                <div className="rounded-full border-4 border-white dark:border-[#242526] w-fit bg-white dark:bg-[#242526]">
                  <Avatar
                    src={profileUser.photoURL}
                    name={profileUser.displayName}
                    size="2xl"
                  />
                </div>
                <div className="pb-2">
                  <h1 className="font-display font-bold text-2xl sm:text-3xl text-[#050505] dark:text-[#E4E6EB]">
                    {profileUser.displayName}
                  </h1>
                  <p className="text-sm font-semibold text-[#65676B] dark:text-[#B0B3B8] tabular-nums">
                    {isMe
                      ? `${acceptedFriends.length} ${acceptedFriends.length === 1 ? 'friend' : 'friends'}`
                      : profileUser.location || 'Facebook Member'}
                  </p>
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-2 pb-2">
                {isMe ? (
                  <button
                    type="button"
                    onClick={openEditModal}
                    className="px-4 py-2 rounded-lg bg-[#E4E6EB] dark:bg-[#3A3B3C] hover:brightness-95 text-[#050505] dark:text-[#E4E6EB] text-sm font-semibold flex items-center gap-2 cursor-pointer"
                  >
                    <Pencil className="w-4 h-4" /> Edit profile
                  </button>
                ) : (
                  <>
                    {!relation && (
                      <button
                        type="button"
                        onClick={() => sendFriendRequest(currentUser, profileUser)}
                        className="px-4 py-2 rounded-lg bg-[#1877F2] hover:bg-[#166FE5] text-white text-sm font-semibold flex items-center gap-1.5 cursor-pointer"
                      >
                        <UserPlus className="w-4 h-4" /> Add friend
                      </button>
                    )}
                    {relation?.status === 'pending' && relation.receiverId === currentUser.uid && (
                      <button
                        type="button"
                        onClick={() => acceptFriendRequest(relation, currentUser)}
                        className="px-4 py-2 rounded-lg bg-[#1877F2] text-white text-sm font-semibold flex items-center gap-1.5 cursor-pointer"
                      >
                        <Check className="w-4 h-4" /> Confirm Request
                      </button>
                    )}
                    {relation?.status === 'pending' && relation.requesterId === currentUser.uid && (
                      <button
                        type="button"
                        onClick={() => removeFriendship(relation.id)}
                        className="px-4 py-2 rounded-lg bg-[#E4E6EB] dark:bg-[#3A3B3C] text-sm font-semibold cursor-pointer"
                      >
                        Cancel Request
                      </button>
                    )}
                    {relation?.status === 'accepted' && (
                      <button
                        type="button"
                        onClick={() => removeFriendship(relation.id)}
                        className="px-4 py-2 rounded-lg bg-[#E4E6EB] dark:bg-[#3A3B3C] text-sm font-semibold flex items-center gap-1.5 cursor-pointer"
                      >
                        <UserCheck className="w-4 h-4" /> Friends
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => onOpenChat(profileUser)}
                      className="px-4 py-2 rounded-lg bg-[#E4E6EB] dark:bg-[#3A3B3C] hover:brightness-95 text-sm font-semibold flex items-center gap-1.5 cursor-pointer"
                    >
                      <MessageCircle className="w-4 h-4" /> Message
                    </button>
                  </>
                )}
              </div>
            </div>

            <div className="mt-4 pt-1 border-t border-[#E4E6EB] dark:border-[#3E4042] flex gap-1 overflow-x-auto">
              {(['posts', 'about', 'friends', 'photos'] as const).map((t) => (
                <button
                  key={t}
                  type="button"
                  onClick={() => setSubTab(t)}
                  className={`px-4 py-3 text-sm font-semibold capitalize relative cursor-pointer whitespace-nowrap ${
                    subTab === t
                      ? 'text-[#1877F2]'
                      : 'text-[#65676B] dark:text-[#B0B3B8] hover:bg-[#F2F3F5] dark:hover:bg-[#3A3B3C] rounded-lg'
                  }`}
                >
                  {t}
                  {subTab === t && (
                    <span className="absolute bottom-0 inset-x-1 h-[3px] bg-[#1877F2] rounded-t-full" />
                  )}
                </button>
              ))}
            </div>
          </div>
        </div>
      </div>

      {/* Body */}
      <div className="max-w-5xl mx-auto px-3 sm:px-8 mt-5">
        {subTab === 'posts' && (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
            {/* Left Intro & Photos */}
            <div className="lg:col-span-5 space-y-4">
              <div className="bg-white dark:bg-[#242526] rounded-xl border border-[#E4E6EB] dark:border-[#3E4042] p-4 space-y-3">
                <h3 className="font-display font-bold text-lg text-[#050505] dark:text-[#E4E6EB]">
                  Intro
                </h3>
                {profileUser.bio && (
                  <p className="text-sm text-center text-[#050505] dark:text-[#E4E6EB]">
                    {profileUser.bio}
                  </p>
                )}
                <div className="space-y-2.5 text-sm text-[#050505] dark:text-[#E4E6EB] pt-1">
                  {profileUser.work && (
                    <div className="flex items-center gap-2.5">
                      <Briefcase className="w-4 h-4 text-[#65676B] shrink-0" />
                      <span>Works as <span className="font-semibold">{profileUser.work}</span></span>
                    </div>
                  )}
                  {profileUser.education && (
                    <div className="flex items-center gap-2.5">
                      <GraduationCap className="w-4 h-4 text-[#65676B] shrink-0" />
                      <span>Studied at <span className="font-semibold">{profileUser.education}</span></span>
                    </div>
                  )}
                  {profileUser.location && (
                    <div className="flex items-center gap-2.5">
                      <MapPin className="w-4 h-4 text-[#65676B] shrink-0" />
                      <span>Lives in <span className="font-semibold">{profileUser.location}</span></span>
                    </div>
                  )}
                  {profileUser.relationshipStatus && (
                    <div className="flex items-center gap-2.5">
                      <Heart className="w-4 h-4 text-[#65676B] shrink-0" />
                      <span>{profileUser.relationshipStatus}</span>
                    </div>
                  )}
                </div>
                {isMe && (
                  <button
                    type="button"
                    onClick={openEditModal}
                    className="w-full py-2 rounded-lg bg-[#E4E6EB] dark:bg-[#3A3B3C] text-sm font-semibold cursor-pointer"
                  >
                    Edit details
                  </button>
                )}
              </div>

              {photoPosts.length > 0 && (
                <div className="bg-white dark:bg-[#242526] rounded-xl border border-[#E4E6EB] dark:border-[#3E4042] p-4 space-y-3">
                  <div className="flex items-center justify-between">
                    <h3 className="font-display font-bold text-lg">Photos</h3>
                    <button
                      type="button"
                      onClick={() => setSubTab('photos')}
                      className="text-xs font-semibold text-[#1877F2] hover:underline cursor-pointer"
                    >
                      See all photos
                    </button>
                  </div>
                  <div className="grid grid-cols-3 gap-1.5 rounded-lg overflow-hidden">
                    {photoPosts.slice(0, 6).map((p) => (
                      <img
                        key={p.id}
                        src={p.mediaUrl}
                        alt="User photo"
                        referrerPolicy="no-referrer"
                        className="aspect-square w-full object-cover"
                      />
                    ))}
                  </div>
                </div>
              )}
            </div>

            {/* Right Timeline */}
            <div className="lg:col-span-7 space-y-4">
              {isMe && <CreatePostBox currentUser={currentUser} onViewProfile={onViewProfile} />}
              {userPosts.length === 0 ? (
                <div className="bg-white dark:bg-[#242526] rounded-xl border border-[#E4E6EB] dark:border-[#3E4042] p-8 text-center text-sm text-[#65676B] dark:text-[#B0B3B8]">
                  No posts yet.
                </div>
              ) : (
                userPosts.map((post) => (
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
        )}

        {subTab === 'about' && (
          <div className="bg-white dark:bg-[#242526] rounded-xl border border-[#E4E6EB] dark:border-[#3E4042] p-6 space-y-4">
            <h3 className="font-display font-bold text-xl">About {profileUser.displayName}</h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-sm">
              <div className="p-3 rounded-lg bg-[#F0F2F5] dark:bg-[#3A3B3C]">
                <div className="text-xs text-[#65676B] dark:text-[#B0B3B8]">Bio</div>
                <div className="font-medium mt-0.5">{profileUser.bio || 'Not added yet'}</div>
              </div>
              <div className="p-3 rounded-lg bg-[#F0F2F5] dark:bg-[#3A3B3C]">
                <div className="text-xs text-[#65676B] dark:text-[#B0B3B8]">Work</div>
                <div className="font-medium mt-0.5">{profileUser.work || 'Not added yet'}</div>
              </div>
              <div className="p-3 rounded-lg bg-[#F0F2F5] dark:bg-[#3A3B3C]">
                <div className="text-xs text-[#65676B] dark:text-[#B0B3B8]">Education</div>
                <div className="font-medium mt-0.5">{profileUser.education || 'Not added yet'}</div>
              </div>
              <div className="p-3 rounded-lg bg-[#F0F2F5] dark:bg-[#3A3B3C]">
                <div className="text-xs text-[#65676B] dark:text-[#B0B3B8]">Current City</div>
                <div className="font-medium mt-0.5">{profileUser.location || 'Not added yet'}</div>
              </div>
            </div>
          </div>
        )}

        {subTab === 'friends' && (
          <div className="bg-white dark:bg-[#242526] rounded-xl border border-[#E4E6EB] dark:border-[#3E4042] p-5 space-y-4">
            <h3 className="font-display font-bold text-xl">Friends</h3>
            {acceptedFriends.length === 0 ? (
              <p className="text-sm text-[#65676B] dark:text-[#B0B3B8]">No friends to display yet.</p>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {acceptedFriends.map((friend) => (
                  <button
                    key={friend.uid}
                    type="button"
                    onClick={() => onViewProfile(friend.uid)}
                    className="flex items-center gap-3 p-3 rounded-xl border border-[#E4E6EB] dark:border-[#3E4042] hover:bg-[#F2F3F5] dark:hover:bg-[#3A3B3C] text-left cursor-pointer"
                  >
                    <Avatar src={friend.photoURL} name={friend.displayName} size="lg" />
                    <div>
                      <div className="font-semibold text-sm">{friend.displayName}</div>
                      <div className="text-xs text-[#65676B] dark:text-[#B0B3B8]">
                        {friend.location || 'Facebook Member'}
                      </div>
                    </div>
                  </button>
                ))}
              </div>
            )}
          </div>
        )}

        {subTab === 'photos' && (
          <div className="bg-white dark:bg-[#242526] rounded-xl border border-[#E4E6EB] dark:border-[#3E4042] p-5 space-y-4">
            <h3 className="font-display font-bold text-xl">Photos</h3>
            {photoPosts.length === 0 ? (
              <p className="text-sm text-[#65676B] dark:text-[#B0B3B8]">No photos posted yet.</p>
            ) : (
              <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-2">
                {photoPosts.map((p) => (
                  <img
                    key={p.id}
                    src={p.mediaUrl}
                    alt={p.content || 'User photo'}
                    referrerPolicy="no-referrer"
                    className="aspect-square w-full object-cover rounded-lg"
                  />
                ))}
              </div>
            )}
          </div>
        )}
      </div>

      {/* Edit Profile Modal */}
      {editing && (
        <div className="fixed inset-0 z-50 bg-black/60 flex items-center justify-center p-4">
          <div className="bg-white dark:bg-[#242526] rounded-xl max-w-lg w-full border border-[#E4E6EB] dark:border-[#3E4042] shadow-2xl overflow-hidden">
            <div className="flex items-center justify-between px-4 py-3 border-b border-[#E4E6EB] dark:border-[#3E4042]">
              <h3 className="font-display font-bold text-lg">Edit profile</h3>
              <button
                type="button"
                onClick={() => setEditing(false)}
                className="w-8 h-8 rounded-full bg-[#E4E6EB] dark:bg-[#3A3B3C] flex items-center justify-center cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <form onSubmit={handleSaveProfile} className="p-4 space-y-3 max-h-[82vh] overflow-y-auto fb-scroll">
              <div>
                <label className="block text-xs font-semibold text-[#65676B] mb-1">Cover Photo</label>
                <div className="grid grid-cols-6 gap-1.5">
                  {GALLERY_PRESETS.map((p) => (
                    <button
                      key={p.url}
                      type="button"
                      onClick={() => setCoverURL(p.url)}
                      className={`h-11 rounded-lg overflow-hidden border-2 cursor-pointer ${
                        coverURL === p.url ? 'border-[#1877F2]' : 'border-transparent'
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
              </div>
              <div>
                <label className="block text-xs font-semibold text-[#65676B] mb-1">Display Name</label>
                <input
                  type="text"
                  required
                  value={displayName}
                  onChange={(e) => setDisplayName(e.target.value)}
                  maxLength={MAX_LENGTHS.DISPLAY_NAME}
                  className="w-full rounded-lg border border-[#CED0D4] dark:border-[#3E4042] px-3 py-2 text-sm bg-transparent outline-none"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-[#65676B] mb-1">Bio</label>
                <textarea
                  rows={2}
                  value={bio}
                  onChange={(e) => setBio(e.target.value)}
                  maxLength={MAX_LENGTHS.BIO}
                  className="w-full rounded-lg border border-[#CED0D4] dark:border-[#3E4042] px-3 py-2 text-sm bg-transparent outline-none"
                />
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                <div>
                  <label className="block text-xs font-semibold text-[#65676B] mb-1">Work</label>
                  <input
                    type="text"
                    value={work}
                    onChange={(e) => setWork(e.target.value)}
                    maxLength={MAX_LENGTHS.WORK}
                    className="w-full rounded-lg border border-[#CED0D4] dark:border-[#3E4042] px-3 py-2 text-sm bg-transparent outline-none"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-[#65676B] mb-1">Education</label>
                  <input
                    type="text"
                    value={education}
                    onChange={(e) => setEducation(e.target.value)}
                    maxLength={MAX_LENGTHS.EDUCATION}
                    className="w-full rounded-lg border border-[#CED0D4] dark:border-[#3E4042] px-3 py-2 text-sm bg-transparent outline-none"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-[#65676B] mb-1">Location</label>
                  <input
                    type="text"
                    value={location}
                    onChange={(e) => setLocation(e.target.value)}
                    maxLength={MAX_LENGTHS.LOCATION}
                    className="w-full rounded-lg border border-[#CED0D4] dark:border-[#3E4042] px-3 py-2 text-sm bg-transparent outline-none"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-[#65676B] mb-1">Relationship</label>
                  <select
                    value={relationshipStatus}
                    onChange={(e) => setRelationshipStatus(e.target.value as RelationshipStatus)}
                    className="w-full rounded-lg border border-[#CED0D4] dark:border-[#3E4042] px-3 py-2 text-sm bg-white dark:bg-[#242526] outline-none"
                  >
                    {RELATIONSHIP_OPTIONS.map((opt) => (
                      <option key={opt} value={opt}>
                        {opt}
                      </option>
                    ))}
                  </select>
                </div>
              </div>
              <button
                type="submit"
                disabled={saving}
                className="w-full py-2.5 rounded-lg bg-[#1877F2] hover:bg-[#166FE5] text-white font-semibold text-sm cursor-pointer disabled:opacity-50"
              >
                {saving ? 'Saving...' : 'Save Changes'}
              </button>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
