import { useEffect, useRef, useState } from 'react';
import {
  BadgeCheck,
  Camera,
  CameraOff,
  Check,
  Forward,
  Loader2,
  Mic,
  MicOff,
  Music2,
  Pause,
  PhoneOff,
  Play,
  Search,
  Upload,
  UsersRound,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react';
import {
  GALLERY_PRESETS,
  NOTE_EMOJIS,
} from '../../../constants/assets';
import type {
  CorexChatThread,
  CorexMessage,
  CorexNote,
  CorexUser,
} from '../../../data/corexSocialData';
import { isVideoMediaUrl } from '../../../utils/mediaUpload';
import { CorexAvatar } from '../CorexAvatar';
import { CorexNoteInteractBar } from './CorexNoteInteractBar';
import { formatCallDuration } from './messengerConstants';

export interface SaveNotePayload {
  text: string;
  emoji: string;
  song?: string;
  songUrl?: string;
  songArtist?: string;
  songArtwork?: string;
}

interface MusicTrackResult {
  id: string;
  title: string;
  artist: string;
  album?: string;
  artworkUrl?: string;
  previewUrl: string;
  durationSec: number;
}

const MUSIC_MOOD_CHIPS = ['Chill Lo-Fi', 'Synthwave', 'Acoustic', 'Pop Hits'] as const;
const NOTE_MUSIC_CACHE_KEY = 'corex_note_music_cache_v1';

interface CachedNoteMusic {
  songUrl: string;
  songArtist?: string;
  songArtwork?: string;
}

function readMusicCache(): Record<string, CachedNoteMusic> {
  try {
    const raw = localStorage.getItem(NOTE_MUSIC_CACHE_KEY);
    if (!raw) return {};
    return JSON.parse(raw) as Record<string, CachedNoteMusic>;
  } catch {
    return {};
  }
}

export function writeMusicCache(songLabel: string, info: CachedNoteMusic) {
  if (!songLabel || !info.songUrl || info.songUrl.startsWith('data:')) return;
  try {
    const current = readMusicCache();
    current[songLabel] = info;
    const keys = Object.keys(current);
    if (keys.length > 30) {
      delete current[keys[0]];
    }
    localStorage.setItem(NOTE_MUSIC_CACHE_KEY, JSON.stringify(current));
  } catch {
    // Ignore storage quota issues
  }
}

/* 1. Simulated Voice & Video Call Modal */
interface CorexCallModalProps {
  callState: {
    mode: 'voice' | 'video';
    threadId: string;
    title: string;
    subtitle: string;
    avatarUrl?: string;
    gradient: string;
  } | null;
  onEndCall: (durationSec: number) => void;
}

export function CorexCallModal({ callState, onEndCall }: CorexCallModalProps) {
  const [seconds, setSeconds] = useState(0);
  const [connected, setConnected] = useState(false);
  const [micMuted, setMicMuted] = useState(false);
  const [speakerOn, setSpeakerOn] = useState(true);
  const [cameraOn, setCameraOn] = useState(true);

  useEffect(() => {
    if (!callState) return;
    setSeconds(0);
    setConnected(false);
    setMicMuted(false);
    setSpeakerOn(true);
    setCameraOn(callState.mode === 'video');

    const connectTimer = window.setTimeout(() => setConnected(true), 1400);
    const interval = window.setInterval(() => {
      setSeconds((s) => s + 1);
    }, 1000);

    return () => {
      window.clearTimeout(connectTimer);
      window.clearInterval(interval);
    };
  }, [callState]);

  if (!callState) return null;

  return (
    <div className="fixed inset-0 z-[70] bg-[#05060A]/92 backdrop-blur-md flex items-center justify-center p-4">
      <div className="relative w-full max-w-md rounded-3xl bg-[#10121A] border border-white/10 shadow-2xl overflow-hidden">
        {/* Ambient Studio Video Backdrop */}
        <div
          aria-hidden="true"
          className="absolute inset-0 bg-[radial-gradient(circle_at_top,rgba(34,211,238,0.16),transparent_60%),radial-gradient(circle_at_bottom,rgba(139,92,246,0.16),transparent_65%)]"
        />

        {callState.mode === 'video' && cameraOn && (
          <div className="relative z-10 h-64 sm:h-72 bg-[#090A0F] border-b border-white/10 flex flex-col items-center justify-center overflow-hidden">
            {callState.avatarUrl ? (
              <img
                src={callState.avatarUrl}
                alt={callState.title}
                referrerPolicy="no-referrer"
                className="absolute inset-0 w-full h-full object-cover opacity-35 blur-md scale-105"
              />
            ) : null}
            <div className="relative z-10 flex flex-col items-center gap-3">
              <CorexAvatar
                name={callState.title}
                gradient={callState.gradient}
                src={callState.avatarUrl}
                size="xl"
                storyRing={connected}
              />
              <span className="text-xs font-medium text-[#22D3EE] tracking-wide">
                {connected ? 'HD Video Connected' : 'Connecting video...'}
              </span>
            </div>

            {/* Self Picture-in-Picture Preview */}
            <div className="absolute bottom-3 right-3 w-20 h-28 rounded-xl bg-[#10121A] border border-cyan-400/40 shadow-lg flex flex-col items-center justify-center gap-1">
              <div className="w-8 h-8 rounded-full bg-gradient-to-br from-[#06B6D4] to-[#7C3AED] text-white text-[10px] font-bold flex items-center justify-center">
                YOU
              </div>
              <span className="text-[10px] text-[#94A3B8]">
                {micMuted ? 'Muted' : 'Live'}
              </span>
            </div>
          </div>
        )}

        <div className="relative z-10 p-6 sm:p-7 flex flex-col items-center text-center">
          {(callState.mode === 'voice' || !cameraOn) && (
            <div className="mb-4 relative">
              <div
                className={`rounded-full p-2 transition-all ${
                  connected
                    ? 'ring-2 ring-cyan-400/50 shadow-[0_0_32px_rgba(34,211,238,0.22)]'
                    : 'ring-2 ring-white/15'
                }`}
              >
                <CorexAvatar
                  name={callState.title}
                  gradient={callState.gradient}
                  src={callState.avatarUrl}
                  size="xl"
                />
              </div>
            </div>
          )}

          <h3 className="font-display font-bold text-xl text-white">{callState.title}</h3>
          <p className="text-xs text-[#94A3B8] mt-1">{callState.subtitle}</p>
          <div className="mt-2 font-mono-num text-sm font-semibold text-[#22D3EE] tabular-nums">
            {connected ? formatCallDuration(Math.max(0, seconds - 1)) : 'Ringing...'}
          </div>

          <div className="mt-7 flex items-center justify-center gap-3.5">
            <button
              type="button"
              onClick={() => setMicMuted(!micMuted)}
              aria-label={micMuted ? 'Unmute microphone' : 'Mute microphone'}
              className={`min-h-[48px] min-w-[48px] rounded-full border flex items-center justify-center transition-colors cursor-pointer ${
                micMuted
                  ? 'bg-white text-[#090A0F] border-white'
                  : 'bg-white/[0.06] border-white/15 text-white hover:bg-white/10'
              }`}
            >
              {micMuted ? <MicOff className="w-5 h-5" /> : <Mic className="w-5 h-5" />}
            </button>

            {callState.mode === 'video' && (
              <button
                type="button"
                onClick={() => setCameraOn(!cameraOn)}
                aria-label={cameraOn ? 'Turn off camera' : 'Turn on camera'}
                className={`min-h-[48px] min-w-[48px] rounded-full border flex items-center justify-center transition-colors cursor-pointer ${
                  !cameraOn
                    ? 'bg-white text-[#090A0F] border-white'
                    : 'bg-white/[0.06] border-white/15 text-white hover:bg-white/10'
                }`}
              >
                {cameraOn ? <Camera className="w-5 h-5" /> : <CameraOff className="w-5 h-5" />}
              </button>
            )}

            <button
              type="button"
              onClick={() => setSpeakerOn(!speakerOn)}
              aria-label={speakerOn ? 'Mute speaker' : 'Enable speaker'}
              className={`min-h-[48px] min-w-[48px] rounded-full border flex items-center justify-center transition-colors cursor-pointer ${
                speakerOn
                  ? 'bg-[#06B6D4]/20 border-cyan-400/50 text-[#22D3EE]'
                  : 'bg-white/[0.06] border-white/15 text-white hover:bg-white/10'
              }`}
            >
              {speakerOn ? <Volume2 className="w-5 h-5" /> : <VolumeX className="w-5 h-5" />}
            </button>

            <button
              type="button"
              onClick={() => onEndCall(Math.max(1, seconds))}
              aria-label="End call"
              className="min-h-[48px] px-5 rounded-full bg-red-500 hover:bg-red-600 text-white font-semibold text-sm flex items-center gap-2 transition-colors cursor-pointer shadow-lg shadow-red-500/25"
            >
              <PhoneOff className="w-4 h-4" />
              <span>End</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

/* 2. Note Composer & Friend Note Reply Modal */
interface CorexNoteModalProps {
  open: boolean;
  mode: 'self' | 'view';
  currentUserId: string;
  targetUser: CorexUser | null;
  existingNote: CorexNote | null;
  onClose: () => void;
  onSaveSelfNote: (payload: SaveNotePayload) => void;
  onClearSelfNote: () => void;
  onReactToNote: (noteUserId: string, emoji: string) => void;
  onReplyToNote: (
    noteUserId: string,
    replyText: string,
    alsoSendToMessenger?: boolean
  ) => void;
}

export function CorexNoteModal({
  open,
  mode,
  currentUserId,
  targetUser,
  existingNote,
  onClose,
  onSaveSelfNote,
  onClearSelfNote,
  onReactToNote,
  onReplyToNote,
}: CorexNoteModalProps) {
  const [text, setText] = useState('');
  const [emoji, setEmoji] = useState<string>(NOTE_EMOJIS[0]);
  const [song, setSong] = useState<string>('');
  const [songUrl, setSongUrl] = useState<string>('');
  const [songArtist, setSongArtist] = useState<string>('');
  const [songArtwork, setSongArtwork] = useState<string>('');
  const [selfTab, setSelfTab] = useState<'edit' | 'activity'>('edit');

  const [musicQuery, setMusicQuery] = useState('');
  const [musicResults, setMusicResults] = useState<MusicTrackResult[]>([]);
  const [searchingMusic, setSearchingMusic] = useState(false);
  const [musicError, setMusicError] = useState<string | null>(null);
  const [playingUrl, setPlayingUrl] = useState<string | null>(null);
  const [audioProgress, setAudioProgress] = useState(0);

  const audioRef = useRef<HTMLAudioElement | null>(null);

  function stopAudio() {
    if (audioRef.current) {
      audioRef.current.pause();
      audioRef.current.currentTime = 0;
    }
    setPlayingUrl(null);
    setAudioProgress(0);
  }

  function togglePlayUrl(url: string) {
    const el = audioRef.current;
    if (!el || !url) return;
    if (playingUrl === url) {
      el.pause();
      setPlayingUrl(null);
      return;
    }
    if (el.src !== url) {
      el.src = url;
    }
    setPlayingUrl(url);
    setAudioProgress(0);
    el.play().catch(() => {
      setPlayingUrl(null);
      setMusicError('Playback blocked or audio preview unavailable.');
    });
  }

  async function runMusicSearch(queryTerm: string) {
    const q = queryTerm.trim();
    if (!q) return;
    setSearchingMusic(true);
    setMusicError(null);
    try {
      const res = await fetch(`/api/music/search?q=${encodeURIComponent(q)}`);
      const data = (await res.json()) as { tracks?: MusicTrackResult[]; error?: string };
      if (!res.ok) {
        setMusicError(data.error || 'Could not search tracks.');
        setMusicResults([]);
      } else {
        setMusicResults(Array.isArray(data.tracks) ? data.tracks : []);
        if (!data.tracks || data.tracks.length === 0) {
          setMusicError('No playable tracks found. Try another keyword or upload audio.');
        }
      }
    } catch {
      setMusicError('Unable to reach music search right now.');
      setMusicResults([]);
    } finally {
      setSearchingMusic(false);
    }
  }

  useEffect(() => {
    if (!open) {
      stopAudio();
      return;
    }
    const cachedMap = readMusicCache();
    const initialSong = existingNote?.song || '';
    const cached = initialSong ? cachedMap[initialSong] : undefined;

    setText(existingNote?.text || '');
    setEmoji(existingNote?.emoji || NOTE_EMOJIS[0]);
    setSong(initialSong);
    setSongUrl(existingNote?.songUrl || cached?.songUrl || '');
    setSongArtist(existingNote?.songArtist || cached?.songArtist || '');
    setSongArtwork(existingNote?.songArtwork || cached?.songArtwork || '');
    setSelfTab('edit');
    setMusicError(null);
    setAudioProgress(0);
    setPlayingUrl(null);

    if (mode === 'self' && musicResults.length === 0) {
      void runMusicSearch('Chill Lo-Fi');
    }

    if (initialSong && !existingNote?.songUrl && !cached?.songUrl) {
      const cleanTerm = initialSong.replace(/·/g, ' ').trim();
      void fetch(`/api/music/search?q=${encodeURIComponent(cleanTerm)}`)
        .then((r) => (r.ok ? r.json() : null))
        .then((data: { tracks?: MusicTrackResult[] } | null) => {
          const hit = data?.tracks?.[0];
          if (hit?.previewUrl) {
            setSongUrl(hit.previewUrl);
            setSongArtist(hit.artist);
            setSongArtwork(hit.artworkUrl || '');
            writeMusicCache(initialSong, {
              songUrl: hit.previewUrl,
              songArtist: hit.artist,
              songArtwork: hit.artworkUrl,
            });
          }
        })
        .catch(() => {
          // Non-fatal fallback
        });
    }
  }, [open, existingNote, mode]);

  useEffect(() => {
    return () => {
      if (audioRef.current) {
        audioRef.current.pause();
      }
    };
  }, []);

  function handleSelectTrack(track: MusicTrackResult) {
    const label = `${track.title} · ${track.artist}`.slice(0, 80);
    setSong(label);
    setSongUrl(track.previewUrl);
    setSongArtist(track.artist);
    setSongArtwork(track.artworkUrl || '');
    writeMusicCache(label, {
      songUrl: track.previewUrl,
      songArtist: track.artist,
      songArtwork: track.artworkUrl,
    });
  }

  function handleUploadAudioFile(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    if (!file.type.startsWith('audio/')) {
      setMusicError('Please select an audio file (.mp3, .m4a, .wav).');
      return;
    }
    if (file.size > 2.5 * 1024 * 1024) {
      setMusicError('Audio file must be under 2.5 MB.');
      return;
    }
    setMusicError(null);
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        const cleanTitle = file.name.replace(/\.[^/.]+$/, '').slice(0, 70);
        setSong(`${cleanTitle} · Local Audio`.slice(0, 80));
        setSongUrl(reader.result);
        setSongArtist('Uploaded Track');
        setSongArtwork('');
      }
    };
    reader.readAsDataURL(file);
  }

  if (!open) return null;

  const isSelectedTrackPlaying = Boolean(songUrl && playingUrl === songUrl);

  return (
    <div
      onClick={(e) => {
        if (e.target === e.currentTarget) {
          stopAudio();
          onClose();
        }
      }}
      className="fixed inset-0 z-[65] bg-black/75 backdrop-blur-sm flex items-center justify-center p-4"
    >
      <audio
        ref={audioRef}
        onTimeUpdate={(e) => {
          const el = e.currentTarget;
          if (el.duration) {
            setAudioProgress((el.currentTime / el.duration) * 100);
          }
        }}
        onEnded={() => {
          setPlayingUrl(null);
          setAudioProgress(0);
        }}
      />

      <div className="w-full max-w-md rounded-2xl bg-[var(--cx-surface)] border border-[var(--cx-border)] shadow-2xl p-5 space-y-4 max-h-[90vh] overflow-y-auto cx-scroll">
        <div className="flex items-center justify-between">
          <h3 className="font-display font-bold text-base text-[var(--cx-text)]">
            {mode === 'self' ? 'Share a Corex Note' : `${targetUser?.name || 'Friend'}’s Note`}
          </h3>
          <button
            type="button"
            onClick={() => {
              stopAudio();
              onClose();
            }}
            aria-label="Close note modal"
            className="min-h-[36px] min-w-[36px] rounded-xl bg-[var(--cx-input-bg)] border border-[var(--cx-border)] flex items-center justify-center text-[var(--cx-text)] cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {mode === 'self' ? (
          <div className="space-y-4">
            {existingNote && (
              <div className="grid grid-cols-2 gap-1 p-1 rounded-xl bg-[var(--cx-input-bg)] border border-[var(--cx-border)]">
                <button
                  type="button"
                  onClick={() => setSelfTab('edit')}
                  className={`min-h-[34px] rounded-lg text-xs font-semibold cursor-pointer ${
                    selfTab === 'edit'
                      ? 'bg-[#06B6D4]/20 text-[#22D3EE] border border-cyan-400/30'
                      : 'text-[var(--cx-text-secondary)]'
                  }`}
                >
                  Edit Note
                </button>
                <button
                  type="button"
                  onClick={() => setSelfTab('activity')}
                  className={`min-h-[34px] rounded-lg text-xs font-semibold cursor-pointer ${
                    selfTab === 'activity'
                      ? 'bg-[#06B6D4]/20 text-[#22D3EE] border border-cyan-400/30'
                      : 'text-[var(--cx-text-secondary)]'
                  }`}
                >
                  Reactions & Replies ({Object.keys(existingNote.reactions || {}).length + (existingNote.replies?.length || 0)})
                </button>
              </div>
            )}

            {existingNote && selfTab === 'activity' ? (
              <div className="space-y-3">
                <div className="p-3.5 rounded-2xl bg-[var(--cx-input-bg)] border border-[var(--cx-border)] text-center space-y-1.5">
                  <div className="inline-block px-3.5 py-2 rounded-2xl bg-[#06B6D4]/12 border border-cyan-400/35 text-sm text-[var(--cx-text)]">
                    <span className="mr-1.5">{existingNote.emoji}</span>
                    {existingNote.text}
                  </div>
                  <div className="text-[11px] text-[var(--cx-text-secondary)]">
                    Shared {existingNote.createdAtLabel}
                  </div>
                </div>
                <CorexNoteInteractBar
                  note={existingNote}
                  currentUserId={currentUserId}
                  authorFirstName={targetUser?.name.split(' ')[0] || 'You'}
                  isSelf
                  onReactToNote={onReactToNote}
                  onReplyToNote={onReplyToNote}
                />
              </div>
            ) : (
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  if (!text.trim()) return;
                  stopAudio();
                  onSaveSelfNote({
                    text: text.trim().slice(0, 60),
                    emoji,
                    song: song || undefined,
                    songUrl: songUrl || undefined,
                    songArtist: songArtist || undefined,
                    songArtwork: songArtwork || undefined,
                  });
                  onClose();
                }}
                className="space-y-4"
              >
            <div className="flex flex-col items-center py-3 rounded-2xl bg-[var(--cx-input-bg)] border border-[var(--cx-border)] px-3">
              <div className="px-4 py-2 rounded-2xl bg-[#06B6D4]/15 border border-cyan-400/40 text-xs font-medium text-[var(--cx-text)] max-w-[280px] text-center mb-2">
                <span className="mr-1.5">{emoji}</span>
                {text.trim() || 'Share a thought...'}
                {song && (
                  <div className="mt-1.5 text-[10px] text-[#22D3EE] flex items-center justify-center gap-1.5">
                    <Music2 className="w-3 h-3 shrink-0" />
                    <span className="truncate max-w-[180px]">{song}</span>
                    {songUrl && (
                      <button
                        type="button"
                        onClick={() => togglePlayUrl(songUrl)}
                        aria-label={isSelectedTrackPlaying ? 'Pause attached song' : 'Play attached song'}
                        className="w-5 h-5 rounded-full bg-[#06B6D4] text-[#090A0F] inline-flex items-center justify-center shrink-0 cursor-pointer"
                      >
                        {isSelectedTrackPlaying ? (
                          <Pause className="w-2.5 h-2.5" />
                        ) : (
                          <Play className="w-2.5 h-2.5 ml-0.5" />
                        )}
                      </button>
                    )}
                  </div>
                )}
              </div>
              {targetUser && (
                <CorexAvatar
                  name={targetUser.name}
                  gradient={targetUser.avatarGradient}
                  src={targetUser.avatarUrl}
                  size="lg"
                  online
                />
              )}
            </div>

            <div>
              <div className="flex items-center justify-between mb-1.5">
                <label className="text-xs font-medium text-[var(--cx-text-secondary)]">
                  Thought (24h visible)
                </label>
                <span className="text-[11px] font-mono-num text-[var(--cx-text-secondary)]">
                  {text.length}/60
                </span>
              </div>
              <input
                type="text"
                maxLength={60}
                value={text}
                onChange={(e) => setText(e.target.value)}
                placeholder="What's on your mind right now?"
                className="w-full min-h-[42px] rounded-xl bg-[var(--cx-input-bg)] border border-[var(--cx-border)] px-3.5 text-sm text-[var(--cx-text)] outline-none focus:border-cyan-400/60"
              />
            </div>

            <div className="space-y-1.5">
              <span className="text-xs font-medium text-[var(--cx-text-secondary)] block">
                Mood Emoji
              </span>
              <div className="flex flex-wrap gap-1.5">
                {NOTE_EMOJIS.map((em) => (
                  <button
                    key={em}
                    type="button"
                    onClick={() => setEmoji(em)}
                    className={`min-h-[36px] min-w-[36px] rounded-xl border text-base flex items-center justify-center transition-colors cursor-pointer ${
                      emoji === em
                        ? 'bg-[#06B6D4]/20 border-cyan-400/70'
                        : 'bg-[var(--cx-input-bg)] border-[var(--cx-border)] hover:border-cyan-400/40'
                    }`}
                  >
                    {em}
                  </button>
                ))}
              </div>
            </div>

            {/* Real Music Picker */}
            <div className="space-y-2.5 rounded-xl bg-[var(--cx-input-bg)]/50 border border-[var(--cx-border)] p-3">
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-semibold text-[var(--cx-text)] flex items-center gap-1.5">
                  <Music2 className="w-3.5 h-3.5 text-[#22D3EE]" />
                  <span>Add Real Music</span>
                </span>
                <div className="flex items-center gap-2">
                  {song && (
                    <button
                      type="button"
                      onClick={() => {
                        stopAudio();
                        setSong('');
                        setSongUrl('');
                        setSongArtist('');
                        setSongArtwork('');
                      }}
                      className="text-[11px] font-medium text-red-400 hover:underline cursor-pointer"
                    >
                      Remove
                    </button>
                  )}
                  <label className="text-[11px] font-semibold text-[#22D3EE] hover:underline inline-flex items-center gap-1 cursor-pointer">
                    <Upload className="w-3 h-3" />
                    <span>Upload Audio</span>
                    <input
                      type="file"
                      accept="audio/*"
                      onChange={handleUploadAudioFile}
                      className="sr-only"
                    />
                  </label>
                </div>
              </div>

              {/* Search Bar */}
              <div className="flex items-center gap-1.5">
                <div className="relative flex-1 min-w-0">
                  <Search className="w-3.5 h-3.5 text-[var(--cx-text-secondary)] absolute left-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                  <input
                    type="text"
                    value={musicQuery}
                    onChange={(e) => setMusicQuery(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter') {
                        e.preventDefault();
                        void runMusicSearch(musicQuery);
                      }
                    }}
                    placeholder="Search any song or artist..."
                    className="w-full min-h-[36px] rounded-lg bg-[var(--cx-surface)] border border-[var(--cx-border)] pl-8 pr-2.5 text-xs text-[var(--cx-text)] outline-none focus:border-cyan-400/60"
                  />
                </div>
                <button
                  type="button"
                  disabled={searchingMusic || !musicQuery.trim()}
                  onClick={() => void runMusicSearch(musicQuery)}
                  className="min-h-[36px] px-3 rounded-lg bg-[#06B6D4]/20 hover:bg-[#06B6D4]/30 border border-cyan-400/40 text-xs font-semibold text-[#22D3EE] disabled:opacity-40 cursor-pointer shrink-0"
                >
                  {searchingMusic ? 'Searching...' : 'Search'}
                </button>
              </div>

              {/* Mood Quick Chips */}
              <div className="flex items-center gap-1.5 overflow-x-auto cx-scroll pb-0.5">
                {MUSIC_MOOD_CHIPS.map((chip) => (
                  <button
                    key={chip}
                    type="button"
                    onClick={() => {
                      setMusicQuery(chip);
                      void runMusicSearch(chip);
                    }}
                    className="px-2.5 py-1 rounded-lg bg-[var(--cx-surface)] border border-[var(--cx-border)] hover:border-cyan-400/40 text-[11px] font-medium text-[var(--cx-text-secondary)] hover:text-[#22D3EE] whitespace-nowrap cursor-pointer shrink-0"
                  >
                    {chip}
                  </button>
                ))}
              </div>

              {musicError && (
                <p className="text-[11px] text-amber-300">{musicError}</p>
              )}

              {/* Search Results List */}
              <div className="max-h-44 overflow-y-auto cx-scroll space-y-1.5 pr-0.5">
                {searchingMusic && musicResults.length === 0 ? (
                  <div className="py-5 flex items-center justify-center gap-2 text-xs text-[var(--cx-text-secondary)]">
                    <Loader2 className="w-4 h-4 animate-spin text-[#22D3EE]" />
                    <span>Loading real music previews...</span>
                  </div>
                ) : (
                  musicResults.map((track) => {
                    const trackLabel = `${track.title} · ${track.artist}`.slice(0, 80);
                    const isPicked = song === trackLabel && songUrl === track.previewUrl;
                    const isPlayingThis = playingUrl === track.previewUrl;
                    return (
                      <div
                        key={track.id}
                        className={`p-2 rounded-xl border flex items-center gap-2.5 transition-colors ${
                          isPicked
                            ? 'bg-[#06B6D4]/15 border-cyan-400/45'
                            : 'bg-[var(--cx-surface)] border-[var(--cx-border)]'
                        }`}
                      >
                        <button
                          type="button"
                          onClick={() => togglePlayUrl(track.previewUrl)}
                          aria-label={isPlayingThis ? `Pause ${track.title}` : `Preview ${track.title}`}
                          className="relative w-10 h-10 rounded-lg overflow-hidden bg-[#090A0F] border border-white/10 shrink-0 cursor-pointer group"
                        >
                          {track.artworkUrl ? (
                            <img
                              src={track.artworkUrl}
                              alt={track.title}
                              referrerPolicy="no-referrer"
                              className="w-full h-full object-cover"
                            />
                          ) : (
                            <div className="w-full h-full flex items-center justify-center text-[#22D3EE]">
                              <Music2 className="w-4 h-4" />
                            </div>
                          )}
                          <span className="absolute inset-0 bg-black/50 flex items-center justify-center text-white">
                            {isPlayingThis ? (
                              <Pause className="w-3.5 h-3.5 text-[#22D3EE]" />
                            ) : (
                              <Play className="w-3.5 h-3.5 ml-0.5" />
                            )}
                          </span>
                        </button>

                        <div className="flex-1 min-w-0">
                          <div className="text-xs font-semibold text-[var(--cx-text)] truncate">
                            {track.title}
                          </div>
                          <div className="text-[11px] text-[var(--cx-text-secondary)] truncate">
                            {track.artist}
                          </div>
                          {isPlayingThis && (
                            <div className="mt-1 h-1 rounded-full bg-white/10 overflow-hidden">
                              <div
                                className="h-full bg-[#22D3EE]"
                                style={{ width: `${audioProgress}%` }}
                              />
                            </div>
                          )}
                        </div>

                        <button
                          type="button"
                          onClick={() => handleSelectTrack(track)}
                          className={`min-h-[30px] px-2.5 rounded-lg text-[11px] font-semibold shrink-0 cursor-pointer ${
                            isPicked
                              ? 'bg-[#06B6D4] text-[#090A0F]'
                              : 'bg-[var(--cx-input-bg)] hover:bg-[#06B6D4]/20 border border-[var(--cx-border)] text-[var(--cx-text)]'
                          }`}
                        >
                          {isPicked ? 'Added' : 'Use'}
                        </button>
                      </div>
                    );
                  })
                )}
              </div>
            </div>

            <div className="flex items-center justify-between gap-2 pt-1">
              {existingNote ? (
                <button
                  type="button"
                  onClick={() => {
                    stopAudio();
                    onClearSelfNote();
                    onClose();
                  }}
                  className="min-h-[40px] px-3.5 rounded-xl border border-red-400/30 text-xs font-semibold text-red-400 hover:bg-red-500/10 cursor-pointer"
                >
                  Clear Note
                </button>
              ) : (
                <span />
              )}
              <button
                type="submit"
                disabled={!text.trim()}
                className="min-h-[40px] px-5 rounded-xl bg-[#06B6D4] hover:bg-[#22D3EE] text-[#090A0F] text-xs font-semibold cursor-pointer disabled:opacity-40"
              >
                Share Note
              </button>
            </div>
          </form>
            )}
          </div>
        ) : (
          targetUser &&
          existingNote && (
            <div className="space-y-4">
              <div className="p-4 rounded-2xl bg-[var(--cx-input-bg)] border border-[var(--cx-border)] flex flex-col items-center text-center gap-2.5">
                <CorexAvatar
                  name={targetUser.name}
                  gradient={targetUser.avatarGradient}
                  src={targetUser.avatarUrl}
                  size="lg"
                  online={targetUser.isOnline}
                />
                <div className="text-sm font-semibold text-[var(--cx-text)] flex items-center gap-1">
                  <span>{targetUser.name}</span>
                  {targetUser.verified && <BadgeCheck className="w-4 h-4 text-[#22D3EE]" />}
                </div>
                <div className="px-4 py-2.5 rounded-2xl bg-[#06B6D4]/12 border border-cyan-400/35 text-sm text-[var(--cx-text)]">
                  <span className="mr-1.5">{existingNote.emoji}</span>
                  {existingNote.text}
                </div>
                {existingNote.song && (
                  <div className="w-full rounded-xl bg-[var(--cx-surface)] border border-cyan-400/30 p-2.5 flex items-center gap-2.5 text-left">
                    {songArtwork ? (
                      <img
                        src={songArtwork}
                        alt={existingNote.song}
                        referrerPolicy="no-referrer"
                        className="w-10 h-10 rounded-lg object-cover shrink-0 border border-white/10"
                      />
                    ) : (
                      <div className="w-10 h-10 rounded-lg bg-[#06B6D4]/15 border border-cyan-400/30 flex items-center justify-center shrink-0">
                        <Music2 className="w-4 h-4 text-[#22D3EE]" />
                      </div>
                    )}
                    <div className="flex-1 min-w-0">
                      <div className="text-xs font-semibold text-[var(--cx-text)] truncate">
                        {existingNote.song}
                      </div>
                      <div className="text-[11px] text-[var(--cx-text-secondary)] truncate">
                        {songUrl ? (isSelectedTrackPlaying ? 'Playing 30s preview...' : 'Tap play to listen') : 'Loading audio preview...'}
                      </div>
                      {isSelectedTrackPlaying && (
                        <div className="mt-1 h-1 rounded-full bg-white/10 overflow-hidden">
                          <div
                            className="h-full bg-[#22D3EE]"
                            style={{ width: `${audioProgress}%` }}
                          />
                        </div>
                      )}
                    </div>
                    {songUrl && (
                      <button
                        type="button"
                        onClick={() => togglePlayUrl(songUrl)}
                        aria-label={isSelectedTrackPlaying ? 'Pause music' : 'Play music'}
                        className="w-9 h-9 rounded-full bg-[#06B6D4] hover:bg-[#22D3EE] text-[#090A0F] flex items-center justify-center shrink-0 cursor-pointer"
                      >
                        {isSelectedTrackPlaying ? (
                          <Pause className="w-4 h-4" />
                        ) : (
                          <Play className="w-4 h-4 ml-0.5" />
                        )}
                      </button>
                    )}
                  </div>
                )}
                <span className="text-[11px] text-[var(--cx-text-secondary)]">
                  Shared {existingNote.createdAtLabel}
                </span>
              </div>

              <CorexNoteInteractBar
                note={existingNote}
                currentUserId={currentUserId}
                authorFirstName={targetUser.name.split(' ')[0] || 'Friend'}
                onReactToNote={onReactToNote}
                onReplyToNote={onReplyToNote}
              />
            </div>
          )
        )}
      </div>
    </div>
  );
}

