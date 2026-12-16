import { useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowLeft,
  Bell,
  BellOff,
  Check,
  ChevronDown,
  ChevronRight,
  Image as ImageIcon,
  Info,
  MessageCirclePlus,
  Mic,
  MicOff,
  MoreHorizontal,
  Music,
  Palette,
  Pause,
  Phone,
  PhoneCall,
  PhoneOff,
  Play,
  Plus,
  Reply,
  Search,
  Send,
  Smile,
  Square,
  Sticker,
  Trash2,
  User as UserIcon,
  Users,
  Video,
  VideoOff,
  X,
} from 'lucide-react';
import { collection, limit, onSnapshot, query, where } from 'firebase/firestore';
import {
  GALLERY_PRESETS,
  MESSAGE_REACTIONS,
  MESSENGER_NOTE_SONGS,
  MESSENGER_QUICK_EMOJIS,
  MESSENGER_STICKERS,
  MESSENGER_THEMES,
  NOTE_EMOJIS,
} from '../constants/assets';
import { db, handleFirestoreError, OperationType } from '../firebase';
import {
  createGroupConversation,
  deleteMessengerNote,
  ensureConversation,
  formatRelativeTime,
  markConversationRead,
  reactToMessage,
  saveMessengerNote,
  sendRichChatMessage,
  setConversationTyping,
  unsendChatMessage,
  updateConversationCustomization,
} from '../services/fbService';
import { MAX_LENGTHS, type ChatMessage, type Conversation, type MessengerNote, type UserProfile } from '../types';
import { Avatar } from './Avatar';

interface MessengerViewProps {
  currentUser: UserProfile;
  allUsers: UserProfile[];
  usersMap: Record<string, UserProfile>;
  conversations: Conversation[];
  notes: MessengerNote[];
  initialConversationId?: string | null;
  initialTargetUser?: UserProfile | null;
  onViewProfile: (uid: string) => void;
}

function formatDuration(sec: number): string {
  const s = Math.max(0, Math.floor(sec));
  const m = Math.floor(s / 60);
  const rem = s % 60;
  return `${m}:${rem.toString().padStart(2, '0')}`;
}

const COMPOSER_EMOJIS = ['😀', '😂', '🥰', '😍', '🤩', '😭', '🙏', '🔥', '❤️', '🎉', '👏', '💯', '☕', '✨', '👌', '🤝'];

