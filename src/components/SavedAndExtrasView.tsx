import { useState } from 'react';
import { Bookmark, Calendar, Clock, MapPin } from 'lucide-react';
import { ASSETS } from '../constants/assets';
import type { Post, UserProfile } from '../types';
import { PostCard } from './PostCard';

interface SavedAndExtrasViewProps {
  mode: 'saved' | 'memories' | 'events';
  currentUser: UserProfile;
  posts: Post[];
  savedIds: Set<string>;
  onViewProfile: (uid: string) => void;
}

const COMMUNITY_EVENTS = [
  {
    id: 'evt-1',
    title: 'Weekend Sunrise Photography Walk',
    date: 'Sat, Dec 19 · 6:30 AM',
    location: 'Lakeside Waterfront Park',
    interested: 142,
    cover: ASSETS.FEED_MOUNTAIN_VALLEY,
  },
  {
    id: 'evt-2',
    title: 'Tech Builders & Creators Coffee Meetup',
    date: 'Sun, Dec 20 · 10:00 AM',
    location: 'Central Roastery Studio',
    interested: 89,
    cover: ASSETS.STORY_MORNING_CAFE,
  },
  {
    id: 'evt-3',
    title: 'Golden Hour Harbor Drone & Photo Jam',
    date: 'Fri, Dec 25 · 4:45 PM',
    location: 'Harbor Promenade',
    interested: 215,
    cover: ASSETS.COVER_CITY_SKYLINE,
  },
];

export function SavedAndExtrasView({
  mode,
  currentUser,
  posts,
  savedIds,
  onViewProfile,
}: SavedAndExtrasViewProps) {
  const [goingIds, setGoingIds] = useState<Record<string, boolean>>({});

  if (mode === 'saved') {
    const savedPosts = posts.filter((p) => savedIds.has(p.id));
    return (
      <div className="max-w-2xl mx-auto px-3 sm:px-4 py-5 space-y-4">
        <div className="bg-white dark:bg-[#242526] rounded-xl border border-[#E4E6EB] dark:border-[#3E4042] p-4 flex items-center gap-3">
          <div className="w-10 h-10 rounded-full bg-purple-100 dark:bg-purple-950/50 text-purple-600 flex items-center justify-center">
            <Bookmark className="w-5 h-5" />
          </div>
          <div>
            <h2 className="font-display font-bold text-xl">Saved Items</h2>
            <p className="text-xs text-[#65676B] dark:text-[#B0B3B8]">
              Posts you bookmarked for later
            </p>
          </div>
        </div>

        {savedPosts.length === 0 ? (
          <div className="bg-white dark:bg-[#242526] rounded-xl border border-[#E4E6EB] dark:border-[#3E4042] p-10 text-center text-sm text-[#65676B] dark:text-[#B0B3B8]">
            You haven't saved any posts yet. Click the ••• button on any post to save it here.
          </div>
        ) : (
          savedPosts.map((post) => (
            <PostCard
              key={post.id}
              post={post}
              currentUser={currentUser}
              isSaved={true}
              onViewProfile={onViewProfile}
            />
          ))
        )}
      </div>
    );
  }

  if (mode === 'memories') {
    const myPosts = posts.filter((p) => p.authorId === currentUser.uid);
    return (
      <div className="max-w-2xl mx-auto px-3 sm:px-4 py-5 space-y-4">
        <div className="bg-white dark:bg-[#242526] rounded-xl border border-[#E4E6EB] dark:border-[#3E4042] overflow-hidden">
          <div className="h-32 bg-gradient-to-r from-[#1877F2] to-[#0EA5E9] p-5 flex items-end text-white">
            <div>
              <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wide opacity-90">
                <Clock className="w-4 h-4" /> On This Day
              </div>
              <h2 className="font-display font-bold text-2xl mt-1">Memories</h2>
            </div>
          </div>
          <div className="p-4 text-sm text-[#65676B] dark:text-[#B0B3B8]">
            Look back at the moments you have shared with your friends.
          </div>
        </div>

        {myPosts.length === 0 ? (
          <div className="bg-white dark:bg-[#242526] rounded-xl border border-[#E4E6EB] dark:border-[#3E4042] p-10 text-center text-sm text-[#65676B] dark:text-[#B0B3B8]">
            Share posts on your timeline and they will appear here as memories.
          </div>
        ) : (
          myPosts.map((post) => (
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
    );
  }

  return (
    <div className="max-w-4xl mx-auto px-3 sm:px-4 py-5 space-y-4">
      <div className="bg-white dark:bg-[#242526] rounded-xl border border-[#E4E6EB] dark:border-[#3E4042] p-4 flex items-center gap-3">
        <div className="w-10 h-10 rounded-full bg-rose-100 dark:bg-rose-950/50 text-rose-600 flex items-center justify-center">
          <Calendar className="w-5 h-5" />
        </div>
        <div>
          <h2 className="font-display font-bold text-xl">Upcoming Events</h2>
          <p className="text-xs text-[#65676B] dark:text-[#B0B3B8]">
            Discover local meetups and community gatherings
          </p>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        {COMMUNITY_EVENTS.map((evt) => {
          const going = Boolean(goingIds[evt.id]);
          return (
            <div
              key={evt.id}
              className="bg-white dark:bg-[#242526] rounded-xl border border-[#E4E6EB] dark:border-[#3E4042] overflow-hidden shadow-sm flex flex-col justify-between"
            >
              <div>
                <img
                  src={evt.cover}
                  alt={evt.title}
                  referrerPolicy="no-referrer"
                  className="h-36 w-full object-cover"
                />
                <div className="p-4 space-y-1.5">
                  <div className="text-xs font-semibold text-[#E41E3F]">{evt.date}</div>
                  <h3 className="font-display font-bold text-base leading-snug">{evt.title}</h3>
                  <div className="text-xs text-[#65676B] dark:text-[#B0B3B8] flex items-center gap-1">
                    <MapPin className="w-3.5 h-3.5 shrink-0" />
                    <span className="truncate">{evt.location}</span>
                  </div>
                  <div className="text-xs text-[#65676B] dark:text-[#B0B3B8] tabular-nums">
                    {evt.interested + (going ? 1 : 0)} people interested
                  </div>
                </div>
              </div>
              <div className="px-4 pb-4">
                <button
                  type="button"
                  onClick={() => setGoingIds((prev) => ({ ...prev, [evt.id]: !prev[evt.id] }))}
                  className={`w-full py-2 rounded-lg text-sm font-semibold cursor-pointer ${
                    going
                      ? 'bg-[#E7F3FF] dark:bg-[#263951] text-[#1877F2]'
                      : 'bg-[#E4E6EB] dark:bg-[#3A3B3C] text-[#050505] dark:text-[#E4E6EB]'
                  }`}
                >
                  {going ? 'Interested ✓' : 'Interested'}
                </button>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
