import { useEffect, useRef, useState } from 'react';
import {
  Maximize2,
  Minus,
  Send,
  Smile,
  Sticker,
  Trash2,
  X,
} from 'lucide-react';
import { collection, doc, limit, onSnapshot, query, where } from 'firebase/firestore';
import { MESSAGE_REACTIONS, MESSENGER_STICKERS } from '../constants/assets';
import { db, handleFirestoreError, OperationType } from '../firebase';
import {
  ensureConversation,
  formatRelativeTime,
  getPairId,
  reactToMessage,
  sendChatMessage,
  sendRichChatMessage,
  unsendChatMessage,
} from '../services/fbService';
import { MAX_LENGTHS, type ChatMessage, type Conversation, type UserProfile } from '../types';
import { Avatar } from './Avatar';

interface MessengerWidgetProps {
  currentUser: UserProfile;
  targetUser: UserProfile | null;
  onClose: () => void;
  onViewProfile: (uid: string) => void;
  onOpenFullMessenger: (conversationId: string, targetUser: UserProfile) => void;
}

export function MessengerWidget({
  currentUser,
  targetUser,
  onClose,
  onViewProfile,
  onOpenFullMessenger,
}: MessengerWidgetProps) {
  const [minimized, setMinimized] = useState(false);
  const [conversation, setConversation] = useState<Conversation | null>(null);
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [text, setText] = useState('');
  const [sending, setSending] = useState(false);
  const [stickerOpen, setStickerOpen] = useState(false);
  const [reactMsgId, setReactMsgId] = useState<string | null>(null);
  const endRef = useRef<HTMLDivElement>(null);

  const conversationId = targetUser ? getPairId(currentUser.uid, targetUser.uid) : null;

  useEffect(() => {
    if (!targetUser || !conversationId) return;
    setMinimized(false);
    setStickerOpen(false);
    ensureConversation(currentUser, targetUser).catch(() => {});

    const unsubConv = onSnapshot(
      doc(db, 'conversations', conversationId),
      (snap) => {
        if (snap.exists()) {
          setConversation({ id: snap.id, ...snap.data() } as Conversation);
        }
      },
      () => {}
    );

    const q = query(
      collection(db, 'conversations', conversationId, 'messages'),
      where('conversationId', '==', conversationId),
      limit(100)
    );

    const unsubMsgs = onSnapshot(
      q,
      (snap) => {
        const list = snap.docs.map((d) => ({ id: d.id, ...d.data() } as ChatMessage));
        list.sort((a, b) => {
          const ta = a.createdAt?.toMillis?.() ?? 0;
          const tb = b.createdAt?.toMillis?.() ?? 0;
          return ta - tb;
        });
        setMessages(list);
        setTimeout(() => endRef.current?.scrollIntoView({ behavior: 'smooth' }), 50);
      },
      (err) => handleFirestoreError(err, OperationType.LIST, `conversations/${conversationId}/messages`)
    );

    return () => {
      unsubConv();
      unsubMsgs();
    };
  }, [conversationId, currentUser.uid, targetUser?.uid]);

  if (!targetUser || !conversationId) return null;

  const themeColor = conversation?.themeColor || '#0084FF';
  const quickEmoji = conversation?.quickEmoji || '👍';
  const displayName = conversation?.nicknames?.[targetUser.uid] || targetUser.displayName;

  async function handleSend(customText?: string) {
    const val = (customText ?? text).trim();
    if (!val || sending || !targetUser) return;
    setSending(true);
    if (!customText) setText('');
    setStickerOpen(false);
    try {
      await sendChatMessage(conversationId!, currentUser, targetUser, val);
    } finally {
      setSending(false);
    }
  }

  async function handleSticker(emoji: string, label: string) {
    if (!conversation || sending) return;
    setSending(true);
    setStickerOpen(false);
    try {
      await sendRichChatMessage(conversation, currentUser, {
        text: `${emoji} ${label}`,
        msgType: 'sticker',
      });
    } finally {
      setSending(false);
    }
  }

  if (minimized) {
    return (
      <div className="fixed bottom-14 md:bottom-4 right-4 z-40 flex items-center gap-2 bg-white dark:bg-[#242526] rounded-full shadow-xl border border-[#E4E6EB] dark:border-[#3E4042] p-1.5 pr-3">
        <button
          type="button"
          onClick={() => setMinimized(false)}
          className="flex items-center gap-2 cursor-pointer"
        >
          <Avatar src={targetUser.photoURL} name={displayName} size="sm" online={targetUser.isOnline} />
          <span className="text-xs font-semibold text-[#050505] dark:text-[#E4E6EB] max-w-[120px] truncate">
            {displayName}
          </span>
        </button>
        <button
          type="button"
          onClick={onClose}
          className="w-5 h-5 rounded-full hover:bg-[#E4E6EB] dark:hover:bg-[#3A3B3C] flex items-center justify-center cursor-pointer"
        >
          <X className="w-3.5 h-3.5" />
        </button>
      </div>
    );
  }

  return (
    <div className="fixed bottom-12 md:bottom-0 right-2 sm:right-6 z-40 w-[335px] max-w-[calc(100vw-1rem)] bg-white dark:bg-[#242526] rounded-t-xl shadow-2xl border border-[#CED0D4] dark:border-[#3E4042] flex flex-col h-[440px]">
      {/* Chat Header */}
      <div className="px-3 py-2 border-b border-[#E4E6EB] dark:border-[#3E4042] flex items-center justify-between shadow-xs">
        <button
          type="button"
          onClick={() => onViewProfile(targetUser.uid)}
          className="flex items-center gap-2.5 min-w-0 text-left cursor-pointer"
        >
          <Avatar
            src={targetUser.photoURL}
            name={displayName}
            size="sm"
            online={targetUser.isOnline}
          />
          <div className="min-w-0">
            <div className="text-sm font-semibold text-[#050505] dark:text-[#E4E6EB] truncate">
              {displayName}
            </div>
            <div className="text-[11px] text-[#65676B] dark:text-[#B0B3B8]">
              {conversation?.typingBy?.[targetUser.uid]
                ? 'Typing...'
                : targetUser.isOnline
                ? 'Active now'
                : 'Messenger'}
            </div>
          </div>
        </button>
        <div className="flex items-center gap-0.5 shrink-0">
          <button
            type="button"
            onClick={() => onOpenFullMessenger(conversationId, targetUser)}
            title="Open in full Messenger"
            aria-label="Open in full Messenger"
            className="w-7 h-7 rounded-full hover:bg-[#F2F3F5] dark:hover:bg-[#3A3B3C] flex items-center justify-center cursor-pointer"
            style={{ color: themeColor }}
          >
            <Maximize2 className="w-3.5 h-3.5" />
          </button>
          <button
            type="button"
            onClick={() => setMinimized(true)}
            aria-label="Minimize chat"
            className="w-7 h-7 rounded-full hover:bg-[#F2F3F5] dark:hover:bg-[#3A3B3C] flex items-center justify-center cursor-pointer"
            style={{ color: themeColor }}
          >
            <Minus className="w-4 h-4" />
          </button>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close chat"
            className="w-7 h-7 rounded-full hover:bg-[#F2F3F5] dark:hover:bg-[#3A3B3C] flex items-center justify-center cursor-pointer"
            style={{ color: themeColor }}
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* Messages Area */}
      <div className="flex-1 overflow-y-auto fb-scroll p-3 space-y-2">
        {messages.length === 0 ? (
          <div className="text-center py-8 space-y-2">
            <Avatar src={targetUser.photoURL} name={displayName} size="xl" className="mx-auto" />
            <div className="font-semibold text-sm text-[#050505] dark:text-[#E4E6EB]">
              {displayName}
            </div>
            <p className="text-xs text-[#65676B] dark:text-[#B0B3B8]">
              You're connected on Messenger. Say hello!
            </p>
          </div>
        ) : (
          messages.map((m) => {
            const mine = m.senderId === currentUser.uid;
            const reactionEmojis = Array.from(new Set(Object.values(m.reactions || {})));

            return (
              <div key={m.id} className={`group flex flex-col ${mine ? 'items-end' : 'items-start'}`}>
                <div className={`flex items-center gap-1 max-w-[85%] ${mine ? 'flex-row-reverse' : 'flex-row'}`}>
                  {m.deleted ? (
                    <div className="px-3 py-1.5 rounded-2xl border border-[#CED0D4] dark:border-[#3E4042] text-xs italic text-[#65676B] dark:text-[#B0B3B8]">
                      Message unsent
                    </div>
                  ) : m.msgType === 'sticker' ? (
                    <div className="p-2 rounded-xl bg-[#F0F2F5] dark:bg-[#3A3B3C] text-center">
                      <span className="text-3xl leading-none block">{m.text.split(' ')[0]}</span>
                    </div>
                  ) : m.msgType === 'image' && m.mediaUrl ? (
                    <img
                      src={m.mediaUrl}
                      alt="Attachment"
                      referrerPolicy="no-referrer"
                      className="max-w-[180px] rounded-xl object-cover border border-[#E4E6EB] dark:border-[#3E4042]"
                    />
                  ) : (
                    <div
                      className={`rounded-2xl px-3 py-2 text-sm break-words ${
                        mine
                          ? 'text-white rounded-br-sm'
                          : 'bg-[#E4E6EB] dark:bg-[#3A3B3C] text-[#050505] dark:text-[#E4E6EB] rounded-bl-sm'
                      }`}
                      style={mine ? { backgroundColor: themeColor } : undefined}
                    >
                      {m.text}
                    </div>
                  )}

                  {!m.deleted && (
                    <div className="relative opacity-0 group-hover:opacity-100 flex items-center gap-0.5 transition">
                      <button
                        type="button"
                        onClick={() => setReactMsgId(reactMsgId === m.id ? null : m.id)}
                        className="w-6 h-6 rounded-full hover:bg-[#F2F3F5] dark:hover:bg-[#3A3B3C] flex items-center justify-center text-[#65676B] cursor-pointer"
                      >
                        <Smile className="w-3.5 h-3.5" />
                      </button>
                      {mine && (
                        <button
                          type="button"
                          onClick={() => unsendChatMessage(conversationId, m.id)}
                          className="w-6 h-6 rounded-full hover:bg-rose-50 text-[#65676B] hover:text-rose-600 flex items-center justify-center cursor-pointer"
                        >
                          <Trash2 className="w-3 h-3" />
                        </button>
                      )}
                      {reactMsgId === m.id && (
                        <div
                          className={`absolute bottom-7 ${
                            mine ? 'right-0' : 'left-0'
                          } z-30 flex items-center gap-0.5 bg-white dark:bg-[#242526] rounded-full shadow-lg border border-[#E4E6EB] dark:border-[#3E4042] px-1.5 py-0.5`}
                        >
                          {MESSAGE_REACTIONS.map((em) => (
                            <button
                              key={em}
                              type="button"
                              onClick={() => {
                                reactToMessage(conversationId, m, em, currentUser.uid);
                                setReactMsgId(null);
                              }}
                              className="w-6 h-6 text-xs hover:scale-125 transition cursor-pointer"
                            >
                              {em}
                            </button>
                          ))}
                        </div>
                      )}
                    </div>
                  )}
                </div>

                {reactionEmojis.length > 0 && !m.deleted && (
                  <div className="text-[11px] bg-white dark:bg-[#242526] border border-[#E4E6EB] dark:border-[#3E4042] rounded-full px-1.5 -mt-1.5 shadow-xs">
                    {reactionEmojis.join('')}
                  </div>
                )}

                <span className="text-[10px] text-[#65676B] dark:text-[#B0B3B8] mt-0.5 px-1">
                  {formatRelativeTime(m.createdAt)}
                </span>
              </div>
            );
          })
        )}
        <div ref={endRef} />
      </div>

      {/* Quick Sticker Popover */}
      {stickerOpen && (
        <div className="mx-2 mb-1 p-2 rounded-xl bg-[#F0F2F5] dark:bg-[#3A3B3C] grid grid-cols-4 gap-1.5">
          {MESSENGER_STICKERS.slice(0, 8).map((s) => (
            <button
              key={s.id}
              type="button"
              onClick={() => handleSticker(s.emoji, s.label)}
              className="p-1.5 rounded-lg hover:bg-white dark:hover:bg-[#242526] text-xl cursor-pointer"
            >
              {s.emoji}
            </button>
          ))}
        </div>
      )}

      {/* Input Area */}
      <form
        onSubmit={(e) => {
          e.preventDefault();
          handleSend();
        }}
        className="p-2 border-t border-[#E4E6EB] dark:border-[#3E4042] flex items-center gap-1.5"
      >
        <button
          type="button"
          onClick={() => setStickerOpen(!stickerOpen)}
          className="w-8 h-8 rounded-full hover:bg-[#F2F3F5] dark:hover:bg-[#3A3B3C] flex items-center justify-center cursor-pointer shrink-0"
          style={{ color: themeColor }}
          title="Stickers"
        >
          <Sticker className="w-4 h-4" />
        </button>
        <input
          type="text"
          value={text}
          onChange={(e) => setText(e.target.value)}
          maxLength={MAX_LENGTHS.MESSAGE_TEXT}
          placeholder="Aa"
          className="flex-1 rounded-full bg-[#F0F2F5] dark:bg-[#3A3B3C] px-3.5 py-1.5 text-sm outline-none text-[#050505] dark:text-[#E4E6EB]"
        />
        {text.trim() ? (
          <button
            type="submit"
            disabled={sending}
            className="w-8 h-8 rounded-full hover:bg-[#F2F3F5] dark:hover:bg-[#3A3B3C] flex items-center justify-center cursor-pointer shrink-0"
            style={{ color: themeColor }}
          >
            <Send className="w-4 h-4" />
          </button>
        ) : (
          <button
            type="button"
            onClick={() => handleSend(quickEmoji)}
            className="w-8 h-8 rounded-full hover:bg-[#F2F3F5] dark:hover:bg-[#3A3B3C] flex items-center justify-center text-lg cursor-pointer shrink-0"
            title={`Send ${quickEmoji}`}
          >
            {quickEmoji}
          </button>
        )}
      </form>
    </div>
  );
}
