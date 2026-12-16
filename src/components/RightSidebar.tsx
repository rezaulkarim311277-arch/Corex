import { Gift, MessageCircle, Store, UserPlus } from 'lucide-react';
import { ASSETS } from '../constants/assets';
import type { MarketplaceListing, UserProfile } from '../types';
import { Avatar } from './Avatar';

interface RightSidebarProps {
  currentUser: UserProfile;
  contacts: UserProfile[];
  listings: MarketplaceListing[];
  onOpenChat: (user: UserProfile) => void;
  onOpenMarketplace: () => void;
  onOpenFriends: () => void;
}

export function RightSidebar({
  currentUser,
  contacts,
  listings,
  onOpenChat,
  onOpenMarketplace,
  onOpenFriends,
}: RightSidebarProps) {
  const featuredListing = listings[0];

  return (
    <aside className="hidden xl:flex flex-col w-[280px] shrink-0 sticky top-16 h-[calc(100vh-4.5rem)] overflow-y-auto fb-scroll px-2 py-2 space-y-4">
      {/* Marketplace Spotlight */}
      <div>
        <div className="px-2 text-[15px] font-semibold text-[#65676B] dark:text-[#B0B3B8] mb-2">
          Marketplace Picks
        </div>
        <button
          type="button"
          onClick={onOpenMarketplace}
          className="w-full flex items-center gap-3 p-2 rounded-xl hover:bg-[#E4E6EB]/75 dark:hover:bg-[#3A3B3C] text-left transition-all duration-150 group cursor-pointer"
        >
          <img
            src={featuredListing?.imageUrl || ASSETS.MARKET_CAMERA_KIT}
            alt={featuredListing?.title || 'Camera Kit'}
            referrerPolicy="no-referrer"
            className="w-24 h-20 rounded-lg object-cover shrink-0 bg-[#E4E6EB] dark:bg-[#3A3B3C] border border-[#E4E6EB] dark:border-[#3E4042] group-hover:scale-[1.02] transition-transform duration-200"
          />
          <div className="min-w-0">
            <div className="text-sm font-semibold text-[#050505] dark:text-[#E4E6EB] line-clamp-2">
              {featuredListing?.title || 'Browse Local Marketplace'}
            </div>
            <div className="text-xs text-[#65676B] dark:text-[#B0B3B8] mt-1 flex items-center gap-1 tabular-nums">
              <Store className="w-3.5 h-3.5 text-[#1877F2]" />
              {featuredListing ? `${featuredListing.currency}${featuredListing.price}` : 'Shop local deals'}
            </div>
          </div>
        </button>
      </div>

      <div className="border-t border-[#CED0D4] dark:border-[#3E4042] mx-2" />

      {/* Events / Birthdays */}
      <div className="px-2">
        <div className="text-[15px] font-semibold text-[#65676B] dark:text-[#B0B3B8] mb-2">
          Birthdays & Updates
        </div>
        <button
          type="button"
          onClick={onOpenFriends}
          className="w-full flex items-center gap-3 p-2 rounded-xl hover:bg-[#E4E6EB]/75 dark:hover:bg-[#3A3B3C] text-left transition-colors cursor-pointer"
        >
          <div className="w-8 h-8 rounded-full bg-[#1877F2]/10 text-[#1877F2] flex items-center justify-center shrink-0">
            <Gift className="w-4 h-4" />
          </div>
          <span className="text-sm text-[#050505] dark:text-[#E4E6EB] leading-snug">
            See friend suggestions and celebrate milestones with your network.
          </span>
        </button>
      </div>

      <div className="border-t border-[#CED0D4] dark:border-[#3E4042] mx-2" />

      {/* Contacts List */}
      <div className="px-1">
        <div className="flex items-center justify-between px-2 mb-2">
          <span className="text-[15px] font-semibold text-[#65676B] dark:text-[#B0B3B8]">
            Contacts
          </span>
          <button
            type="button"
            onClick={onOpenFriends}
            className="text-xs font-semibold text-[#1877F2] hover:underline cursor-pointer"
          >
            Find friends
          </button>
        </div>

        {contacts.length === 0 ? (
          <div className="px-2 py-4 text-xs text-[#65676B] dark:text-[#B0B3B8] space-y-2">
            <p>Other signed-in members will appear here for real-time Messenger chat.</p>
            <button
              type="button"
              onClick={() => onOpenChat(currentUser)}
              className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#1877F2] hover:underline cursor-pointer"
            >
              <MessageCircle className="w-3.5 h-3.5" />
              Open Notes to Self chat
            </button>
          </div>
        ) : (
          <div className="space-y-0.5">
            {contacts.map((person) => (
              <button
                key={person.uid}
                type="button"
                onClick={() => onOpenChat(person)}
                className="w-full flex items-center justify-between px-2 py-1.5 rounded-xl hover:bg-[#E4E6EB]/75 dark:hover:bg-[#3A3B3C] text-left transition-colors group cursor-pointer"
              >
                <div className="flex items-center gap-3 min-w-0">
                  <Avatar
                    src={person.photoURL}
                    name={person.displayName}
                    size="sm"
                    online={person.isOnline}
                  />
                  <span className="text-sm font-medium text-[#050505] dark:text-[#E4E6EB] truncate">
                    {person.displayName}
                  </span>
                </div>
                <MessageCircle className="w-4 h-4 text-[#65676B] dark:text-[#B0B3B8] opacity-0 group-hover:opacity-80 transition-opacity shrink-0" />
              </button>
            ))}
          </div>
        )}

        <button
          type="button"
          onClick={onOpenFriends}
          className="mt-2 w-full flex items-center gap-3 px-2 py-2 rounded-lg hover:bg-[#E4E6EB]/70 dark:hover:bg-[#3A3B3C] text-left cursor-pointer"
        >
          <div className="w-8 h-8 rounded-full bg-[#E4E6EB] dark:bg-[#3A3B3C] flex items-center justify-center shrink-0">
            <UserPlus className="w-4 h-4" />
          </div>
          <span className="text-sm font-medium text-[#050505] dark:text-[#E4E6EB]">
            Discover People
          </span>
        </button>
      </div>
    </aside>
  );
}
