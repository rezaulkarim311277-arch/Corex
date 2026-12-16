import { useEffect, useMemo, useState } from 'react';
import {
  ArrowLeft,
  BadgeCheck,
  Calendar,
  Check,
  Clock,
  FolderOpen,
  Globe,
  Hash,
  Info,
  Lock,
  MessageCircle,
  MessageSquareText,
  Pin,
  Plus,
  Search,
  Settings2,
  Share2,
  ShieldCheck,
  UserPlus,
  Users,
  UsersRound,
} from 'lucide-react';
import type {
  CommunityPostTopic,
  CorexChatThread,
  CorexGroup,
  CorexGroupEvent,
  CorexGroupResource,
  CorexPost,
  CorexUser,
} from '../../data/corexSocialData';
import type { GroupRole, GroupRsvpStatus, ReactionType } from '../../types';
import { CorexAvatar } from './CorexAvatar';
import { CorexPostCard } from './CorexPostCard';
import { CorexPostComposer } from './CorexPostComposer';
import {
  AddResourceModal,
  CreateEventModal,
  CreateOrEditCommunityModal,
  InviteFriendsModal,
  ModerationModal,
  type CommunityFormPayload,
} from './groups/CorexCommunityModals';
import {
  CommunityAboutPanel,
  CommunityChatsPanel,
  CommunityEventsPanel,
  CommunityMediaPanel,
  CommunityMembersPanel,
} from './groups/CorexCommunitySubViews';

type DiscoveryFilter =
  | 'all'
  | 'yours'
  | 'suggested'
  | 'popular'
  | 'study'
  | 'tech'
  | 'creators';

type CommunityDetailTab = 'discussion' | 'chats' | 'events' | 'media' | 'members' | 'about';

const DISCOVERY_FILTERS: { id: DiscoveryFilter; label: string }[] = [
  { id: 'all', label: 'All' },
  { id: 'yours', label: 'Your Communities' },
  { id: 'suggested', label: 'Suggested' },
  { id: 'popular', label: 'Popular' },
  { id: 'study', label: 'Study' },
  { id: 'tech', label: 'Tech' },
  { id: 'creators', label: 'Creators' },
];

type TopicFilter = 'All' | CommunityPostTopic;

const TOPIC_FILTERS: { id: TopicFilter; label: string }[] = [
  { id: 'All', label: '#All' },
  { id: 'Announcements', label: '#Announcements' },
  { id: 'Discussion', label: '#Discussion' },
  { id: 'Q&A', label: '#Q&A' },
  { id: 'Resources', label: '#Resources' },
];

function resolvePostTopic(post: CorexPost): CommunityPostTopic {
  if (post.topic) return post.topic;
  const lower = post.content.toLowerCase();
  if (post.isPinned || lower.includes('#announcement')) return 'Announcements';
  if (post.poll || post.content.includes('?') || lower.includes('#q&a')) return 'Q&A';
  if (post.mediaUrl || lower.includes('http') || lower.includes('#resource')) return 'Resources';
  return 'Discussion';
}

interface CorexGroupsViewProps {
  groups: CorexGroup[];
  users: CorexUser[];
  selectedGroupId: string | null;
  onSelectGroup: (groupId: string | null) => void;
  onToggleJoin: (groupId: string) => void;
  onCreateGroup: (payload: CommunityFormPayload) => void;
  onUpdateGroup: (groupId: string, payload: CommunityFormPayload) => void;
  posts: CorexPost[];
  currentUser: CorexUser;
  savedIds: Set<string>;
  doubleTapEnabled?: boolean;
  density?: 'spacious' | 'compact';
  onPublishGroupPost: (
    group: CorexGroup,
    payload: {
      content: string;
      mediaUrl?: string;
      mediaType?: 'image' | 'video';
      feeling?: string;
      privacy: 'public' | 'friends';
      topic?: CommunityPostTopic;
      poll?: { question: string; options: string[] };
    }
  ) => void;
  onReact: (postId: string, reaction: ReactionType | null) => void;
  onAddComment: (postId: string, text: string, parentId?: string) => void;
  onDeleteComment: (postId: string, commentId: string) => void;
  onVotePoll: (postId: string, optionId: string) => void;
  onToggleSave: (postId: string) => void;
  onDeleteOrHidePost: (postId: string) => void;
  onRepost: (post: CorexPost, quote: string) => void;
  onShareToMessenger?: (targetId: string, post: CorexPost, note?: string) => void;
  chats?: Record<string, CorexChatThread>;
  onToggleComments?: (postId: string, expanded: boolean) => void;
  onViewProfile: (userId: string) => void;
  onSendChannelMessage: (groupId: string, channelId: string, text: string, mediaUrl?: string) => void;
  onDeleteChannelMessage: (groupId: string, messageId: string) => void;
  onAddChannel: (groupId: string, channelName: string) => void;
  onCreateEvent: (
    groupId: string,
    payload: {
      title: string;
      description: string;
      dateTimeLabel: string;
      location: string;
      category: CorexGroupEvent['category'];
      coverUrl: string;
    }
  ) => void;
  onRsvpEvent: (groupId: string, eventId: string, status: GroupRsvpStatus) => void;
  onDeleteEvent: (groupId: string, eventId: string) => void;
  onAddResource: (
    groupId: string,
    payload: {
      title: string;
      kind: CorexGroupResource['kind'];
      url: string;
      fileSize?: string;
    }
  ) => void;
  onDeleteResource: (groupId: string, resourceId: string) => void;
  onApproveMember: (groupId: string, userId: string) => void;
  onDeclineOrRemoveMember: (groupId: string, userId: string, wasActive: boolean) => void;
  onUpdateMemberRole: (groupId: string, userId: string, role: GroupRole) => void;
  onInviteFriend: (groupId: string, friendId: string) => void;
  onTogglePinPost: (postId: string, nextPinned: boolean) => void;
  onApprovePendingPost: (postId: string) => void;
  onDeclinePendingPost: (postId: string) => void;
}