export function MessengerView({
  currentUser,
  allUsers,
  usersMap,
  conversations,
  notes,
  initialConversationId,
  initialTargetUser,
  onViewProfile,
}: MessengerViewProps) {
  const [selectedConvId, setSelectedConvId] = useState<string | null>(initialConversationId || null);
  const [mobileShowThread, setMobileShowThread] = useState(Boolean(initialConversationId || initialTargetUser));
  const [showInfoPanel, setShowInfoPanel] = useState(true);
  const [filterTab, setFilterTab] = useState<'all' | 'unread' | 'groups'>('all');
  const [sidebarSearch, setSidebarSearch] = useState('');

  // Messenger Notes State
  const [noteComposerOpen, setNoteComposerOpen] = useState(false);
  const [noteDraftText, setNoteDraftText] = useState('');
  const [noteDraftEmoji, setNoteDraftEmoji] = useState<string>(NOTE_EMOJIS[0]);
  const [noteDraftMusic, setNoteDraftMusic] = useState('');
  const [savingNote, setSavingNote] = useState(false);
  const [viewingNote, setViewingNote] = useState<MessengerNote | null>(null);
  const [noteReplyText, setNoteReplyText] = useState('');
  const [sendingNoteReply, setSendingNoteReply] = useState(false);

  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [text, setText] = useState('');
  const [sending, setSending] = useState(false);
  const [replyTo, setReplyTo] = useState<{ id: string; text: string; sender: string } | null>(null);

  // Composer Popovers
  const [activePopover, setActivePopover] = useState<'none' | 'sticker' | 'photo' | 'emoji'>('none');
  const [stickerCategory, setStickerCategory] = useState<'Mood' | 'Vibes' | 'Celebrate'>('Mood');
  const [customPhotoUrl, setCustomPhotoUrl] = useState('');
  const [reactMenuMsgId, setReactMenuMsgId] = useState<string | null>(null);
  const [lightboxUrl, setLightboxUrl] = useState<string | null>(null);

  // Voice Note Recording & Playback
  const [isRecording, setIsRecording] = useState(false);
  const [recordingSec, setRecordingSec] = useState(0);
  const [playingVoiceId, setPlayingVoiceId] = useState<string | null>(null);
  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const recordingStreamRef = useRef<MediaStream | null>(null);
  const localVoiceUrlsRef = useRef<Record<string, string>>({});
  const audioElemRef = useRef<HTMLAudioElement | null>(null);

  // Right Info Panel State
  const [threadSearchOpen, setThreadSearchOpen] = useState(false);
  const [threadSearchQuery, setThreadSearchQuery] = useState('');
  const [highlightedMsgId, setHighlightedMsgId] = useState<string | null>(null);
  const [customizeOpen, setCustomizeOpen] = useState(true);
  const [nicknamesModalOpen, setNicknamesModalOpen] = useState(false);
  const [draftNicknames, setDraftNicknames] = useState<Record<string, string>>({});
  const [draftGroupName, setDraftGroupName] = useState('');

  // New Chat / Group Modal
  const [newChatOpen, setNewChatOpen] = useState(false);
  const [newChatMode, setNewChatMode] = useState<'direct' | 'group'>('direct');
  const [newGroupName, setNewGroupName] = useState('');
  const [selectedMemberIds, setSelectedMemberIds] = useState<string[]>([]);
  const [modalUserSearch, setModalUserSearch] = useState('');
  const [creatingGroup, setCreatingGroup] = useState(false);

  // Call Overlay State
  const [activeCall, setActiveCall] = useState<{
    mode: 'audio' | 'video';
    status: 'ringing' | 'connected';
    durationSec: number;
    micMuted: boolean;
    camOff: boolean;
  } | null>(null);
  const callVideoRef = useRef<HTMLVideoElement | null>(null);
  const callStreamRef = useRef<MediaStream | null>(null);

  const endRef = useRef<HTMLDivElement>(null);
  const typingTimeoutRef = useRef<number | null>(null);

  // Sync external initialTargetUser into conversation selection
  useEffect(() => {
    if (!initialTargetUser) return;
    let cancelled = false;
    ensureConversation(currentUser, initialTargetUser)
      .then((cid) => {
        if (!cancelled && cid) {
          setSelectedConvId(cid);
          setMobileShowThread(true);
        }
      })
      .catch(() => {});
    return () => {
      cancelled = true;
    };
  }, [initialTargetUser?.uid, currentUser.uid]);

  useEffect(() => {
    if (initialConversationId) {
      setSelectedConvId(initialConversationId);
      setMobileShowThread(true);
    }
  }, [initialConversationId]);

  // Auto-select first conversation if none selected
  useEffect(() => {
    if (!selectedConvId && conversations.length > 0) {
      setSelectedConvId(conversations[0].id);
    }
  }, [conversations, selectedConvId]);

  const activeConv = useMemo(
    () => conversations.find((c) => c.id === selectedConvId) || null,
    [conversations, selectedConvId]
  );

  // Subscribe to messages of active conversation (no orderBy paired with where)
  useEffect(() => {
    if (!activeConv?.id) {
      setMessages([]);
      return;
    }
    const convId = activeConv.id;
    const q = query(
      collection(db, 'conversations', convId, 'messages'),
      where('conversationId', '==', convId),
      limit(150)
    );
    const unsub = onSnapshot(
      q,
      (snap) => {
        const list = snap.docs.map((d) => ({ id: d.id, ...d.data() } as ChatMessage));
        list.sort((a, b) => (a.createdAt?.toMillis?.() ?? 0) - (b.createdAt?.toMillis?.() ?? 0));
        setMessages(list);
      },
      (err) => handleFirestoreError(err, OperationType.LIST, `conversations/${convId}/messages`)
    );
    return unsub;
  }, [activeConv?.id]);

  // Mark read receipts cleanly when messages arrive in open thread
  useEffect(() => {
    if (!activeConv || messages.length === 0) return;
    const hasUnreadConv = Boolean(activeConv.unreadBy?.[currentUser.uid]);
    const hasUnseenMsgs = messages.some(
      (m) => m.senderId !== currentUser.uid && !m.seenBy?.[currentUser.uid]
    );
    if (hasUnreadConv || hasUnseenMsgs) {
      markConversationRead(activeConv, currentUser.uid, messages);
    }
  }, [activeConv?.id, activeConv?.unreadBy?.[currentUser.uid], messages.length, currentUser.uid]);

  // Auto scroll when message count grows
  useEffect(() => {
    if (!highlightedMsgId) {
      setTimeout(() => endRef.current?.scrollIntoView({ behavior: 'smooth' }), 40);
    }
  }, [messages.length, activeConv?.id]);

  // Voice recording timer
  useEffect(() => {
    if (!isRecording) return;
    const id = window.setInterval(() => {
      setRecordingSec((s) => Math.min(300, s + 1));
    }, 1000);
    return () => window.clearInterval(id);
  }, [isRecording]);

  // Call ringing & timer lifecycle
  useEffect(() => {
    if (!activeCall) return;
    if (activeCall.status === 'ringing') {
      const t = window.setTimeout(() => {
        setActiveCall((prev) => (prev ? { ...prev, status: 'connected' } : null));
      }, 1800);
      return () => window.clearTimeout(t);
    }
    const interval = window.setInterval(() => {
      setActiveCall((prev) => (prev ? { ...prev, durationSec: prev.durationSec + 1 } : null));
    }, 1000);
    return () => window.clearInterval(interval);
  }, [activeCall?.status]);

  // Clean up media streams on unmount
  useEffect(() => {
    return () => {
      if (recordingStreamRef.current) {
        recordingStreamRef.current.getTracks().forEach((t) => t.stop());
      }
      if (callStreamRef.current) {
        callStreamRef.current.getTracks().forEach((t) => t.stop());
      }
      if (audioElemRef.current) {
        audioElemRef.current.pause();
      }
    };
  }, []);

  function getConversationDisplay(conv: Conversation) {
    const otherIds = conv.participants.filter((pid) => pid !== currentUser.uid);
    const firstOtherId = otherIds[0] || currentUser.uid;
    const firstOtherUser = usersMap[firstOtherId];

    if (conv.isGroup) {
      const title =
        conv.groupName ||
        otherIds
          .map((pid) => conv.nicknames?.[pid] || usersMap[pid]?.displayName || conv.participantNames?.[pid] || 'User')
          .slice(0, 3)
          .join(', ') ||
        'Group Chat';
      const anyOnline = otherIds.some((pid) => usersMap[pid]?.isOnline);
      return {
        title,
        subtitle: `${conv.participants.length} members`,
        photo: conv.participantPhotos?.[firstOtherId] || firstOtherUser?.photoURL || '',
        secondPhoto: otherIds[1] ? conv.participantPhotos?.[otherIds[1]] || usersMap[otherIds[1]]?.photoURL || '' : '',
        online: anyOnline,
        otherId: firstOtherId,
        otherIds,
      };
    }

    const customNick = conv.nicknames?.[firstOtherId];
    const baseName = firstOtherUser?.displayName || conv.participantNames?.[firstOtherId] || 'User';
    return {
      title: customNick || baseName,
      subtitle: firstOtherUser?.isOnline ? 'Active now' : 'Messenger',
      photo: firstOtherUser?.photoURL || conv.participantPhotos?.[firstOtherId] || '',
      secondPhoto: '',
      online: Boolean(firstOtherUser?.isOnline),
      otherId: firstOtherId,
      otherIds,
    };
  }

  function getSenderDisplayName(conv: Conversation, senderId: string) {
    if (conv.nicknames?.[senderId]) return conv.nicknames[senderId];
    if (senderId === currentUser.uid) return currentUser.displayName;
    return usersMap[senderId]?.displayName || conv.participantNames?.[senderId] || 'User';
  }

  const otherUsers = useMemo(
    () => allUsers.filter((u) => u.uid !== currentUser.uid),
    [allUsers, currentUser.uid]
  );

  const filteredConversations = useMemo(() => {
    const q = sidebarSearch.trim().toLowerCase();
    return conversations.filter((conv) => {
      if (filterTab === 'unread' && !conv.unreadBy?.[currentUser.uid]) return false;
      if (filterTab === 'groups' && !conv.isGroup) return false;
      if (!q) return true;
      const meta = getConversationDisplay(conv);
      return (
        meta.title.toLowerCase().includes(q) ||
        (conv.lastMessage || '').toLowerCase().includes(q)
      );
    });
  }, [conversations, filterTab, sidebarSearch, currentUser.uid, usersMap]);

  const activeThemeColor = activeConv?.themeColor || '#0084FF';
  const activeQuickEmoji = activeConv?.quickEmoji || '👍';

  const typingParticipants = useMemo(() => {
    if (!activeConv?.typingBy) return [];
    return activeConv.participants.filter(
      (pid) => pid !== currentUser.uid && Boolean(activeConv.typingBy?.[pid])
    );
  }, [activeConv?.typingBy, activeConv?.participants, currentUser.uid]);

  const sharedImages = useMemo(
    () => messages.filter((m) => !m.deleted && m.msgType === 'image' && m.mediaUrl),
    [messages]
  );

  const searchedMessages = useMemo(() => {
    const q = threadSearchQuery.trim().toLowerCase();
    if (!q) return [];
    return messages.filter((m) => !m.deleted && m.text.toLowerCase().includes(q));
  }, [messages, threadSearchQuery]);

  const latestMyMsgId = useMemo(() => {
    for (let i = messages.length - 1; i >= 0; i--) {
      if (messages[i].senderId === currentUser.uid && !messages[i].deleted) {
        return messages[i].id;
      }
    }
    return null;
  }, [messages, currentUser.uid]);

  function handleComposerChange(val: string) {
    setText(val);
    if (!activeConv) return;
    const shouldType = val.trim().length > 0;
    if (typingTimeoutRef.current) {
      window.clearTimeout(typingTimeoutRef.current);
    }
    if (shouldType && !activeConv.typingBy?.[currentUser.uid]) {
      setConversationTyping(activeConv, currentUser.uid, true);
    } else if (!shouldType && activeConv.typingBy?.[currentUser.uid]) {
      setConversationTyping(activeConv, currentUser.uid, false);
    }
    if (shouldType) {
      typingTimeoutRef.current = window.setTimeout(() => {
        setConversationTyping(activeConv, currentUser.uid, false);
      }, 3000);
    }
  }

  async function handleSendText(overrideText?: string) {
    if (!activeConv || sending) return;
    const val = (overrideText ?? text).trim();
    if (!val) return;
    setSending(true);
    if (!overrideText) setText('');
    setActivePopover('none');
    const replyPayload = replyTo ? { ...replyTo } : undefined;
    setReplyTo(null);
    if (typingTimeoutRef.current) window.clearTimeout(typingTimeoutRef.current);

    try {
      await sendRichChatMessage(activeConv, currentUser, {
        text: val,
        msgType: 'text',
        replyTo: replyPayload,
      });
    } finally {
      setSending(false);
    }
  }

  async function handleSendSticker(emoji: string, label: string) {
    if (!activeConv || sending) return;
    setSending(true);
    setActivePopover('none');
    const replyPayload = replyTo ? { ...replyTo } : undefined;
    setReplyTo(null);
    try {
      await sendRichChatMessage(activeConv, currentUser, {
        text: `${emoji} ${label}`,
        msgType: 'sticker',
        replyTo: replyPayload,
      });
    } finally {
      setSending(false);
    }
  }

  async function handleSendPhoto(url: string) {
    const clean = url.trim();
    if (!activeConv || !clean || sending) return;
    setSending(true);
    setActivePopover('none');
    setCustomPhotoUrl('');
    const replyPayload = replyTo ? { ...replyTo } : undefined;
    setReplyTo(null);
    try {
      await sendRichChatMessage(activeConv, currentUser, {
        text: 'Photo attachment',
        msgType: 'image',
        mediaUrl: clean,
        replyTo: replyPayload,
      });
    } finally {
      setSending(false);
    }
  }

  async function startVoiceRecording() {
    if (isRecording) return;
    setRecordingSec(0);
    setIsRecording(true);
    setActivePopover('none');
    try {
      if (navigator.mediaDevices?.getUserMedia) {
        const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
        recordingStreamRef.current = stream;
        const recorder = new MediaRecorder(stream);
        const chunks: BlobPart[] = [];
        recorder.ondataavailable = (ev) => {
          if (ev.data.size > 0) chunks.push(ev.data);
        };
        recorder.onstop = () => {
          const blob = new Blob(chunks, { type: 'audio/webm' });
          const blobUrl = URL.createObjectURL(blob);
          localVoiceUrlsRef.current['latest'] = blobUrl;
        };
        recorder.start();
        mediaRecorderRef.current = recorder;
      }
    } catch {
      // Fallback gracefully to timer-based voice note if mic permission unavailable
    }
  }

  function cancelVoiceRecording() {
    setIsRecording(false);
    setRecordingSec(0);
    if (mediaRecorderRef.current && mediaRecorderRef.current.state !== 'inactive') {
      mediaRecorderRef.current.stop();
    }
    if (recordingStreamRef.current) {
      recordingStreamRef.current.getTracks().forEach((t) => t.stop());
      recordingStreamRef.current = null;
    }
  }

  async function stopAndSendVoice() {
    if (!activeConv) {
      cancelVoiceRecording();
      return;
    }
    const dur = Math.max(1, recordingSec);
    if (mediaRecorderRef.current && mediaRecorderRef.current.state !== 'inactive') {
      mediaRecorderRef.current.stop();
    }
    if (recordingStreamRef.current) {
      recordingStreamRef.current.getTracks().forEach((t) => t.stop());
      recordingStreamRef.current = null;
    }
    setIsRecording(false);
    setRecordingSec(0);
    const replyPayload = replyTo ? { ...replyTo } : undefined;
    setReplyTo(null);

    await sendRichChatMessage(activeConv, currentUser, {
      text: `Voice message (${formatDuration(dur)})`,
      msgType: 'voice',
      audioDurationSec: dur,
      replyTo: replyPayload,
    });
  }

  function togglePlayVoice(msg: ChatMessage) {
    if (playingVoiceId === msg.id) {
      setPlayingVoiceId(null);
      if (audioElemRef.current) audioElemRef.current.pause();
      return;
    }
    setPlayingVoiceId(msg.id);
    const durMs = Math.max(1500, (msg.audioDurationSec || 2) * 1000);
    // Synthesize a gentle chime/audio playback preview via Web Audio API so voice note feels tangible
    try {
      const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (AudioCtx) {
        const ctx = new AudioCtx();
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(440, ctx.currentTime);
        osc.frequency.exponentialRampToValueAtTime(587.33, ctx.currentTime + 0.18);
        gain.gain.setValueAtTime(0.06, ctx.currentTime);
        gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.35);
        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.start();
        osc.stop(ctx.currentTime + 0.35);
      }
    } catch {
      // ignore if audio context blocked
    }
    window.setTimeout(() => {
      setPlayingVoiceId((curr) => (curr === msg.id ? null : curr));
    }, Math.min(durMs, 5000));
  }

  async function startCall(mode: 'audio' | 'video') {
    if (!activeConv) return;
    setActiveCall({
      mode,
      status: 'ringing',
      durationSec: 0,
      micMuted: false,
      camOff: mode === 'audio',
    });
    if (mode === 'video' && navigator.mediaDevices?.getUserMedia) {
      try {
        const stream = await navigator.mediaDevices.getUserMedia({ video: true, audio: false });
        callStreamRef.current = stream;
        if (callVideoRef.current) {
          callVideoRef.current.srcObject = stream;
        }
      } catch {
        // Fallback smoothly to avatar preview if camera blocked
      }
    }
  }

  async function endCall() {
    if (!activeCall) return;
    const snapshot = { ...activeCall };
    setActiveCall(null);
    if (callStreamRef.current) {
      callStreamRef.current.getTracks().forEach((t) => t.stop());
      callStreamRef.current = null;
    }
    if (activeConv) {
      const label = snapshot.mode === 'video' ? 'Video call' : 'Audio call';
      const detail =
        snapshot.status === 'connected' && snapshot.durationSec > 0
          ? `${label} · ${formatDuration(snapshot.durationSec)}`
          : `${label} · Ended`;
      await sendRichChatMessage(activeConv, currentUser, {
        text: detail,
        msgType: 'call',
        audioDurationSec: snapshot.durationSec,
      });
    }
  }

  async function handleStartDirectChat(user: UserProfile) {
    const cid = await ensureConversation(currentUser, user);
    setSelectedConvId(cid);
    setMobileShowThread(true);
    setNewChatOpen(false);
    setSidebarSearch('');
  }

  async function handleCreateGroupChat() {
    if (creatingGroup || selectedMemberIds.length === 0) return;
    setCreatingGroup(true);
    try {
      const members = selectedMemberIds
        .map((uid) => usersMap[uid])
        .filter((u): u is UserProfile => Boolean(u));
      const cid = await createGroupConversation(currentUser, members, newGroupName);
      setSelectedConvId(cid);
      setMobileShowThread(true);
      setNewChatOpen(false);
      setNewGroupName('');
      setSelectedMemberIds([]);
    } finally {
      setCreatingGroup(false);
    }
  }

  function openCustomizeNames() {
    if (!activeConv) return;
    setDraftNicknames({ ...(activeConv.nicknames || {}) });
    setDraftGroupName(activeConv.groupName || '');
    setNicknamesModalOpen(true);
  }

  async function saveCustomizeNames() {
    if (!activeConv) return;
    const cleaned: Record<string, string> = {};
    Object.entries(draftNicknames).forEach(([k, v]) => {
      const trimmed = v.trim().slice(0, MAX_LENGTHS.DISPLAY_NAME);
      if (trimmed) cleaned[k] = trimmed;
    });
    await updateConversationCustomization(activeConv.id, {
      nicknames: cleaned,
      ...(activeConv.isGroup && draftGroupName.trim() ? { groupName: draftGroupName.trim() } : {}),
    });
    setNicknamesModalOpen(false);
  }

  const activeMeta = activeConv ? getConversationDisplay(activeConv) : null;
  const isMuted = Boolean(activeConv?.mutedBy?.[currentUser.uid]);

  return (
    <div className="h-[calc(100vh-6.5rem)] md:h-[calc(100vh-3.5rem)] bg-white dark:bg-[#1C1D1E] flex overflow-hidden border-t border-[#E4E6EB] dark:border-[#3E4042]">
      {/* COLUMN 1: CHATS SIDEBAR */}
      <aside
        className={`${
          mobileShowThread ? 'hidden md:flex' : 'flex'
        } w-full md:w-[330px] lg:w-[360px] shrink-0 border-r border-[#E4E6EB] dark:border-[#3E4042] flex-col bg-white dark:bg-[#242526]`}
      >
        {/* Top Header */}
        <div className="px-4 pt-3.5 pb-2 flex items-center justify-between gap-2">
          <h1 className="font-display font-bold text-2xl text-[#050505] dark:text-[#E4E6EB]">
            Chats
          </h1>
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => {
                setNewChatMode('group');
                setNewChatOpen(true);
              }}
              title="Create Group Chat"
              className="w-9 h-9 rounded-full bg-[#F0F2F5] dark:bg-[#3A3B3C] hover:brightness-95 text-[#050505] dark:text-[#E4E6EB] flex items-center justify-center cursor-pointer"
            >
              <Users className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={() => {
                setNewChatMode('direct');
                setNewChatOpen(true);
              }}
              title="New Message"
              className="w-9 h-9 rounded-full bg-[#F0F2F5] dark:bg-[#3A3B3C] hover:brightness-95 text-[#050505] dark:text-[#E4E6EB] flex items-center justify-center cursor-pointer"
            >
              <MessageCirclePlus className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Search Input */}
        <div className="px-4 pb-2.5">
          <div className="flex items-center gap-2 bg-[#F0F2F5] dark:bg-[#3A3B3C] rounded-full px-3.5 h-9">
            <Search className="w-4 h-4 text-[#65676B] dark:text-[#B0B3B8] shrink-0" />
            <input
              type="text"
              value={sidebarSearch}
              onChange={(e) => setSidebarSearch(e.target.value)}
              placeholder="Search Messenger"
              className="bg-transparent border-none outline-none text-sm text-[#050505] dark:text-[#E4E6EB] placeholder-[#65676B] dark:placeholder-[#B0B3B8] w-full"
            />
            {sidebarSearch && (
              <button
                type="button"
                onClick={() => setSidebarSearch('')}
                className="text-[#65676B] hover:text-[#050505] cursor-pointer"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            )}
          </div>
        </div>

        {/* Filter Segmented Tabs */}
        <div className="px-4 pb-2.5 flex items-center gap-1.5">
          {([
            { id: 'all', label: 'Inbox' },
            { id: 'unread', label: 'Unread' },
            { id: 'groups', label: 'Communities & Groups' },
          ] as const).map((tab) => {
            const active = filterTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setFilterTab(tab.id)}
                className={`px-3 py-1.5 rounded-full text-xs font-semibold transition-colors cursor-pointer ${
                  active
                    ? 'bg-[#E7F3FF] dark:bg-[#263951] text-[#1877F2]'
                    : 'text-[#65676B] dark:text-[#B0B3B8] hover:bg-[#F2F3F5] dark:hover:bg-[#3A3B3C]'
                }`}
              >
                {tab.label}
              </button>
            );
          })}
        </div>

        {/* Messenger Notes & Active Contacts Strip */}
        {!sidebarSearch && (
          <div className="px-3 pt-1 pb-3 border-b border-[#E4E6EB] dark:border-[#3E4042]">
            <div className="flex items-end gap-3 overflow-x-auto fb-scroll pt-7 pb-1 px-1">
              {(() => {
                const notesMap: Record<string, MessengerNote> = {};
                notes.forEach((n) => {
                  notesMap[n.uid] = n;
                });
                const myNote = notesMap[currentUser.uid] || null;
                const sortedPeers = [...otherUsers].sort((a, b) => {
                  const aHas = notesMap[a.uid] ? 1 : 0;
                  const bHas = notesMap[b.uid] ? 1 : 0;
                  if (aHas !== bHas) return bHas - aHas;
                  return (b.isOnline ? 1 : 0) - (a.isOnline ? 1 : 0);
                });

                return (
                  <>
                    {/* Your Note Bubble Slot */}
                    <button
                      type="button"
                      onClick={() => {
                        setNoteDraftText(myNote?.text || '');
                        setNoteDraftEmoji(myNote?.emoji || NOTE_EMOJIS[0]);
                        setNoteDraftMusic(myNote?.musicTrack || '');
                        setNoteComposerOpen(true);
                      }}
                      className="relative flex flex-col items-center gap-1 w-16 shrink-0 group cursor-pointer"
                    >
                      <div className="absolute -top-7 left-1/2 -translate-x-1/2 z-10 w-[72px] px-2 py-1 rounded-2xl bg-white dark:bg-[#3A3B3C] shadow-md border border-[#E4E6EB] dark:border-[#4E4F50] text-[10px] leading-tight text-center text-[#050505] dark:text-[#E4E6EB]">
                        {myNote ? (
                          <span className="line-clamp-2 font-medium">
                            {myNote.emoji ? `${myNote.emoji} ` : ''}
                            {myNote.text}
                          </span>
                        ) : (
                          <span className="text-[#65676B] dark:text-[#B0B3B8] font-medium">
                            Note...
                          </span>
                        )}
                        <span className="absolute -bottom-1 left-4 w-2 h-2 rounded-full bg-white dark:bg-[#3A3B3C] border-b border-r border-[#E4E6EB] dark:border-[#4E4F50]" />
                      </div>

                      <div className="relative">
                        <Avatar src={currentUser.photoURL} name={currentUser.displayName} size="lg" />
                        <span className="absolute -bottom-0.5 -right-0.5 w-5 h-5 rounded-full bg-[#1877F2] text-white border-2 border-white dark:border-[#242526] flex items-center justify-center">
                          <Plus className="w-3 h-3" />
                        </span>
                      </div>
                      <span className="text-[11px] font-medium text-[#65676B] dark:text-[#B0B3B8] truncate w-full text-center">
                        Your note
                      </span>
                    </button>

                    {/* Friends / Users Notes & Active Strip */}
                    {sortedPeers.slice(0, 12).map((u) => {
                      const peerNote = notesMap[u.uid];
                      return (
                        <button
                          key={u.uid}
                          type="button"
                          onClick={() => {
                            if (peerNote) {
                              setViewingNote(peerNote);
                              setNoteReplyText('');
                            } else {
                              handleStartDirectChat(u);
                            }
                          }}
                          className="relative flex flex-col items-center gap-1 w-16 shrink-0 group cursor-pointer"
                        >
                          {peerNote && (
                            <div className="absolute -top-7 left-1/2 -translate-x-1/2 z-10 w-[76px] px-2 py-1 rounded-2xl bg-white dark:bg-[#3A3B3C] shadow-md border border-[#E4E6EB] dark:border-[#4E4F50] text-[10px] leading-tight text-center text-[#050505] dark:text-[#E4E6EB]">
                              <span className="line-clamp-2 font-medium">
                                {peerNote.musicTrack ? '🎵 ' : peerNote.emoji ? `${peerNote.emoji} ` : ''}
                                {peerNote.text}
                              </span>
                              <span className="absolute -bottom-1 left-4 w-2 h-2 rounded-full bg-white dark:bg-[#3A3B3C] border-b border-r border-[#E4E6EB] dark:border-[#4E4F50]" />
                            </div>
                          )}

                          <Avatar src={u.photoURL} name={u.displayName} size="lg" online={u.isOnline} />
                          <span className="text-[11px] text-[#65676B] dark:text-[#B0B3B8] group-hover:text-[#050505] dark:group-hover:text-[#E4E6EB] truncate w-full text-center">
                            {u.displayName.split(' ')[0]}
                          </span>
                        </button>
                      );
                    })}
                  </>
                );
              })()}
            </div>
          </div>
        )}

        {/* Conversation List */}
        <div className="flex-1 overflow-y-auto fb-scroll p-2 space-y-0.5">
          {sidebarSearch.trim() && (
            <div className="px-2 pb-2">
              <div className="text-[11px] font-semibold uppercase tracking-wide text-[#65676B] dark:text-[#B0B3B8] mb-1">
                People
              </div>
              {otherUsers
                .filter((u) => u.displayName.toLowerCase().includes(sidebarSearch.trim().toLowerCase()))
                .slice(0, 4)
                .map((u) => (
                  <button
                    key={u.uid}
                    type="button"
                    onClick={() => handleStartDirectChat(u)}
                    className="w-full flex items-center gap-2.5 p-2 rounded-xl hover:bg-[#F2F3F5] dark:hover:bg-[#3A3B3C] text-left cursor-pointer"
                  >
                    <Avatar src={u.photoURL} name={u.displayName} size="sm" online={u.isOnline} />
                    <span className="text-sm font-medium text-[#050505] dark:text-[#E4E6EB] truncate">
                      {u.displayName}
                    </span>
                  </button>
                ))}
            </div>
          )}

          {filteredConversations.length === 0 ? (
            <div className="py-12 px-4 text-center space-y-2">
              <p className="text-sm font-semibold text-[#050505] dark:text-[#E4E6EB]">
                No chats found
              </p>
              <p className="text-xs text-[#65676B] dark:text-[#B0B3B8]">
                Pick a friend above or click New Message to start chatting.
              </p>
            </div>
          ) : (
            filteredConversations.map((conv) => {
              const meta = getConversationDisplay(conv);
              const isSelected = conv.id === activeConv?.id;
              const isUnread = Boolean(conv.unreadBy?.[currentUser.uid]);
              const muted = Boolean(conv.mutedBy?.[currentUser.uid]);
              const someoneTyping = conv.participants.some(
                (pid) => pid !== currentUser.uid && Boolean(conv.typingBy?.[pid])
              );

              return (
                <div
                  key={conv.id}
                  className={`group relative flex items-center gap-3 p-2.5 rounded-xl transition-colors ${
                    isSelected
                      ? 'bg-[#EBF5FF] dark:bg-[#263951]'
                      : 'hover:bg-[#F2F3F5] dark:hover:bg-[#3A3B3C]'
                  }`}
                >
                  <button
                    type="button"
                    onClick={() => {
                      setSelectedConvId(conv.id);
                      setMobileShowThread(true);
                    }}
                    className="flex items-center gap-3 flex-1 min-w-0 text-left cursor-pointer"
                  >
                    {conv.isGroup && meta.secondPhoto !== undefined ? (
                      <div className="relative w-12 h-12 shrink-0">
                        <Avatar
                          src={meta.photo}
                          name={meta.title}
                          size="sm"
                          className="absolute top-0 right-0 ring-2 ring-white dark:ring-[#242526]"
                        />
                        <Avatar
                          src={meta.secondPhoto}
                          name={meta.title}
                          size="sm"
                          className="absolute bottom-0 left-0 ring-2 ring-white dark:ring-[#242526]"
                        />
                      </div>
                    ) : (
                      <Avatar src={meta.photo} name={meta.title} size="lg" online={meta.online} />
                    )}

                    <div className="min-w-0 flex-1">
                      <div className="flex items-center justify-between gap-2">
                        <span
                          className={`text-sm truncate ${
                            isUnread
                              ? 'font-bold text-[#050505] dark:text-white'
                              : 'font-semibold text-[#050505] dark:text-[#E4E6EB]'
                          }`}
                        >
                          {meta.title}
                        </span>
                        <div className="flex items-center gap-1 shrink-0">
                          {muted && <BellOff className="w-3 h-3 text-[#65676B]" />}
                          <span className="text-[11px] text-[#65676B] dark:text-[#B0B3B8]">
                            {formatRelativeTime(conv.updatedAt)}
                          </span>
                        </div>
                      </div>
                      <div className="flex items-center justify-between gap-2 mt-0.5">
                        <p
                          className={`text-xs truncate ${
                            someoneTyping
                              ? 'font-semibold'
                              : isUnread
                              ? 'font-semibold text-[#050505] dark:text-[#E4E6EB]'
                              : 'text-[#65676B] dark:text-[#B0B3B8]'
                          }`}
                          style={someoneTyping ? { color: conv.themeColor || '#0084FF' } : undefined}
                        >
                          {someoneTyping
                            ? 'Typing...'
                            : `${conv.lastSenderId === currentUser.uid ? 'You: ' : ''}${conv.lastMessage}`}
                        </p>
                        {isUnread && (
                          <span
                            className="w-2.5 h-2.5 rounded-full shrink-0"
                            style={{ backgroundColor: conv.themeColor || '#0084FF' }}
                          />
                        )}
                      </div>
                    </div>
                  </button>

                  {/* Quick Hover Unread/Mute Toggle */}
                  <button
                    type="button"
                    title={isUnread ? 'Mark as read' : 'Mark as unread'}
                    onClick={() =>
                      updateConversationCustomization(conv.id, {
                        unreadBy: { ...(conv.unreadBy || {}), [currentUser.uid]: !isUnread },
                      })
                    }
                    className="opacity-0 group-hover:opacity-100 w-7 h-7 rounded-full bg-white dark:bg-[#242526] shadow border border-[#E4E6EB] dark:border-[#3E4042] flex items-center justify-center text-[#65676B] hover:text-[#1877F2] transition cursor-pointer shrink-0"
                  >
                    <MoreHorizontal className="w-3.5 h-3.5" />
                  </button>
                </div>
              );
            })
          )}
        </div>
      </aside>

      {/* COLUMN 2: ACTIVE CHAT THREAD */}
      <section
        className={`${
          mobileShowThread ? 'flex' : 'hidden md:flex'
        } flex-1 min-w-0 flex-col bg-white dark:bg-[#1C1D1E] relative`}
      >
        {!activeConv || !activeMeta ? (
          <div className="flex-1 flex flex-col items-center justify-center p-8 text-center space-y-3">
            <div className="w-20 h-20 rounded-full bg-[#E7F3FF] dark:bg-[#263951] text-[#0084FF] flex items-center justify-center">
              <MessageCirclePlus className="w-10 h-10" />
            </div>
            <h2 className="font-display font-bold text-xl text-[#050505] dark:text-[#E4E6EB]">
              Select a chat to start messaging
            </h2>
            <p className="text-sm text-[#65676B] dark:text-[#B0B3B8] max-w-sm">
              Send text messages, voice notes, stickers, photos, reactions, or start a live audio/video call.
            </p>
            <button
              type="button"
              onClick={() => {
                setNewChatMode('direct');
                setNewChatOpen(true);
              }}
              className="px-5 py-2.5 rounded-full bg-[#0084FF] hover:brightness-105 text-white text-sm font-semibold cursor-pointer"
            >
              Start New Conversation
            </button>
          </div>
        ) : (
          <>
            {/* Chat Thread Header */}
            <header className="h-16 px-3 sm:px-4 border-b border-[#E4E6EB] dark:border-[#3E4042] flex items-center justify-between gap-2 bg-white dark:bg-[#242526] shrink-0">
              <div className="flex items-center gap-2.5 min-w-0">
                <button
                  type="button"
                  onClick={() => setMobileShowThread(false)}
                  aria-label="Back to chats"
                  className="md:hidden w-9 h-9 rounded-full hover:bg-[#F2F3F5] dark:hover:bg-[#3A3B3C] flex items-center justify-center cursor-pointer"
                >
                  <ArrowLeft className="w-5 h-5" />
                </button>
                <button
                  type="button"
                  onClick={() => !activeConv.isGroup && onViewProfile(activeMeta.otherId)}
                  className="flex items-center gap-2.5 min-w-0 text-left cursor-pointer"
                >
                  <Avatar
                    src={activeMeta.photo}
                    name={activeMeta.title}
                    size="md"
                    online={activeMeta.online}
                  />
                  <div className="min-w-0">
                    <div className="font-semibold text-[15px] text-[#050505] dark:text-[#E4E6EB] truncate">
                      {activeMeta.title}
                    </div>
                    <div className="text-xs text-[#65676B] dark:text-[#B0B3B8] truncate">
                      {typingParticipants.length > 0
                        ? 'Typing...'
                        : activeMeta.subtitle}
                    </div>
                  </div>
                </button>
              </div>

              <div className="flex items-center gap-1 shrink-0">
                <button
                  type="button"
                  onClick={() => startCall('audio')}
                  title="Start a voice call"
                  className="w-9 h-9 rounded-full hover:bg-[#F2F3F5] dark:hover:bg-[#3A3B3C] flex items-center justify-center cursor-pointer transition"
                  style={{ color: activeThemeColor }}
                >
                  <Phone className="w-5 h-5" />
                </button>
                <button
                  type="button"
                  onClick={() => startCall('video')}
                  title="Start a video call"
                  className="w-9 h-9 rounded-full hover:bg-[#F2F3F5] dark:hover:bg-[#3A3B3C] flex items-center justify-center cursor-pointer transition"
                  style={{ color: activeThemeColor }}
                >
                  <Video className="w-5 h-5" />
                </button>
                <button
                  type="button"
                  onClick={() => setShowInfoPanel(!showInfoPanel)}
                  title="Conversation information"
                  className={`w-9 h-9 rounded-full flex items-center justify-center cursor-pointer transition ${
                    showInfoPanel
                      ? 'bg-[#F2F3F5] dark:bg-[#3A3B3C]'
                      : 'hover:bg-[#F2F3F5] dark:hover:bg-[#3A3B3C]'
                  }`}
                  style={{ color: activeThemeColor }}
                >
                  <Info className="w-5 h-5" />
                </button>
              </div>
            </header>

            {/* Thread Messages List */}
            <div className="flex-1 overflow-y-auto fb-scroll px-3 sm:px-5 py-4 space-y-2.5">
              {/* Intro Profile Banner */}
              <div className="py-6 flex flex-col items-center text-center space-y-1.5">
                <Avatar src={activeMeta.photo} name={activeMeta.title} size="xl" />
                <div className="font-display font-bold text-lg text-[#050505] dark:text-[#E4E6EB]">
                  {activeMeta.title}
                </div>
                <p className="text-xs text-[#65676B] dark:text-[#B0B3B8] max-w-xs">
                  {activeConv.isGroup
                    ? `Group chat with ${activeConv.participants.length} participants on Messenger.`
                    : "You're connected on Facebook Messenger."}
                </p>
              </div>

              {messages.map((m) => {
                const mine = m.senderId === currentUser.uid;
                const senderName = getSenderDisplayName(activeConv, m.senderId);
                const senderPhoto =
                  usersMap[m.senderId]?.photoURL || activeConv.participantPhotos?.[m.senderId] || '';
                const reactionEntries = Object.entries(m.reactions || {});
                const seenOthers = activeConv.participants.filter(
                  (pid) => pid !== currentUser.uid && m.seenBy?.[pid]
                );
                const isHighlighted = highlightedMsgId === m.id;

                if (m.msgType === 'call') {
                  return (
                    <div key={m.id} className="flex justify-center my-2">
                      <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-[#F0F2F5] dark:bg-[#2F3031] text-xs font-medium text-[#65676B] dark:text-[#B0B3B8]">
                        {m.text.toLowerCase().includes('video') ? (
                          <Video className="w-3.5 h-3.5" style={{ color: activeThemeColor }} />
                        ) : (
                          <PhoneCall className="w-3.5 h-3.5" style={{ color: activeThemeColor }} />
                        )}
                        <span>{m.text}</span>
                        <span className="opacity-70">· {formatRelativeTime(m.createdAt)}</span>
                      </div>
                    </div>
                  );
                }

                return (
                  <div
                    key={m.id}
                    id={`msg-${m.id}`}
                    className={`group flex flex-col ${mine ? 'items-end' : 'items-start'} ${
                      isHighlighted ? 'ring-2 ring-amber-400 rounded-xl p-1' : ''
                    }`}
                  >
                    {!mine && activeConv.isGroup && (
                      <span className="text-[11px] text-[#65676B] dark:text-[#B0B3B8] ml-10 mb-0.5">
                        {senderName}
                      </span>
                    )}

                    <div className={`flex items-end gap-2 max-w-[85%] sm:max-w-[72%] ${mine ? 'flex-row-reverse' : 'flex-row'}`}>
                      {!mine && (
                        <Avatar src={senderPhoto} name={senderName} size="xs" className="mb-1 shrink-0" />
                      )}

                      <div className="relative flex flex-col">
                        {/* Reply Quote Snippet */}
                        {!m.deleted && m.replyToText && (
                          <div
                            className={`text-[11px] px-3 py-1.5 rounded-t-xl bg-[#F0F2F5]/80 dark:bg-[#2F3031] text-[#65676B] dark:text-[#B0B3B8] border-l-2 mb-[-6px] pb-2.5 max-w-[260px] truncate ${
                              mine ? 'self-end' : 'self-start'
                            }`}
                            style={{ borderColor: activeThemeColor }}
                          >
                            <span className="font-semibold">{m.replyToSender}: </span>
                            {m.replyToText}
                          </div>
                        )}

                        {/* Bubble Content by msgType */}
                        {m.deleted ? (
                          <div className="px-3.5 py-2 rounded-2xl border border-[#CED0D4] dark:border-[#3E4042] text-xs italic text-[#65676B] dark:text-[#B0B3B8]">
                            {mine ? 'You unsent a message' : `${senderName} unsent a message`}
                          </div>
                        ) : m.msgType === 'sticker' ? (
                          <div className="p-3 rounded-2xl bg-gradient-to-br from-[#F0F2F5] to-[#E4E6EB] dark:from-[#2F3031] dark:to-[#3A3B3C] text-center shadow-xs">
                            <div className="text-5xl leading-none mb-1">{m.text.split(' ')[0]}</div>
                            <div className="text-[11px] font-bold text-[#050505] dark:text-[#E4E6EB]">
                              {m.text.split(' ').slice(1).join(' ')}
                            </div>
                          </div>
                        ) : m.msgType === 'image' && m.mediaUrl ? (
                          <button
                            type="button"
                            onClick={() => setLightboxUrl(m.mediaUrl || null)}
                            className="overflow-hidden rounded-2xl border border-[#E4E6EB] dark:border-[#3E4042] cursor-pointer hover:brightness-95 transition"
                          >
                            <img
                              src={m.mediaUrl}
                              alt="Shared photo"
                              referrerPolicy="no-referrer"
                              className="max-w-[260px] max-h-[280px] object-cover block"
                            />
                          </button>
                        ) : m.msgType === 'voice' ? (
                          <div
                            className={`flex items-center gap-2.5 px-3.5 py-2.5 rounded-2xl min-w-[200px] ${
                              mine
                                ? 'text-white'
                                : 'bg-[#F0F2F5] dark:bg-[#3A3B3C] text-[#050505] dark:text-[#E4E6EB]'
                            }`}
                            style={mine ? { backgroundColor: activeThemeColor } : undefined}
                          >
                            <button
                              type="button"
                              onClick={() => togglePlayVoice(m)}
                              className={`w-8 h-8 rounded-full flex items-center justify-center shrink-0 cursor-pointer ${
                                mine ? 'bg-white/20 text-white' : 'bg-[#0084FF] text-white'
                              }`}
                            >
                              {playingVoiceId === m.id ? (
                                <Pause className="w-4 h-4" />
                              ) : (
                                <Play className="w-4 h-4 translate-x-[1px]" />
                              )}
                            </button>
                            <div className="flex items-center gap-0.5 flex-1 h-5">
                              {[40, 75, 55, 95, 65, 85, 45, 90, 60, 50, 80, 40].map((h, idx) => (
                                <span
                                  key={idx}
                                  className={`w-1 rounded-full transition-all ${
                                    playingVoiceId === m.id ? 'animate-pulse' : ''
                                  } ${mine ? 'bg-white/80' : 'bg-[#65676B] dark:bg-[#B0B3B8]'}`}
                                  style={{ height: `${h}%` }}
                                />
                              ))}
                            </div>
                            <span className="text-[11px] font-semibold tabular-nums shrink-0">
                              {formatDuration(m.audioDurationSec || 1)}
                            </span>
                          </div>
                        ) : (
                          <div
                            className={`px-3.5 py-2 rounded-2xl text-[15px] leading-snug break-words ${
                              mine
                                ? 'text-white rounded-br-sm'
                                : 'bg-[#F0F2F5] dark:bg-[#3A3B3C] text-[#050505] dark:text-[#E4E6EB] rounded-bl-sm'
                            }`}
                            style={mine ? { backgroundColor: activeThemeColor } : undefined}
                          >
                            {m.text}
                          </div>
                        )}

                        {/* Message Reactions Pill */}
                        {!m.deleted && reactionEntries.length > 0 && (
                          <div
                            className={`inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded-full bg-white dark:bg-[#242526] shadow-sm border border-[#E4E6EB] dark:border-[#3E4042] text-xs -mt-2 z-10 ${
                              mine ? 'self-end mr-1' : 'self-start ml-1'
                            }`}
                          >
                            {Array.from(new Set(reactionEntries.map(([, e]) => e))).map((em) => (
                              <span key={em}>{em}</span>
                            ))}
                            {reactionEntries.length > 1 && (
                              <span className="text-[10px] font-bold text-[#65676B] dark:text-[#B0B3B8] ml-0.5 tabular-nums">
                                {reactionEntries.length}
                              </span>
                            )}
                          </div>
                        )}
                      </div>

                      {/* Hover Message Actions */}
                      {!m.deleted && (
                        <div className="relative opacity-0 group-hover:opacity-100 focus-within:opacity-100 flex items-center gap-0.5 transition-opacity pb-1">
                          <button
                            type="button"
                            onClick={() =>
                              setReactMenuMsgId(reactMenuMsgId === m.id ? null : m.id)
                            }
                            title="React"
                            className="w-7 h-7 rounded-full hover:bg-[#F2F3F5] dark:hover:bg-[#3A3B3C] text-[#65676B] dark:text-[#B0B3B8] flex items-center justify-center cursor-pointer"
                          >
                            <Smile className="w-4 h-4" />
                          </button>
                          <button
                            type="button"
                            onClick={() =>
                              setReplyTo({
                                id: m.id,
                                text: m.msgType === 'image' ? 'Photo' : m.text,
                                sender: senderName,
                              })
                            }
                            title="Reply"
                            className="w-7 h-7 rounded-full hover:bg-[#F2F3F5] dark:hover:bg-[#3A3B3C] text-[#65676B] dark:text-[#B0B3B8] flex items-center justify-center cursor-pointer"
                          >
                            <Reply className="w-4 h-4" />
                          </button>
                          {mine && (
                            <button
                              type="button"
                              onClick={() => unsendChatMessage(activeConv.id, m.id)}
                              title="Unsend"
                              className="w-7 h-7 rounded-full hover:bg-rose-50 dark:hover:bg-rose-950/40 text-[#65676B] hover:text-rose-600 flex items-center justify-center cursor-pointer"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          )}

                          {reactMenuMsgId === m.id && (
                            <div
                              className={`absolute bottom-8 ${
                                mine ? 'right-0' : 'left-0'
                              } z-30 flex items-center gap-1 bg-white dark:bg-[#242526] rounded-full shadow-xl border border-[#E4E6EB] dark:border-[#3E4042] px-2 py-1`}
                            >
                              {MESSAGE_REACTIONS.map((emoji) => (
                                <button
                                  key={emoji}
                                  type="button"
                                  onClick={() => {
                                    reactToMessage(activeConv.id, m, emoji, currentUser.uid);
                                    setReactMenuMsgId(null);
                                  }}
                                  className="w-7 h-7 rounded-full hover:scale-125 transition-transform flex items-center justify-center text-base cursor-pointer"
                                >
                                  {emoji}
                                </button>
                              ))}
                            </div>
                          )}
                        </div>
                      )}
                    </div>

                    {/* Seen Read Receipt on Latest Outgoing Message */}
                    {mine && m.id === latestMyMsgId && seenOthers.length > 0 && (
                      <div className="flex items-center gap-1 mt-1 mr-1">
                        {seenOthers.slice(0, 4).map((pid) => (
                          <Avatar
                            key={pid}
                            src={usersMap[pid]?.photoURL || activeConv.participantPhotos?.[pid] || ''}
                            name={getSenderDisplayName(activeConv, pid)}
                            size="xs"
                            className="w-3.5 h-3.5"
                          />
                        ))}
                      </div>
                    )}
                  </div>
                );
              })}

              {/* Typing Indicator Bubble */}
              {typingParticipants.length > 0 && (
                <div className="flex items-end gap-2">
                  <Avatar
                    src={
                      usersMap[typingParticipants[0]]?.photoURL ||
                      activeConv.participantPhotos?.[typingParticipants[0]] ||
                      ''
                    }
                    name={getSenderDisplayName(activeConv, typingParticipants[0])}
                    size="xs"
                  />
                  <div className="px-3.5 py-2.5 rounded-2xl rounded-bl-sm bg-[#F0F2F5] dark:bg-[#3A3B3C] flex items-center gap-1">
                    <span className="w-2 h-2 rounded-full bg-[#65676B] animate-bounce" />
                    <span
                      className="w-2 h-2 rounded-full bg-[#65676B] animate-bounce"
                      style={{ animationDelay: '0.15s' }}
                    />
                    <span
                      className="w-2 h-2 rounded-full bg-[#65676B] animate-bounce"
                      style={{ animationDelay: '0.3s' }}
                    />
                  </div>
                </div>
              )}

              <div ref={endRef} />
            </div>

            {/* Bottom Composer Area */}
            <div className="border-t border-[#E4E6EB] dark:border-[#3E4042] bg-white dark:bg-[#242526] p-2.5 sm:px-4 relative">
              {/* Reply Banner */}
              {replyTo && (
                <div className="mb-2 px-3 py-1.5 rounded-lg bg-[#F0F2F5] dark:bg-[#3A3B3C] flex items-center justify-between gap-2">
                  <div className="min-w-0">
                    <div className="text-xs font-semibold text-[#050505] dark:text-[#E4E6EB]">
                      Replying to {replyTo.sender}
                    </div>
                    <div className="text-xs text-[#65676B] dark:text-[#B0B3B8] truncate">
                      {replyTo.text}
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => setReplyTo(null)}
                    className="w-6 h-6 rounded-full hover:bg-[#E4E6EB] dark:hover:bg-[#4E4F50] flex items-center justify-center cursor-pointer"
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                </div>
              )}

              {/* Sticker / Photo / Emoji Popovers */}
              {activePopover === 'sticker' && (
                <div className="absolute bottom-16 left-3 z-30 w-72 bg-white dark:bg-[#242526] rounded-xl shadow-2xl border border-[#E4E6EB] dark:border-[#3E4042] p-3">
                  <div className="flex items-center justify-between mb-2">
                    <div className="flex items-center gap-1">
                      {(['Mood', 'Vibes', 'Celebrate'] as const).map((cat) => (
                        <button
                          key={cat}
                          type="button"
                          onClick={() => setStickerCategory(cat)}
                          className={`px-2.5 py-1 rounded-full text-xs font-semibold cursor-pointer ${
                            stickerCategory === cat
                              ? 'bg-[#E7F3FF] dark:bg-[#263951] text-[#1877F2]'
                              : 'text-[#65676B] dark:text-[#B0B3B8]'
                          }`}
                        >
                          {cat}
                        </button>
                      ))}
                    </div>
                    <button
                      type="button"
                      onClick={() => setActivePopover('none')}
                      className="text-[#65676B] cursor-pointer"
                    >
                      <X className="w-4 h-4" />
                    </button>
                  </div>
                  <div className="grid grid-cols-2 gap-2">
                    {MESSENGER_STICKERS.filter((s) => s.category === stickerCategory).map((s) => (
                      <button
                        key={s.id}
                        type="button"
                        onClick={() => handleSendSticker(s.emoji, s.label)}
                        className={`p-3 rounded-xl bg-gradient-to-br ${s.bg} text-white flex flex-col items-center gap-1 hover:brightness-105 transition cursor-pointer`}
                      >
                        <span className="text-3xl leading-none">{s.emoji}</span>
                        <span className="text-[11px] font-bold">{s.label}</span>
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {activePopover === 'photo' && (
                <div className="absolute bottom-16 left-3 z-30 w-80 bg-white dark:bg-[#242526] rounded-xl shadow-2xl border border-[#E4E6EB] dark:border-[#3E4042] p-3 space-y-2.5">
                  <div className="flex items-center justify-between">
                    <span className="text-sm font-semibold text-[#050505] dark:text-[#E4E6EB]">
                      Send Photo
                    </span>
                    <button
                      type="button"
                      onClick={() => setActivePopover('none')}
                      className="text-[#65676B] cursor-pointer"
                    >
                      <X className="w-4 h-4" />
                    </button>
                  </div>
                  <div className="grid grid-cols-3 gap-1.5">
                    {GALLERY_PRESETS.map((g) => (
                      <button
                        key={g.url}
                        type="button"
                        onClick={() => handleSendPhoto(g.url)}
                        className="rounded-lg overflow-hidden aspect-square border border-[#E4E6EB] dark:border-[#3E4042] hover:opacity-85 cursor-pointer"
                      >
                        <img
                          src={g.url}
                          alt={g.label}
                          className="w-full h-full object-cover"
                          referrerPolicy="no-referrer"
                        />
                      </button>
                    ))}
                  </div>
                  <div className="flex items-center gap-1.5 pt-1">
                    <input
                      type="url"
                      value={customPhotoUrl}
                      onChange={(e) => setCustomPhotoUrl(e.target.value)}
                      placeholder="Paste image URL..."
                      className="flex-1 rounded-lg bg-[#F0F2F5] dark:bg-[#3A3B3C] px-2.5 py-1.5 text-xs outline-none text-[#050505] dark:text-[#E4E6EB]"
                    />
                    <button
                      type="button"
                      disabled={!customPhotoUrl.trim()}
                      onClick={() => handleSendPhoto(customPhotoUrl)}
                      className="px-3 py-1.5 rounded-lg bg-[#0084FF] text-white text-xs font-semibold disabled:opacity-40 cursor-pointer"
                    >
                      Send
                    </button>
                  </div>
                </div>
              )}

              {activePopover === 'emoji' && (
                <div className="absolute bottom-16 right-12 z-30 w-64 bg-white dark:bg-[#242526] rounded-xl shadow-2xl border border-[#E4E6EB] dark:border-[#3E4042] p-2.5">
                  <div className="grid grid-cols-8 gap-1">
                    {COMPOSER_EMOJIS.map((em) => (
                      <button
                        key={em}
                        type="button"
                        onClick={() => {
                          handleComposerChange(text + em);
                          setActivePopover('none');
                        }}
                        className="w-7 h-7 rounded hover:bg-[#F2F3F5] dark:hover:bg-[#3A3B3C] text-lg flex items-center justify-center cursor-pointer"
                      >
                        {em}
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {/* Voice Recording Bar vs Normal Input */}
              {isRecording ? (
                <div className="flex items-center gap-2 bg-[#F0F2F5] dark:bg-[#3A3B3C] rounded-full px-3 py-1.5">
                  <button
                    type="button"
                    onClick={cancelVoiceRecording}
                    title="Cancel recording"
                    className="w-8 h-8 rounded-full bg-rose-500/15 text-rose-600 flex items-center justify-center cursor-pointer"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                  <div className="flex items-center gap-2 flex-1">
                    <span className="w-2.5 h-2.5 rounded-full bg-rose-500 animate-pulse" />
                    <span className="text-xs font-semibold text-[#050505] dark:text-[#E4E6EB]">
                      Recording voice note...
                    </span>
                  </div>
                  <span className="text-xs font-bold tabular-nums text-[#050505] dark:text-[#E4E6EB] px-2">
                    {formatDuration(recordingSec)}
                  </span>
                  <button
                    type="button"
                    onClick={stopAndSendVoice}
                    className="px-3 py-1.5 rounded-full text-white text-xs font-semibold flex items-center gap-1 cursor-pointer"
                    style={{ backgroundColor: activeThemeColor }}
                  >
                    <Square className="w-3 h-3 fill-current" />
                    Send
                  </button>
                </div>
              ) : (
                <form
                  onSubmit={(e) => {
                    e.preventDefault();
                    handleSendText();
                  }}
                  className="flex items-center gap-1.5"
                >
                  <button
                    type="button"
                    onClick={startVoiceRecording}
                    title="Send a voice clip"
                    className="w-9 h-9 rounded-full hover:bg-[#F2F3F5] dark:hover:bg-[#3A3B3C] flex items-center justify-center cursor-pointer shrink-0"
                    style={{ color: activeThemeColor }}
                  >
                    <Mic className="w-5 h-5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => setActivePopover(activePopover === 'photo' ? 'none' : 'photo')}
                    title="Attach a photo"
                    className="w-9 h-9 rounded-full hover:bg-[#F2F3F5] dark:hover:bg-[#3A3B3C] flex items-center justify-center cursor-pointer shrink-0"
                    style={{ color: activeThemeColor }}
                  >
                    <ImageIcon className="w-5 h-5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => setActivePopover(activePopover === 'sticker' ? 'none' : 'sticker')}
                    title="Choose a sticker"
                    className="w-9 h-9 rounded-full hover:bg-[#F2F3F5] dark:hover:bg-[#3A3B3C] flex items-center justify-center cursor-pointer shrink-0"
                    style={{ color: activeThemeColor }}
                  >
                    <Sticker className="w-5 h-5" />
                  </button>

                  <div className="flex-1 flex items-center bg-[#F0F2F5] dark:bg-[#3A3B3C] rounded-full px-3.5 py-1.5 gap-2">
                    <input
                      type="text"
                      value={text}
                      onChange={(e) => handleComposerChange(e.target.value)}
                      maxLength={MAX_LENGTHS.MESSAGE_TEXT}
                      placeholder="Aa"
                      className="flex-1 bg-transparent border-none outline-none text-[15px] text-[#050505] dark:text-[#E4E6EB] placeholder-[#65676B] dark:placeholder-[#B0B3B8]"
                    />
                    <button
                      type="button"
                      onClick={() => setActivePopover(activePopover === 'emoji' ? 'none' : 'emoji')}
                      title="Choose an emoji"
                      className="cursor-pointer shrink-0"
                      style={{ color: activeThemeColor }}
                    >
                      <Smile className="w-5 h-5" />
                    </button>
                  </div>

                  {text.trim() ? (
                    <button
                      type="submit"
                      disabled={sending}
                      aria-label="Send message"
                      className="w-9 h-9 rounded-full hover:bg-[#F2F3F5] dark:hover:bg-[#3A3B3C] flex items-center justify-center cursor-pointer shrink-0"
                      style={{ color: activeThemeColor }}
                    >
                      <Send className="w-5 h-5" />
                    </button>
                  ) : (
                    <button
                      type="button"
                      onClick={() => handleSendText(activeQuickEmoji)}
                      title={`Send ${activeQuickEmoji}`}
                      className="w-9 h-9 rounded-full hover:bg-[#F2F3F5] dark:hover:bg-[#3A3B3C] flex items-center justify-center text-xl cursor-pointer shrink-0"
                    >
                      {activeQuickEmoji}
                    </button>
                  )}
                </form>
              )}
            </div>
          </>
        )}
      </section>

      {/* COLUMN 3: CHAT DETAILS & CUSTOMIZATION PANEL */}
      {showInfoPanel && activeConv && activeMeta && (
        <aside className="hidden lg:flex w-[300px] xl:w-[320px] shrink-0 border-l border-[#E4E6EB] dark:border-[#3E4042] bg-white dark:bg-[#242526] flex-col overflow-y-auto fb-scroll p-4 space-y-5">
          {/* Profile Summary */}
          <div className="flex flex-col items-center text-center space-y-2 pt-2">
            <Avatar src={activeMeta.photo} name={activeMeta.title} size="xl" online={activeMeta.online} />
            <div className="font-display font-bold text-base text-[#050505] dark:text-[#E4E6EB]">
              {activeMeta.title}
            </div>
            <span className="text-xs text-[#65676B] dark:text-[#B0B3B8]">
              {activeMeta.subtitle}
            </span>

            {/* 3 Quick Action Circles */}
            <div className="flex items-center justify-center gap-6 pt-2">
              {!activeConv.isGroup && (
                <button
                  type="button"
                  onClick={() => onViewProfile(activeMeta.otherId)}
                  className="flex flex-col items-center gap-1 cursor-pointer group"
                >
                  <span className="w-9 h-9 rounded-full bg-[#F0F2F5] dark:bg-[#3A3B3C] group-hover:brightness-95 flex items-center justify-center">
                    <UserIcon className="w-4 h-4 text-[#050505] dark:text-[#E4E6EB]" />
                  </span>
                  <span className="text-[11px] text-[#65676B] dark:text-[#B0B3B8]">Profile</span>
                </button>
              )}
              <button
                type="button"
                onClick={() =>
                  updateConversationCustomization(activeConv.id, {
                    mutedBy: { ...(activeConv.mutedBy || {}), [currentUser.uid]: !isMuted },
                  })
                }
                className="flex flex-col items-center gap-1 cursor-pointer group"
              >
                <span className="w-9 h-9 rounded-full bg-[#F0F2F5] dark:bg-[#3A3B3C] group-hover:brightness-95 flex items-center justify-center">
                  {isMuted ? (
                    <BellOff className="w-4 h-4 text-[#050505] dark:text-[#E4E6EB]" />
                  ) : (
                    <Bell className="w-4 h-4 text-[#050505] dark:text-[#E4E6EB]" />
                  )}
                </span>
                <span className="text-[11px] text-[#65676B] dark:text-[#B0B3B8]">
                  {isMuted ? 'Unmute' : 'Mute'}
                </span>
              </button>
              <button
                type="button"
                onClick={() => setThreadSearchOpen(!threadSearchOpen)}
                className="flex flex-col items-center gap-1 cursor-pointer group"
              >
                <span className="w-9 h-9 rounded-full bg-[#F0F2F5] dark:bg-[#3A3B3C] group-hover:brightness-95 flex items-center justify-center">
                  <Search className="w-4 h-4 text-[#050505] dark:text-[#E4E6EB]" />
                </span>
                <span className="text-[11px] text-[#65676B] dark:text-[#B0B3B8]">Search</span>
              </button>
            </div>
          </div>

          {/* Search Inside Conversation */}
          {threadSearchOpen && (
            <div className="bg-[#F0F2F5] dark:bg-[#3A3B3C] rounded-xl p-2.5 space-y-2">
              <div className="flex items-center gap-2 bg-white dark:bg-[#242526] rounded-lg px-2.5 py-1.5">
                <Search className="w-3.5 h-3.5 text-[#65676B]" />
                <input
                  type="text"
                  value={threadSearchQuery}
                  onChange={(e) => setThreadSearchQuery(e.target.value)}
                  placeholder="Search in conversation..."
                  className="bg-transparent border-none outline-none text-xs w-full text-[#050505] dark:text-[#E4E6EB]"
                />
              </div>
              {threadSearchQuery.trim() && (
                <div className="max-h-36 overflow-y-auto fb-scroll space-y-1">
                  {searchedMessages.length === 0 ? (
                    <div className="text-xs text-[#65676B] text-center py-2">No matching messages</div>
                  ) : (
                    searchedMessages.map((sm) => (
                      <button
                        key={sm.id}
                        type="button"
                        onClick={() => {
                          setHighlightedMsgId(sm.id);
                          document.getElementById(`msg-${sm.id}`)?.scrollIntoView({ behavior: 'smooth', block: 'center' });
                          window.setTimeout(() => setHighlightedMsgId(null), 2000);
                        }}
                        className="w-full text-left p-1.5 rounded hover:bg-white/70 dark:hover:bg-[#242526] text-xs cursor-pointer"
                      >
                        <div className="font-semibold truncate">{getSenderDisplayName(activeConv, sm.senderId)}</div>
                        <div className="text-[#65676B] dark:text-[#B0B3B8] truncate">{sm.text}</div>
                      </button>
                    ))
                  )}
                </div>
              )}
            </div>
          )}

          {/* Customize Chat Section */}
          <div className="border-t border-[#E4E6EB] dark:border-[#3E4042] pt-3">
            <button
              type="button"
              onClick={() => setCustomizeOpen(!customizeOpen)}
              className="w-full flex items-center justify-between text-sm font-semibold text-[#050505] dark:text-[#E4E6EB] py-1 cursor-pointer"
            >
              <span>Customize chat</span>
              {customizeOpen ? <ChevronDown className="w-4 h-4" /> : <ChevronRight className="w-4 h-4" />}
            </button>

            {customizeOpen && (
              <div className="mt-3 space-y-4">
                {/* Theme Picker */}
                <div>
                  <div className="flex items-center gap-2 text-xs font-medium text-[#65676B] dark:text-[#B0B3B8] mb-2">
                    <Palette className="w-3.5 h-3.5" style={{ color: activeThemeColor }} />
                    <span>Theme</span>
                  </div>
                  <div className="flex items-center gap-2 flex-wrap">
                    {MESSENGER_THEMES.map((t) => {
                      const active = activeThemeColor === t.color;
                      return (
                        <button
                          key={t.id}
                          type="button"
                          title={t.label}
                          onClick={() =>
                            updateConversationCustomization(activeConv.id, { themeColor: t.color })
                          }
                          className={`w-7 h-7 rounded-full flex items-center justify-center cursor-pointer transition-transform ${
                            active ? 'scale-110 ring-2 ring-offset-2 ring-[#050505] dark:ring-white' : ''
                          }`}
                          style={{ backgroundColor: t.color }}
                        >
                          {active && <Check className="w-3.5 h-3.5 text-white" />}
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* Quick Emoji Picker */}
                <div>
                  <div className="text-xs font-medium text-[#65676B] dark:text-[#B0B3B8] mb-2">
                    Change emoji
                  </div>
                  <div className="flex items-center gap-1.5 flex-wrap">
                    {MESSENGER_QUICK_EMOJIS.map((em) => {
                      const active = activeQuickEmoji === em;
                      return (
                        <button
                          key={em}
                          type="button"
                          onClick={() =>
                            updateConversationCustomization(activeConv.id, { quickEmoji: em })
                          }
                          className={`w-8 h-8 rounded-full flex items-center justify-center text-base cursor-pointer ${
                            active
                              ? 'bg-[#E7F3FF] dark:bg-[#263951] ring-1 ring-[#1877F2]'
                              : 'hover:bg-[#F2F3F5] dark:hover:bg-[#3A3B3C]'
                          }`}
                        >
                          {em}
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* Edit Nicknames / Group Name */}
                <button
                  type="button"
                  onClick={openCustomizeNames}
                  className="w-full flex items-center justify-between px-3 py-2 rounded-lg hover:bg-[#F2F3F5] dark:hover:bg-[#3A3B3C] text-xs font-semibold text-[#050505] dark:text-[#E4E6EB] cursor-pointer"
                >
                  <span>{activeConv.isGroup ? 'Edit group name & nicknames' : 'Edit nicknames'}</span>
                  <ChevronRight className="w-4 h-4 text-[#65676B]" />
                </button>
              </div>
            )}
          </div>

          {/* Group Members */}
          {activeConv.isGroup && (
            <div className="border-t border-[#E4E6EB] dark:border-[#3E4042] pt-3 space-y-2">
              <div className="text-sm font-semibold text-[#050505] dark:text-[#E4E6EB]">
                Chat members ({activeConv.participants.length})
              </div>
              <div className="space-y-1.5">
                {activeConv.participants.map((pid) => {
                  const memberName = getSenderDisplayName(activeConv, pid);
                  const memberPhoto =
                    usersMap[pid]?.photoURL || activeConv.participantPhotos?.[pid] || '';
                  return (
                    <button
                      key={pid}
                      type="button"
                      onClick={() => onViewProfile(pid)}
                      className="w-full flex items-center gap-2.5 p-1.5 rounded-lg hover:bg-[#F2F3F5] dark:hover:bg-[#3A3B3C] text-left cursor-pointer"
                    >
                      <Avatar
                        src={memberPhoto}
                        name={memberName}
                        size="sm"
                        online={usersMap[pid]?.isOnline}
                      />
                      <span className="text-xs font-medium text-[#050505] dark:text-[#E4E6EB] truncate">
                        {memberName}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {/* Shared Media */}
          <div className="border-t border-[#E4E6EB] dark:border-[#3E4042] pt-3 space-y-2">
            <div className="text-sm font-semibold text-[#050505] dark:text-[#E4E6EB]">
              Media & files
            </div>
            {sharedImages.length === 0 ? (
              <p className="text-xs text-[#65676B] dark:text-[#B0B3B8]">
                No photos shared in this chat yet.
              </p>
            ) : (
              <div className="grid grid-cols-3 gap-1.5">
                {sharedImages.slice(-9).reverse().map((img) => (
                  <button
                    key={img.id}
                    type="button"
                    onClick={() => setLightboxUrl(img.mediaUrl || null)}
                    className="aspect-square rounded-lg overflow-hidden border border-[#E4E6EB] dark:border-[#3E4042] cursor-pointer hover:opacity-85"
                  >
                    <img
                      src={img.mediaUrl}
                      alt="Shared"
                      referrerPolicy="no-referrer"
                      className="w-full h-full object-cover"
                    />
                  </button>
                ))}
              </div>
            )}
          </div>
        </aside>
      )}

      {/* MODAL: NEW DIRECT OR GROUP CHAT */}
      {newChatOpen && (
        <div className="fixed inset-0 z-50 bg-black/60 flex items-center justify-center p-4">
          <div className="w-full max-w-md bg-white dark:bg-[#242526] rounded-2xl shadow-2xl border border-[#E4E6EB] dark:border-[#3E4042] overflow-hidden">
            <div className="px-4 py-3 border-b border-[#E4E6EB] dark:border-[#3E4042] flex items-center justify-between">
              <h3 className="font-display font-bold text-lg text-[#050505] dark:text-[#E4E6EB]">
                {newChatMode === 'group' ? 'New Group Chat' : 'New Message'}
              </h3>
              <button
                type="button"
                onClick={() => setNewChatOpen(false)}
                className="w-8 h-8 rounded-full bg-[#F0F2F5] dark:bg-[#3A3B3C] flex items-center justify-center cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-4 space-y-3">
              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={() => setNewChatMode('direct')}
                  className={`flex-1 py-2 rounded-lg text-xs font-semibold cursor-pointer ${
                    newChatMode === 'direct'
                      ? 'bg-[#E7F3FF] dark:bg-[#263951] text-[#1877F2]'
                      : 'bg-[#F0F2F5] dark:bg-[#3A3B3C] text-[#65676B] dark:text-[#B0B3B8]'
                  }`}
                >
                  Direct Message
                </button>
                <button
                  type="button"
                  onClick={() => setNewChatMode('group')}
                  className={`flex-1 py-2 rounded-lg text-xs font-semibold cursor-pointer ${
                    newChatMode === 'group'
                      ? 'bg-[#E7F3FF] dark:bg-[#263951] text-[#1877F2]'
                      : 'bg-[#F0F2F5] dark:bg-[#3A3B3C] text-[#65676B] dark:text-[#B0B3B8]'
                  }`}
                >
                  Create Group
                </button>
              </div>

              {newChatMode === 'group' && (
                <input
                  type="text"
                  value={newGroupName}
                  onChange={(e) => setNewGroupName(e.target.value)}
                  maxLength={MAX_LENGTHS.GROUP_NAME}
                  placeholder="Group name (optional)"
                  className="w-full rounded-lg bg-[#F0F2F5] dark:bg-[#3A3B3C] px-3 py-2 text-sm outline-none text-[#050505] dark:text-[#E4E6EB]"
                />
              )}

              <input
                type="text"
                value={modalUserSearch}
                onChange={(e) => setModalUserSearch(e.target.value)}
                placeholder="Search people..."
                className="w-full rounded-lg bg-[#F0F2F5] dark:bg-[#3A3B3C] px-3 py-2 text-sm outline-none text-[#050505] dark:text-[#E4E6EB]"
              />

              <div className="max-h-64 overflow-y-auto fb-scroll space-y-1">
                {otherUsers
                  .filter((u) =>
                    u.displayName.toLowerCase().includes(modalUserSearch.trim().toLowerCase())
                  )
                  .map((u) => {
                    const checked = selectedMemberIds.includes(u.uid);
                    return (
                      <button
                        key={u.uid}
                        type="button"
                        onClick={() => {
                          if (newChatMode === 'direct') {
                            handleStartDirectChat(u);
                          } else {
                            setSelectedMemberIds((prev) =>
                              prev.includes(u.uid)
                                ? prev.filter((id) => id !== u.uid)
                                : [...prev, u.uid]
                            );
                          }
                        }}
                        className="w-full flex items-center justify-between p-2 rounded-xl hover:bg-[#F2F3F5] dark:hover:bg-[#3A3B3C] cursor-pointer"
                      >
                        <div className="flex items-center gap-2.5 min-w-0">
                          <Avatar src={u.photoURL} name={u.displayName} size="sm" online={u.isOnline} />
                          <span className="text-sm font-medium text-[#050505] dark:text-[#E4E6EB] truncate">
                            {u.displayName}
                          </span>
                        </div>
                        {newChatMode === 'group' && (
                          <span
                            className={`w-5 h-5 rounded-full border flex items-center justify-center ${
                              checked
                                ? 'bg-[#0084FF] border-[#0084FF] text-white'
                                : 'border-[#CED0D4] dark:border-[#555]'
                            }`}
                          >
                            {checked && <Check className="w-3 h-3" />}
                          </span>
                        )}
                      </button>
                    );
                  })}
              </div>

              {newChatMode === 'group' && (
                <button
                  type="button"
                  disabled={selectedMemberIds.length === 0 || creatingGroup}
                  onClick={handleCreateGroupChat}
                  className="w-full py-2.5 rounded-lg bg-[#0084FF] hover:brightness-105 text-white text-sm font-semibold disabled:opacity-40 cursor-pointer"
                >
                  {creatingGroup
                    ? 'Creating Group...'
                    : `Create Group (${selectedMemberIds.length} selected)`}
                </button>
              )}
            </div>
          </div>
        </div>
      )}

      {/* MODAL: EDIT NICKNAMES & GROUP NAME */}
      {nicknamesModalOpen && activeConv && (
        <div className="fixed inset-0 z-50 bg-black/60 flex items-center justify-center p-4">
          <div className="w-full max-w-md bg-white dark:bg-[#242526] rounded-2xl shadow-2xl border border-[#E4E6EB] dark:border-[#3E4042] overflow-hidden">
            <div className="px-4 py-3 border-b border-[#E4E6EB] dark:border-[#3E4042] flex items-center justify-between">
              <h3 className="font-display font-bold text-lg text-[#050505] dark:text-[#E4E6EB]">
                Customize Names
              </h3>
              <button
                type="button"
                onClick={() => setNicknamesModalOpen(false)}
                className="w-8 h-8 rounded-full bg-[#F0F2F5] dark:bg-[#3A3B3C] flex items-center justify-center cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="p-4 space-y-3 max-h-[65vh] overflow-y-auto fb-scroll">
              {activeConv.isGroup && (
                <div>
                  <label className="text-xs font-semibold text-[#65676B] dark:text-[#B0B3B8]">
                    Group Name
                  </label>
                  <input
                    type="text"
                    value={draftGroupName}
                    onChange={(e) => setDraftGroupName(e.target.value)}
                    maxLength={MAX_LENGTHS.GROUP_NAME}
                    className="mt-1 w-full rounded-lg bg-[#F0F2F5] dark:bg-[#3A3B3C] px-3 py-2 text-sm outline-none text-[#050505] dark:text-[#E4E6EB]"
                  />
                </div>
              )}

              {activeConv.participants.map((pid) => {
                const defaultName =
                  pid === currentUser.uid
                    ? currentUser.displayName
                    : usersMap[pid]?.displayName || activeConv.participantNames?.[pid] || 'User';
                return (
                  <div key={pid} className="flex items-center gap-3">
                    <Avatar
                      src={usersMap[pid]?.photoURL || activeConv.participantPhotos?.[pid] || ''}
                      name={defaultName}
                      size="sm"
                    />
                    <div className="flex-1">
                      <div className="text-xs text-[#65676B] dark:text-[#B0B3B8]">{defaultName}</div>
                      <input
                        type="text"
                        value={draftNicknames[pid] || ''}
                        onChange={(e) =>
                          setDraftNicknames((prev) => ({ ...prev, [pid]: e.target.value }))
                        }
                        maxLength={MAX_LENGTHS.DISPLAY_NAME}
                        placeholder="Set nickname"
                        className="mt-0.5 w-full rounded-lg bg-[#F0F2F5] dark:bg-[#3A3B3C] px-2.5 py-1.5 text-sm outline-none text-[#050505] dark:text-[#E4E6EB]"
                      />
                    </div>
                  </div>
                );
              })}

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setNicknamesModalOpen(false)}
                  className="px-4 py-2 rounded-lg bg-[#E4E6EB] dark:bg-[#3A3B3C] text-xs font-semibold cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  onClick={saveCustomizeNames}
                  className="px-4 py-2 rounded-lg bg-[#0084FF] text-white text-xs font-semibold cursor-pointer"
                >
                  Save
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* MODAL: SHARED PHOTO LIGHTBOX */}
      {lightboxUrl && (
        <div
          className="fixed inset-0 z-50 bg-black/90 flex items-center justify-center p-4"
          onClick={() => setLightboxUrl(null)}
        >
          <button
            type="button"
            onClick={() => setLightboxUrl(null)}
            className="absolute top-4 right-4 w-10 h-10 rounded-full bg-white/15 hover:bg-white/25 text-white flex items-center justify-center cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
          <img
            src={lightboxUrl}
            alt="Full preview"
            referrerPolicy="no-referrer"
            className="max-w-full max-h-[88vh] rounded-xl object-contain"
            onClick={(e) => e.stopPropagation()}
          />
        </div>
      )}

      {/* OVERLAY: AUDIO / VIDEO CALL */}
      {activeCall && activeMeta && (
        <div className="fixed inset-0 z-50 bg-[#0F172A]/95 text-white flex flex-col items-center justify-between p-6">
          <div className="w-full max-w-2xl flex items-center justify-between">
            <span className="text-xs font-semibold uppercase tracking-wider text-white/70">
              Messenger {activeCall.mode === 'video' ? 'Video Call' : 'Voice Call'}
            </span>
            <span className="text-sm font-bold tabular-nums text-emerald-400">
              {activeCall.status === 'ringing' ? 'Calling...' : formatDuration(activeCall.durationSec)}
            </span>
          </div>

          <div className="relative flex flex-col items-center justify-center gap-4 my-auto">
            {activeCall.mode === 'video' && !activeCall.camOff && (
              <video
                ref={callVideoRef}
                autoPlay
                muted
                playsInline
                className="w-56 h-36 rounded-2xl object-cover bg-slate-800 border border-white/20 shadow-xl mb-2"
              />
            )}
            <div className="relative">
              {activeCall.status === 'ringing' && (
                <span className="absolute inset-0 rounded-full bg-[#0084FF]/40 animate-ping" />
              )}
              <Avatar src={activeMeta.photo} name={activeMeta.title} size="xl" className="w-28 h-28" />
            </div>
            <div className="text-center">
              <div className="font-display font-bold text-2xl">{activeMeta.title}</div>
              <div className="text-sm text-white/70 mt-1">
                {activeCall.status === 'ringing' ? 'Ringing...' : 'Connected · End-to-end encrypted'}
              </div>
            </div>
          </div>

          <div className="flex items-center gap-4 pb-4">
            <button
              type="button"
              onClick={() =>
                setActiveCall((prev) => (prev ? { ...prev, micMuted: !prev.micMuted } : null))
              }
              className={`w-12 h-12 rounded-full flex items-center justify-center cursor-pointer transition ${
                activeCall.micMuted ? 'bg-white text-slate-900' : 'bg-white/15 hover:bg-white/25'
              }`}
              title={activeCall.micMuted ? 'Unmute Mic' : 'Mute Mic'}
            >
              {activeCall.micMuted ? <MicOff className="w-5 h-5" /> : <Mic className="w-5 h-5" />}
            </button>

            {activeCall.mode === 'video' && (
              <button
                type="button"
                onClick={() =>
                  setActiveCall((prev) => (prev ? { ...prev, camOff: !prev.camOff } : null))
                }
                className={`w-12 h-12 rounded-full flex items-center justify-center cursor-pointer transition ${
                  activeCall.camOff ? 'bg-white text-slate-900' : 'bg-white/15 hover:bg-white/25'
                }`}
                title={activeCall.camOff ? 'Turn Camera On' : 'Turn Camera Off'}
              >
                {activeCall.camOff ? <VideoOff className="w-5 h-5" /> : <Video className="w-5 h-5" />}
              </button>
            )}

            <button
              type="button"
              onClick={endCall}
              className="w-14 h-12 rounded-full bg-[#E41E3F] hover:brightness-110 flex items-center justify-center cursor-pointer transition shadow-lg"
              title="End Call"
            >
              <PhoneOff className="w-5 h-5" />
            </button>
          </div>
        </div>
      )}

      {/* MODAL: SHARE / EDIT MESSENGER NOTE */}
      {noteComposerOpen && (
        <div className="fixed inset-0 z-50 bg-black/60 flex items-center justify-center p-4">
          <div className="w-full max-w-md bg-white dark:bg-[#242526] rounded-2xl shadow-2xl border border-[#E4E6EB] dark:border-[#3E4042] overflow-hidden">
            <div className="px-4 py-3 border-b border-[#E4E6EB] dark:border-[#3E4042] flex items-center justify-between">
              <h3 className="font-display font-bold text-lg text-[#050505] dark:text-[#E4E6EB]">
                New Note
              </h3>
              <button
                type="button"
                onClick={() => setNoteComposerOpen(false)}
                className="w-8 h-8 rounded-full bg-[#F0F2F5] dark:bg-[#3A3B3C] flex items-center justify-center cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form
              onSubmit={async (e) => {
                e.preventDefault();
                if (!noteDraftText.trim() || savingNote) return;
                setSavingNote(true);
                const myExisting = notes.find((n) => n.uid === currentUser.uid) || null;
                try {
                  await saveMessengerNote(
                    currentUser,
                    {
                      text: noteDraftText,
                      emoji: noteDraftEmoji,
                      musicTrack: noteDraftMusic,
                    },
                    myExisting
                  );
                  setNoteComposerOpen(false);
                } finally {
                  setSavingNote(false);
                }
              }}
              className="p-5 space-y-4"
            >
              {/* Live Thought Bubble Preview */}
              <div className="flex flex-col items-center pt-4">
                <div className="relative max-w-[240px] px-4 py-2.5 rounded-2xl bg-[#F0F2F5] dark:bg-[#3A3B3C] shadow-md border border-[#E4E6EB] dark:border-[#4E4F50] text-center mb-2">
                  <div className="text-sm font-medium text-[#050505] dark:text-[#E4E6EB] break-words">
                    {noteDraftEmoji} {noteDraftText || 'Share a thought...'}
                  </div>
                  {noteDraftMusic && (
                    <div className="mt-1 inline-flex items-center gap-1 text-[11px] font-semibold text-[#1877F2]">
                      <Music className="w-3 h-3" />
                      <span className="truncate max-w-[180px]">{noteDraftMusic}</span>
                    </div>
                  )}
                </div>
                <Avatar src={currentUser.photoURL} name={currentUser.displayName} size="xl" />
              </div>

              <div>
                <div className="flex items-center justify-between text-xs text-[#65676B] dark:text-[#B0B3B8] mb-1">
                  <span>Share what's on your mind (24h)</span>
                  <span className="tabular-nums">{noteDraftText.length}/60</span>
                </div>
                <input
                  type="text"
                  maxLength={60}
                  required
                  value={noteDraftText}
                  onChange={(e) => setNoteDraftText(e.target.value)}
                  placeholder="Share a thought..."
                  className="w-full rounded-xl bg-[#F0F2F5] dark:bg-[#3A3B3C] px-3.5 py-2.5 text-sm outline-none text-[#050505] dark:text-[#E4E6EB]"
                />
              </div>

              <div>
                <div className="text-xs font-semibold text-[#65676B] dark:text-[#B0B3B8] mb-1.5">
                  Mood Emoji
                </div>
                <div className="flex items-center gap-1.5 flex-wrap">
                  {NOTE_EMOJIS.map((em) => (
                    <button
                      key={em}
                      type="button"
                      onClick={() => setNoteDraftEmoji(em)}
                      className={`w-8 h-8 rounded-full flex items-center justify-center text-base cursor-pointer ${
                        noteDraftEmoji === em
                          ? 'bg-[#E7F3FF] dark:bg-[#263951] ring-2 ring-[#1877F2]'
                          : 'bg-[#F0F2F5] dark:bg-[#3A3B3C]'
                      }`}
                    >
                      {em}
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <label className="text-xs font-semibold text-[#65676B] dark:text-[#B0B3B8] flex items-center gap-1.5">
                  <Music className="w-3.5 h-3.5 text-[#1877F2]" />
                  <span>Add Music (Optional)</span>
                </label>
                <select
                  value={noteDraftMusic}
                  onChange={(e) => setNoteDraftMusic(e.target.value)}
                  className="mt-1 w-full rounded-xl bg-[#F0F2F5] dark:bg-[#3A3B3C] px-3 py-2 text-xs outline-none text-[#050505] dark:text-[#E4E6EB]"
                >
                  <option value="">No music attached</option>
                  {MESSENGER_NOTE_SONGS.map((song) => (
                    <option key={song} value={song}>
                      🎵 {song}
                    </option>
                  ))}
                </select>
              </div>

              <div className="flex items-center justify-between pt-2">
                {notes.some((n) => n.uid === currentUser.uid) ? (
                  <button
                    type="button"
                    onClick={async () => {
                      await deleteMessengerNote(currentUser.uid);
                      setNoteComposerOpen(false);
                    }}
                    className="px-3.5 py-2 rounded-lg text-xs font-semibold text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/30 cursor-pointer"
                  >
                    Delete Note
                  </button>
                ) : (
                  <span />
                )}

                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setNoteComposerOpen(false)}
                    className="px-4 py-2 rounded-lg bg-[#E4E6EB] dark:bg-[#3A3B3C] text-xs font-semibold cursor-pointer"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={savingNote || !noteDraftText.trim()}
                    className="px-4 py-2 rounded-lg bg-[#0084FF] text-white text-xs font-semibold disabled:opacity-50 cursor-pointer"
                  >
                    {savingNote ? 'Sharing...' : 'Share'}
                  </button>
                </div>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* MODAL: VIEW & REPLY TO FRIEND NOTE */}
      {viewingNote && (
        <div className="fixed inset-0 z-50 bg-black/60 flex items-center justify-center p-4">
          <div className="w-full max-w-sm bg-white dark:bg-[#242526] rounded-2xl shadow-2xl border border-[#E4E6EB] dark:border-[#3E4042] overflow-hidden">
            <div className="px-4 py-3 border-b border-[#E4E6EB] dark:border-[#3E4042] flex items-center justify-between">
              <div className="flex items-center gap-2.5">
                <Avatar src={viewingNote.authorPhoto} name={viewingNote.authorName} size="sm" />
                <div>
                  <div className="text-sm font-semibold text-[#050505] dark:text-[#E4E6EB]">
                    {viewingNote.authorName}
                  </div>
                  <div className="text-[11px] text-[#65676B] dark:text-[#B0B3B8]">
                    Note · {formatRelativeTime(viewingNote.updatedAt)}
                  </div>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setViewingNote(null)}
                className="w-8 h-8 rounded-full bg-[#F0F2F5] dark:bg-[#3A3B3C] flex items-center justify-center cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-5 space-y-4 text-center">
              <div className="px-4 py-3 rounded-2xl bg-[#F0F2F5] dark:bg-[#3A3B3C] inline-block max-w-full">
                <p className="text-base font-medium text-[#050505] dark:text-[#E4E6EB]">
                  {viewingNote.emoji ? `${viewingNote.emoji} ` : ''}
                  {viewingNote.text}
                </p>
                {viewingNote.musicTrack && (
                  <div className="mt-1.5 inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-white dark:bg-[#242526] text-xs font-semibold text-[#0084FF]">
                    <Music className="w-3.5 h-3.5" />
                    <span>{viewingNote.musicTrack}</span>
                  </div>
                )}
              </div>

              <form
                onSubmit={async (e) => {
                  e.preventDefault();
                  if (!noteReplyText.trim() || sendingNoteReply) return;
                  setSendingNoteReply(true);
                  try {
                    const targetPeer: UserProfile = usersMap[viewingNote.uid] || {
                      uid: viewingNote.uid,
                      displayName: viewingNote.authorName,
                      photoURL: viewingNote.authorPhoto,
                      coverURL: '',
                      bio: '',
                      isOnline: true,
                      isPublicProfile: true,
                      friendsCount: 0,
                    };
                    const cid = await ensureConversation(currentUser, targetPeer);
                    const convObj: Conversation = conversations.find((c) => c.id === cid) || {
                      id: cid,
                      participants:
                        currentUser.uid < targetPeer.uid
                          ? [currentUser.uid, targetPeer.uid]
                          : [targetPeer.uid, currentUser.uid],
                      participantNames: {
                        [currentUser.uid]: currentUser.displayName,
                        [targetPeer.uid]: targetPeer.displayName,
                      },
                      participantPhotos: {
                        [currentUser.uid]: currentUser.photoURL,
                        [targetPeer.uid]: targetPeer.photoURL,
                      },
                      lastMessage: '',
                      lastSenderId: currentUser.uid,
                    };
                    await sendRichChatMessage(convObj, currentUser, {
                      text: noteReplyText.trim(),
                      msgType: 'text',
                      replyTo: {
                        id: viewingNote.uid,
                        sender: `${viewingNote.authorName}'s note`,
                        text: viewingNote.text,
                      },
                    });
                    setViewingNote(null);
                    setNoteReplyText('');
                    setSelectedConvId(cid);
                    setMobileShowThread(true);
                  } finally {
                    setSendingNoteReply(false);
                  }
                }}
                className="flex items-center gap-2 pt-1"
              >
                <input
                  type="text"
                  value={noteReplyText}
                  onChange={(e) => setNoteReplyText(e.target.value)}
                  maxLength={MAX_LENGTHS.MESSAGE_TEXT}
                  placeholder={`Reply to ${viewingNote.authorName.split(' ')[0]}'s note...`}
                  className="flex-1 rounded-full bg-[#F0F2F5] dark:bg-[#3A3B3C] px-3.5 py-2 text-sm outline-none text-[#050505] dark:text-[#E4E6EB]"
                />
                <button
                  type="submit"
                  disabled={!noteReplyText.trim() || sendingNoteReply}
                  className="w-9 h-9 rounded-full bg-[#0084FF] text-white flex items-center justify-center disabled:opacity-40 cursor-pointer shrink-0"
                >
                  <Send className="w-4 h-4" />
                </button>
              </form>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