/* 3. New Message / Create Group Chat Modal */
interface CorexNewChatModalProps {
  open: boolean;
  currentUserId: string;
  users: CorexUser[];
  onClose: () => void;
  onStartDirectChat: (userId: string) => void;
  onCreateGroupChat: (payload: {
    groupName: string;
    memberIds: string[];
    groupAvatarUrl: string;
  }) => void;
}

export function CorexNewChatModal({
  open,
  currentUserId,
  users,
  onClose,
  onStartDirectChat,
  onCreateGroupChat,
}: CorexNewChatModalProps) {
  const [tab, setTab] = useState<'direct' | 'group'>('direct');
  const [search, setSearch] = useState('');
  const [groupName, setGroupName] = useState('');
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [groupAvatarUrl, setGroupAvatarUrl] = useState<string>(GALLERY_PRESETS[2].url);

  const peers = users.filter((u) => u.id !== currentUserId);

  useEffect(() => {
    if (!open) return;
    setSearch('');
    setSelectedIds([]);
  }, [open]);

  if (!open) return null;
  const q = search.trim().toLowerCase();
  const rawSearch = search.trim();
  const filteredPeers = q
    ? peers.filter(
        (p) =>
          p.name.toLowerCase().includes(q) ||
          p.handle.toLowerCase().includes(q) ||
          p.id.toLowerCase().includes(q)
      )
    : peers;
  const canOpenCustomId =
    tab === 'direct' &&
    rawSearch.length >= 3 &&
    /^[a-zA-Z0-9_-]{3,128}$/.test(rawSearch) &&
    !peers.some((p) => p.id === rawSearch);

  function toggleMember(id: string) {
    setSelectedIds((prev) =>
      prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]
    );
  }

  function handleAvatarUpload(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') setGroupAvatarUrl(reader.result);
    };
    reader.readAsDataURL(file);
  }

  return (
    <div
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
      className="fixed inset-0 z-[65] bg-black/75 backdrop-blur-sm flex items-center justify-center p-4"
    >
      <div className="w-full max-w-md rounded-2xl bg-[var(--cx-surface)] border border-[var(--cx-border)] shadow-2xl p-5 space-y-4 max-h-[88vh] flex flex-col">
        <div className="flex items-center justify-between shrink-0">
          <h3 className="font-display font-bold text-base text-[var(--cx-text)]">
            New Conversation
          </h3>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close modal"
            className="min-h-[36px] min-w-[36px] rounded-xl bg-[var(--cx-input-bg)] border border-[var(--cx-border)] flex items-center justify-center text-[var(--cx-text)] cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="grid grid-cols-2 gap-1 p-1 rounded-xl bg-[var(--cx-input-bg)] border border-[var(--cx-border)] shrink-0">
          <button
            type="button"
            onClick={() => setTab('direct')}
            className={`min-h-[36px] rounded-lg text-xs font-semibold transition-colors cursor-pointer ${
              tab === 'direct'
                ? 'bg-[#06B6D4] text-[#090A0F]'
                : 'text-[var(--cx-text-secondary)] hover:text-[var(--cx-text)]'
            }`}
          >
            Direct Message
          </button>
          <button
            type="button"
            onClick={() => setTab('group')}
            className={`min-h-[36px] rounded-lg text-xs font-semibold inline-flex items-center justify-center gap-1.5 transition-colors cursor-pointer ${
              tab === 'group'
                ? 'bg-[#06B6D4] text-[#090A0F]'
                : 'text-[var(--cx-text-secondary)] hover:text-[var(--cx-text)]'
            }`}
          >
            <UsersRound className="w-3.5 h-3.5" />
            <span>Create Group</span>
          </button>
        </div>

        {tab === 'group' && (
          <div className="space-y-3 shrink-0">
            <div className="flex items-center gap-3">
              <img
                src={groupAvatarUrl}
                alt="Group preview"
                referrerPolicy="no-referrer"
                className="w-12 h-12 rounded-xl object-cover border border-white/15 shrink-0"
              />
              <div className="flex-1 min-w-0 space-y-1.5">
                <input
                  type="text"
                  value={groupName}
                  onChange={(e) => setGroupName(e.target.value)}
                  placeholder="Group name (e.g. Corex Motion Lab)"
                  className="w-full min-h-[38px] rounded-xl bg-[var(--cx-input-bg)] border border-[var(--cx-border)] px-3 text-xs text-[var(--cx-text)] outline-none focus:border-cyan-400/60"
                />
                <div className="flex items-center gap-2">
                  <label className="text-[11px] font-medium text-[#22D3EE] hover:underline inline-flex items-center gap-1 cursor-pointer">
                    <Upload className="w-3 h-3" />
                    <span>Upload photo</span>
                    <input
                      type="file"
                      accept="image/*"
                      className="hidden"
                      onChange={handleAvatarUpload}
                    />
                  </label>
                  <span className="text-[11px] text-[var(--cx-text-secondary)]">
                    · {selectedIds.length} selected
                  </span>
                </div>
              </div>
            </div>

            <div className="flex items-center gap-1.5 overflow-x-auto pb-1">
              {GALLERY_PRESETS.slice(0, 4).map((preset) => (
                <button
                  key={preset.url}
                  type="button"
                  onClick={() => setGroupAvatarUrl(preset.url)}
                  className={`w-12 h-9 rounded-lg overflow-hidden border shrink-0 cursor-pointer ${
                    groupAvatarUrl === preset.url ? 'border-[#22D3EE]' : 'border-white/10'
                  }`}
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

        <input
          type="text"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Search people..."
          className="w-full min-h-[38px] rounded-xl bg-[var(--cx-input-bg)] border border-[var(--cx-border)] px-3 text-xs text-[var(--cx-text)] outline-none focus:border-cyan-400/60 shrink-0"
        />

        <div className="flex-1 overflow-y-auto cx-scroll space-y-1">
          {filteredPeers.map((peer) => {
            const checked = selectedIds.includes(peer.id);
            return (
              <button
                key={peer.id}
                type="button"
                onClick={() => {
                  if (tab === 'direct') {
                    onStartDirectChat(peer.id);
                    onClose();
                  } else {
                    toggleMember(peer.id);
                  }
                }}
                className="w-full p-2.5 rounded-xl hover:bg-[var(--cx-surface-hover)] flex items-center justify-between gap-3 text-left transition-colors cursor-pointer"
              >
                <div className="flex items-center gap-2.5 min-w-0">
                  <CorexAvatar
                    name={peer.name}
                    gradient={peer.avatarGradient}
                    src={peer.avatarUrl}
                    size="sm"
                    online={peer.isOnline}
                  />
                  <div className="min-w-0">
                    <div className="text-xs font-semibold text-[var(--cx-text)] truncate">
                      {peer.name}
                    </div>
                    <div className="text-[11px] text-[var(--cx-text-secondary)] truncate">
                      {peer.lastActiveLabel || (peer.isOnline ? 'Active now' : 'Offline')}
                    </div>
                  </div>
                </div>

                {tab === 'group' && (
                  <span
                    className={`w-5 h-5 rounded-md border flex items-center justify-center shrink-0 ${
                      checked
                        ? 'bg-[#06B6D4] border-[#06B6D4] text-[#090A0F]'
                        : 'border-[var(--cx-border)]'
                    }`}
                  >
                    {checked && <Check className="w-3.5 h-3.5" />}
                  </span>
                )}
              </button>
            );
          })}

          {canOpenCustomId && (
            <button
              type="button"
              onClick={() => {
                onStartDirectChat(rawSearch);
                onClose();
              }}
              className="w-full p-2.5 rounded-xl bg-[#06B6D4]/12 border border-cyan-400/35 hover:bg-[#06B6D4]/20 flex items-center justify-between gap-2 text-left cursor-pointer"
            >
              <span className="text-xs font-semibold text-[#22D3EE] truncate">
                Open chat with ID: {rawSearch}
              </span>
              <span className="text-[11px] font-semibold text-[#22D3EE]">Start</span>
            </button>
          )}
        </div>

        {tab === 'group' && (
          <button
            type="button"
            disabled={!groupName.trim() || selectedIds.length < 1}
            onClick={() => {
              onCreateGroupChat({
                groupName: groupName.trim(),
                memberIds: [currentUserId, ...selectedIds],
                groupAvatarUrl,
              });
              onClose();
            }}
            className="w-full min-h-[42px] rounded-xl bg-[#06B6D4] hover:bg-[#22D3EE] text-[#090A0F] text-xs font-semibold cursor-pointer disabled:opacity-40 shrink-0"
          >
            Create Group Chat ({selectedIds.length} selected)
          </button>
        )}
      </div>
    </div>
  );
}

/* 4. Forward Message Modal */
interface CorexForwardModalProps {
  message: CorexMessage | null;
  currentUserId?: string;
  threads: CorexChatThread[];
  users: CorexUser[];
  onClose: () => void;
  onForwardToThreads: (targetThreadIds: string[], message: CorexMessage) => void;
}

export function CorexForwardModal({
  message,
  currentUserId,
  threads,
  users,
  onClose,
  onForwardToThreads,
}: CorexForwardModalProps) {
  const [selectedThreadIds, setSelectedThreadIds] = useState<string[]>([]);
  const [forwardSearch, setForwardSearch] = useState('');

  useEffect(() => {
    setSelectedThreadIds([]);
    setForwardSearch('');
  }, [message]);

  if (!message) return null;

  function toggle(id: string) {
    setSelectedThreadIds((prev) =>
      prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]
    );
  }

  const seenPeerIds = new Set<string>();
  const combinedTargets: {
    id: string;
    title: string;
    subtitle: string;
    avatarUrl?: string;
    gradient: string;
    online?: boolean;
  }[] = [];

  threads
    .filter((t) => !t.archived)
    .forEach((thread) => {
      const peer =
        thread.kind !== 'group'
          ? users.find((u) => u.id === thread.userId)
          : undefined;
      if (peer) seenPeerIds.add(peer.id);
      const title =
        thread.nickname || thread.groupName || peer?.name || 'Conversation';
      combinedTargets.push({
        id: thread.id,
        title,
        subtitle: thread.kind === 'group' ? 'Group chat' : `${peer?.handle || 'Direct'} · ${thread.userId}`,
        avatarUrl: thread.groupAvatarUrl || peer?.avatarUrl,
        gradient: peer?.avatarGradient || 'from-[#8B5CF6] to-[#06B6D4]',
        online: peer?.isOnline,
      });
    });

  users
    .filter((u) => u.id !== currentUserId && !seenPeerIds.has(u.id))
    .forEach((u) => {
      combinedTargets.push({
        id: u.id,
        title: u.name,
        subtitle: `${u.handle} · ID: ${u.id}`,
        avatarUrl: u.avatarUrl,
        gradient: u.avatarGradient,
        online: u.isOnline,
      });
    });

  const q = forwardSearch.trim().toLowerCase();
  const rawSearch = forwardSearch.trim();
  const filteredTargets = q
    ? combinedTargets.filter(
        (t) =>
          t.title.toLowerCase().includes(q) ||
          t.subtitle.toLowerCase().includes(q) ||
          t.id.toLowerCase().includes(q)
      )
    : combinedTargets;
  const canPickCustomId =
    rawSearch.length >= 3 &&
    /^[a-zA-Z0-9_-]{3,128}$/.test(rawSearch) &&
    !combinedTargets.some((t) => t.id === rawSearch);

  const isVideoMsg =
    message.type === 'video' ||
    (Boolean(message.mediaUrl) && isVideoMediaUrl(message.mediaUrl));

  return (
    <div
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
      className="fixed inset-0 z-[65] bg-black/75 backdrop-blur-sm flex items-center justify-center p-4"
    >
      <div className="w-full max-w-md rounded-2xl bg-[var(--cx-surface)] border border-[var(--cx-border)] shadow-2xl p-5 space-y-3.5 max-h-[84vh] flex flex-col">
        <div className="flex items-center justify-between shrink-0">
          <div className="flex items-center gap-2">
            <Forward className="w-4 h-4 text-[#22D3EE]" />
            <h3 className="font-display font-bold text-base text-[var(--cx-text)]">
              Forward to Any Messenger ID
            </h3>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="min-h-[36px] min-w-[36px] rounded-xl bg-[var(--cx-input-bg)] border border-[var(--cx-border)] flex items-center justify-center text-[var(--cx-text)] cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-3 rounded-xl bg-[var(--cx-input-bg)] border border-[var(--cx-border)] text-xs text-[var(--cx-text-secondary)] truncate shrink-0">
          {isVideoMsg
            ? `🎬 Video${message.text && message.text !== 'Video' ? ` · ${message.text}` : ''}`
            : message.type === 'image'
            ? '📷 Photo message'
            : message.type === 'voice'
            ? '🎤 Voice message'
            : message.type === 'file'
            ? `📎 ${message.fileName || 'Attachment'}`
            : message.text}
        </div>

        <input
          type="text"
          value={forwardSearch}
          onChange={(e) => setForwardSearch(e.target.value)}
          placeholder="Search name, @handle, or paste user ID..."
          className="w-full min-h-[38px] rounded-xl bg-[var(--cx-input-bg)] border border-[var(--cx-border)] px-3 text-xs text-[var(--cx-text)] outline-none focus:border-cyan-400/60 shrink-0"
        />

        <div className="flex-1 overflow-y-auto cx-scroll space-y-1">
          {filteredTargets.map((target) => {
            const picked = selectedThreadIds.includes(target.id);
            return (
              <button
                key={target.id}
                type="button"
                onClick={() => toggle(target.id)}
                className="w-full p-2.5 rounded-xl hover:bg-[var(--cx-surface-hover)] flex items-center justify-between gap-3 text-left cursor-pointer"
              >
                <div className="flex items-center gap-2.5 min-w-0">
                  <CorexAvatar
                    name={target.title}
                    gradient={target.gradient}
                    src={target.avatarUrl}
                    size="sm"
                    online={target.online}
                  />
                  <div className="min-w-0">
                    <div className="text-xs font-semibold text-[var(--cx-text)] truncate">
                      {target.title}
                    </div>
                    <div className="text-[10px] text-[var(--cx-text-secondary)] truncate">
                      {target.subtitle}
                    </div>
                  </div>
                </div>
                <span
                  className={`w-5 h-5 rounded-md border flex items-center justify-center shrink-0 ${
                    picked
                      ? 'bg-[#06B6D4] border-[#06B6D4] text-[#090A0F]'
                      : 'border-[var(--cx-border)]'
                  }`}
                >
                  {picked && <Check className="w-3.5 h-3.5" />}
                </span>
              </button>
            );
          })}

          {canPickCustomId && (
            <button
              type="button"
              onClick={() => toggle(rawSearch)}
              className="w-full p-2.5 rounded-xl bg-[#06B6D4]/12 border border-cyan-400/35 hover:bg-[#06B6D4]/20 flex items-center justify-between gap-3 text-left cursor-pointer"
            >
              <span className="text-xs font-semibold text-[#22D3EE] truncate">
                Send to User ID: {rawSearch}
              </span>
              <span
                className={`w-5 h-5 rounded-md border flex items-center justify-center shrink-0 ${
                  selectedThreadIds.includes(rawSearch)
                    ? 'bg-[#06B6D4] border-[#06B6D4] text-[#090A0F]'
                    : 'border-cyan-400/50'
                }`}
              >
                {selectedThreadIds.includes(rawSearch) && <Check className="w-3.5 h-3.5" />}
              </span>
            </button>
          )}
        </div>

        <button
          type="button"
          disabled={selectedThreadIds.length === 0}
          onClick={() => {
            onForwardToThreads(selectedThreadIds, message);
            onClose();
          }}
          className="w-full min-h-[42px] rounded-xl bg-[#06B6D4] hover:bg-[#22D3EE] text-[#090A0F] text-xs font-semibold cursor-pointer disabled:opacity-40 shrink-0"
        >
          Send Forward ({selectedThreadIds.length})
        </button>
      </div>
    </div>
  );
}