function getMembershipState(grp: CorexGroup): 'active' | 'pending' | 'none' {
  if (grp.membershipStatus) return grp.membershipStatus;
  return grp.joined ? 'active' : 'none';
}

export function CorexGroupsView({
  groups,
  users,
  selectedGroupId,
  onSelectGroup,
  onToggleJoin,
  onCreateGroup,
  onUpdateGroup,
  posts,
  currentUser,
  savedIds,
  doubleTapEnabled = true,
  density = 'spacious',
  onPublishGroupPost,
  onReact,
  onAddComment,
  onDeleteComment,
  onVotePoll,
  onToggleSave,
  onDeleteOrHidePost,
  onRepost,
  onShareToMessenger,
  chats,
  onToggleComments,
  onViewProfile,
  onSendChannelMessage,
  onDeleteChannelMessage,
  onAddChannel,
  onCreateEvent,
  onRsvpEvent,
  onDeleteEvent,
  onAddResource,
  onDeleteResource,
  onApproveMember,
  onDeclineOrRemoveMember,
  onUpdateMemberRole,
  onInviteFriend,
  onTogglePinPost,
  onApprovePendingPost,
  onDeclinePendingPost,
}: CorexGroupsViewProps) {
  const [searchQuery, setSearchQuery] = useState('');
  const [activeFilter, setActiveFilter] = useState<DiscoveryFilter>('all');
  const [detailTab, setDetailTab] = useState<CommunityDetailTab>('discussion');
  const [topicFilter, setTopicFilter] = useState<TopicFilter>('All');
  const [expandedPinnedId, setExpandedPinnedId] = useState<string | null>(null);

  const [createModalOpen, setCreateModalOpen] = useState(false);
  const [editModalOpen, setEditModalOpen] = useState(false);
  const [eventModalOpen, setEventModalOpen] = useState(false);
  const [resourceModalOpen, setResourceModalOpen] = useState(false);
  const [inviteModalOpen, setInviteModalOpen] = useState(false);
  const [moderationModalOpen, setModerationModalOpen] = useState(false);
  const [copiedLink, setCopiedLink] = useState(false);

  const selectedGroup = groups.find((g) => g.id === selectedGroupId) || null;

  useEffect(() => {
    setDetailTab('discussion');
    setTopicFilter('All');
    setExpandedPinnedId(null);
    setCopiedLink(false);
  }, [selectedGroupId]);

  const filteredGroups = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    let list = groups.filter((g) => {
      if (!q) return true;
      return (
        g.name.toLowerCase().includes(q) ||
        g.category.toLowerCase().includes(q) ||
        g.description.toLowerCase().includes(q)
      );
    });

    if (activeFilter === 'yours') {
      list = list.filter((g) => getMembershipState(g) === 'active');
    } else if (activeFilter === 'suggested') {
      list = list.filter((g) => getMembershipState(g) !== 'active');
    } else if (activeFilter === 'popular') {
      list = [...list].sort((a, b) => b.membersCount - a.membersCount);
    } else if (activeFilter === 'study') {
      list = list.filter(
        (g) => g.category.toLowerCase().includes('study') || g.description.toLowerCase().includes('study')
      );
    } else if (activeFilter === 'tech') {
      list = list.filter(
        (g) =>
          g.category.toLowerCase().includes('tech') ||
          g.category.toLowerCase().includes('hardware') ||
          g.description.toLowerCase().includes('tech')
      );
    } else if (activeFilter === 'creators') {
      list = list.filter(
        (g) =>
          g.category.toLowerCase().includes('creator') ||
          g.category.toLowerCase().includes('design') ||
          g.category.toLowerCase().includes('photo')
      );
    }
    return list;
  }, [groups, searchQuery, activeFilter]);

  if (selectedGroup) {
    const membership = getMembershipState(selectedGroup);
    const isCreator = selectedGroup.creatorId === currentUser.id;
    const isActiveMember = membership === 'active' || isCreator;
    const myRole: GroupRole | null = isCreator
      ? 'admin'
      : isActiveMember
      ? selectedGroup.myRole || 'member'
      : null;
    const isStaff = myRole === 'admin' || myRole === 'moderator';
    const isPrivateLocked = selectedGroup.privacy === 'private' && !isActiveMember;

    const allGroupPosts = posts.filter((p) => p.groupId === selectedGroup.id);
    const pendingPosts = allGroupPosts.filter((p) => p.moderationStatus === 'pending');
    const visibleFeedPosts = allGroupPosts.filter((p) => {
      if (p.moderationStatus !== 'pending') return true;
      return isStaff || p.authorId === currentUser.id;
    });
    const pinnedPosts = visibleFeedPosts.filter((p) => p.isPinned && p.moderationStatus !== 'pending');
    const topicMatchedPosts = visibleFeedPosts.filter((p) => {
      if (topicFilter === 'All') return true;
      return resolvePostTopic(p) === topicFilter;
    });
    const standardPosts = topicMatchedPosts.filter((p) =>
      topicFilter === 'All' ? !p.isPinned || p.moderationStatus === 'pending' : true
    );

    const activeMembers = (selectedGroup.members || []).filter((m) => m.status !== 'pending');
    const avatarStackMembers =
      activeMembers.length > 0
        ? activeMembers.slice(0, 5)
        : users.slice(0, 4).map((u) => ({
            userId: u.id,
            name: u.name,
            avatarGradient: u.avatarGradient,
            avatarUrl: u.avatarUrl,
          }));
    const activeOnlineEstimate = Math.max(
      activeMembers.length || 3,
      Math.min(99, Math.round(selectedGroup.membersCount * 0.012))
    );

    const pendingMembers = (selectedGroup.members || []).filter((m) => m.status === 'pending');
    const moderationQueueCount = pendingMembers.length + pendingPosts.length;
    const accent = selectedGroup.accentColor || '#06B6D4';

    const activeGroupId = selectedGroup.id;

    function handleCopyShareLink() {
      const link = `${window.location.origin}/#community-${activeGroupId}`;
      navigator.clipboard?.writeText(link).catch(() => {});
      setCopiedLink(true);
      window.setTimeout(() => setCopiedLink(false), 2200);
    }

    const detailTabs: {
      id: CommunityDetailTab;
      label: string;
      icon: typeof MessageSquareText;
      count?: number;
    }[] = [
      { id: 'discussion', label: 'Discussion', icon: MessageSquareText, count: visibleFeedPosts.length },
      {
        id: 'chats',
        label: 'Chats',
        icon: MessageCircle,
        count: selectedGroup.channelMessages?.length || 0,
      },
      { id: 'events', label: 'Events', icon: Calendar, count: selectedGroup.events?.length || 0 },
      { id: 'media', label: 'Media & Files', icon: FolderOpen },
      { id: 'members', label: 'Members', icon: Users, count: selectedGroup.membersCount },
      { id: 'about', label: 'About', icon: Info },
    ];

    return (
      <section className="max-w-[960px] mx-auto px-3 sm:px-6 py-5 space-y-5">
        {/* Top Breadcrumb */}
        <div className="flex items-center justify-between gap-3">
          <button
            type="button"
            onClick={() => onSelectGroup(null)}
            className="inline-flex items-center gap-2 text-xs sm:text-sm font-semibold text-[#22D3EE] hover:underline cursor-pointer min-h-[36px]"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>All Communities</span>
          </button>

          {myRole && (
            <div className="text-xs font-semibold text-[var(--cx-text-secondary)]">
              Your role:{' '}
              <span className="text-[#22D3EE] capitalize">{myRole}</span>
            </div>
          )}
        </div>

        {/* Glassmorphism Hero Community Header */}
        <div className="rounded-2xl bg-[var(--cx-surface)] border border-cyan-400/25 shadow-[0_0_32px_rgba(6,182,212,0.08)] overflow-hidden">
          <div className="min-h-[210px] sm:min-h-[248px] relative bg-[#090A0F] flex items-end p-3 sm:p-5">
            <img
              src={selectedGroup.coverUrl}
              alt={selectedGroup.name}
              referrerPolicy="no-referrer"
              className="absolute inset-0 w-full h-full object-cover"
            />
            <div className="absolute inset-0 bg-gradient-to-t from-[#090A0F] via-[#090A0F]/55 to-[#090A0F]/20" />

            {/* Glassmorphic Header Overlay Card */}
            <div className="relative z-10 w-full rounded-2xl bg-[#10121A]/75 backdrop-blur-xl border border-cyan-400/30 shadow-[0_8px_32px_rgba(6,182,212,0.16)] p-3.5 sm:p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3.5">
              <div className="flex items-center gap-3.5 min-w-0">
                <div
                  className="w-14 h-14 sm:w-16 sm:h-16 rounded-2xl bg-[#090A0F]/85 border border-cyan-400/35 flex items-center justify-center text-2xl sm:text-3xl shadow-xl shrink-0"
                  style={{ boxShadow: `0 8px 24px ${accent}33` }}
                >
                  {selectedGroup.icon || '⚡'}
                </div>

                <div className="min-w-0 space-y-1">
                  <div className="flex flex-wrap items-center gap-2 text-xs text-white/85 font-medium">
                    <span className="inline-flex items-center gap-1 text-[#22D3EE]">
                      {selectedGroup.privacy === 'private' ? (
                        <>
                          <Lock className="w-3 h-3" /> Private
                        </>
                      ) : (
                        <>
                          <Globe className="w-3 h-3" /> Public
                        </>
                      )}
                    </span>
                    <span aria-hidden="true">·</span>
                    <span>{selectedGroup.category}</span>
                    <span aria-hidden="true">·</span>
                    <span className="inline-flex items-center gap-1.5 text-emerald-300 font-semibold">
                      <span className="relative flex h-2 w-2">
                        <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75" />
                        <span className="relative inline-flex rounded-full h-2 w-2 bg-emerald-400" />
                      </span>
                      <span className="tabular-nums">{activeOnlineEstimate} Active Now</span>
                    </span>
                  </div>

                  <div className="flex items-center gap-1.5 min-w-0">
                    <h1 className="font-display font-bold text-lg sm:text-2xl text-white truncate">
                      {selectedGroup.name}
                    </h1>
                    <BadgeCheck
                      className="w-5 h-5 text-[#22D3EE] shrink-0"
                      aria-label="Verified Community"
                    />
                  </div>
                </div>
              </div>

              {/* Overlapping Member Avatar Stack */}
              <div className="flex items-center gap-2.5 shrink-0">
                <div className="flex -space-x-2.5">
                  {avatarStackMembers.map((m) => (
                    <div
                      key={m.userId}
                      className="rounded-full ring-2 ring-[#10121A]"
                      title={m.name}
                    >
                      <CorexAvatar
                        name={m.name}
                        gradient={m.avatarGradient}
                        src={m.avatarUrl}
                        size="xs"
                      />
                    </div>
                  ))}
                </div>
                <span className="text-xs font-semibold text-white/90 tabular-nums">
                  {selectedGroup.membersCount.toLocaleString()} members
                </span>
              </div>
            </div>
          </div>

          <div className="p-4 sm:p-5 space-y-4">
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
              <p className="text-xs sm:text-sm text-[var(--cx-text-secondary)] leading-relaxed max-w-2xl">
                {selectedGroup.description}
              </p>

              {/* Community Actions */}
              <div className="flex flex-wrap items-center gap-2 shrink-0">
                {!isCreator && (
                  <button
                    type="button"
                    onClick={() => onToggleJoin(selectedGroup.id)}
                    className={`min-h-[40px] px-4 rounded-xl text-xs font-semibold inline-flex items-center gap-1.5 transition-colors cursor-pointer ${
                      membership === 'active'
                        ? 'bg-[var(--cx-input-bg)] border border-[var(--cx-border)] hover:border-red-400/40 text-[var(--cx-text)]'
                        : membership === 'pending'
                        ? 'bg-amber-500/15 border border-amber-400/35 text-amber-300'
                        : 'bg-gradient-to-r from-[#06B6D4] to-[#0891B2] hover:brightness-110 text-white'
                    }`}
                  >
                    {membership === 'active' ? (
                      <>
                        <Check className="w-3.5 h-3.5 text-[#22D3EE]" />
                        <span>Joined</span>
                      </>
                    ) : membership === 'pending' ? (
                      <>
                        <Clock className="w-3.5 h-3.5" />
                        <span>Pending Request</span>
                      </>
                    ) : (
                      <span>
                        {selectedGroup.privacy === 'private' ? 'Request to Join' : 'Join Community'}
                      </span>
                    )}
                  </button>
                )}

                {isActiveMember && (
                  <button
                    type="button"
                    onClick={() => setInviteModalOpen(true)}
                    className="min-h-[40px] px-3.5 rounded-xl bg-[var(--cx-input-bg)] border border-[var(--cx-border)] hover:border-cyan-400/50 text-xs font-semibold text-[var(--cx-text)] inline-flex items-center gap-1.5 cursor-pointer"
                  >
                    <UserPlus className="w-3.5 h-3.5 text-[#22D3EE]" />
                    <span>Invite</span>
                  </button>
                )}

                <button
                  type="button"
                  onClick={handleCopyShareLink}
                  className="min-h-[40px] px-3.5 rounded-xl bg-[var(--cx-input-bg)] border border-[var(--cx-border)] hover:border-cyan-400/50 text-xs font-semibold text-[var(--cx-text)] inline-flex items-center gap-1.5 cursor-pointer"
                >
                  {copiedLink ? (
                    <>
                      <Check className="w-3.5 h-3.5 text-emerald-400" />
                      <span className="text-emerald-300">Copied</span>
                    </>
                  ) : (
                    <>
                      <Share2 className="w-3.5 h-3.5 text-[#22D3EE]" />
                      <span>Share</span>
                    </>
                  )}
                </button>

                {isStaff && (
                  <>
                    <button
                      type="button"
                      onClick={() => setModerationModalOpen(true)}
                      className="min-h-[40px] px-3.5 rounded-xl bg-[#06B6D4]/15 border border-cyan-400/35 hover:bg-[#06B6D4]/25 text-xs font-semibold text-[#22D3EE] inline-flex items-center gap-1.5 cursor-pointer"
                    >
                      <ShieldCheck className="w-3.5 h-3.5" />
                      <span>Moderate</span>
                      {moderationQueueCount > 0 && (
                        <span className="min-w-[18px] h-[18px] px-1 rounded-full bg-[#06B6D4] text-[#090A0F] text-[10px] font-bold flex items-center justify-center tabular-nums">
                          {moderationQueueCount}
                        </span>
                      )}
                    </button>

                    <button
                      type="button"
                      onClick={() => setEditModalOpen(true)}
                      aria-label="Community settings"
                      title="Edit community info & rules"
                      className="min-h-[40px] min-w-[40px] rounded-xl bg-[var(--cx-input-bg)] border border-[var(--cx-border)] hover:border-cyan-400/50 text-[var(--cx-text)] flex items-center justify-center cursor-pointer"
                    >
                      <Settings2 className="w-4 h-4" />
                    </button>
                  </>
                )}
              </div>
            </div>

            {/* Sub-Navigation Tabs */}
            <div className="pt-2 border-t border-[var(--cx-border)] flex items-center gap-1.5 overflow-x-auto cx-scroll">
              {detailTabs.map((tab) => {
                const Icon = tab.icon;
                const active = detailTab === tab.id;
                return (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => setDetailTab(tab.id)}
                    className={`min-h-[40px] px-3.5 rounded-xl text-xs font-semibold whitespace-nowrap inline-flex items-center gap-1.5 transition-colors cursor-pointer ${
                      active
                        ? 'bg-[#06B6D4]/15 text-[#22D3EE] border border-cyan-400/35'
                        : 'text-[var(--cx-text-secondary)] hover:text-[var(--cx-text)] hover:bg-[var(--cx-surface-hover)] border border-transparent'
                    }`}
                  >
                    <Icon className="w-3.5 h-3.5" />
                    <span>{tab.label}</span>
                    {typeof tab.count === 'number' && tab.count > 0 && (
                      <span className="text-[10px] opacity-75 tabular-nums">
                        {tab.count >= 1000 ? `${(tab.count / 1000).toFixed(1)}k` : tab.count}
                      </span>
                    )}
                  </button>
                );
              })}
            </div>
          </div>
        </div>

        {/* Private Community Gate (for non-members except About tab) */}
        {isPrivateLocked && detailTab !== 'about' ? (
          <div className="rounded-2xl bg-[var(--cx-surface)] border border-[var(--cx-border)] p-8 text-center space-y-3">
            <div className="w-12 h-12 rounded-2xl bg-[#8B5CF6]/15 border border-violet-400/30 flex items-center justify-center text-[#A78BFA] mx-auto">
              <Lock className="w-6 h-6" />
            </div>
            <h2 className="font-display font-bold text-lg text-[var(--cx-text)]">
              This is a Private Community
            </h2>
            <p className="text-xs sm:text-sm text-[var(--cx-text-secondary)] max-w-md mx-auto leading-relaxed">
              {membership === 'pending'
                ? 'Your join request is awaiting moderator approval. Once approved, discussions, live chat channels, events, and shared files will unlock.'
                : 'Request to join to participate in discussions, topic chat channels, events, and member directories.'}
            </p>
            <div className="pt-1 flex items-center justify-center gap-2">
              <button
                type="button"
                onClick={() => onToggleJoin(selectedGroup.id)}
                className={`min-h-[40px] px-5 rounded-xl text-xs font-semibold cursor-pointer ${
                  membership === 'pending'
                    ? 'bg-amber-500/15 border border-amber-400/35 text-amber-300'
                    : 'bg-gradient-to-r from-[#06B6D4] to-[#0891B2] text-white'
                }`}
              >
                {membership === 'pending' ? 'Cancel Request' : 'Request to Join'}
              </button>
              <button
                type="button"
                onClick={() => setDetailTab('about')}
                className="min-h-[40px] px-4 rounded-xl bg-[var(--cx-input-bg)] border border-[var(--cx-border)] text-xs font-semibold text-[var(--cx-text)] cursor-pointer"
              >
                View About & Rules
              </button>
            </div>
          </div>
        ) : (
          <>
            {/* TAB 1: DISCUSSION / FEED */}
            {detailTab === 'discussion' && (
              <div className="space-y-4">
                {isStaff && pendingPosts.length > 0 && (
                  <div className="rounded-2xl bg-amber-500/10 border border-amber-400/30 p-3.5 flex flex-wrap items-center justify-between gap-3">
                    <div className="flex items-center gap-2 text-xs sm:text-sm text-amber-200 font-medium">
                      <ShieldCheck className="w-4 h-4 text-amber-300 shrink-0" />
                      <span>
                        {pendingPosts.length}{' '}
                        {pendingPosts.length === 1 ? 'post awaits' : 'posts await'} moderator review
                      </span>
                    </div>
                    <button
                      type="button"
                      onClick={() => setModerationModalOpen(true)}
                      className="min-h-[34px] px-3.5 rounded-xl bg-amber-400 text-[#090A0F] text-xs font-bold cursor-pointer"
                    >
                      Review Queue
                    </button>
                  </div>
                )}

                {isActiveMember ? (
                  <div className="space-y-2">
                    {selectedGroup.requirePostApproval && !isStaff && (
                      <div className="px-3.5 py-2 rounded-xl bg-[var(--cx-surface)] border border-[var(--cx-border)] text-xs text-[var(--cx-text-secondary)] flex items-center gap-2">
                        <ShieldCheck className="w-3.5 h-3.5 text-[#22D3EE] shrink-0" />
                        <span>
                          Post approval is enabled here — your submission will appear after moderator review.
                        </span>
                      </div>
                    )}
                    <CorexPostComposer
                      currentUser={currentUser}
                      groupName={selectedGroup.name}
                      onPublishPost={(payload) => onPublishGroupPost(selectedGroup, payload)}
                      onViewProfile={onViewProfile}
                    />
                  </div>
                ) : (
                  <div className="rounded-2xl bg-[var(--cx-surface)] border border-[var(--cx-border)] p-4 flex flex-wrap items-center justify-between gap-3">
                    <span className="text-xs sm:text-sm text-[var(--cx-text-secondary)]">
                      Join <span className="font-semibold text-[var(--cx-text)]">{selectedGroup.name}</span> to publish posts, polls, and join community chats.
                    </span>
                    <button
                      type="button"
                      onClick={() => onToggleJoin(selectedGroup.id)}
                      className="min-h-[38px] px-4 rounded-xl bg-gradient-to-r from-[#06B6D4] to-[#0891B2] text-white text-xs font-semibold cursor-pointer"
                    >
                      Join Community
                    </button>
                  </div>
                )}

                {/* Pinned Announcements Horizontal Highlight Bar */}
                {pinnedPosts.length > 0 && (
                  <div className="space-y-2.5">
                    <div className="flex items-center justify-between gap-2 px-1">
                      <div className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-[#22D3EE]">
                        <Pin className="w-3.5 h-3.5" />
                        <span>Pinned Announcements ({pinnedPosts.length})</span>
                      </div>
                      {expandedPinnedId && (
                        <button
                          type="button"
                          onClick={() => setExpandedPinnedId(null)}
                          className="text-xs text-[var(--cx-text-secondary)] hover:text-[#22D3EE] cursor-pointer"
                        >
                          Collapse preview
                        </button>
                      )}
                    </div>

                    <div className="flex gap-3 overflow-x-auto snap-x cx-scroll pb-1.5">
                      {pinnedPosts.map((post) => {
                        const isExpanded = expandedPinnedId === post.id;
                        const reactionTotal = Object.values(post.reactionCounts).reduce(
                          (a, b) => a + b,
                          0
                        );
                        return (
                          <button
                            key={post.id}
                            type="button"
                            onClick={() =>
                              setExpandedPinnedId((curr) => (curr === post.id ? null : post.id))
                            }
                            className={`snap-start shrink-0 w-[280px] sm:w-[320px] rounded-2xl p-3.5 text-left transition-all cursor-pointer border ${
                              isExpanded
                                ? 'bg-[#06B6D4]/12 border-cyan-400/50 shadow-[0_0_20px_rgba(34,211,238,0.12)]'
                                : 'bg-[var(--cx-surface)] border-cyan-400/25 hover:border-cyan-400/45'
                            }`}
                          >
                            <div className="flex items-center justify-between gap-2 mb-1.5">
                              <div className="flex items-center gap-2 min-w-0">
                                <CorexAvatar
                                  name={post.authorName}
                                  gradient={post.authorGradient}
                                  src={post.authorAvatarUrl}
                                  size="xs"
                                />
                                <span className="text-xs font-semibold text-[var(--cx-text)] truncate">
                                  {post.authorName}
                                </span>
                              </div>
                              <span className="inline-flex items-center gap-1 text-[10px] font-semibold text-[#22D3EE] shrink-0">
                                <Pin className="w-3 h-3" />
                                Pinned
                              </span>
                            </div>
                            <p className="text-xs text-[var(--cx-text)] line-clamp-2 leading-relaxed">
                              {post.content}
                            </p>
                            <div className="mt-2 flex items-center justify-between text-[11px] text-[var(--cx-text-secondary)] tabular-nums">
                              <span>
                                {post.poll
                                  ? `Poll · ${post.poll.options.length} options`
                                  : `${reactionTotal} reactions`}
                              </span>
                              <span className="text-[#22D3EE] font-medium">
                                {isExpanded ? 'Hide card' : 'Open & vote'}
                              </span>
                            </div>
                          </button>
                        );
                      })}
                    </div>

                    {expandedPinnedId &&
                      pinnedPosts
                        .filter((p) => p.id === expandedPinnedId)
                        .map((post) => (
                          <CorexPostCard
                            key={`expanded-${post.id}`}
                            post={post}
                            currentUser={currentUser}
                            users={users}
                            chats={chats}
                            isSaved={savedIds.has(post.id)}
                            doubleTapEnabled={doubleTapEnabled}
                            density={density}
                            topic={resolvePostTopic(post)}
                            onReact={onReact}
                            onAddComment={onAddComment}
                            onDeleteComment={onDeleteComment}
                            onVotePoll={onVotePoll}
                            onToggleSave={onToggleSave}
                            onDeleteOrHidePost={onDeleteOrHidePost}
                            onRepost={onRepost}
                            onShareToMessenger={onShareToMessenger}
                            onToggleComments={onToggleComments}
                            onViewProfile={onViewProfile}
                            onOpenGroup={onSelectGroup}
                            canModerateGroup={isStaff}
                            onTogglePinPost={onTogglePinPost}
                          />
                        ))}
                  </div>
                )}

                {/* Smart Topic Filter Bar */}
                <div className="flex items-center gap-1.5 overflow-x-auto cx-scroll pb-0.5">
                  {TOPIC_FILTERS.map((tf) => {
                    const active = topicFilter === tf.id;
                    const count =
                      tf.id === 'All'
                        ? visibleFeedPosts.length
                        : visibleFeedPosts.filter((p) => resolvePostTopic(p) === tf.id).length;
                    return (
                      <button
                        key={tf.id}
                        type="button"
                        onClick={() => setTopicFilter(tf.id)}
                        className={`min-h-[36px] px-3.5 rounded-xl border text-xs font-semibold whitespace-nowrap shrink-0 inline-flex items-center gap-1.5 transition-colors cursor-pointer ${
                          active
                            ? 'bg-[#06B6D4]/15 border-cyan-400/50 text-[#22D3EE]'
                            : 'bg-[var(--cx-surface)] border-[var(--cx-border)] text-[var(--cx-text-secondary)] hover:text-[var(--cx-text)]'
                        }`}
                      >
                        <Hash className="w-3 h-3 opacity-80" />
                        <span>{tf.id}</span>
                        <span className="text-[10px] opacity-75 tabular-nums">{count}</span>
                      </button>
                    );
                  })}
                </div>

                {/* Community Feed Posts */}
                {standardPosts.length === 0 && (topicFilter !== 'All' || pinnedPosts.length === 0) ? (
                  <div className="rounded-2xl bg-[var(--cx-surface)] border border-[var(--cx-border)] p-8 text-center space-y-2.5">
                    <div className="text-sm text-[var(--cx-text-secondary)]">
                      {topicFilter === 'All'
                        ? `No discussions yet in ${selectedGroup.name}. Start the conversation above!`
                        : `No posts tagged #${topicFilter} in ${selectedGroup.name} yet.`}
                    </div>
                    {topicFilter !== 'All' && (
                      <button
                        type="button"
                        onClick={() => setTopicFilter('All')}
                        className="min-h-[36px] px-4 rounded-xl bg-[#06B6D4]/15 border border-cyan-400/35 text-xs font-semibold text-[#22D3EE] cursor-pointer"
                      >
                        Show all topics
                      </button>
                    )}
                  </div>
                ) : (
                  <div className={density === 'compact' ? 'space-y-3' : 'space-y-4'}>
                    {standardPosts.map((post) => (
                      <CorexPostCard
                        key={post.id}
                        post={post}
                        currentUser={currentUser}
                        users={users}
                        chats={chats}
                        isSaved={savedIds.has(post.id)}
                        doubleTapEnabled={doubleTapEnabled}
                        density={density}
                        topic={resolvePostTopic(post)}
                        onReact={onReact}
                        onAddComment={onAddComment}
                        onDeleteComment={onDeleteComment}
                        onVotePoll={onVotePoll}
                        onToggleSave={onToggleSave}
                        onDeleteOrHidePost={onDeleteOrHidePost}
                        onRepost={onRepost}
                        onShareToMessenger={onShareToMessenger}
                        onToggleComments={onToggleComments}
                        onViewProfile={onViewProfile}
                        onOpenGroup={onSelectGroup}
                        canModerateGroup={isStaff}
                        onTogglePinPost={onTogglePinPost}
                        onApprovePendingPost={onApprovePendingPost}
                        onDeclinePendingPost={onDeclinePendingPost}
                      />
                    ))}
                  </div>
                )}
              </div>
            )}

            {/* TAB 2: COMMUNITY CHATS */}
            {detailTab === 'chats' && (
              <CommunityChatsPanel
                group={selectedGroup}
                currentUser={currentUser}
                canParticipate={isActiveMember}
                isStaff={isStaff}
                onJoinAction={() => onToggleJoin(selectedGroup.id)}
                onSendChannelMessage={(channelId, text, mediaUrl) =>
                  onSendChannelMessage(selectedGroup.id, channelId, text, mediaUrl)
                }
                onDeleteChannelMessage={(messageId) =>
                  onDeleteChannelMessage(selectedGroup.id, messageId)
                }
                onAddChannel={(channelName) => onAddChannel(selectedGroup.id, channelName)}
                onViewProfile={onViewProfile}
              />
            )}

            {/* TAB 3: EVENTS */}
            {detailTab === 'events' && (
              <CommunityEventsPanel
                group={selectedGroup}
                currentUserId={currentUser.id}
                canParticipate={isActiveMember}
                isStaff={isStaff}
                onOpenCreateEvent={() => setEventModalOpen(true)}
                onRsvpEvent={(eventId, status) => onRsvpEvent(selectedGroup.id, eventId, status)}
                onDeleteEvent={(eventId) => onDeleteEvent(selectedGroup.id, eventId)}
              />
            )}

            {/* TAB 4: MEDIA & FILES */}
            {detailTab === 'media' && (
              <CommunityMediaPanel
                group={selectedGroup}
                posts={visibleFeedPosts}
                currentUserId={currentUser.id}
                canParticipate={isActiveMember}
                isStaff={isStaff}
                onOpenAddResource={() => setResourceModalOpen(true)}
                onDeleteResource={(resourceId) => onDeleteResource(selectedGroup.id, resourceId)}
              />
            )}

            {/* TAB 5: MEMBERS */}
            {detailTab === 'members' && (
              <CommunityMembersPanel
                group={selectedGroup}
                currentUserId={currentUser.id}
                isStaff={isStaff}
                onViewProfile={onViewProfile}
                onOpenInvite={() => setInviteModalOpen(true)}
                onApproveMember={(uid) => onApproveMember(selectedGroup.id, uid)}
                onDeclineOrRemoveMember={(uid, wasActive) =>
                  onDeclineOrRemoveMember(selectedGroup.id, uid, wasActive)
                }
                onUpdateRole={(uid, role) => onUpdateMemberRole(selectedGroup.id, uid, role)}
              />
            )}

            {/* TAB 6: ABOUT */}
            {detailTab === 'about' && (
              <CommunityAboutPanel
                group={selectedGroup}
                posts={visibleFeedPosts}
                isStaff={isStaff}
                onEditInfo={() => setEditModalOpen(true)}
                onViewProfile={onViewProfile}
              />
            )}
          </>
        )}

        {/* Modals inside Detail View */}
        <CreateOrEditCommunityModal
          open={editModalOpen}
          mode="edit"
          initialGroup={selectedGroup}
          onClose={() => setEditModalOpen(false)}
          onSubmit={(payload) => onUpdateGroup(selectedGroup.id, payload)}
        />

        <CreateEventModal
          open={eventModalOpen}
          defaultCoverUrl={selectedGroup.coverUrl}
          onClose={() => setEventModalOpen(false)}
          onCreate={(payload) => onCreateEvent(selectedGroup.id, payload)}
        />

        <AddResourceModal
          open={resourceModalOpen}
          onClose={() => setResourceModalOpen(false)}
          onAdd={(payload) => onAddResource(selectedGroup.id, payload)}
        />

        <InviteFriendsModal
          open={inviteModalOpen}
          group={selectedGroup}
          users={users}
          currentUserId={currentUser.id}
          onClose={() => setInviteModalOpen(false)}
          onInvite={(friendId) => onInviteFriend(selectedGroup.id, friendId)}
        />

        <ModerationModal
          open={moderationModalOpen}
          group={selectedGroup}
          pendingMembers={pendingMembers}
          pendingPosts={pendingPosts}
          onClose={() => setModerationModalOpen(false)}
          onApproveMember={(uid) => onApproveMember(selectedGroup.id, uid)}
          onDeclineMember={(uid) => onDeclineOrRemoveMember(selectedGroup.id, uid, false)}
          onApprovePost={onApprovePendingPost}
          onDeclinePost={onDeclinePendingPost}
          onOpenSettings={() => setEditModalOpen(true)}
        />
      </section>
    );
  }

  // DISCOVERY VIEW
  return (
    <section className="max-w-[1080px] mx-auto px-3 sm:px-6 py-5 sm:py-7 space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="font-display font-bold text-2xl text-[var(--cx-text)]">Communities</h1>
          <p className="text-xs sm:text-sm text-[var(--cx-text-secondary)]">
            Join focused creator guilds, live topic channels, workshops, and study hubs
          </p>
        </div>

        <button
          type="button"
          onClick={() => setCreateModalOpen(true)}
          className="min-h-[42px] px-4 rounded-xl bg-gradient-to-r from-[#06B6D4] to-[#0891B2] hover:brightness-110 text-white text-xs sm:text-sm font-semibold inline-flex items-center gap-1.5 cursor-pointer"
        >
          <Plus className="w-4 h-4" />
          <span>Create Community</span>
        </button>
      </div>

      {/* Discovery Search + Filter Row */}
      <div className="space-y-3">
        <div className="flex items-center gap-2.5 rounded-2xl bg-[var(--cx-surface)] border border-[var(--cx-border)] focus-within:border-cyan-400/50 px-3.5 min-h-[44px]">
          <Search className="w-4 h-4 text-[var(--cx-text-secondary)] shrink-0" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search communities by name, topic, or category..."
            className="w-full bg-transparent text-sm text-[var(--cx-text)] placeholder-[var(--cx-text-secondary)] outline-none"
          />
          {searchQuery && (
            <button
              type="button"
              onClick={() => setSearchQuery('')}
              className="text-xs font-medium text-[#22D3EE] hover:underline cursor-pointer shrink-0"
            >
              Clear
            </button>
          )}
        </div>

        <div className="flex items-center gap-1.5 overflow-x-auto cx-scroll pb-1">
          {DISCOVERY_FILTERS.map((f) => {
            const active = activeFilter === f.id;
            return (
              <button
                key={f.id}
                type="button"
                onClick={() => setActiveFilter(f.id)}
                className={`min-h-[36px] px-3.5 rounded-xl border text-xs font-semibold whitespace-nowrap transition-colors cursor-pointer ${
                  active
                    ? 'bg-[#06B6D4]/15 border-cyan-400/50 text-[#22D3EE]'
                    : 'bg-[var(--cx-surface)] border-[var(--cx-border)] text-[var(--cx-text-secondary)] hover:text-[var(--cx-text)]'
                }`}
              >
                {f.label}
              </button>
            );
          })}
        </div>
      </div>

      {/* Communities Grid */}
      {filteredGroups.length === 0 ? (
        <div className="rounded-2xl bg-[var(--cx-surface)] border border-[var(--cx-border)] p-10 text-center space-y-2">
          <UsersRound className="w-8 h-8 text-[#22D3EE] mx-auto opacity-75" />
          <div className="text-sm font-semibold text-[var(--cx-text)]">
            No communities match your search
          </div>
          <p className="text-xs text-[var(--cx-text-secondary)]">
            Try another keyword or create a new Corex community for this topic.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {filteredGroups.map((grp) => {
            const membership = getMembershipState(grp);
            const isCreator = grp.creatorId === currentUser.id;
            const unread = grp.unreadActivityCount || 0;
            const accent = grp.accentColor || '#06B6D4';

            return (
              <div
                key={grp.id}
                className="rounded-2xl bg-[var(--cx-surface)] border border-[var(--cx-border)] hover:border-cyan-400/35 transition-colors overflow-hidden flex flex-col justify-between"
              >
                <div>
                  <button
                    type="button"
                    onClick={() => onSelectGroup(grp.id)}
                    className="w-full h-36 bg-[#090A0F] overflow-hidden block relative cursor-pointer group"
                  >
                    <img
                      src={grp.coverUrl}
                      alt={grp.name}
                      referrerPolicy="no-referrer"
                      className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                    />
                    <div className="absolute inset-0 bg-gradient-to-t from-[#090A0F]/85 via-black/20 to-transparent" />

                    {/* Top-right Unread Activity Counter */}
                    {unread > 0 && (
                      <span className="absolute top-2.5 right-2.5 min-w-[22px] h-[22px] px-1.5 rounded-full bg-[#06B6D4] text-[#090A0F] text-[10px] font-bold flex items-center justify-center tabular-nums shadow">
                        {unread} new
                      </span>
                    )}

                    {/* Bottom-left Icon Emblem */}
                    <div
                      className="absolute bottom-2.5 left-3 w-10 h-10 rounded-xl bg-[#10121A]/90 backdrop-blur-md border border-white/15 flex items-center justify-center text-lg shadow-lg"
                      style={{ boxShadow: `0 4px 16px ${accent}33` }}
                    >
                      {grp.icon || '⚡'}
                    </div>
                  </button>

                  <div className="p-4 space-y-1.5">
                    <div className="flex items-center gap-1.5 text-xs text-[#22D3EE] font-medium tabular-nums truncate">
                      <span>{grp.category}</span>
                      <span aria-hidden="true">·</span>
                      <span className="inline-flex items-center gap-1">
                        {grp.privacy === 'private' ? (
                          <>
                            <Lock className="w-3 h-3" /> Private
                          </>
                        ) : (
                          'Public'
                        )}
                      </span>
                      <span aria-hidden="true">·</span>
                      <span>{grp.membersCount.toLocaleString()} members</span>
                    </div>

                    <button
                      type="button"
                      onClick={() => onSelectGroup(grp.id)}
                      className="font-display font-bold text-base text-[var(--cx-text)] hover:text-[#22D3EE] text-left cursor-pointer block truncate w-full"
                    >
                      {grp.name}
                    </button>

                    <p className="text-xs text-[var(--cx-text-secondary)] line-clamp-2 leading-relaxed">
                      {grp.description}
                    </p>
                  </div>
                </div>

                <div className="p-4 pt-0 flex gap-2">
                  <button
                    type="button"
                    onClick={() => onSelectGroup(grp.id)}
                    className="flex-1 min-h-[38px] rounded-xl bg-[var(--cx-input-bg)] border border-[var(--cx-border)] hover:border-white/25 text-xs font-semibold text-[var(--cx-text)] cursor-pointer"
                  >
                    Open Space
                  </button>

                  {isCreator ? (
                    <button
                      type="button"
                      onClick={() => onSelectGroup(grp.id)}
                      className="min-h-[38px] px-3.5 rounded-xl bg-[#06B6D4]/15 text-[#22D3EE] border border-cyan-400/30 text-xs font-semibold cursor-pointer"
                    >
                      Admin
                    </button>
                  ) : (
                    <button
                      type="button"
                      onClick={() => onToggleJoin(grp.id)}
                      className={`min-h-[38px] px-3.5 rounded-xl text-xs font-semibold cursor-pointer ${
                        membership === 'active'
                          ? 'bg-[#06B6D4]/15 text-[#22D3EE] border border-cyan-400/30'
                          : membership === 'pending'
                          ? 'bg-amber-500/15 text-amber-300 border border-amber-400/35'
                          : 'bg-gradient-to-r from-[#06B6D4] to-[#0891B2] text-white'
                      }`}
                    >
                      {membership === 'active'
                        ? 'Joined'
                        : membership === 'pending'
                        ? 'Pending'
                        : grp.privacy === 'private'
                        ? 'Request'
                        : 'Join'}
                    </button>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}

      <CreateOrEditCommunityModal
        open={createModalOpen}
        mode="create"
        onClose={() => setCreateModalOpen(false)}
        onSubmit={onCreateGroup}
      />
    </section>
  );
}
