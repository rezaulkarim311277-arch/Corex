import { useEffect, useRef, useState } from 'react';
import { motion } from 'motion/react';
import {
  Bell,
  Bookmark,
  Calendar,
  Clock,
  Film,
  Grid,
  Home,
  LogOut,
  MessageCircle,
  Moon,
  Play,
  Search,
  Sparkles,
  Store,
  Sun,
  User,
  Users,
  UsersRound,
  X,
} from 'lucide-react';
import { logOutUser } from '../firebase';
import { formatRelativeTime, markAllNotificationsRead, markNotificationRead } from '../services/fbService';
import type {
  AppTab,
  Conversation,
  Group,
  MarketplaceListing,
  NotificationItem,
  Post,
  UserProfile,
} from '../types';
import { AnimatedAppTitle } from './AnimatedAppTitle';
import { Avatar } from './Avatar';

interface NavbarProps {
  currentUser: UserProfile;
  activeTab: AppTab;
  onSelectTab: (tab: AppTab, profileUid?: string) => void;
  pendingRequestsCount: number;
  notifications: NotificationItem[];
  conversations: Conversation[];
  usersMap: Record<string, UserProfile>;
  posts: Post[];
  groups: Group[];
  listings: MarketplaceListing[];
  theme: 'light' | 'dark';
  onToggleTheme: () => void;
  onOpenChatWithUser: (user: UserProfile) => void;
  onOpenConversationInMessenger: (conversationId: string) => void;
  onPopulateStarter: () => Promise<void>;
  hasSeededStarter: boolean;
  onReplaySplash?: () => void;
  titleActive?: boolean;
  titleRevealKey?: number;
}

