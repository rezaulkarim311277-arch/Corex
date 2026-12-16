import { useState } from 'react';
import {
  Bookmark,
  Calendar,
  ChevronDown,
  ChevronUp,
  Clock,
  Film,
  MessageCircle,
  Store,
  Users,
  UsersRound,
} from 'lucide-react';
import type { AppTab, UserProfile } from '../types';
import { Avatar } from './Avatar';

interface LeftSidebarProps {
  currentUser: UserProfile;
  activeTab: AppTab;
  onSelectTab: (tab: AppTab, profileUid?: string) => void;
  pendingRequestsCount: number;
}

export function LeftSidebar({
  currentUser,
  activeTab,
  onSelectTab,
  pendingRequestsCount,
}: LeftSidebarProps) {
  const [expanded, setExpanded] = useState(false);

  const primaryLinks: {
    id: AppTab;
    label: string;
    icon: typeof Users;
    color: string;
    badge?: number;
  }[] = [
    { id: 'messenger', label: 'Messenger', icon: MessageCircle, color: 'text-[#0084FF]' },
    { id: 'friends', label: 'Friends', icon: Users, color: 'text-[#1877F2]', badge: pendingRequestsCount },
    { id: 'memories', label: 'Memories', icon: Clock, color: 'text-[#1B74E4]' },
    { id: 'saved', label: 'Saved', icon: Bookmark, color: 'text-[#A855F7]' },
    { id: 'groups', label: 'Groups', icon: UsersRound, color: 'text-[#1877F2]' },
    { id: 'watch', label: 'Reels', icon: Film, color: 'text-[#FF4D6D]' },
    { id: 'marketplace', label: 'Marketplace', icon: Store, color: 'text-[#10B981]' },
    { id: 'events', label: 'Events', icon: Calendar, color: 'text-[#F43F5E]' },
  ];

  const visibleLinks = expanded ? primaryLinks : primaryLinks.slice(0, 6);

  return (
    <aside className="hidden lg:flex flex-col w-[280px] shrink-0 sticky top-16 h-[calc(100vh-4.5rem)] overflow-y-auto fb-scroll px-2 py-2">
      <button
        type="button"
        onClick={() => onSelectTab('profile', currentUser.uid)}
        className="flex items-center gap-3 px-2.5 py-2 rounded-lg hover:bg-[#E4E6EB]/70 dark:hover:bg-[#3A3B3C] text-left transition-colors cursor-pointer"
      >
        <Avatar src={currentUser.photoURL} name={currentUser.displayName} size="sm" />
        <span className="text-[15px] font-semibold text-[#050505] dark:text-[#E4E6EB] truncate">
          {currentUser.displayName}
        </span>
      </button>

      {visibleLinks.map((item) => {
        const Icon = item.icon;
        const active = activeTab === item.id;
        return (
          <button
            key={item.id}
            type="button"
            onClick={() => onSelectTab(item.id)}
            className={`flex items-center justify-between px-2.5 py-2 rounded-xl text-left transition-all duration-150 active:scale-[0.99] cursor-pointer ${
              active
                ? 'bg-[#E7F3FF] dark:bg-[#263951] text-[#1877F2] font-semibold'
                : 'hover:bg-[#E4E6EB]/75 dark:hover:bg-[#3A3B3C] text-[#050505] dark:text-[#E4E6EB]'
            }`}
          >
            <div className="flex items-center gap-3 min-w-0">
              <div className="w-9 h-9 rounded-full flex items-center justify-center shrink-0">
                <Icon className={`w-5 h-5 ${item.color}`} />
              </div>
              <span className="text-[15px] font-medium truncate">{item.label}</span>
            </div>
            {item.badge && item.badge > 0 ? (
              <span className="text-xs font-bold text-[#1877F2] tabular-nums">{item.badge}</span>
            ) : null}
          </button>
        );
      })}

      <button
        type="button"
        onClick={() => setExpanded(!expanded)}
        className="flex items-center gap-3 px-2.5 py-2 rounded-lg hover:bg-[#E4E6EB]/70 dark:hover:bg-[#3A3B3C] text-left cursor-pointer"
      >
        <div className="w-9 h-9 rounded-full bg-[#E4E6EB] dark:bg-[#3A3B3C] flex items-center justify-center shrink-0">
          {expanded ? <ChevronUp className="w-5 h-5" /> : <ChevronDown className="w-5 h-5" />}
        </div>
        <span className="text-[15px] font-medium text-[#050505] dark:text-[#E4E6EB]">
          {expanded ? 'See less' : 'See more'}
        </span>
      </button>

      <div className="mt-auto pt-4 px-2.5 text-xs text-[#65676B] dark:text-[#B0B3B8]">
        Privacy · Terms · Advertising · Cookies · More · Meta © 2026
      </div>
    </aside>
  );
}
