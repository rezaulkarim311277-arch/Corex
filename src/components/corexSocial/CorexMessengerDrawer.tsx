import { useEffect, useMemo, useRef, useState } from 'react';
import {
  Archive,
  ArchiveRestore,
  ArrowLeft,
  BadgeCheck,
  Bell,
  BellOff,
  Check,
  CheckCheck,
  Copy,
  Edit3,
  FileText,
  Film,
  Forward,
  Image as ImageIcon,
  Info,
  Loader2,
  Maximize2,
  Mic,
  MoreHorizontal,
  Paperclip,
  Pencil,
  Phone,
  Pin,
  Plus,
  Reply,
  Search,
  Send,
  Smile,
  Square,
  Trash2,
  Upload,
  UsersRound,
  Video,
  X,
} from 'lucide-react';
import {
  GALLERY_PRESETS,
  MESSAGE_REACTIONS,
  MESSENGER_QUICK_EMOJIS,
  MESSENGER_STICKERS,
} from '../../constants/assets';
import type {
  CorexChatThread,
  CorexMessage,
  CorexNote,
  CorexUser,
} from '../../data/corexSocialData';
import type { CloudSyncStatus } from '../../services/corexRealtime';
import {
  formatMediaBytes,
  inferVideoMimeType,
  isVideoMediaUrl,
  uploadCorexMedia,
} from '../../utils/mediaUpload';
import { CorexAvatar } from './CorexAvatar';
import { CorexChatInfoPanel } from './messenger/CorexChatInfoPanel';
import {
  CorexCallModal,
  CorexForwardModal,
  CorexNewChatModal,
  CorexNoteModal,
  type SaveNotePayload,
} from './messenger/CorexMessengerModals';
import { CorexVoicePlayer } from './messenger/CorexVoicePlayer';
import {
  COREX_CHAT_GIFS,
  COREX_CHAT_THEMES,
  formatVoiceDuration,
} from './messenger/messengerConstants';

export interface SendMessagePayload {
  text: string;
  type?: CorexMessage['type'];
  mediaUrl?: string;
  fileName?: string;
  fileSize?: string;
  voiceDurationSec?: number;
  stickerEmoji?: string;
  stickerLabel?: string;
  stickerBg?: string;
  replyTo?: CorexMessage['replyTo'];
}

interface CorexMessengerDrawerProps {
  open: boolean;
  onClose: () => void;
  currentUser: CorexUser;
  users: CorexUser[];
  chats: Record<string, CorexChatThread>;
  notes: CorexNote[];
  activeThreadId: string | null;
  onSelectThread: (threadId: string) => void;
  onSendMessage: (threadId: string, payload: SendMessagePayload) => void;
  onToggleMessageReaction: (threadId: string, messageId: string, emoji: string) => void;
  onEditMessage: (threadId: string, messageId: string, nextText: string) => void;
  onDeleteMessage: (
    threadId: string,
    messageId: string,
    mode: 'everyone' | 'self'
  ) => void;
  onForwardMessage: (targetThreadIds: string[], message: CorexMessage) => void;
  onUpdateThread: (threadId: string, patch: Partial<CorexChatThread>) => void;
  onDeleteThread: (threadId: string) => void;
  onCreateGroupChat: (payload: {
    groupName: string;
    memberIds: string[];
    groupAvatarUrl: string;
  }) => void;
  onAcceptRequestThread: (threadId: string) => void;
  onSaveSelfNote: (payload: SaveNotePayload) => void;
  onClearSelfNote: () => void;
  onReactToNote: (noteUserId: string, emoji: string) => void;
  onReplyToNote: (
    noteUserId: string,
    replyText: string,
    alsoSendToMessenger?: boolean
  ) => void;
  onLogCall: (threadId: string, mode: 'voice' | 'video', durationSec: number) => void;
  typingThreadId: string | null;
  onTypingChange?: (threadId: string, isTyping: boolean) => void;
  onViewProfile: (userId: string) => void;
  syncStatus?: CloudSyncStatus;
  isLiveMode?: boolean;
  onOpenAuth?: () => void;
}

type InboxFilter = 'all' | 'unread' | 'groups' | 'requests' | 'archived';

function getLastMessagePreview(msg?: CorexMessage): string {
  if (!msg) return 'Start a conversation';
  if (msg.unsent) return 'Message unsent';
  if (msg.type === 'video' || (msg.mediaUrl && isVideoMediaUrl(msg.mediaUrl))) {
    return msg.text ? `🎬 ${msg.text}` : '🎬 Sent a video';
  }
  if (msg.type === 'image') return msg.text ? `📷 ${msg.text}` : '📷 Sent a photo';
  if (msg.type === 'voice')
    return `🎤 Voice message (${formatVoiceDuration(msg.voiceDurationSec || 4)})`;
  if (msg.type === 'file') return `📎 ${msg.fileName || 'Sent a file'}`;
  if (msg.type === 'sticker') return `${msg.stickerEmoji || '✨'} ${msg.stickerLabel || 'Sticker'}`;
  if (msg.type === 'call') return `📞 ${msg.text}`;
  return msg.text;
}