export function Navbar({
  currentUser,
  activeTab,
  onSelectTab,
  pendingRequestsCount,
  notifications,
  conversations,
  usersMap,
  posts,
  groups,
  listings,
  theme,
  onToggleTheme,
  onOpenChatWithUser,
  onOpenConversationInMessenger,
  onPopulateStarter,
  hasSeededStarter,
  onReplaySplash,
  titleActive = true,
  titleRevealKey = 0,
}: NavbarProps) {
  const [searchQuery, setSearchQuery] = useState('');
  const [searchFocused, setSearchFocused] = useState(false);
  const [openMenu, setOpenMenu] = useState<'none' | 'apps' | 'messenger' | 'notifications' | 'account'>('none');
  const navRef = useRef<HTMLDivElement>(null);
  const searchInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    function handleOutside(e: MouseEvent) {
      if (navRef.current && !navRef.current.contains(e.target as Node)) {
        setOpenMenu('none');
        setSearchFocused(false);
      }
    }
    function handleSlashKey(e: KeyboardEvent) {
      if (
        e.key === '/' &&
        document.activeElement?.tagName !== 'INPUT' &&
        document.activeElement?.tagName !== 'TEXTAREA' &&
        document.activeElement?.tagName !== 'SELECT'
      ) {
        e.preventDefault();
        searchInputRef.current?.focus();
        setSearchFocused(true);
      } else if (e.key === 'Escape') {
        setOpenMenu('none');
        setSearchFocused(false);
        searchInputRef.current?.blur();
      }
    }
    document.addEventListener('mousedown', handleOutside);
    window.addEventListener('keydown', handleSlashKey);
    return () => {
      document.removeEventListener('mousedown', handleOutside);
      window.removeEventListener('keydown', handleSlashKey);
    };
  }, []);

  const unreadNotifs = notifications.filter((n) => !n.read).length;
  const unreadChats = conversations.filter((c) => Boolean(c.unreadBy?.[currentUser.uid])).length;

  const q = searchQuery.trim().toLowerCase();
  const matchedUsers = q
    ? Object.values(usersMap)
        .filter((u) => u.displayName.toLowerCase().includes(q))
        .slice(0, 4)
    : [];
  const matchedGroups = q
    ? groups.filter((g) => g.name.toLowerCase().includes(q)).slice(0, 3)
    : [];
  const matchedListings = q
    ? listings.filter((l) => l.title.toLowerCase().includes(q)).slice(0, 3)
    : [];
  const matchedPosts = q
    ? posts.filter((p) => p.content.toLowerCase().includes(q)).slice(0, 3)
    : [];

  const navItems: { id: AppTab; label: string; icon: typeof Home; badge?: number }[] = [
    { id: 'home', label: 'Home', icon: Home },
    { id: 'friends', label: 'Friends', icon: Users, badge: pendingRequestsCount },
    { id: 'watch', label: 'Reels', icon: Film },
    { id: 'marketplace', label: 'Marketplace', icon: Store },
    { id: 'groups', label: 'Groups', icon: UsersRound },
  ];

  return (
    <header
      ref={navRef}
      className="sticky top-0 z-40 h-14 bg-white/90 dark:bg-[#242526]/90 backdrop-blur-md border-b border-[#E4E6EB]/90 dark:border-[#3E4042]/90 shadow-[0_1px_3px_rgba(0,0,0,0.06)] px-3 md:px-4 flex items-center justify-between gap-2"
    >
      {/* Zone 1: Logo + Title + Search */}
      <div className="flex items-center gap-2.5 min-w-0 relative">
        <button
          type="button"
          onClick={() => {
            onSelectTab('home');
            window.scrollTo({ top: 0, behavior: 'smooth' });
          }}
          aria-label="Facebook Home"
          className="flex items-center gap-2 shrink-0 cursor-pointer group whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1877F2] rounded-full pr-1"
        >
          <span className="w-10 h-10 rounded-full bg-[#1877F2] text-white flex items-center justify-center shrink-0 group-hover:brightness-105 transition shadow-xs">
            <span className="font-display font-extrabold text-[28px] leading-none translate-y-[2px]">
              f
            </span>
          </span>
          <AnimatedAppTitle
            text="Facebook"
            active={titleActive}
            revealKey={titleRevealKey}
            size="header"
          />
        </button>

        <div className="relative">
          <div className="flex items-center bg-[#F0F2F5] dark:bg-[#3A3B3C] rounded-full px-3 h-10 w-10 sm:w-44 lg:w-56 xl:w-64 focus-within:w-52 lg:focus-within:w-64 focus-within:ring-2 focus-within:ring-[#1877F2]/30 transition-all">
            <Search className="w-4 h-4 text-[#65676B] dark:text-[#B0B3B8] shrink-0" />
            <input
              ref={searchInputRef}
              type="text"
              value={searchQuery}
              onFocus={() => setSearchFocused(true)}
              onChange={(e) => {
                setSearchQuery(e.target.value);
                setSearchFocused(true);
              }}
              placeholder="Search Facebook"
              className="bg-transparent border-none outline-none text-sm text-[#050505] dark:text-[#E4E6EB] placeholder-[#65676B] dark:placeholder-[#B0B3B8] ml-2 w-full hidden sm:block focus:block"
            />
            {searchQuery && (
              <button
                type="button"
                aria-label="Clear search"
                onClick={() => {
                  setSearchQuery('');
                  searchInputRef.current?.focus();
                }}
                className="ml-1 w-5 h-5 rounded-full hover:bg-[#E4E6EB] dark:hover:bg-[#4E4F50] flex items-center justify-center text-[#65676B] dark:text-[#B0B3B8] shrink-0 cursor-pointer"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            )}
          </div>

          {searchFocused && q.length > 0 && (
            <div className="absolute left-0 top-12 w-80 bg-white dark:bg-[#242526] rounded-xl shadow-xl border border-[#E4E6EB] dark:border-[#3E4042] p-2 z-50 max-h-96 overflow-y-auto fb-scroll">
              {matchedUsers.length === 0 &&
              matchedGroups.length === 0 &&
              matchedListings.length === 0 &&
              matchedPosts.length === 0 ? (
                <div className="p-4 text-center text-sm text-[#65676B] dark:text-[#B0B3B8]">
                  No results for "{searchQuery}"
                </div>
              ) : (
                <>
                  {matchedUsers.map((u) => (
                    <button
                      key={u.uid}
                      type="button"
                      onClick={() => {
                        onSelectTab('profile', u.uid);
                        setSearchFocused(false);
                        setSearchQuery('');
                      }}
                      className="w-full flex items-center gap-3 p-2 rounded-lg hover:bg-[#F2F3F5] dark:hover:bg-[#3A3B3C] text-left cursor-pointer"
                    >
                      <Avatar src={u.photoURL} name={u.displayName} size="sm" />
                      <div className="min-w-0">
                        <div className="text-sm font-semibold text-[#050505] dark:text-[#E4E6EB] truncate">
                          {u.displayName}
                        </div>
                        <div className="text-xs text-[#65676B] dark:text-[#B0B3B8]">Person</div>
                      </div>
                    </button>
                  ))}
                  {matchedGroups.map((g) => (
                    <button
                      key={g.id}
                      type="button"
                      onClick={() => {
                        onSelectTab('groups');
                        setSearchFocused(false);
                        setSearchQuery('');
                      }}
                      className="w-full flex items-center gap-3 p-2 rounded-lg hover:bg-[#F2F3F5] dark:hover:bg-[#3A3B3C] text-left cursor-pointer"
                    >
                      <div className="w-8 h-8 rounded-lg bg-[#1877F2]/10 text-[#1877F2] flex items-center justify-center shrink-0">
                        <UsersRound className="w-4 h-4" />
                      </div>
                      <div className="min-w-0">
                        <div className="text-sm font-semibold text-[#050505] dark:text-[#E4E6EB] truncate">
                          {g.name}
                        </div>
                        <div className="text-xs text-[#65676B] dark:text-[#B0B3B8]">Group</div>
                      </div>
                    </button>
                  ))}
                  {matchedListings.map((l) => (
                    <button
                      key={l.id}
                      type="button"
                      onClick={() => {
                        onSelectTab('marketplace');
                        setSearchFocused(false);
                        setSearchQuery('');
                      }}
                      className="w-full flex items-center gap-3 p-2 rounded-lg hover:bg-[#F2F3F5] dark:hover:bg-[#3A3B3C] text-left cursor-pointer"
                    >
                      <div className="w-8 h-8 rounded-lg bg-emerald-500/10 text-emerald-600 flex items-center justify-center shrink-0">
                        <Store className="w-4 h-4" />
                      </div>
                      <div className="min-w-0">
                        <div className="text-sm font-semibold text-[#050505] dark:text-[#E4E6EB] truncate">
                          {l.title}
                        </div>
                        <div className="text-xs text-[#65676B] dark:text-[#B0B3B8] tabular-nums">
                          Marketplace · {l.currency}
                          {l.price}
                        </div>
                      </div>
                    </button>
                  ))}
                  {matchedPosts.map((p) => (
                    <button
                      key={p.id}
                      type="button"
                      onClick={() => {
                        onSelectTab('home');
                        setSearchFocused(false);
                        setSearchQuery('');
                      }}
                      className="w-full flex items-center gap-3 p-2 rounded-lg hover:bg-[#F2F3F5] dark:hover:bg-[#3A3B3C] text-left cursor-pointer"
                    >
                      <div className="w-8 h-8 rounded-lg bg-[#F0F2F5] dark:bg-[#3A3B3C] flex items-center justify-center shrink-0">
                        <Search className="w-4 h-4 text-[#65676B]" />
                      </div>
                      <div className="min-w-0">
                        <div className="text-sm text-[#050505] dark:text-[#E4E6EB] truncate">{p.content}</div>
                        <div className="text-xs text-[#65676B] dark:text-[#B0B3B8]">Post by {p.authorName}</div>
                      </div>
                    </button>
                  ))}
                </>
              )}
            </div>
          )}
        </div>
      </div>

      {/* Zone 2: Center Primary Navigation Tabs */}
      <nav className="hidden md:flex items-center justify-center flex-1 max-w-xl h-full gap-1">
        {navItems.map((item) => {
          const Icon = item.icon;
          const isActive = activeTab === item.id;
          return (
            <button
              key={item.id}
              type="button"
              title={item.label}
              aria-label={item.label}
              onClick={() => onSelectTab(item.id)}
              className={`relative flex-1 h-full flex items-center justify-center rounded-lg my-1 transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                isActive
                  ? 'text-[#1877F2]'
                  : 'text-[#65676B] dark:text-[#B0B3B8] hover:bg-[#F2F3F5] dark:hover:bg-[#3A3B3C]'
              }`}
            >
              <div className="relative">
                <Icon className="w-6 h-6" strokeWidth={isActive ? 2.4 : 2} />
                {item.badge && item.badge > 0 ? (
                  <span className="absolute -top-1.5 -right-2.5 min-w-[18px] h-[18px] px-1 rounded-full bg-[#E41E3F] text-white text-[11px] font-bold flex items-center justify-center tabular-nums">
                    {item.badge > 9 ? '9+' : item.badge}
                  </span>
                ) : null}
              </div>
              {isActive && (
                <motion.span
                  layoutId="navbar-active-tab"
                  transition={{ type: 'spring', stiffness: 460, damping: 34 }}
                  className="absolute bottom-0 left-2 right-2 h-[3px] bg-[#1877F2] rounded-t-full"
                />
              )}
            </button>
          );
        })}
      </nav>

      {/* Zone 3: Right Actions (Menu, Messenger, Notifications, Account) */}
      <div className="flex items-center gap-2 shrink-0 relative">
        <button
          type="button"
          aria-label="Menu"
          onClick={() => setOpenMenu(openMenu === 'apps' ? 'none' : 'apps')}
          className={`w-10 h-10 rounded-full flex items-center justify-center transition-colors cursor-pointer ${
            openMenu === 'apps'
              ? 'bg-[#E7F3FF] text-[#1877F2] dark:bg-[#263951]'
              : 'bg-[#E4E6EB] dark:bg-[#3A3B3C] text-[#050505] dark:text-[#E4E6EB] hover:brightness-95'
          }`}
        >
          <Grid className="w-5 h-5" />
        </button>

        <button
          type="button"
          aria-label="Messenger"
          onClick={() => setOpenMenu(openMenu === 'messenger' ? 'none' : 'messenger')}
          className={`relative w-10 h-10 rounded-full flex items-center justify-center transition-colors cursor-pointer ${
            openMenu === 'messenger' || activeTab === 'messenger'
              ? 'bg-[#E7F3FF] text-[#1877F2] dark:bg-[#263951]'
              : 'bg-[#E4E6EB] dark:bg-[#3A3B3C] text-[#050505] dark:text-[#E4E6EB] hover:brightness-95'
          }`}
        >
          <MessageCircle className="w-5 h-5" />
          {unreadChats > 0 && (
            <span className="absolute -top-1 -right-1 min-w-[18px] h-[18px] px-1 rounded-full bg-[#E41E3F] text-white text-[11px] font-bold flex items-center justify-center tabular-nums">
              {unreadChats > 9 ? '9+' : unreadChats}
            </span>
          )}
        </button>

        <button
          type="button"
          aria-label="Notifications"
          onClick={() => setOpenMenu(openMenu === 'notifications' ? 'none' : 'notifications')}
          className={`relative w-10 h-10 rounded-full flex items-center justify-center transition-colors cursor-pointer ${
            openMenu === 'notifications'
              ? 'bg-[#E7F3FF] text-[#1877F2] dark:bg-[#263951]'
              : 'bg-[#E4E6EB] dark:bg-[#3A3B3C] text-[#050505] dark:text-[#E4E6EB] hover:brightness-95'
          }`}
        >
          <Bell className="w-5 h-5" />
          {unreadNotifs > 0 && (
            <span className="absolute -top-1 -right-1 min-w-[18px] h-[18px] px-1 rounded-full bg-[#E41E3F] text-white text-[11px] font-bold flex items-center justify-center tabular-nums">
              {unreadNotifs > 9 ? '9+' : unreadNotifs}
            </span>
          )}
        </button>

        <button
          type="button"
          aria-label="Your profile and settings"
          onClick={() => setOpenMenu(openMenu === 'account' ? 'none' : 'account')}
          className="rounded-full cursor-pointer hover:brightness-95 transition"
        >
          <Avatar src={currentUser.photoURL} name={currentUser.displayName} size="md" />
        </button>

        {/* Apps Menu Dropdown */}
        {openMenu === 'apps' && (
          <div className="absolute right-0 top-12 w-80 bg-white dark:bg-[#242526] rounded-xl shadow-xl border border-[#E4E6EB] dark:border-[#3E4042] p-4 z-50">
            <h3 className="font-display font-bold text-xl text-[#050505] dark:text-[#E4E6EB] mb-3">
              Menu
            </h3>
            <div className="grid grid-cols-2 gap-2">
              {[
                { tab: 'messenger' as AppTab, label: 'Messenger', icon: MessageCircle, color: 'text-[#0084FF]' },
                { tab: 'friends' as AppTab, label: 'Friends', icon: Users, color: 'text-[#1877F2]' },
                { tab: 'groups' as AppTab, label: 'Groups', icon: UsersRound, color: 'text-[#1877F2]' },
                { tab: 'marketplace' as AppTab, label: 'Marketplace', icon: Store, color: 'text-emerald-600' },
                { tab: 'watch' as AppTab, label: 'Reels & Video', icon: Film, color: 'text-[#FF4D6D]' },
                { tab: 'saved' as AppTab, label: 'Saved', icon: Bookmark, color: 'text-purple-600' },
                { tab: 'memories' as AppTab, label: 'Memories', icon: Clock, color: 'text-sky-600' },
                { tab: 'events' as AppTab, label: 'Events', icon: Calendar, color: 'text-rose-600' },
                { tab: 'profile' as AppTab, label: 'Profile', icon: User, color: 'text-[#1877F2]' },
              ].map((shortcut) => {
                const Icon = shortcut.icon;
                return (
                  <button
                    key={shortcut.tab}
                    type="button"
                    onClick={() => {
                      onSelectTab(shortcut.tab, shortcut.tab === 'profile' ? currentUser.uid : undefined);
                      setOpenMenu('none');
                    }}
                    className="flex items-center gap-2.5 p-2.5 rounded-lg hover:bg-[#F2F3F5] dark:hover:bg-[#3A3B3C] text-left cursor-pointer"
                  >
                    <Icon className={`w-5 h-5 ${shortcut.color} shrink-0`} />
                    <span className="text-sm font-medium text-[#050505] dark:text-[#E4E6EB]">
                      {shortcut.label}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>
        )}

        {/* Messenger Dropdown */}
        {openMenu === 'messenger' && (
          <div className="absolute right-0 top-12 w-80 sm:w-96 bg-white dark:bg-[#242526] rounded-xl shadow-xl border border-[#E4E6EB] dark:border-[#3E4042] p-3 z-50 max-h-[460px] flex flex-col">
            <div className="flex items-center justify-between px-1 mb-2">
              <h3 className="font-display font-bold text-xl text-[#050505] dark:text-[#E4E6EB]">Chats</h3>
              <button
                type="button"
                onClick={() => {
                  onSelectTab('messenger');
                  setOpenMenu('none');
                }}
                className="text-xs font-semibold text-[#0084FF] hover:underline cursor-pointer"
              >
                Open Full Messenger
              </button>
            </div>
            <div className="overflow-y-auto fb-scroll divide-y divide-[#E4E6EB] dark:divide-[#3A3B3C] flex-1">
              {conversations.length === 0 ? (
                <div className="py-6 text-center">
                  <p className="text-sm text-[#65676B] dark:text-[#B0B3B8] mb-3">
                    No conversations yet. Start chatting with someone!
                  </p>
                  <div className="space-y-1 text-left">
                    {Object.values(usersMap)
                      .filter((u) => u.uid !== currentUser.uid)
                      .slice(0, 4)
                      .map((u) => (
                        <button
                          key={u.uid}
                          type="button"
                          onClick={() => {
                            onOpenChatWithUser(u);
                            setOpenMenu('none');
                          }}
                          className="w-full flex items-center gap-3 p-2 rounded-lg hover:bg-[#F2F3F5] dark:hover:bg-[#3A3B3C] cursor-pointer"
                        >
                          <Avatar src={u.photoURL} name={u.displayName} size="md" online={u.isOnline} />
                          <span className="text-sm font-semibold text-[#050505] dark:text-[#E4E6EB]">
                            {u.displayName}
                          </span>
                        </button>
                      ))}
                  </div>
                </div>
              ) : (
                conversations.map((conv) => {
                  const otherId = conv.participants.find((id) => id !== currentUser.uid) || currentUser.uid;
                  const otherUser = usersMap[otherId] || {
                    uid: otherId,
                    displayName: conv.participantNames[otherId] || 'User',
                    photoURL: conv.participantPhotos[otherId] || '',
                    coverURL: '',
                    bio: '',
                    isOnline: false,
                    isPublicProfile: true,
                    friendsCount: 0,
                  };
                  const chatTitle = conv.isGroup
                    ? conv.groupName || 'Group Chat'
                    : conv.nicknames?.[otherId] || otherUser.displayName;
                  const isUnread = Boolean(conv.unreadBy?.[currentUser.uid]);
                  return (
                    <button
                      key={conv.id}
                      type="button"
                      onClick={() => {
                        if (conv.isGroup) {
                          onOpenConversationInMessenger(conv.id);
                        } else {
                          onOpenChatWithUser(otherUser);
                        }
                        setOpenMenu('none');
                      }}
                      className="w-full flex items-center gap-3 p-2.5 rounded-lg hover:bg-[#F2F3F5] dark:hover:bg-[#3A3B3C] text-left cursor-pointer"
                    >
                      <Avatar
                        src={otherUser.photoURL}
                        name={chatTitle}
                        size="md"
                        online={otherUser.isOnline}
                      />
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center justify-between gap-2">
                          <span
                            className={`text-sm truncate ${
                              isUnread
                                ? 'font-bold text-[#050505] dark:text-white'
                                : 'font-semibold text-[#050505] dark:text-[#E4E6EB]'
                            }`}
                          >
                            {chatTitle}
                          </span>
                          <span className="text-[11px] text-[#65676B] dark:text-[#B0B3B8] shrink-0">
                            {formatRelativeTime(conv.updatedAt)}
                          </span>
                        </div>
                        <div className="flex items-center justify-between gap-2">
                          <p
                            className={`text-xs truncate ${
                              isUnread
                                ? 'font-semibold text-[#050505] dark:text-[#E4E6EB]'
                                : 'text-[#65676B] dark:text-[#B0B3B8]'
                            }`}
                          >
                            {conv.lastSenderId === currentUser.uid ? 'You: ' : ''}
                            {conv.lastMessage}
                          </p>
                          {isUnread && <span className="w-2 h-2 rounded-full bg-[#0084FF] shrink-0" />}
                        </div>
                      </div>
                    </button>
                  );
                })
              )}
            </div>
            <div className="pt-2 mt-1 border-t border-[#E4E6EB] dark:border-[#3E4042] text-center">
              <button
                type="button"
                onClick={() => {
                  onSelectTab('messenger');
                  setOpenMenu('none');
                }}
                className="w-full py-1.5 rounded-lg text-sm font-semibold text-[#0084FF] hover:bg-[#F2F3F5] dark:hover:bg-[#3A3B3C] cursor-pointer"
              >
                See all in Messenger
              </button>
            </div>
          </div>
        )}

        {/* Notifications Dropdown */}
        {openMenu === 'notifications' && (
          <div className="absolute right-0 top-12 w-80 sm:w-96 bg-white dark:bg-[#242526] rounded-xl shadow-xl border border-[#E4E6EB] dark:border-[#3E4042] p-3 z-50 max-h-[440px] flex flex-col">
            <div className="flex items-center justify-between px-1 mb-2">
              <h3 className="font-display font-bold text-xl text-[#050505] dark:text-[#E4E6EB]">
                Notifications
              </h3>
              {unreadNotifs > 0 && (
                <button
                  type="button"
                  onClick={() => markAllNotificationsRead(notifications)}
                  className="text-xs font-semibold text-[#1877F2] hover:underline cursor-pointer"
                >
                  Mark all as read
                </button>
              )}
            </div>
            <div className="overflow-y-auto fb-scroll space-y-1">
              {notifications.length === 0 ? (
                <div className="py-8 text-center text-sm text-[#65676B] dark:text-[#B0B3B8]">
                  You have no notifications yet.
                </div>
              ) : (
                notifications.map((n) => (
                  <button
                    key={n.id}
                    type="button"
                    onClick={() => {
                      if (!n.read) markNotificationRead(n.id);
                      if (n.type === 'friend_request' || n.type === 'friend_accept') {
                        onSelectTab('friends');
                      } else {
                        onSelectTab('home');
                      }
                      setOpenMenu('none');
                    }}
                    className={`w-full flex items-start gap-3 p-2.5 rounded-lg text-left transition-colors cursor-pointer ${
                      n.read
                        ? 'hover:bg-[#F2F3F5] dark:hover:bg-[#3A3B3C]'
                        : 'bg-[#E7F3FF]/70 dark:bg-[#263951]/60 hover:bg-[#E7F3FF] dark:hover:bg-[#263951]'
                    }`}
                  >
                    <Avatar src={n.actorPhoto} name={n.actorName} size="md" />
                    <div className="flex-1 min-w-0">
                      <p className="text-sm text-[#050505] dark:text-[#E4E6EB] leading-snug">
                        <span className="font-semibold">{n.actorName}</span> {n.text}
                      </p>
                      <span className="text-xs text-[#1877F2] font-medium">
                        {formatRelativeTime(n.createdAt)}
                      </span>
                    </div>
                    {!n.read && <span className="w-2.5 h-2.5 rounded-full bg-[#1877F2] mt-2 shrink-0" />}
                  </button>
                ))
              )}
            </div>
          </div>
        )}

        {/* Account Menu Dropdown */}
        {openMenu === 'account' && (
          <div className="absolute right-0 top-12 w-80 bg-white dark:bg-[#242526] rounded-xl shadow-xl border border-[#E4E6EB] dark:border-[#3E4042] p-3 z-50">
            <button
              type="button"
              onClick={() => {
                onSelectTab('profile', currentUser.uid);
                setOpenMenu('none');
              }}
              className="w-full flex items-center gap-3 p-2.5 rounded-lg shadow-[0_1px_4px_rgba(0,0,0,0.08)] border border-[#E4E6EB] dark:border-[#3E4042] hover:bg-[#F2F3F5] dark:hover:bg-[#3A3B3C] text-left mb-3 cursor-pointer"
            >
              <Avatar src={currentUser.photoURL} name={currentUser.displayName} size="md" />
              <div className="min-w-0">
                <div className="font-semibold text-sm text-[#050505] dark:text-[#E4E6EB] truncate">
                  {currentUser.displayName}
                </div>
                <div className="text-xs text-[#65676B] dark:text-[#B0B3B8]">See your profile</div>
              </div>
            </button>

            <div className="space-y-1">
              {!hasSeededStarter && (
                <button
                  type="button"
                  onClick={() => {
                    onPopulateStarter();
                    setOpenMenu('none');
                  }}
                  className="w-full flex items-center gap-3 p-2.5 rounded-lg hover:bg-[#F2F3F5] dark:hover:bg-[#3A3B3C] text-left cursor-pointer"
                >
                  <div className="w-9 h-9 rounded-full bg-[#E7F3FF] dark:bg-[#263951] text-[#1877F2] flex items-center justify-center shrink-0">
                    <Sparkles className="w-5 h-5" />
                  </div>
                  <div>
                    <div className="text-sm font-medium text-[#050505] dark:text-[#E4E6EB]">
                      Populate Starter Content
                    </div>
                    <div className="text-xs text-[#65676B] dark:text-[#B0B3B8]">
                      Add sample posts, stories & listings
                    </div>
                  </div>
                </button>
              )}

              <button
                type="button"
                onClick={() => {
                  onToggleTheme();
                }}
                className="w-full flex items-center justify-between gap-3 p-2.5 rounded-lg hover:bg-[#F2F3F5] dark:hover:bg-[#3A3B3C] text-left cursor-pointer"
              >
                <div className="flex items-center gap-3">
                  <div className="w-9 h-9 rounded-full bg-[#E4E6EB] dark:bg-[#3A3B3C] text-[#050505] dark:text-[#E4E6EB] flex items-center justify-center shrink-0">
                    {theme === 'dark' ? <Sun className="w-5 h-5" /> : <Moon className="w-5 h-5" />}
                  </div>
                  <span className="text-sm font-medium text-[#050505] dark:text-[#E4E6EB]">
                    Display: {theme === 'dark' ? 'Dark Mode' : 'Light Mode'}
                  </span>
                </div>
                <span className="text-xs font-semibold text-[#1877F2]">Switch</span>
              </button>

              {onReplaySplash && (
                <button
                  type="button"
                  onClick={() => {
                    setOpenMenu('none');
                    onReplaySplash();
                  }}
                  className="w-full flex items-center gap-3 p-2.5 rounded-lg hover:bg-[#F2F3F5] dark:hover:bg-[#3A3B3C] text-left cursor-pointer"
                >
                  <div className="w-9 h-9 rounded-full bg-[#E4E6EB] dark:bg-[#3A3B3C] text-[#050505] dark:text-[#E4E6EB] flex items-center justify-center shrink-0">
                    <Play className="w-4 h-4 ml-0.5" />
                  </div>
                  <span className="text-sm font-medium text-[#050505] dark:text-[#E4E6EB]">
                    Replay Intro Animation
                  </span>
                </button>
              )}

              <button
                type="button"
                onClick={() => logOutUser()}
                className="w-full flex items-center gap-3 p-2.5 rounded-lg hover:bg-[#F2F3F5] dark:hover:bg-[#3A3B3C] text-left cursor-pointer"
              >
                <div className="w-9 h-9 rounded-full bg-[#E4E6EB] dark:bg-[#3A3B3C] text-[#050505] dark:text-[#E4E6EB] flex items-center justify-center shrink-0">
                  <LogOut className="w-5 h-5" />
                </div>
                <span className="text-sm font-medium text-[#050505] dark:text-[#E4E6EB]">Log Out</span>
              </button>
            </div>
          </div>
        )}
      </div>
    </header>
  );
}