export function CorexMessengerDrawer({
  open,
  onClose,
  currentUser,
  users,
  chats,
  notes,
  activeThreadId,
  onSelectThread,
  onSendMessage,
  onToggleMessageReaction,
  onEditMessage,
  onDeleteMessage,
  onForwardMessage,
  onUpdateThread,
  onDeleteThread,
  onCreateGroupChat,
  onAcceptRequestThread,
  onSaveSelfNote,
  onClearSelfNote,
  onReactToNote,
  onReplyToNote,
  onLogCall,
  typingThreadId,
  onTypingChange,
  onViewProfile,
  syncStatus = 'local',
  isLiveMode = false,
  onOpenAuth,
}: CorexMessengerDrawerProps) {
  const [searchQuery, setSearchQuery] = useState('');
  const [filter, setFilter] = useState<InboxFilter>('all');
  const [threadMenuId, setThreadMenuId] = useState<string | null>(null);
  const [showInfo, setShowInfo] = useState(false);

  // Composer state
  const [draft, setDraft] = useState('');
  const [replyTarget, setReplyTarget] = useState<CorexMessage | null>(null);
  const [editingMsg, setEditingMsg] = useState<CorexMessage | null>(null);
  const [stagedImage, setStagedImage] = useState<string | null>(null);
  const [stagedVideo, setStagedVideo] = useState<{
    url: string;
    fileName?: string;
    sizeLabel?: string;
  } | null>(null);
  const [stagedFile, setStagedFile] = useState<{ name: string; size: string } | null>(null);
  const [uploadingMedia, setUploadingMedia] = useState<'image' | 'video' | null>(null);
  const [uploadProgress, setUploadProgress] = useState(0);
  const [mediaError, setMediaError] = useState<string | null>(null);
  const [videoUrlDraft, setVideoUrlDraft] = useState('');
  const [pickerTab, setPickerTab] = useState<'none' | 'emoji' | 'stickers' | 'gifs' | 'media'>(
    'none'
  );

  // Voice recording state
  const [recordingVoice, setRecordingVoice] = useState(false);
  const [voiceElapsed, setVoiceElapsed] = useState(0);

  // Per-message interactive controls
  const [activeMsgActionId, setActiveMsgActionId] = useState<string | null>(null);
  const [unsendTargetMsg, setUnsendTargetMsg] = useState<CorexMessage | null>(null);
  const [forwardTargetMsg, setForwardTargetMsg] = useState<CorexMessage | null>(null);
  const [highlightedMsgId, setHighlightedMsgId] = useState<string | null>(null);
  const [lightboxUrl, setLightboxUrl] = useState<string | null>(null);
  const [toastText, setToastText] = useState<string | null>(null);

  // Modals
  const [newChatOpen, setNewChatOpen] = useState(false);
  const [noteModal, setNoteModal] = useState<{
    open: boolean;
    mode: 'self' | 'view';
    user: CorexUser | null;
    note: CorexNote | null;
  }>({ open: false, mode: 'self', user: null, note: null });

  const [callState, setCallState] = useState<{
    mode: 'voice' | 'video';
    threadId: string;
    title: string;
    subtitle: string;
    avatarUrl?: string;
    gradient: string;
  } | null>(null);

  const messagesEndRef = useRef<HTMLDivElement>(null);
  const messageRefs = useRef<Record<string, HTMLDivElement | null>>({});
  const inputRef = useRef<HTMLInputElement>(null);
  const typingIdleTimerRef = useRef<number | null>(null);
  const lastTypingSentRef = useRef<{ threadId: string; active: boolean; at: number }>({
    threadId: '',
    active: false,
    at: 0,
  });

  const allThreads = useMemo(() => Object.values(chats), [chats]);
  const activeThread = activeThreadId ? chats[activeThreadId] || null : null;
  const activePeer = useMemo(() => {
    if (!activeThread || activeThread.kind === 'group') return null;
    return users.find((u) => u.id === activeThread.userId) || null;
  }, [activeThread, users]);

  const selfNote = useMemo(
    () => notes.find((n) => n.userId === currentUser.id) || null,
    [notes, currentUser.id]
  );

  // Voice recorder timer
  useEffect(() => {
    if (!recordingVoice) {
      setVoiceElapsed(0);
      return;
    }
    const id = window.setInterval(() => setVoiceElapsed((s) => s + 1), 1000);
    return () => window.clearInterval(id);
  }, [recordingVoice]);

  useEffect(() => {
    if (!open) return;
    function onKey(e: KeyboardEvent) {
      if (e.key === 'Escape') {
        if (lightboxUrl) setLightboxUrl(null);
        else if (unsendTargetMsg) setUnsendTargetMsg(null);
        else if (forwardTargetMsg) setForwardTargetMsg(null);
        else if (noteModal.open) setNoteModal((n) => ({ ...n, open: false }));
        else if (newChatOpen) setNewChatOpen(false);
        else if (!callState) onClose();
      }
    }
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [
    open,
    onClose,
    lightboxUrl,
    unsendTargetMsg,
    forwardTargetMsg,
    noteModal.open,
    newChatOpen,
    callState,
  ]);

  // Clear ephemeral composer state when switching threads
  useEffect(() => {
    if (typingIdleTimerRef.current !== null) {
      window.clearTimeout(typingIdleTimerRef.current);
      typingIdleTimerRef.current = null;
    }
    if (lastTypingSentRef.current.active && lastTypingSentRef.current.threadId) {
      onTypingChange?.(lastTypingSentRef.current.threadId, false);
      lastTypingSentRef.current = { threadId: '', active: false, at: 0 };
    }
    setReplyTarget(null);
    setEditingMsg(null);
    setDraft('');
    setStagedImage(null);
    setStagedVideo(null);
    setStagedFile(null);
    setMediaError(null);
    setVideoUrlDraft('');
    setPickerTab('none');
    setActiveMsgActionId(null);
  }, [activeThreadId, onTypingChange]);

  // Debounced live typing status emitter (>= 1.2s throttle)
  useEffect(() => {
    if (!open || !activeThread || !onTypingChange) return;
    const tid = activeThread.id;
    const hasDraft = draft.trim().length > 0 && !editingMsg;

    if (!hasDraft) {
      if (typingIdleTimerRef.current !== null) {
        window.clearTimeout(typingIdleTimerRef.current);
        typingIdleTimerRef.current = null;
      }
      if (lastTypingSentRef.current.active && lastTypingSentRef.current.threadId === tid) {
        lastTypingSentRef.current = { threadId: tid, active: false, at: Date.now() };
        onTypingChange(tid, false);
      }
      return;
    }

    const now = Date.now();
    if (
      !lastTypingSentRef.current.active ||
      lastTypingSentRef.current.threadId !== tid ||
      now - lastTypingSentRef.current.at > 2000
    ) {
      lastTypingSentRef.current = { threadId: tid, active: true, at: now };
      onTypingChange(tid, true);
    }

    if (typingIdleTimerRef.current !== null) {
      window.clearTimeout(typingIdleTimerRef.current);
    }
    typingIdleTimerRef.current = window.setTimeout(() => {
      if (lastTypingSentRef.current.active && lastTypingSentRef.current.threadId === tid) {
        lastTypingSentRef.current = { threadId: tid, active: false, at: Date.now() };
        onTypingChange(tid, false);
      }
    }, 2400);

    return () => {
      if (typingIdleTimerRef.current !== null) {
        window.clearTimeout(typingIdleTimerRef.current);
        typingIdleTimerRef.current = null;
      }
    };
  }, [draft, editingMsg, open, activeThread?.id, onTypingChange]);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [activeThread?.messages.length, typingThreadId]);

  function showToast(msg: string) {
    setToastText(msg);
    window.setTimeout(() => setToastText((curr) => (curr === msg ? null : curr)), 2000);
  }

  function jumpToMessage(messageId: string) {
    const el = messageRefs.current[messageId];
    if (!el) return;
    el.scrollIntoView({ behavior: 'smooth', block: 'center' });
    setHighlightedMsgId(messageId);
    window.setTimeout(() => setHighlightedMsgId(null), 1500);
  }

  const archivedCount = allThreads.filter((t) => t.archived).length;
  const requestsCount = allThreads.filter(
    (t) => !t.archived && t.kind === 'request'
  ).length;
  const unreadThreadsCount = allThreads.filter(
    (t) => !t.archived && t.unreadCount > 0
  ).length;

  const filteredThreads = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return allThreads
      .filter((t) => {
        if (filter === 'archived') return Boolean(t.archived);
        if (t.archived) return false;
        if (filter === 'unread') return t.unreadCount > 0;
        if (filter === 'groups') return t.kind === 'group';
        if (filter === 'requests') return t.kind === 'request';
        return t.kind !== 'request';
      })
      .filter((t) => {
        if (!q) return true;
        const peer = users.find((u) => u.id === t.userId);
        const title = (t.nickname || t.groupName || peer?.name || '').toLowerCase();
        const msgMatch = t.messages.some(
          (m) => !m.unsent && !m.hiddenForSelf && m.text.toLowerCase().includes(q)
        );
        return title.includes(q) || msgMatch;
      })
      .sort((a, b) => Number(Boolean(b.pinned)) - Number(Boolean(a.pinned)));
  }, [allThreads, filter, searchQuery, users]);

  const searchMatchingUsers = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return [];
    const existingPeerIds = new Set(
      filteredThreads.filter((t) => t.kind !== 'group').map((t) => t.userId)
    );
    return users.filter(
      (u) =>
        u.id !== currentUser.id &&
        !existingPeerIds.has(u.id) &&
        (u.name.toLowerCase().includes(q) ||
          u.handle.toLowerCase().includes(q) ||
          u.id.toLowerCase().includes(q))
    );
  }, [searchQuery, users, currentUser.id, filteredThreads]);

  const onlineAndNoteUsers = useMemo(() => {
    return users
      .filter((u) => u.id !== currentUser.id)
      .map((u) => ({
        user: u,
        note: notes.find((n) => n.userId === u.id) || null,
      }))
      .filter((entry) => entry.user.isOnline || entry.note !== null);
  }, [users, notes, currentUser.id]);

  if (!open) return null;

  const activeTheme =
    COREX_CHAT_THEMES.find((t) => t.color === (activeThread?.themeColor || '#06B6D4')) ||
    COREX_CHAT_THEMES[0];
  const activeQuickEmoji = activeThread?.quickEmoji || '👍';
  const activeTitle = activeThread
    ? activeThread.nickname ||
      activeThread.groupName ||
      activePeer?.name ||
      activeThread.userId ||
      'Conversation'
    : '';

  const visibleMessages = (activeThread?.messages || []).filter((m) => !m.hiddenForSelf);

  const lastOutgoingIdx = (() => {
    for (let i = visibleMessages.length - 1; i >= 0; i--) {
      if (visibleMessages[i].senderId === currentUser.id && !visibleMessages[i].unsent) {
        return i;
      }
    }
    return -1;
  })();

  async function handleImageUpload(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    setMediaError(null);
    setUploadingMedia('image');
    setUploadProgress(5);
    try {
      const uploaded = await uploadCorexMedia(file, 'image', {
        maxImageDimension: 1400,
        imageQuality: 0.85,
        onProgress: setUploadProgress,
      });
      setStagedImage(uploaded.url);
      setStagedVideo(null);
      setStagedFile(null);
      setPickerTab('none');
    } catch (err) {
      setMediaError(err instanceof Error ? err.message : 'Could not upload photo.');
    } finally {
      setUploadingMedia(null);
      setUploadProgress(0);
    }
  }

  async function processVideoFileUpload(file: File) {
    setMediaError(null);
    setUploadingMedia('video');
    setUploadProgress(2);
    try {
      const uploaded = await uploadCorexMedia(file, 'video', {
        onProgress: setUploadProgress,
      });
      setStagedVideo({
        url: uploaded.url,
        fileName: file.name,
        sizeLabel: formatMediaBytes(file.size),
      });
      setStagedImage(null);
      setStagedFile(null);
      setPickerTab('none');
    } catch (err) {
      setMediaError(err instanceof Error ? err.message : 'Could not upload video.');
    } finally {
      setUploadingMedia(null);
      setUploadProgress(0);
    }
  }

  function handleVideoInputChange(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    void processVideoFileUpload(file);
  }

  function handleFileUpload(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    if (file.type.startsWith('video/') || inferVideoMimeType(file)) {
      void processVideoFileUpload(file);
      return;
    }
    if (file.type.startsWith('image/')) {
      setMediaError(null);
      setUploadingMedia('image');
      setUploadProgress(5);
      void uploadCorexMedia(file, 'image', { onProgress: setUploadProgress })
        .then((uploaded) => {
          setStagedImage(uploaded.url);
          setStagedVideo(null);
          setStagedFile(null);
          setPickerTab('none');
        })
        .catch((err) => {
          setMediaError(err instanceof Error ? err.message : 'Could not upload image.');
        })
        .finally(() => {
          setUploadingMedia(null);
          setUploadProgress(0);
        });
      return;
    }
    setStagedFile({ name: file.name, size: formatMediaBytes(file.size) });
    setStagedImage(null);
    setStagedVideo(null);
    setPickerTab('none');
  }

  function handleStageVideoUrl() {
    const clean = videoUrlDraft.trim();
    if (!clean) return;
    if (!/^https?:\/\//i.test(clean) && !clean.startsWith('/api/media/')) {
      setMediaError('Please enter a valid video URL (https://...).');
      return;
    }
    setMediaError(null);
    setStagedVideo({ url: clean });
    setStagedImage(null);
    setStagedFile(null);
    setVideoUrlDraft('');
    setPickerTab('none');
  }

  function handleComposerSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!activeThread || uploadingMedia) return;

    if (editingMsg) {
      if (!draft.trim()) return;
      onEditMessage(activeThread.id, editingMsg.id, draft.trim());
      setEditingMsg(null);
      setDraft('');
      return;
    }

    const trimmed = draft.trim();
    if (!trimmed && !stagedImage && !stagedVideo && !stagedFile) return;

    const replyData = replyTarget
      ? {
          id: replyTarget.id,
          senderName:
            replyTarget.senderId === currentUser.id
              ? 'You'
              : replyTarget.senderName || activePeer?.name || 'Member',
          text: getLastMessagePreview(replyTarget),
        }
      : undefined;

    if (stagedVideo) {
      onSendMessage(activeThread.id, {
        text: trimmed,
        type: 'video',
        mediaUrl: stagedVideo.url,
        fileName: stagedVideo.fileName,
        fileSize: stagedVideo.sizeLabel,
        replyTo: replyData,
      });
    } else if (stagedImage) {
      onSendMessage(activeThread.id, {
        text: trimmed,
        type: 'image',
        mediaUrl: stagedImage,
        replyTo: replyData,
      });
    } else if (stagedFile) {
      onSendMessage(activeThread.id, {
        text: trimmed || stagedFile.name,
        type: 'file',
        fileName: stagedFile.name,
        fileSize: stagedFile.size,
        replyTo: replyData,
      });
    } else {
      onSendMessage(activeThread.id, {
        text: trimmed,
        type: 'text',
        replyTo: replyData,
      });
    }

    setDraft('');
    setReplyTarget(null);
    setStagedImage(null);
    setStagedVideo(null);
    setStagedFile(null);
    setMediaError(null);
    setPickerTab('none');
  }

  function handleSendVoiceNote() {
    if (!activeThread) return;
    const dur = Math.max(2, voiceElapsed);
    onSendMessage(activeThread.id, {
      text: `Voice message (${formatVoiceDuration(dur)})`,
      type: 'voice',
      voiceDurationSec: dur,
      replyTo: replyTarget
        ? {
            id: replyTarget.id,
            senderName:
              replyTarget.senderId === currentUser.id
                ? 'You'
                : replyTarget.senderName || activePeer?.name || 'Member',
            text: getLastMessagePreview(replyTarget),
          }
        : undefined,
    });
    setRecordingVoice(false);
    setReplyTarget(null);
  }

  function handleStartCall(mode: 'voice' | 'video') {
    if (!activeThread) return;
    setCallState({
      mode,
      threadId: activeThread.id,
      title: activeTitle,
      subtitle:
        activeThread.kind === 'group'
          ? `${activeThread.memberIds?.length || 3} members · Corex Audio/Video`
          : activePeer?.lastActiveLabel || 'Corex Encrypted Call',
      avatarUrl: activeThread.groupAvatarUrl || activePeer?.avatarUrl,
      gradient: activePeer?.avatarGradient || 'from-[#8B5CF6] to-[#06B6D4]',
    });
  }

  return (
    <div
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
      className="fixed inset-0 z-50 bg-black/75 backdrop-blur-sm flex items-center justify-center sm:p-4 lg:p-6"
    >
      <div className="relative w-full h-full sm:h-[90vh] sm:max-w-[1160px] sm:rounded-2xl bg-[var(--cx-surface)] border border-[var(--cx-border)] shadow-2xl overflow-hidden flex">
        {/* LEFT PANE: Chats Inbox & Notes */}
        <section
          className={`${
            activeThread ? 'hidden md:flex' : 'flex'
          } w-full md:w-[340px] lg:w-[360px] h-full border-r border-[var(--cx-border)] flex-col shrink-0 bg-[var(--cx-surface)]`}
        >
          {/* Inbox Header */}
          <div className="h-14 px-4 border-b border-[var(--cx-border)] flex items-center justify-between gap-2 shrink-0">
            <div>
              <div className="flex items-center gap-2">
                <h2 className="font-display font-bold text-base text-[var(--cx-text)]">
                  Messenger
                </h2>
                <button
                  type="button"
                  onClick={() => {
                    if (!isLiveMode && onOpenAuth) onOpenAuth();
                  }}
                  className={`px-2 py-0.5 rounded-full border text-[10px] font-semibold inline-flex items-center gap-1 ${
                    syncStatus === 'synced'
                      ? 'bg-emerald-500/10 border-emerald-400/30 text-emerald-300'
                      : syncStatus === 'connecting'
                      ? 'bg-[#06B6D4]/15 border-cyan-400/35 text-[#22D3EE]'
                      : syncStatus === 'error'
                      ? 'bg-red-500/10 border-red-400/30 text-red-300'
                      : 'bg-amber-500/10 border-amber-400/30 text-amber-300 hover:border-cyan-400/50 cursor-pointer'
                  }`}
                >
                  <span
                    className={`w-1.5 h-1.5 rounded-full ${
                      syncStatus === 'synced'
                        ? 'bg-emerald-400'
                        : syncStatus === 'connecting'
                        ? 'bg-[#22D3EE] animate-pulse'
                        : syncStatus === 'error'
                        ? 'bg-red-400'
                        : 'bg-amber-400'
                    }`}
                  />
                  <span>
                    {syncStatus === 'synced'
                      ? 'Live Sync'
                      : syncStatus === 'connecting'
                      ? 'Syncing'
                      : syncStatus === 'error'
                      ? 'Sync Error'
                      : 'Local · Sign in'}
                  </span>
                </button>
              </div>
              <p className="text-[11px] text-[var(--cx-text-secondary)]">
                Chats · Notes · Calls
              </p>
            </div>
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                title="Leave a Note"
                onClick={() =>
                  setNoteModal({
                    open: true,
                    mode: 'self',
                    user: currentUser,
                    note: selfNote,
                  })
                }
                className="min-h-[36px] px-2.5 rounded-xl bg-[var(--cx-input-bg)] border border-[var(--cx-border)] hover:border-cyan-400/50 text-xs font-medium text-[var(--cx-text)] inline-flex items-center gap-1 cursor-pointer"
              >
                <Edit3 className="w-3.5 h-3.5 text-[#22D3EE]" />
                <span>Note</span>
              </button>
              <button
                type="button"
                title="New Message or Group"
                aria-label="New message or group"
                onClick={() => setNewChatOpen(true)}
                className="min-h-[36px] min-w-[36px] rounded-xl bg-[#06B6D4] hover:bg-[#22D3EE] text-[#090A0F] flex items-center justify-center transition-colors cursor-pointer"
              >
                <Plus className="w-4 h-4" />
              </button>
              <button
                type="button"
                aria-label="Close Messenger"
                onClick={onClose}
                className="md:hidden min-h-[36px] min-w-[36px] rounded-xl bg-[var(--cx-input-bg)] border border-[var(--cx-border)] flex items-center justify-center text-[var(--cx-text)] cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          </div>

          {/* Search Inbox */}
          <div className="px-3 pt-3 pb-2 shrink-0">
            <div className="relative">
              <Search className="w-3.5 h-3.5 text-[var(--cx-text-secondary)] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search chats, people, or messages..."
                className="w-full min-h-[38px] rounded-xl bg-[var(--cx-input-bg)] border border-[var(--cx-border)] pl-9 pr-8 text-xs text-[var(--cx-text)] placeholder-[var(--cx-text-secondary)] outline-none focus:border-cyan-400/60"
              />
              {searchQuery && (
                <button
                  type="button"
                  aria-label="Clear chat search"
                  onClick={() => setSearchQuery('')}
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 text-[var(--cx-text-secondary)] hover:text-[var(--cx-text)] cursor-pointer"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              )}
            </div>
          </div>

          {/* Active Online Friends & Notes Strip */}
          <div className="px-3 py-2 border-b border-[var(--cx-border)] shrink-0">
            <div className="flex items-end gap-3 overflow-x-auto cx-scroll pb-1 pt-4">
              {/* Self Note Bubble */}
              <button
                type="button"
                onClick={() =>
                  setNoteModal({
                    open: true,
                    mode: 'self',
                    user: currentUser,
                    note: selfNote,
                  })
                }
                className="relative flex flex-col items-center gap-1 w-16 shrink-0 group cursor-pointer"
              >
                <div className="absolute -top-4 left-1/2 -translate-x-1/2 max-w-[74px] px-2 py-0.5 rounded-xl bg-[var(--cx-input-bg)] border border-cyan-400/45 text-[10px] text-[var(--cx-text)] truncate shadow-md z-10">
                  {selfNote
                    ? `${selfNote.emoji} ${selfNote.song ? '🎵 ' : ''}${selfNote.text}`
                    : '+ Note'}
                </div>
                <div className="relative">
                  <CorexAvatar
                    name={currentUser.name}
                    gradient={currentUser.avatarGradient}
                    src={currentUser.avatarUrl}
                    size="md"
                    online
                  />
                  <span className="absolute -top-0.5 -right-0.5 w-4 h-4 rounded-full bg-[#06B6D4] text-[#090A0F] border-2 border-[var(--cx-surface)] flex items-center justify-center">
                    <Plus className="w-2.5 h-2.5" />
                  </span>
                </div>
                <span className="text-[11px] text-[var(--cx-text-secondary)] group-hover:text-[var(--cx-text)] truncate w-full text-center">
                  Your note
                </span>
              </button>

              {onlineAndNoteUsers.map(({ user, note }) => {
                const noteReactCount = note ? Object.keys(note.reactions || {}).length : 0;
                const noteReplyCount = note
                  ? Math.max(note.replies?.length || 0, note.repliesCount || 0)
                  : 0;
                return (
                  <button
                    key={user.id}
                    type="button"
                    onClick={() => {
                      if (note) {
                        setNoteModal({
                          open: true,
                          mode: 'view',
                          user,
                          note,
                        });
                      } else {
                        onSelectThread(user.id);
                      }
                    }}
                    className="relative flex flex-col items-center gap-1 w-16 shrink-0 group cursor-pointer"
                  >
                    {note && (
                      <div
                        title={note.song ? `${note.text} · 🎵 ${note.song}` : note.text}
                        className="absolute -top-4 left-1/2 -translate-x-1/2 max-w-[78px] px-2 py-0.5 rounded-xl bg-[#171A26] border border-white/15 text-[10px] text-white truncate shadow-md z-10 flex items-center gap-0.5"
                      >
                        <span>{note.emoji}</span>
                        {note.song && <span className="text-[#22D3EE]">♪</span>}
                        <span className="truncate">{note.text}</span>
                      </div>
                    )}
                    <div className="relative">
                      <CorexAvatar
                        name={user.name}
                        gradient={user.avatarGradient}
                        src={user.avatarUrl}
                        size="md"
                        online={user.isOnline}
                        storyRing={Boolean(note)}
                      />
                      {note && (noteReactCount > 0 || noteReplyCount > 0) && (
                        <span className="absolute -bottom-0.5 -left-1 px-1 rounded-full bg-[#10121A] border border-cyan-400/50 text-[9px] font-bold text-[#22D3EE] tabular-nums">
                          {noteReactCount + noteReplyCount}
                        </span>
                      )}
                    </div>
                    <span className="text-[11px] text-[var(--cx-text-secondary)] group-hover:text-[var(--cx-text)] truncate w-full text-center">
                      {user.name.split(' ')[0]}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Filter Tabs */}
          <div className="px-3 pt-2.5 pb-1.5 flex items-center gap-1 overflow-x-auto cx-scroll shrink-0">
            {(
              [
                { id: 'all', label: 'All' },
                { id: 'unread', label: `Unread${unreadThreadsCount ? ` (${unreadThreadsCount})` : ''}` },
                { id: 'groups', label: 'Groups' },
                { id: 'requests', label: `Requests${requestsCount ? ` (${requestsCount})` : ''}` },
                ...(archivedCount > 0 || filter === 'archived'
                  ? [{ id: 'archived' as const, label: `Archived (${archivedCount})` }]
                  : []),
              ] as { id: InboxFilter; label: string }[]
            ).map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setFilter(tab.id)}
                className={`px-2.5 py-1.5 rounded-lg text-[11px] font-semibold whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                  filter === tab.id
                    ? 'bg-[#06B6D4] text-[#090A0F]'
                    : 'bg-[var(--cx-input-bg)] text-[var(--cx-text-secondary)] hover:text-[var(--cx-text)]'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>

          {/* Conversation List */}
          <div className="flex-1 overflow-y-auto cx-scroll p-2 space-y-1">
            {filteredThreads.length === 0 && searchMatchingUsers.length === 0 ? (
              <div className="py-10 px-4 text-center space-y-3">
                <p className="text-xs font-medium text-[var(--cx-text)]">
                  No conversations found
                </p>
                <p className="text-[11px] text-[var(--cx-text-secondary)]">
                  Start a new chat, enter a user ID, or switch inbox filters above.
                </p>
                {searchQuery.trim() && /^[a-zA-Z0-9_-]{3,128}$/.test(searchQuery.trim()) && (
                  <button
                    type="button"
                    onClick={() => {
                      onSelectThread(searchQuery.trim());
                      setSearchQuery('');
                    }}
                    className="min-h-[36px] px-3.5 rounded-xl bg-[#06B6D4] hover:bg-[#22D3EE] text-[#090A0F] text-xs font-semibold cursor-pointer"
                  >
                    Message ID: {searchQuery.trim()}
                  </button>
                )}
              </div>
            ) : (
              <>
                {filteredThreads.map((thread) => {
                const isGroup = thread.kind === 'group';
                const peer = !isGroup
                  ? users.find((u) => u.id === thread.userId)
                  : undefined;
                const title =
                  thread.nickname ||
                  thread.groupName ||
                  peer?.name ||
                  'Conversation';
                const visibleThreadMsgs = thread.messages.filter(
                  (m) => !m.hiddenForSelf
                );
                const lastMsg = visibleThreadMsgs[visibleThreadMsgs.length - 1];
                const isActive = activeThread?.id === thread.id;
                const isTyping = typingThreadId === thread.id;
                const activeStatus = isGroup
                  ? `${thread.memberIds?.length || 3} members`
                  : peer?.lastActiveLabel || (peer?.isOnline ? 'Active now' : 'Offline');

                return (
                  <div
                    key={thread.id}
                    className={`relative group rounded-2xl transition-colors ${
                      isActive
                        ? 'bg-[#06B6D4]/12 border border-cyan-400/35'
                        : 'hover:bg-[var(--cx-surface-hover)] border border-transparent'
                    }`}
                  >
                    <button
                      type="button"
                      onClick={() => onSelectThread(thread.id)}
                      className="w-full flex items-center gap-3 p-2.5 pr-10 text-left cursor-pointer"
                    >
                      <CorexAvatar
                        name={title}
                        gradient={
                          peer?.avatarGradient || 'from-[#8B5CF6] to-[#06B6D4]'
                        }
                        src={thread.groupAvatarUrl || peer?.avatarUrl}
                        size="md"
                        online={peer?.isOnline}
                      />

                      <div className="flex-1 min-w-0">
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-xs sm:text-sm font-semibold text-[var(--cx-text)] truncate flex items-center gap-1">
                            {thread.pinned && (
                              <Pin className="w-3 h-3 text-[#22D3EE] shrink-0" />
                            )}
                            <span className="truncate">{title}</span>
                            {peer?.verified && (
                              <BadgeCheck className="w-3.5 h-3.5 text-[#22D3EE] shrink-0" />
                            )}
                            {thread.muted && (
                              <BellOff className="w-3 h-3 text-[var(--cx-text-secondary)] shrink-0" />
                            )}
                          </span>
                          <span className="text-[10px] text-[var(--cx-text-secondary)] shrink-0">
                            {lastMsg?.createdAtLabel || thread.lastUpdatedLabel || ''}
                          </span>
                        </div>

                        <div className="flex items-center justify-between gap-2 mt-0.5">
                          <span
                            className={`text-xs truncate ${
                              isTyping
                                ? 'text-[#22D3EE] font-medium'
                                : thread.unreadCount > 0
                                ? 'text-[var(--cx-text)] font-medium'
                                : 'text-[var(--cx-text-secondary)]'
                            }`}
                          >
                            {isTyping
                              ? 'Typing...'
                              : lastMsg
                              ? getLastMessagePreview(lastMsg)
                              : thread.lastMessagePreview || 'Start a conversation'}
                          </span>

                          {thread.unreadCount > 0 && (
                            <span className="min-w-[18px] h-[18px] px-1 rounded-full bg-[#06B6D4] text-[#090A0F] text-[10px] font-bold flex items-center justify-center tabular-nums shrink-0">
                              {thread.unreadCount}
                            </span>
                          )}
                        </div>

                        <div className="text-[10px] text-[var(--cx-text-secondary)] mt-0.5 truncate">
                          {activeStatus}
                        </div>
                      </div>
                    </button>

                    {/* Row Context Menu Trigger */}
                    <button
                      type="button"
                      aria-label={`Options for ${title}`}
                      onClick={(e) => {
                        e.stopPropagation();
                        setThreadMenuId(threadMenuId === thread.id ? null : thread.id);
                      }}
                      className="absolute right-2 top-1/2 -translate-y-1/2 w-7 h-7 rounded-lg opacity-80 sm:opacity-0 sm:group-hover:opacity-100 hover:bg-[var(--cx-input-bg)] flex items-center justify-center text-[var(--cx-text-secondary)] hover:text-[var(--cx-text)] cursor-pointer transition-opacity"
                    >
                      <MoreHorizontal className="w-4 h-4" />
                    </button>

                    {threadMenuId === thread.id && (
                      <div
                        onClick={(e) => e.stopPropagation()}
                        className="absolute right-2 top-11 w-44 rounded-xl bg-[var(--cx-surface)] border border-[var(--cx-border)] shadow-2xl p-1 z-30"
                      >
                        <button
                          type="button"
                          onClick={() => {
                            onUpdateThread(thread.id, { pinned: !thread.pinned });
                            setThreadMenuId(null);
                          }}
                          className="w-full px-2.5 py-2 rounded-lg hover:bg-[var(--cx-surface-hover)] text-xs text-[var(--cx-text)] flex items-center gap-2 cursor-pointer"
                        >
                          <Pin className="w-3.5 h-3.5 text-[#22D3EE]" />
                          <span>{thread.pinned ? 'Unpin chat' : 'Pin chat'}</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            onUpdateThread(thread.id, { muted: !thread.muted });
                            setThreadMenuId(null);
                          }}
                          className="w-full px-2.5 py-2 rounded-lg hover:bg-[var(--cx-surface-hover)] text-xs text-[var(--cx-text)] flex items-center gap-2 cursor-pointer"
                        >
                          {thread.muted ? (
                            <Bell className="w-3.5 h-3.5" />
                          ) : (
                            <BellOff className="w-3.5 h-3.5" />
                          )}
                          <span>{thread.muted ? 'Unmute' : 'Mute alerts'}</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            onUpdateThread(thread.id, { archived: !thread.archived });
                            setThreadMenuId(null);
                          }}
                          className="w-full px-2.5 py-2 rounded-lg hover:bg-[var(--cx-surface-hover)] text-xs text-[var(--cx-text)] flex items-center gap-2 cursor-pointer"
                        >
                          {thread.archived ? (
                            <ArchiveRestore className="w-3.5 h-3.5" />
                          ) : (
                            <Archive className="w-3.5 h-3.5" />
                          )}
                          <span>{thread.archived ? 'Unarchive' : 'Archive chat'}</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            onDeleteThread(thread.id);
                            setThreadMenuId(null);
                          }}
                          className="w-full px-2.5 py-2 rounded-lg hover:bg-red-500/10 text-xs text-red-400 flex items-center gap-2 cursor-pointer"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                          <span>Delete chat</span>
                        </button>
                      </div>
                    )}
                  </div>
                );
              })}

              {searchMatchingUsers.length > 0 && (
                <div className="pt-2 mt-2 border-t border-[var(--cx-border)] space-y-1">
                  <div className="px-2.5 py-1 text-[10px] font-semibold uppercase tracking-wider text-[#22D3EE]">
                    Contacts &amp; IDs
                  </div>
                  {searchMatchingUsers.map((u) => (
                    <button
                      key={u.id}
                      type="button"
                      onClick={() => {
                        onSelectThread(u.id);
                        setSearchQuery('');
                      }}
                      className="w-full p-2.5 rounded-2xl hover:bg-[var(--cx-surface-hover)] flex items-center justify-between gap-2.5 text-left transition-colors cursor-pointer"
                    >
                      <div className="flex items-center gap-2.5 min-w-0">
                        <CorexAvatar
                          name={u.name}
                          gradient={u.avatarGradient}
                          src={u.avatarUrl}
                          size="sm"
                          online={u.isOnline}
                        />
                        <div className="min-w-0">
                          <div className="text-xs font-semibold text-[var(--cx-text)] truncate">
                            {u.name}
                          </div>
                          <div className="text-[10px] text-[var(--cx-text-secondary)] truncate">
                            {u.handle} · ID: {u.id}
                          </div>
                        </div>
                      </div>
                      <span className="text-[10px] font-semibold text-[#22D3EE] shrink-0">
                        Chat
                      </span>
                    </button>
                  ))}
                </div>
              )}

              {searchQuery.trim() &&
                /^[a-zA-Z0-9_-]{3,128}$/.test(searchQuery.trim()) &&
                !users.some((u) => u.id === searchQuery.trim()) && (
                  <button
                    type="button"
                    onClick={() => {
                      onSelectThread(searchQuery.trim());
                      setSearchQuery('');
                    }}
                    className="w-full mt-2 p-2.5 rounded-2xl bg-[#06B6D4]/12 border border-cyan-400/35 hover:bg-[#06B6D4]/20 flex items-center justify-between gap-2 text-left cursor-pointer"
                  >
                    <span className="text-xs font-semibold text-[#22D3EE] truncate">
                      Open chat with ID: {searchQuery.trim()}
                    </span>
                    <Send className="w-3.5 h-3.5 text-[#22D3EE] shrink-0" />
                  </button>
                )}
              </>
            )}
          </div>
        </section>

        {/* CENTER PANE: Active Conversation */}
        <section
          className={`${
            activeThread ? 'flex' : 'hidden md:flex'
          } flex-1 min-w-0 h-full flex-col bg-[var(--cx-bg)]/45 relative`}
        >
          {!activeThread ? (
            <div className="flex-1 flex flex-col items-center justify-center p-6 text-center space-y-3">
              <div className="w-14 h-14 rounded-2xl bg-[#06B6D4]/15 border border-cyan-400/35 flex items-center justify-center text-[#22D3EE]">
                <UsersRound className="w-6 h-6" />
              </div>
              <h3 className="font-display font-bold text-lg text-[var(--cx-text)]">
                Select a conversation
              </h3>
              <p className="text-xs text-[var(--cx-text-secondary)] max-w-xs">
                Pick a thread from the left or start a new direct or group chat in Corex Messenger.
              </p>
              <button
                type="button"
                onClick={() => setNewChatOpen(true)}
                className="min-h-[40px] px-4 rounded-xl bg-[#06B6D4] hover:bg-[#22D3EE] text-[#090A0F] text-xs font-semibold cursor-pointer"
              >
                New Message / Group
              </button>
            </div>
          ) : (
            <>
              {/* Chat Header */}
              <div className="h-14 px-3 sm:px-4 border-b border-[var(--cx-border)] bg-[var(--cx-surface)] flex items-center justify-between gap-2 shrink-0">
                <div className="flex items-center gap-2 min-w-0">
                  <button
                    type="button"
                    aria-label="Back to inbox"
                    onClick={() => onSelectThread('')}
                    className="md:hidden min-h-[38px] min-w-[38px] rounded-xl hover:bg-[var(--cx-surface-hover)] flex items-center justify-center text-[var(--cx-text)] cursor-pointer"
                  >
                    <ArrowLeft className="w-4 h-4" />
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      if (activePeer) {
                        onViewProfile(activePeer.id);
                        onClose();
                      } else {
                        setShowInfo((s) => !s);
                      }
                    }}
                    className="flex items-center gap-2.5 min-w-0 text-left cursor-pointer"
                  >
                    <CorexAvatar
                      name={activeTitle}
                      gradient={
                        activePeer?.avatarGradient || 'from-[#8B5CF6] to-[#06B6D4]'
                      }
                      src={activeThread.groupAvatarUrl || activePeer?.avatarUrl}
                      size="sm"
                      online={activePeer?.isOnline}
                    />
                    <div className="min-w-0">
                      <div className="flex items-center gap-1 text-sm font-semibold text-[var(--cx-text)] truncate">
                        <span className="truncate">{activeTitle}</span>
                        {activePeer?.verified && (
                          <BadgeCheck className="w-3.5 h-3.5 text-[#22D3EE] shrink-0" />
                        )}
                        {activeThread.muted && (
                          <BellOff className="w-3 h-3 text-[var(--cx-text-secondary)] shrink-0" />
                        )}
                      </div>
                      <div className="text-[11px] text-[var(--cx-text-secondary)] truncate">
                        {typingThreadId === activeThread.id ? (
                          <span className="text-[#22D3EE]">Typing...</span>
                        ) : activeThread.kind === 'group' ? (
                          `${activeThread.memberIds?.length || 3} members`
                        ) : (
                          activePeer?.lastActiveLabel ||
                          (activePeer?.isOnline ? 'Active now' : 'Offline')
                        )}
                      </div>
                    </div>
                  </button>
                </div>

                {/* Call & Info Action Buttons */}
                <div className="flex items-center gap-1.5 shrink-0">
                  <button
                    type="button"
                    aria-label="Voice Call"
                    title="Voice Call"
                    onClick={() => handleStartCall('voice')}
                    className="min-h-[38px] min-w-[38px] rounded-xl bg-[var(--cx-input-bg)] border border-[var(--cx-border)] hover:border-cyan-400/50 text-[#22D3EE] flex items-center justify-center transition-colors cursor-pointer"
                  >
                    <Phone className="w-4 h-4" />
                  </button>
                  <button
                    type="button"
                    aria-label="Video Call"
                    title="Video Call"
                    onClick={() => handleStartCall('video')}
                    className="min-h-[38px] min-w-[38px] rounded-xl bg-[var(--cx-input-bg)] border border-[var(--cx-border)] hover:border-cyan-400/50 text-[#22D3EE] flex items-center justify-center transition-colors cursor-pointer"
                  >
                    <Video className="w-4 h-4" />
                  </button>
                  <button
                    type="button"
                    aria-label="Chat Info"
                    title="Chat Details & Customization"
                    onClick={() => setShowInfo((s) => !s)}
                    className={`min-h-[38px] min-w-[38px] rounded-xl border flex items-center justify-center transition-colors cursor-pointer ${
                      showInfo
                        ? 'bg-[#06B6D4]/20 border-cyan-400/60 text-[#22D3EE]'
                        : 'bg-[var(--cx-input-bg)] border-[var(--cx-border)] hover:border-cyan-400/50 text-[var(--cx-text)]'
                    }`}
                  >
                    <Info className="w-4 h-4" />
                  </button>
                  <button
                    type="button"
                    aria-label="Close Messenger"
                    onClick={onClose}
                    className="min-h-[38px] min-w-[38px] rounded-xl bg-[var(--cx-input-bg)] border border-[var(--cx-border)] hover:border-cyan-400/50 text-[var(--cx-text)] flex items-center justify-center transition-colors cursor-pointer"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>
              </div>

              {/* Message Request Accept/Decline Banner */}
              {activeThread.kind === 'request' && (
                <div className="px-4 py-2.5 bg-[#06B6D4]/10 border-b border-cyan-400/25 flex flex-wrap items-center justify-between gap-2 text-xs shrink-0">
                  <span className="text-[var(--cx-text)]">
                    <strong>{activeTitle}</strong> wants to message you. Accept to reply normally.
                  </span>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => onAcceptRequestThread(activeThread.id)}
                      className="min-h-[32px] px-3 rounded-lg bg-[#06B6D4] hover:bg-[#22D3EE] text-[#090A0F] font-semibold cursor-pointer"
                    >
                      Accept
                    </button>
                    <button
                      type="button"
                      onClick={() => onDeleteThread(activeThread.id)}
                      className="min-h-[32px] px-3 rounded-lg bg-[var(--cx-input-bg)] border border-[var(--cx-border)] text-[var(--cx-text-secondary)] hover:text-red-400 font-semibold cursor-pointer"
                    >
                      Decline
                    </button>
                  </div>
                </div>
              )}

              {/* Messages Feed */}
              <div className="flex-1 overflow-y-auto cx-scroll p-4 space-y-3">
                {visibleMessages.length === 0 && (
                  <div className="py-12 text-center space-y-2">
                    <CorexAvatar
                      name={activeTitle}
                      gradient={
                        activePeer?.avatarGradient || 'from-[#8B5CF6] to-[#06B6D4]'
                      }
                      src={activeThread.groupAvatarUrl || activePeer?.avatarUrl}
                      size="lg"
                      online={activePeer?.isOnline}
                    />
                    <div className="text-sm font-semibold text-[var(--cx-text)]">
                      {activeTitle}
                    </div>
                    <p className="text-xs text-[var(--cx-text-secondary)] max-w-xs mx-auto">
                      Send a message, photo, voice clip, or note reply to get started.
                    </p>
                  </div>
                )}

                {visibleMessages.map((msg, idx) => {
                  const isMine = msg.senderId === currentUser.id;
                  const isGroup = activeThread.kind === 'group';
                  const msgReactions =
                    msg.reactions ||
                    (msg.reaction
                      ? [{ emoji: msg.reaction, count: 1, bySelf: false }]
                      : []);
                  const showActions = activeMsgActionId === msg.id;

                  if (msg.type === 'call') {
                    return (
                      <div key={msg.id} className="flex justify-center py-1">
                        <div className="px-3.5 py-1.5 rounded-full bg-[var(--cx-surface)] border border-[var(--cx-border)] text-[11px] text-[var(--cx-text-secondary)] inline-flex items-center gap-1.5">
                          <Phone className="w-3 h-3 text-[#22D3EE]" />
                          <span>{msg.text}</span>
                          <span>·</span>
                          <span>{msg.createdAtLabel}</span>
                        </div>
                      </div>
                    );
                  }

                  return (
                    <div
                      key={msg.id}
                      ref={(el) => {
                        messageRefs.current[msg.id] = el;
                      }}
                      className={`group flex flex-col ${
                        isMine ? 'items-end' : 'items-start'
                      } transition-all ${
                        highlightedMsgId === msg.id
                          ? 'ring-2 ring-[#22D3EE] rounded-2xl p-1 bg-[#22D3EE]/10'
                          : ''
                      }`}
                    >
                      {isGroup && !isMine && (
                        <span className="text-[11px] font-medium text-[var(--cx-text-secondary)] mb-1 px-1">
                          {msg.senderName || 'Member'}
                        </span>
                      )}

                      <div
                        className={`flex items-end gap-2 max-w-[88%] sm:max-w-[78%] ${
                          isMine ? 'flex-row-reverse' : 'flex-row'
                        }`}
                      >
                        {/* Bubble */}
                        <div
                          onClick={() =>
                            !msg.unsent &&
                            setActiveMsgActionId(showActions ? null : msg.id)
                          }
                          style={
                            isMine && !msg.unsent && msg.type !== 'sticker'
                              ? { background: activeTheme.gradient }
                              : undefined
                          }
                          className={`relative rounded-2xl text-sm leading-relaxed transition-transform cursor-pointer ${
                            msg.unsent
                              ? 'px-3.5 py-2 bg-[var(--cx-surface)] border border-[var(--cx-border)] text-[var(--cx-text-secondary)] italic text-xs'
                              : msg.type === 'sticker'
                              ? 'p-1 bg-transparent'
                              : isMine
                              ? 'px-3.5 py-2.5 text-white rounded-br-sm shadow-sm'
                              : 'px-3.5 py-2.5 bg-[var(--cx-surface)] border border-[var(--cx-border)] text-[var(--cx-text)] rounded-bl-sm'
                          }`}
                        >
                          {msg.unsent ? (
                            <span>
                              {isMine ? 'You unsent a message' : 'Message was unsent'}
                            </span>
                          ) : (
                            <>
                              {msg.forwarded && (
                                <div
                                  className={`text-[10px] mb-1 inline-flex items-center gap-1 ${
                                    isMine ? 'text-white/80' : 'text-[#22D3EE]'
                                  }`}
                                >
                                  <Forward className="w-3 h-3" />
                                  <span>Forwarded</span>
                                </div>
                              )}

                              {msg.replyTo && (
                                <button
                                  type="button"
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    jumpToMessage(msg.replyTo!.id);
                                  }}
                                  className={`w-full mb-1.5 px-2.5 py-1.5 rounded-xl text-left text-[11px] cursor-pointer ${
                                    isMine
                                      ? 'bg-black/20 text-white/90'
                                      : 'bg-[var(--cx-input-bg)] border border-[var(--cx-border)] text-[var(--cx-text-secondary)]'
                                  }`}
                                >
                                  <div className="font-semibold truncate">
                                    Replying to {msg.replyTo.senderName}
                                  </div>
                                  <div className="truncate opacity-85">
                                    {msg.replyTo.text}
                                  </div>
                                </button>
                              )}

                              {msg.type === 'sticker' && (
                                <div
                                  className={`w-28 h-28 rounded-2xl bg-gradient-to-br ${
                                    msg.stickerBg || 'from-cyan-500 to-blue-600'
                                  } flex flex-col items-center justify-center gap-1 shadow-lg border border-white/15`}
                                >
                                  <span className="text-4xl">{msg.stickerEmoji}</span>
                                  <span className="text-[11px] font-bold text-white tracking-wide">
                                    {msg.stickerLabel}
                                  </span>
                                </div>
                              )}

                              {(msg.type === 'video' || (Boolean(msg.mediaUrl) && isVideoMediaUrl(msg.mediaUrl))) &&
                                msg.mediaUrl && (
                                  <div className="space-y-1.5">
                                    <div className="relative rounded-xl overflow-hidden bg-black border border-white/15">
                                      <video
                                        src={msg.mediaUrl}
                                        controls
                                        playsInline
                                        preload="metadata"
                                        onClick={(e) => e.stopPropagation()}
                                        className="max-h-72 w-full rounded-xl bg-black"
                                      />
                                      <button
                                        type="button"
                                        title="Expand video"
                                        aria-label="Expand video"
                                        onClick={(e) => {
                                          e.stopPropagation();
                                          setLightboxUrl(msg.mediaUrl!);
                                        }}
                                        className="absolute top-2 right-2 w-7 h-7 rounded-lg bg-black/65 hover:bg-black/85 border border-white/20 text-white flex items-center justify-center cursor-pointer"
                                      >
                                        <Maximize2 className="w-3.5 h-3.5" />
                                      </button>
                                    </div>
                                    {msg.fileName && msg.fileSize && (
                                      <div className="text-[10px] opacity-80 truncate">
                                        🎬 {msg.fileName} · {msg.fileSize}
                                      </div>
                                    )}
                                    {msg.text && msg.text !== 'Video' && (
                                      <div className="whitespace-pre-wrap break-words">{msg.text}</div>
                                    )}
                                  </div>
                                )}

                              {msg.type === 'image' &&
                                !isVideoMediaUrl(msg.mediaUrl) &&
                                msg.mediaUrl && (
                                  <div className="space-y-1.5">
                                    <img
                                      src={msg.mediaUrl}
                                      alt={msg.text || 'Shared photo'}
                                      referrerPolicy="no-referrer"
                                      onClick={(e) => {
                                        e.stopPropagation();
                                        setLightboxUrl(msg.mediaUrl!);
                                      }}
                                      className="max-h-60 w-full rounded-xl object-cover border border-white/15 cursor-zoom-in"
                                    />
                                    {msg.text && msg.text !== 'Photo' && <div>{msg.text}</div>}
                                  </div>
                                )}

                              {msg.type === 'file' && (
                                <button
                                  type="button"
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    showToast(`Saved ${msg.fileName || 'file'}`);
                                  }}
                                  className={`flex items-center gap-2.5 p-2 rounded-xl text-left cursor-pointer ${
                                    isMine ? 'bg-black/20' : 'bg-[var(--cx-input-bg)]'
                                  }`}
                                >
                                  <div className="w-9 h-9 rounded-lg bg-white/15 flex items-center justify-center shrink-0">
                                    <FileText className="w-4 h-4" />
                                  </div>
                                  <div className="min-w-0">
                                    <div className="text-xs font-semibold truncate">
                                      {msg.fileName || 'Attachment'}
                                    </div>
                                    <div className="text-[10px] opacity-80">
                                      {msg.fileSize || 'Document'} · Tap to save
                                    </div>
                                  </div>
                                </button>
                              )}

                              {msg.type === 'voice' && (
                                <CorexVoicePlayer
                                  durationSec={msg.voiceDurationSec || 5}
                                  isMine={isMine}
                                />
                              )}

                              {(!msg.type || msg.type === 'text') && (
                                <span className="whitespace-pre-wrap break-words">
                                  {msg.text}
                                </span>
                              )}
                            </>
                          )}
                        </div>

                        {/* Quick Hover/Tap Action Trigger */}
                        {!msg.unsent && (
                          <button
                            type="button"
                            aria-label="Message actions"
                            onClick={() =>
                              setActiveMsgActionId(showActions ? null : msg.id)
                            }
                            className={`w-7 h-7 rounded-lg bg-[var(--cx-surface)] border border-[var(--cx-border)] flex items-center justify-center text-[var(--cx-text-secondary)] hover:text-[#22D3EE] shrink-0 transition-opacity cursor-pointer ${
                              showActions
                                ? 'opacity-100'
                                : 'opacity-0 group-hover:opacity-100'
                            }`}
                          >
                            <MoreHorizontal className="w-3.5 h-3.5" />
                          </button>
                        )}
                      </div>

                      {/* Expanded Message Action Bar (Reactions + Reply / Forward / Copy / Edit / Delete) */}
                      {showActions && !msg.unsent && (
                        <div className="mt-1.5 p-1.5 rounded-2xl bg-[var(--cx-surface)] border border-[var(--cx-border)] shadow-xl flex flex-wrap items-center gap-1 z-20">
                          {MESSAGE_REACTIONS.map((em) => (
                            <button
                              key={em}
                              type="button"
                              onClick={() => {
                                onToggleMessageReaction(activeThread.id, msg.id, em);
                                setActiveMsgActionId(null);
                              }}
                              className="w-7 h-7 rounded-lg hover:bg-[var(--cx-surface-hover)] text-base flex items-center justify-center transition-transform hover:scale-115 cursor-pointer"
                            >
                              {em}
                            </button>
                          ))}
                          <span className="w-px h-5 bg-[var(--cx-border)] mx-0.5" />
                          <button
                            type="button"
                            title="Reply"
                            onClick={() => {
                              setReplyTarget(msg);
                              setEditingMsg(null);
                              setActiveMsgActionId(null);
                              inputRef.current?.focus();
                            }}
                            className="px-2 py-1 rounded-lg hover:bg-[var(--cx-surface-hover)] text-[11px] font-medium text-[var(--cx-text)] inline-flex items-center gap-1 cursor-pointer"
                          >
                            <Reply className="w-3 h-3 text-[#22D3EE]" />
                            <span>Reply</span>
                          </button>
                          <button
                            type="button"
                            title="Forward"
                            onClick={() => {
                              setForwardTargetMsg(msg);
                              setActiveMsgActionId(null);
                            }}
                            className="px-2 py-1 rounded-lg hover:bg-[var(--cx-surface-hover)] text-[11px] font-medium text-[var(--cx-text)] inline-flex items-center gap-1 cursor-pointer"
                          >
                            <Forward className="w-3 h-3 text-[#22D3EE]" />
                            <span>Forward</span>
                          </button>
                          {msg.text && (
                            <button
                              type="button"
                              title="Copy"
                              onClick={() => {
                                navigator.clipboard?.writeText(msg.text).catch(() => {});
                                showToast('Message copied');
                                setActiveMsgActionId(null);
                              }}
                              className="px-2 py-1 rounded-lg hover:bg-[var(--cx-surface-hover)] text-[11px] font-medium text-[var(--cx-text)] inline-flex items-center gap-1 cursor-pointer"
                            >
                              <Copy className="w-3 h-3" />
                              <span>Copy</span>
                            </button>
                          )}
                          {isMine && (!msg.type || msg.type === 'text') && (
                            <button
                              type="button"
                              title="Edit"
                              onClick={() => {
                                setEditingMsg(msg);
                                setReplyTarget(null);
                                setDraft(msg.text);
                                setActiveMsgActionId(null);
                                inputRef.current?.focus();
                              }}
                              className="px-2 py-1 rounded-lg hover:bg-[var(--cx-surface-hover)] text-[11px] font-medium text-[var(--cx-text)] inline-flex items-center gap-1 cursor-pointer"
                            >
                              <Pencil className="w-3 h-3" />
                              <span>Edit</span>
                            </button>
                          )}
                          <button
                            type="button"
                            title="Unsend or Delete"
                            onClick={() => {
                              setUnsendTargetMsg(msg);
                              setActiveMsgActionId(null);
                            }}
                            className="px-2 py-1 rounded-lg hover:bg-red-500/10 text-[11px] font-medium text-red-400 inline-flex items-center gap-1 cursor-pointer"
                          >
                            <Trash2 className="w-3 h-3" />
                            <span>Delete</span>
                          </button>
                        </div>
                      )}

                      {/* Reactions + Timestamp + Read Status */}
                      <div className="flex items-center gap-1.5 mt-1 px-1 text-[10px] text-[var(--cx-text-secondary)]">
                        {msgReactions.length > 0 && (
                          <div className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded-full bg-[var(--cx-surface)] border border-[var(--cx-border)]">
                            {msgReactions.map((r) => (
                              <button
                                key={r.emoji}
                                type="button"
                                onClick={() =>
                                  onToggleMessageReaction(activeThread.id, msg.id, r.emoji)
                                }
                                className="inline-flex items-center gap-0.5 text-[11px] cursor-pointer"
                              >
                                <span>{r.emoji}</span>
                                {r.count > 1 && <span>{r.count}</span>}
                              </button>
                            ))}
                          </div>
                        )}
                        <span>{msg.createdAtLabel}</span>
                        {msg.edited && <span>· Edited</span>}
                        {isMine && idx === lastOutgoingIdx && (
                          <span className="inline-flex items-center gap-0.5 text-[#22D3EE]">
                            <span>·</span>
                            {msg.status === 'Seen' ? (
                              <>
                                <CheckCheck className="w-3 h-3" />
                                <span>Seen</span>
                              </>
                            ) : msg.status === 'Delivered' ? (
                              <>
                                <CheckCheck className="w-3 h-3 opacity-70" />
                                <span>Delivered</span>
                              </>
                            ) : (
                              <>
                                <Check className="w-3 h-3 opacity-70" />
                                <span>Sent</span>
                              </>
                            )}
                          </span>
                        )}
                      </div>
                    </div>
                  );
                })}

                {typingThreadId === activeThread.id && (
                  <div className="flex items-start">
                    <div className="px-3.5 py-2 rounded-2xl rounded-bl-sm bg-[var(--cx-surface)] border border-[var(--cx-border)] text-xs text-[#22D3EE] inline-flex items-center gap-2">
                      <span>{activeTitle.split(' ')[0]} is typing</span>
                      <span className="inline-flex gap-1">
                        <span className="w-1.5 h-1.5 rounded-full bg-[#22D3EE] animate-bounce" />
                        <span
                          style={{ animationDelay: '120ms' }}
                          className="w-1.5 h-1.5 rounded-full bg-[#22D3EE] animate-bounce"
                        />
                        <span
                          style={{ animationDelay: '240ms' }}
                          className="w-1.5 h-1.5 rounded-full bg-[#22D3EE] animate-bounce"
                        />
                      </span>
                    </div>
                  </div>
                )}

                <div ref={messagesEndRef} />
              </div>

              {/* Toast Feedback */}
              {toastText && (
                <div className="mx-auto mb-2 px-3 py-1.5 rounded-xl bg-[#090A0F] border border-cyan-400/40 text-xs font-medium text-[#22D3EE] shadow-lg">
                  {toastText}
                </div>
              )}

              {/* Reply / Edit Banner */}
              {(replyTarget || editingMsg) && (
                <div className="px-4 py-2 border-t border-[var(--cx-border)] bg-[var(--cx-surface)] flex items-center justify-between gap-3 text-xs shrink-0">
                  <div className="min-w-0">
                    <div className="font-semibold text-[#22D3EE]">
                      {editingMsg
                        ? 'Editing message'
                        : `Replying to ${
                            replyTarget?.senderId === currentUser.id
                              ? 'yourself'
                              : replyTarget?.senderName || activeTitle
                          }`}
                    </div>
                    <div className="text-[var(--cx-text-secondary)] truncate">
                      {editingMsg
                        ? editingMsg.text
                        : getLastMessagePreview(replyTarget || undefined)}
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      setReplyTarget(null);
                      setEditingMsg(null);
                      if (editingMsg) setDraft('');
                    }}
                    className="min-h-[30px] min-w-[30px] rounded-lg hover:bg-[var(--cx-surface-hover)] flex items-center justify-center text-[var(--cx-text-secondary)] cursor-pointer"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>
              )}

              {/* Media Upload Progress / Error / Staged Preview */}
              {(mediaError || uploadingMedia || stagedImage || stagedVideo || stagedFile) && (
                <div className="px-4 py-2.5 border-t border-[var(--cx-border)] bg-[var(--cx-surface)] space-y-2 shrink-0">
                  {mediaError && (
                    <div className="flex items-center justify-between gap-2 px-3 py-1.5 rounded-xl bg-red-500/10 border border-red-400/30 text-xs text-red-300">
                      <span>{mediaError}</span>
                      <button
                        type="button"
                        onClick={() => setMediaError(null)}
                        className="text-red-300 hover:text-white cursor-pointer"
                      >
                        <X className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  )}

                  {uploadingMedia && (
                    <div className="space-y-1">
                      <div className="flex items-center justify-between text-xs text-[#22D3EE]">
                        <span className="inline-flex items-center gap-1.5 font-medium">
                          <Loader2 className="w-3.5 h-3.5 animate-spin" />
                          <span>
                            Uploading {uploadingMedia === 'video' ? 'video' : 'photo'}...
                          </span>
                        </span>
                        <span className="tabular-nums font-semibold">{uploadProgress}%</span>
                      </div>
                      <div className="h-1.5 rounded-full bg-white/10 overflow-hidden">
                        <div
                          className="h-full bg-gradient-to-r from-[#06B6D4] to-[#22D3EE] transition-all"
                          style={{ width: `${uploadProgress}%` }}
                        />
                      </div>
                    </div>
                  )}

                  {(stagedImage || stagedVideo || stagedFile) && (
                    <div className="flex items-center justify-between gap-3">
                      {stagedVideo && (
                        <div className="flex items-center gap-2.5 min-w-0">
                          <video
                            src={stagedVideo.url}
                            muted
                            playsInline
                            preload="metadata"
                            className="w-20 h-12 rounded-xl object-cover bg-black border border-cyan-400/40 shrink-0"
                          />
                          <div className="min-w-0">
                            <div className="text-xs font-semibold text-[var(--cx-text)] truncate">
                              {stagedVideo.fileName || 'Video ready to send'}
                            </div>
                            <div className="text-[11px] text-[#22D3EE]">
                              {stagedVideo.sizeLabel
                                ? `Video · ${stagedVideo.sizeLabel}`
                                : 'Video clip ready'}
                            </div>
                          </div>
                        </div>
                      )}
                      {stagedImage && (
                        <div className="flex items-center gap-2.5">
                          <img
                            src={stagedImage}
                            alt="Attachment preview"
                            referrerPolicy="no-referrer"
                            className="w-12 h-12 rounded-xl object-cover border border-cyan-400/40"
                          />
                          <span className="text-xs text-[var(--cx-text)]">
                            Photo ready to send
                          </span>
                        </div>
                      )}
                      {stagedFile && (
                        <div className="flex items-center gap-2.5">
                          <div className="w-10 h-10 rounded-xl bg-[#06B6D4]/15 text-[#22D3EE] flex items-center justify-center">
                            <FileText className="w-4 h-4" />
                          </div>
                          <div>
                            <div className="text-xs font-semibold text-[var(--cx-text)]">
                              {stagedFile.name}
                            </div>
                            <div className="text-[11px] text-[var(--cx-text-secondary)]">
                              {stagedFile.size}
                            </div>
                          </div>
                        </div>
                      )}
                      <button
                        type="button"
                        onClick={() => {
                          setStagedImage(null);
                          setStagedVideo(null);
                          setStagedFile(null);
                        }}
                        className="min-h-[32px] min-w-[32px] rounded-lg hover:bg-[var(--cx-surface-hover)] flex items-center justify-center text-[var(--cx-text-secondary)] cursor-pointer"
                      >
                        <X className="w-4 h-4" />
                      </button>
                    </div>
                  )}
                </div>
              )}

              {/* Popover Tray: Emoji / Stickers / GIFs / Studio Photos */}
              {pickerTab !== 'none' && (
                <div className="border-t border-[var(--cx-border)] bg-[var(--cx-surface)] p-3 space-y-2.5 shrink-0 max-h-56 overflow-y-auto cx-scroll">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-1">
                      {(
                        [
                          { id: 'emoji', label: 'Emojis' },
                          { id: 'stickers', label: 'Stickers' },
                          { id: 'gifs', label: 'GIFs' },
                          { id: 'media', label: 'Studio Photos' },
                        ] as const
                      ).map((t) => (
                        <button
                          key={t.id}
                          type="button"
                          onClick={() => setPickerTab(t.id)}
                          className={`px-2.5 py-1 rounded-lg text-[11px] font-semibold cursor-pointer ${
                            pickerTab === t.id
                              ? 'bg-[#06B6D4] text-[#090A0F]'
                              : 'text-[var(--cx-text-secondary)] hover:text-[var(--cx-text)]'
                          }`}
                        >
                          {t.label}
                        </button>
                      ))}
                    </div>
                    <button
                      type="button"
                      onClick={() => setPickerTab('none')}
                      className="text-[var(--cx-text-secondary)] hover:text-[var(--cx-text)] cursor-pointer"
                    >
                      <X className="w-4 h-4" />
                    </button>
                  </div>

                  {pickerTab === 'emoji' && (
                    <div className="flex flex-wrap gap-2">
                      {[...MESSENGER_QUICK_EMOJIS, '✨', '🙌', '💯', '🎬', '🎧', '🚀'].map(
                        (em) => (
                          <button
                            key={em}
                            type="button"
                            onClick={() => setDraft((prev) => `${prev}${em}`)}
                            className="text-2xl hover:scale-115 transition-transform cursor-pointer p-1"
                          >
                            {em}
                          </button>
                        )
                      )}
                    </div>
                  )}

                  {pickerTab === 'stickers' && (
                    <div className="grid grid-cols-4 sm:grid-cols-6 gap-2">
                      {MESSENGER_STICKERS.map((stk) => (
                        <button
                          key={stk.id}
                          type="button"
                          onClick={() => {
                            onSendMessage(activeThread.id, {
                              text: stk.label,
                              type: 'sticker',
                              stickerEmoji: stk.emoji,
                              stickerLabel: stk.label,
                              stickerBg: stk.bg,
                            });
                            setPickerTab('none');
                          }}
                          className={`p-2 rounded-xl bg-gradient-to-br ${stk.bg} flex flex-col items-center justify-center gap-0.5 hover:scale-105 transition-transform cursor-pointer`}
                        >
                          <span className="text-2xl">{stk.emoji}</span>
                          <span className="text-[10px] font-bold text-white">
                            {stk.label}
                          </span>
                        </button>
                      ))}
                    </div>
                  )}

                  {pickerTab === 'gifs' && (
                    <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                      {COREX_CHAT_GIFS.map((gif) => (
                        <button
                          key={gif.id}
                          type="button"
                          onClick={() => {
                            onSendMessage(activeThread.id, {
                              text: gif.caption,
                              type: 'sticker',
                              stickerEmoji: gif.emoji,
                              stickerLabel: gif.label,
                              stickerBg: gif.bg,
                            });
                            setPickerTab('none');
                          }}
                          className={`relative h-20 rounded-xl overflow-hidden bg-gradient-to-br ${gif.bg} border border-white/15 p-2 flex flex-col justify-between text-left hover:scale-[1.02] transition-transform cursor-pointer`}
                        >
                          {gif.posterUrl && (
                            <img
                              src={gif.posterUrl}
                              alt={gif.label}
                              referrerPolicy="no-referrer"
                              className="absolute inset-0 w-full h-full object-cover opacity-35"
                            />
                          )}
                          <span className="relative z-10 text-xl">{gif.emoji}</span>
                          <span className="relative z-10 text-[10px] font-bold text-white tracking-wider">
                            GIF · {gif.caption}
                          </span>
                        </button>
                      ))}
                    </div>
                  )}

                  {pickerTab === 'media' && (
                    <div className="space-y-2.5">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <span className="text-[11px] text-[var(--cx-text-secondary)]">
                          Upload Photo or Video (up to 1000 MB)
                        </span>
                        <div className="flex items-center gap-3">
                          <label className="text-[11px] font-semibold text-[#22D3EE] hover:underline inline-flex items-center gap-1 cursor-pointer">
                            <Upload className="w-3 h-3" />
                            <span>Upload Photo</span>
                            <input
                              type="file"
                              accept="image/*"
                              className="hidden"
                              onChange={handleImageUpload}
                            />
                          </label>
                          <label className="text-[11px] font-semibold text-emerald-300 hover:underline inline-flex items-center gap-1 cursor-pointer">
                            <Film className="w-3 h-3" />
                            <span>Upload Video</span>
                            <input
                              type="file"
                              accept="video/*,.mp4,.webm,.mov,.m4v,.mkv"
                              className="hidden"
                              onChange={handleVideoInputChange}
                            />
                          </label>
                        </div>
                      </div>

                      <div className="flex items-center gap-1.5">
                        <input
                          type="url"
                          value={videoUrlDraft}
                          onChange={(e) => setVideoUrlDraft(e.target.value)}
                          placeholder="Or paste a direct video URL (https://...)..."
                          className="flex-1 min-h-[34px] rounded-xl bg-[var(--cx-input-bg)] border border-[var(--cx-border)] px-3 text-xs text-[var(--cx-text)] outline-none focus:border-cyan-400/60"
                        />
                        <button
                          type="button"
                          onClick={handleStageVideoUrl}
                          disabled={!videoUrlDraft.trim()}
                          className="min-h-[34px] px-3 rounded-xl bg-[#06B6D4] hover:bg-[#22D3EE] text-[#090A0F] text-xs font-semibold cursor-pointer disabled:opacity-40"
                        >
                          Attach Video
                        </button>
                      </div>

                      <div className="grid grid-cols-3 sm:grid-cols-6 gap-2">
                        {GALLERY_PRESETS.map((preset) => (
                          <button
                            key={preset.url}
                            type="button"
                            onClick={() => {
                              setStagedImage(preset.url);
                              setStagedVideo(null);
                              setPickerTab('none');
                            }}
                            className="aspect-square rounded-xl overflow-hidden border border-white/10 hover:border-cyan-400/60 cursor-pointer"
                          >
                            <img
                              src={preset.url}
                              alt={preset.label}
                              referrerPolicy="no-referrer"
                              className="w-full h-full object-cover"
                            />
                          </button>
                        ))}
                      </div>
                    </div>
                  )}
                </div>
              )}

              {/* Voice Recording Bar OR Standard Composer */}
              {recordingVoice ? (
                <div className="p-3 border-t border-[var(--cx-border)] bg-[var(--cx-surface)] flex items-center justify-between gap-3 shrink-0">
                  <button
                    type="button"
                    onClick={() => setRecordingVoice(false)}
                    className="min-h-[40px] px-3 rounded-xl border border-red-400/30 text-xs font-semibold text-red-400 hover:bg-red-500/10 cursor-pointer"
                  >
                    Cancel
                  </button>
                  <div className="flex-1 flex items-center justify-center gap-2.5 px-3 py-2 rounded-xl bg-[var(--cx-input-bg)] border border-cyan-400/40">
                    <span className="w-2.5 h-2.5 rounded-full bg-red-500 animate-pulse" />
                    <span className="text-xs font-medium text-[var(--cx-text)]">
                      Recording Voice Clip
                    </span>
                    <span className="font-mono-num text-xs font-semibold text-[#22D3EE] tabular-nums">
                      {formatVoiceDuration(voiceElapsed)}
                    </span>
                  </div>
                  <button
                    type="button"
                    onClick={handleSendVoiceNote}
                    className="min-h-[40px] px-4 rounded-xl bg-[#06B6D4] hover:bg-[#22D3EE] text-[#090A0F] text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer"
                  >
                    <Square className="w-3.5 h-3.5 fill-current" />
                    <span>Send</span>
                  </button>
                </div>
              ) : (
                <form
                  onSubmit={handleComposerSubmit}
                  className="p-2.5 sm:p-3 border-t border-[var(--cx-border)] bg-[var(--cx-surface)] flex items-center gap-1.5 sm:gap-2 shrink-0"
                >
                  <button
                    type="button"
                    title="Attach Photo or Media"
                    aria-label="Attach photo or media"
                    onClick={() =>
                      setPickerTab(pickerTab === 'media' ? 'none' : 'media')
                    }
                    className={`min-h-[38px] min-w-[38px] rounded-xl border flex items-center justify-center transition-colors cursor-pointer ${
                      pickerTab === 'media'
                        ? 'bg-[#06B6D4]/20 border-cyan-400/60 text-[#22D3EE]'
                        : 'bg-[var(--cx-input-bg)] border-[var(--cx-border)] text-[var(--cx-text-secondary)] hover:text-[#22D3EE]'
                    }`}
                  >
                    <ImageIcon className="w-4 h-4" />
                  </button>

                  <label
                    title="Send Video (up to 1000 MB)"
                    aria-label="Send video"
                    className="min-h-[38px] min-w-[38px] rounded-xl bg-[var(--cx-input-bg)] border border-[var(--cx-border)] text-[var(--cx-text-secondary)] hover:text-emerald-300 flex items-center justify-center transition-colors cursor-pointer"
                  >
                    <Film className="w-4 h-4" />
                    <input
                      type="file"
                      accept="video/*,.mp4,.webm,.mov,.m4v,.mkv"
                      className="hidden"
                      onChange={handleVideoInputChange}
                    />
                  </label>

                  <label
                    title="Attach File or Video"
                    aria-label="Attach file"
                    className="min-h-[38px] min-w-[38px] rounded-xl bg-[var(--cx-input-bg)] border border-[var(--cx-border)] text-[var(--cx-text-secondary)] hover:text-[#22D3EE] flex items-center justify-center transition-colors cursor-pointer"
                  >
                    <Paperclip className="w-4 h-4" />
                    <input type="file" className="hidden" onChange={handleFileUpload} />
                  </label>

                  <button
                    type="button"
                    title="Emojis, Stickers & GIFs"
                    aria-label="Emoji and stickers"
                    onClick={() =>
                      setPickerTab(pickerTab === 'emoji' ? 'none' : 'emoji')
                    }
                    className={`min-h-[38px] min-w-[38px] rounded-xl border flex items-center justify-center transition-colors cursor-pointer ${
                      pickerTab === 'emoji' ||
                      pickerTab === 'stickers' ||
                      pickerTab === 'gifs'
                        ? 'bg-[#06B6D4]/20 border-cyan-400/60 text-[#22D3EE]'
                        : 'bg-[var(--cx-input-bg)] border-[var(--cx-border)] text-[var(--cx-text-secondary)] hover:text-[#22D3EE]'
                    }`}
                  >
                    <Smile className="w-4 h-4" />
                  </button>

                  <button
                    type="button"
                    title="Record Voice Message"
                    aria-label="Record voice message"
                    onClick={() => setRecordingVoice(true)}
                    className="min-h-[38px] min-w-[38px] rounded-xl bg-[var(--cx-input-bg)] border border-[var(--cx-border)] text-[var(--cx-text-secondary)] hover:text-[#22D3EE] flex items-center justify-center transition-colors cursor-pointer"
                  >
                    <Mic className="w-4 h-4" />
                  </button>

                  <input
                    ref={inputRef}
                    type="text"
                    value={draft}
                    onChange={(e) => setDraft(e.target.value)}
                    placeholder={`Message ${activeTitle.split(' ')[0]}...`}
                    className="flex-1 min-w-0 min-h-[38px] rounded-xl bg-[var(--cx-input-bg)] border border-[var(--cx-border)] px-3.5 text-sm text-[var(--cx-text)] placeholder-[var(--cx-text-secondary)] outline-none focus:border-cyan-400/60"
                  />

                  {draft.trim() || stagedImage || stagedVideo || stagedFile || editingMsg ? (
                    <button
                      type="submit"
                      disabled={Boolean(uploadingMedia)}
                      aria-label={editingMsg ? 'Save edit' : 'Send message'}
                      style={{ background: activeTheme.gradient }}
                      className="min-h-[38px] min-w-[38px] rounded-xl text-white flex items-center justify-center transition-opacity hover:opacity-90 cursor-pointer shrink-0 disabled:opacity-40"
                    >
                      {editingMsg ? (
                        <Check className="w-4 h-4" />
                      ) : (
                        <Send className="w-4 h-4" />
                      )}
                    </button>
                  ) : (
                    <button
                      type="button"
                      title={`Send ${activeQuickEmoji}`}
                      aria-label={`Send quick reaction ${activeQuickEmoji}`}
                      onClick={() =>
                        onSendMessage(activeThread.id, {
                          text: activeQuickEmoji,
                          type: 'text',
                        })
                      }
                      className="min-h-[38px] min-w-[38px] rounded-xl bg-[var(--cx-input-bg)] border border-[var(--cx-border)] hover:border-cyan-400/60 text-lg flex items-center justify-center transition-transform active:scale-90 cursor-pointer shrink-0"
                    >
                      {activeQuickEmoji}
                    </button>
                  )}
                </form>
              )}
            </>
          )}
        </section>

        {/* RIGHT PANE: Chat Details & Customization */}
        {showInfo && activeThread && (
          <div className="fixed inset-0 z-40 lg:static lg:inset-auto bg-black/60 lg:bg-transparent flex justify-end">
            <CorexChatInfoPanel
              currentUserId={currentUser.id}
              thread={activeThread}
              peer={activePeer}
              users={users}
              onClose={() => setShowInfo(false)}
              onUpdateThread={onUpdateThread}
              onDeleteThread={(id) => {
                onDeleteThread(id);
                setShowInfo(false);
              }}
              onJumpToMessage={(msgId) => {
                jumpToMessage(msgId);
                if (window.innerWidth < 1024) setShowInfo(false);
              }}
              onOpenLightbox={(url) => setLightboxUrl(url)}
              onViewProfile={(uid) => {
                onViewProfile(uid);
                onClose();
              }}
            />
          </div>
        )}
      </div>

      {/* Unsend / Remove Chooser Modal */}
      {unsendTargetMsg && activeThread && (
        <div
          onClick={(e) => {
            if (e.target === e.currentTarget) setUnsendTargetMsg(null);
          }}
          className="fixed inset-0 z-[65] bg-black/75 backdrop-blur-sm flex items-center justify-center p-4"
        >
          <div className="w-full max-w-sm rounded-2xl bg-[var(--cx-surface)] border border-[var(--cx-border)] shadow-2xl p-5 space-y-3">
            <h3 className="font-display font-bold text-base text-[var(--cx-text)]">
              Remove message?
            </h3>
            <p className="text-xs text-[var(--cx-text-secondary)]">
              Choose whether to unsend for everyone in this chat or remove it only from your view.
            </p>
            <div className="space-y-2 pt-1">
              {unsendTargetMsg.senderId === currentUser.id && (
                <button
                  type="button"
                  onClick={() => {
                    onDeleteMessage(activeThread.id, unsendTargetMsg.id, 'everyone');
                    setUnsendTargetMsg(null);
                  }}
                  className="w-full min-h-[40px] rounded-xl bg-red-500/15 border border-red-400/35 hover:bg-red-500/25 text-xs font-semibold text-red-400 cursor-pointer"
                >
                  Unsend for Everyone
                </button>
              )}
              <button
                type="button"
                onClick={() => {
                  onDeleteMessage(activeThread.id, unsendTargetMsg.id, 'self');
                  setUnsendTargetMsg(null);
                }}
                className="w-full min-h-[40px] rounded-xl bg-[var(--cx-input-bg)] border border-[var(--cx-border)] hover:border-cyan-400/50 text-xs font-semibold text-[var(--cx-text)] cursor-pointer"
              >
                Remove for You
              </button>
              <button
                type="button"
                onClick={() => setUnsendTargetMsg(null)}
                className="w-full min-h-[38px] rounded-xl text-xs text-[var(--cx-text-secondary)] hover:text-[var(--cx-text)] cursor-pointer"
              >
                Cancel
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Media Lightbox (Photo & Video) */}
      {lightboxUrl && (
        <div
          onClick={() => setLightboxUrl(null)}
          className="fixed inset-0 z-[75] bg-black/90 backdrop-blur-md flex items-center justify-center p-4"
        >
          <button
            type="button"
            aria-label="Close media preview"
            onClick={() => setLightboxUrl(null)}
            className="absolute top-5 right-5 min-h-[42px] min-w-[42px] rounded-xl bg-white/10 hover:bg-white/20 text-white flex items-center justify-center cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
          {isVideoMediaUrl(lightboxUrl) ? (
            <video
              src={lightboxUrl}
              controls
              autoPlay
              playsInline
              onClick={(e) => e.stopPropagation()}
              className="max-h-[85vh] max-w-full rounded-2xl bg-black border border-white/15"
            />
          ) : (
            <img
              src={lightboxUrl}
              alt="Expanded chat media"
              referrerPolicy="no-referrer"
              className="max-h-[85vh] max-w-full rounded-2xl object-contain border border-white/15"
            />
          )}
        </div>
      )}

      {/* Sub-Modals */}
      <CorexNoteModal
        open={noteModal.open}
        mode={noteModal.mode}
        currentUserId={currentUser.id}
        targetUser={noteModal.user}
        existingNote={
          noteModal.user
            ? notes.find((n) => n.userId === noteModal.user!.id) || noteModal.note
            : noteModal.note
        }
        onClose={() => setNoteModal((n) => ({ ...n, open: false }))}
        onSaveSelfNote={onSaveSelfNote}
        onClearSelfNote={onClearSelfNote}
        onReactToNote={onReactToNote}
        onReplyToNote={(uid, text, alsoSendToMessenger) => {
          onReplyToNote(uid, text, alsoSendToMessenger);
          if (alsoSendToMessenger) {
            showToast('Reply sent to Note & Messenger');
          }
        }}
      />

      <CorexNewChatModal
        open={newChatOpen}
        currentUserId={currentUser.id}
        users={users}
        onClose={() => setNewChatOpen(false)}
        onStartDirectChat={(uid) => {
          onSelectThread(uid);
          setFilter('all');
        }}
        onCreateGroupChat={onCreateGroupChat}
      />

      <CorexForwardModal
        message={forwardTargetMsg}
        currentUserId={currentUser.id}
        threads={allThreads}
        users={users}
        onClose={() => setForwardTargetMsg(null)}
        onForwardToThreads={(targetIds, message) => {
          onForwardMessage(targetIds, message);
          showToast(`Forwarded to ${targetIds.length} chat(s)`);
        }}
      />

      <CorexCallModal
        callState={callState}
        onEndCall={(durationSec) => {
          if (callState) {
            onLogCall(callState.threadId, callState.mode, durationSec);
          }
          setCallState(null);
        }}
      />
    </div>
  );
}
