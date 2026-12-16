import { useEffect, useState } from 'react';
import {
  Calendar,
  Check,
  FileText,
  Globe,
  Image as ImageIcon,
  Link2,
  Lock,
  Plus,
  Search,
  ShieldCheck,
  Trash2,
  Upload,
  UserPlus,
  UsersRound,
  Video,
  X,
} from 'lucide-react';
import { GALLERY_PRESETS } from '../../../constants/assets';
import type {
  CorexGroup,
  CorexGroupEvent,
  CorexGroupMember,
  CorexGroupResource,
  CorexPost,
  CorexUser,
} from '../../../data/corexSocialData';
import { CorexAvatar } from '../CorexAvatar';

const COMMUNITY_CATEGORIES = [
  'Creators',
  'Tech',
  'Study',
  'Design & Motion',
  'Photography',
  'Hardware',
] as const;

const ICON_PRESETS = ['⚡', '🎨', '📚', '📷', '🎧', '🚀', '✨', '🔥'] as const;

const ACCENT_PRESETS = [
  { hex: '#06B6D4', label: 'Cyan' },
  { hex: '#8B5CF6', label: 'Violet' },
  { hex: '#10B981', label: 'Emerald' },
  { hex: '#F59E0B', label: 'Amber' },
  { hex: '#EC4899', label: 'Rose' },
] as const;

export interface CommunityFormPayload {
  name: string;
  category: string;
  description: string;
  coverUrl: string;
  privacy: 'public' | 'private';
  icon: string;
  accentColor: string;
  requirePostApproval: boolean;
  rules: string[];
}

interface CreateOrEditCommunityModalProps {
  open: boolean;
  mode: 'create' | 'edit';
  initialGroup?: CorexGroup | null;
  onClose: () => void;
  onSubmit: (payload: CommunityFormPayload) => void;
}

export function CreateOrEditCommunityModal({
  open,
  mode,
  initialGroup,
  onClose,
  onSubmit,
}: CreateOrEditCommunityModalProps) {
  const [name, setName] = useState('');
  const [category, setCategory] = useState('Creators');
  const [description, setDescription] = useState('');
  const [coverUrl, setCoverUrl] = useState<string>(GALLERY_PRESETS[2].url);
  const [privacy, setPrivacy] = useState<'public' | 'private'>('public');
  const [icon, setIcon] = useState('⚡');
  const [accentColor, setAccentColor] = useState('#06B6D4');
  const [requirePostApproval, setRequirePostApproval] = useState(false);
  const [rules, setRules] = useState<string[]>([
    'Keep feedback constructive and relevant to the community.',
    'No spam or uncredited reposts.',
  ]);
  const [ruleDraft, setRuleDraft] = useState('');

  useEffect(() => {
    if (!open) return;
    if (mode === 'edit' && initialGroup) {
      setName(initialGroup.name);
      setCategory(initialGroup.category || 'Creators');
      setDescription(initialGroup.description || '');
      setCoverUrl(initialGroup.coverUrl || GALLERY_PRESETS[2].url);
      setPrivacy(initialGroup.privacy || 'public');
      setIcon(initialGroup.icon || '⚡');
      setAccentColor(initialGroup.accentColor || '#06B6D4');
      setRequirePostApproval(Boolean(initialGroup.requirePostApproval));
      setRules(initialGroup.rules?.length ? initialGroup.rules : []);
    } else {
      setName('');
      setCategory('Creators');
      setDescription('');
      setCoverUrl(GALLERY_PRESETS[2].url);
      setPrivacy('public');
      setIcon('⚡');
      setAccentColor('#06B6D4');
      setRequirePostApproval(false);
      setRules([
        'Keep feedback constructive and relevant to the community.',
        'No spam or uncredited reposts.',
      ]);
    }
    setRuleDraft('');
  }, [open, mode, initialGroup]);

  if (!open) return null;

  function handleCoverUpload(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        setCoverUrl(reader.result);
      }
    };
    reader.readAsDataURL(file);
  }

  function handleAddRule() {
    const trimmed = ruleDraft.trim();
    if (!trimmed || rules.length >= 12) return;
    setRules((prev) => [...prev, trimmed.slice(0, 180)]);
    setRuleDraft('');
  }

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (name.trim().length < 2) return;
    onSubmit({
      name: name.trim(),
      category: category.trim() || 'Creators',
      description:
        description.trim() || 'A focused Corex community space for creators, builders, and learners.',
      coverUrl: coverUrl.trim() || GALLERY_PRESETS[2].url,
      privacy,
      icon,
      accentColor,
      requirePostApproval,
      rules,
    });
    onClose();
  }

  return (
    <div
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
      className="fixed inset-0 z-50 bg-black/75 backdrop-blur-sm flex items-center justify-center p-3 sm:p-4"
    >
      <div className="w-full max-w-lg rounded-2xl bg-[var(--cx-surface)] border border-[var(--cx-border)] shadow-2xl overflow-hidden max-h-[90vh] flex flex-col">
        <div className="flex items-center justify-between px-4 py-3.5 border-b border-[var(--cx-border)] shrink-0">
          <div className="flex items-center gap-2 font-display font-bold text-base text-[var(--cx-text)]">
            <UsersRound className="w-4 h-4 text-[#22D3EE]" />
            <span>{mode === 'edit' ? 'Edit Community Settings' : 'Create Community'}</span>
          </div>
          <button
            type="button"
            aria-label="Close"
            onClick={onClose}
            className="w-9 h-9 rounded-xl bg-[var(--cx-input-bg)] border border-[var(--cx-border)] flex items-center justify-center text-[var(--cx-text)] cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-4 space-y-4 overflow-y-auto cx-scroll">
          {/* Name & Icon */}
          <div className="grid grid-cols-1 sm:grid-cols-[1fr_auto] gap-3">
            <div>
              <label className="block text-xs font-medium text-[var(--cx-text-secondary)] mb-1">
                Community Name
              </label>
              <input
                type="text"
                required
                minLength={2}
                maxLength={80}
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="e.g. Corex Motion Lab"
                className="w-full min-h-[42px] rounded-xl bg-[var(--cx-input-bg)] border border-[var(--cx-border)] focus:border-cyan-400/50 px-3.5 text-sm text-[var(--cx-text)] outline-none"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-[var(--cx-text-secondary)] mb-1">
                Icon
              </label>
              <div className="flex items-center gap-1 bg-[var(--cx-input-bg)] border border-[var(--cx-border)] rounded-xl p-1">
                {ICON_PRESETS.slice(0, 5).map((em) => (
                  <button
                    key={em}
                    type="button"
                    onClick={() => setIcon(em)}
                    className={`w-8 h-8 rounded-lg text-sm flex items-center justify-center cursor-pointer transition-colors ${
                      icon === em
                        ? 'bg-[#06B6D4]/25 border border-cyan-400/60'
                        : 'hover:bg-white/5'
                    }`}
                  >
                    {em}
                  </button>
                ))}
              </div>
            </div>
          </div>

          {/* Category & Accent */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-medium text-[var(--cx-text-secondary)] mb-1">
                Category
              </label>
              <select
                value={category}
                onChange={(e) => setCategory(e.target.value)}
                className="w-full min-h-[42px] rounded-xl bg-[var(--cx-input-bg)] border border-[var(--cx-border)] px-3 text-sm text-[var(--cx-text)] outline-none cursor-pointer"
              >
                {COMMUNITY_CATEGORIES.map((cat) => (
                  <option key={cat} value={cat} className="bg-[#10121A] text-white">
                    {cat}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-medium text-[var(--cx-text-secondary)] mb-1">
                Accent Color
              </label>
              <div className="min-h-[42px] rounded-xl bg-[var(--cx-input-bg)] border border-[var(--cx-border)] px-3 flex items-center justify-between gap-2">
                {ACCENT_PRESETS.map((c) => (
                  <button
                    key={c.hex}
                    type="button"
                    title={c.label}
                    onClick={() => setAccentColor(c.hex)}
                    className={`w-6 h-6 rounded-full cursor-pointer transition-transform ${
                      accentColor === c.hex ? 'ring-2 ring-white scale-110' : 'opacity-75 hover:opacity-100'
                    }`}
                    style={{ backgroundColor: c.hex }}
                  />
                ))}
              </div>
            </div>
          </div>

          {/* Description */}
          <div>
            <label className="block text-xs font-medium text-[var(--cx-text-secondary)] mb-1">
              Description
            </label>
            <textarea
              rows={2}
              maxLength={500}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="What do members share, discuss, or build together here?"
              className="w-full rounded-xl bg-[var(--cx-input-bg)] border border-[var(--cx-border)] focus:border-cyan-400/50 p-3 text-sm text-[var(--cx-text)] outline-none resize-none"
            />
          </div>

          {/* Privacy Selector */}
          <div>
            <label className="block text-xs font-medium text-[var(--cx-text-secondary)] mb-1.5">
              Privacy & Access
            </label>
            <div className="grid grid-cols-2 gap-2.5">
              <button
                type="button"
                onClick={() => setPrivacy('public')}
                className={`p-3 rounded-xl border text-left transition-colors cursor-pointer ${
                  privacy === 'public'
                    ? 'bg-[#06B6D4]/12 border-cyan-400/50 text-[var(--cx-text)]'
                    : 'bg-[var(--cx-input-bg)] border-[var(--cx-border)] text-[var(--cx-text-secondary)]'
                }`}
              >
                <div className="flex items-center gap-1.5 text-xs font-semibold">
                  <Globe className="w-3.5 h-3.5 text-[#22D3EE]" />
                  <span>Public</span>
                </div>
                <p className="text-[11px] opacity-80 mt-0.5">Anyone can see posts and join right away</p>
              </button>

              <button
                type="button"
                onClick={() => setPrivacy('private')}
                className={`p-3 rounded-xl border text-left transition-colors cursor-pointer ${
                  privacy === 'private'
                    ? 'bg-[#8B5CF6]/15 border-violet-400/50 text-[var(--cx-text)]'
                    : 'bg-[var(--cx-input-bg)] border-[var(--cx-border)] text-[var(--cx-text-secondary)]'
                }`}
              >
                <div className="flex items-center gap-1.5 text-xs font-semibold">
                  <Lock className="w-3.5 h-3.5 text-[#A78BFA]" />
                  <span>Private</span>
                </div>
                <p className="text-[11px] opacity-80 mt-0.5">Members must be approved to view content</p>
              </button>
            </div>
          </div>

          {/* Post Approval Toggle */}
          <label className="flex items-center justify-between gap-3 p-3 rounded-xl bg-[var(--cx-input-bg)] border border-[var(--cx-border)] cursor-pointer">
            <div>
              <div className="text-xs font-semibold text-[var(--cx-text)]">Require post approval</div>
              <div className="text-[11px] text-[var(--cx-text-secondary)]">
                New member posts wait in the moderation queue before publishing
              </div>
            </div>
            <input
              type="checkbox"
              checked={requirePostApproval}
              onChange={(e) => setRequirePostApproval(e.target.checked)}
              className="w-4 h-4 accent-[#06B6D4] cursor-pointer"
            />
          </label>

          {/* Cover Image */}
          <div className="space-y-2">
            <div className="flex items-center justify-between gap-2">
              <label className="text-xs font-medium text-[var(--cx-text-secondary)]">
                Cover Banner
              </label>
              <label className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#22D3EE] hover:underline cursor-pointer">
                <Upload className="w-3.5 h-3.5" />
                <span>Upload Cover</span>
                <input
                  type="file"
                  accept="image/*"
                  onChange={handleCoverUpload}
                  className="sr-only"
                />
              </label>
            </div>

            {coverUrl && (
              <div className="h-24 rounded-xl overflow-hidden border border-[var(--cx-border)] bg-[#090A0F] relative">
                <img
                  src={coverUrl}
                  alt="Cover preview"
                  referrerPolicy="no-referrer"
                  className="w-full h-full object-cover"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-black/50 via-transparent to-transparent" />
              </div>
            )}

            <div className="grid grid-cols-6 gap-1.5">
              {GALLERY_PRESETS.map((p) => (
                <button
                  key={p.url}
                  type="button"
                  onClick={() => setCoverUrl(p.url)}
                  className={`h-11 rounded-lg overflow-hidden border-2 cursor-pointer ${
                    coverUrl === p.url ? 'border-[#22D3EE]' : 'border-transparent opacity-80 hover:opacity-100'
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

            <input
              type="text"
              value={coverUrl.startsWith('data:') ? '' : coverUrl}
              onChange={(e) => setCoverUrl(e.target.value)}
              placeholder={
                coverUrl.startsWith('data:')
                  ? 'Uploaded local image selected (or paste an image URL)...'
                  : 'Or paste a cover image URL...'
              }
              className="w-full min-h-[38px] rounded-xl bg-[var(--cx-input-bg)] border border-[var(--cx-border)] focus:border-cyan-400/50 px-3 text-xs text-[var(--cx-text)] outline-none"
            />
          </div>

          {/* Community Rules */}
          <div className="space-y-2">
            <label className="block text-xs font-medium text-[var(--cx-text-secondary)]">
              Community Guidelines & Rules ({rules.length}/12)
            </label>
            {rules.length > 0 && (
              <div className="space-y-1.5 max-h-32 overflow-y-auto cx-scroll">
                {rules.map((rule, idx) => (
                  <div
                    key={`${idx}-${rule.slice(0, 10)}`}
                    className="flex items-center justify-between gap-2 px-3 py-2 rounded-xl bg-[var(--cx-input-bg)] border border-[var(--cx-border)] text-xs text-[var(--cx-text)]"
                  >
                    <span className="truncate">
                      <span className="text-[#22D3EE] font-semibold mr-1.5">{idx + 1}.</span>
                      {rule}
                    </span>
                    <button
                      type="button"
                      onClick={() => setRules((prev) => prev.filter((_, i) => i !== idx))}
                      aria-label="Remove rule"
                      className="text-[var(--cx-text-secondary)] hover:text-red-400 cursor-pointer shrink-0"
                    >
                      <X className="w-3.5 h-3.5" />
                    </button>
                  </div>
                ))}
              </div>
            )}
            <div className="flex items-center gap-2">
              <input
                type="text"
                maxLength={180}
                value={ruleDraft}
                onChange={(e) => setRuleDraft(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') {
                    e.preventDefault();
                    handleAddRule();
                  }
                }}
                placeholder="Add a community rule..."
                className="flex-1 min-h-[38px] rounded-xl bg-[var(--cx-input-bg)] border border-[var(--cx-border)] px-3 text-xs text-[var(--cx-text)] outline-none"
              />
              <button
                type="button"
                onClick={handleAddRule}
                disabled={!ruleDraft.trim() || rules.length >= 12}
                className="min-h-[38px] px-3 rounded-xl bg-[var(--cx-input-bg)] border border-[var(--cx-border)] hover:border-cyan-400/50 text-xs font-semibold text-[#22D3EE] disabled:opacity-40 cursor-pointer"
              >
                Add Rule
              </button>
            </div>
          </div>

          <button
            type="submit"
            className="w-full min-h-[44px] rounded-xl bg-gradient-to-r from-[#06B6D4] to-[#0891B2] hover:brightness-110 text-white text-sm font-semibold cursor-pointer"
          >
            {mode === 'edit' ? 'Save Community Changes' : 'Create Community'}
          </button>
        </form>
      </div>
    </div>
  );
}

interface CreateEventModalProps {
  open: boolean;
  defaultCoverUrl: string;
  onClose: () => void;
  onCreate: (payload: {
    title: string;
    description: string;
    dateTimeLabel: string;
    location: string;
    category: CorexGroupEvent['category'];
    coverUrl: string;
  }) => void;
}

export function CreateEventModal({
  open,
  defaultCoverUrl,
  onClose,
  onCreate,
}: CreateEventModalProps) {
  const [title, setTitle] = useState('');
  const [category, setCategory] = useState<CorexGroupEvent['category']>('Workshop');
  const [dateTimeLabel, setDateTimeLabel] = useState('Fri · 7:00 PM');
  const [location, setLocation] = useState('Corex Audio Stage');
  const [description, setDescription] = useState('');
  const [coverUrl, setCoverUrl] = useState(defaultCoverUrl || GALLERY_PRESETS[0].url);

  useEffect(() => {
    if (!open) return;
    setTitle('');
    setCategory('Workshop');
    setDateTimeLabel('Fri · 7:00 PM');
    setLocation('Corex Audio Stage');
    setDescription('');
    setCoverUrl(defaultCoverUrl || GALLERY_PRESETS[0].url);
  }, [open, defaultCoverUrl]);

  if (!open) return null;

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (title.trim().length < 2) return;
    onCreate({
      title: title.trim(),
      category,
      dateTimeLabel: dateTimeLabel.trim() || 'Upcoming',
      location: location.trim() || 'Corex Audio Stage',
      description: description.trim() || 'Join fellow community members for a live session.',
      coverUrl,
    });
    onClose();
  }

  return (
    <div
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
      className="fixed inset-0 z-50 bg-black/75 backdrop-blur-sm flex items-center justify-center p-4"
    >
      <div className="w-full max-w-md rounded-2xl bg-[var(--cx-surface)] border border-[var(--cx-border)] shadow-2xl overflow-hidden">
        <div className="flex items-center justify-between px-4 py-3.5 border-b border-[var(--cx-border)]">
          <div className="flex items-center gap-2 font-display font-bold text-base text-[var(--cx-text)]">
            <Calendar className="w-4 h-4 text-[#22D3EE]" />
            <span>Schedule Community Event</span>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="w-9 h-9 rounded-xl bg-[var(--cx-input-bg)] border border-[var(--cx-border)] flex items-center justify-center text-[var(--cx-text)] cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-4 space-y-3">
          <input
            type="text"
            required
            minLength={2}
            maxLength={100}
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="Event title (e.g. 60fps UI Critique)"
            className="w-full min-h-[42px] rounded-xl bg-[var(--cx-input-bg)] border border-[var(--cx-border)] px-3.5 text-sm text-[var(--cx-text)] outline-none"
          />

          <div className="grid grid-cols-2 gap-2.5">
            <select
              value={category}
              onChange={(e) => setCategory(e.target.value as CorexGroupEvent['category'])}
              className="min-h-[42px] rounded-xl bg-[var(--cx-input-bg)] border border-[var(--cx-border)] px-3 text-xs sm:text-sm text-[var(--cx-text)] outline-none cursor-pointer"
            >
              <option value="Workshop" className="bg-[#10121A] text-white">Workshop</option>
              <option value="Meetup" className="bg-[#10121A] text-white">Meetup</option>
              <option value="Livestream" className="bg-[#10121A] text-white">Livestream</option>
              <option value="AMA" className="bg-[#10121A] text-white">AMA / Q&A</option>
            </select>

            <input
              type="text"
              required
              maxLength={60}
              value={dateTimeLabel}
              onChange={(e) => setDateTimeLabel(e.target.value)}
              placeholder="e.g. Sat · 8:00 PM"
              className="min-h-[42px] rounded-xl bg-[var(--cx-input-bg)] border border-[var(--cx-border)] px-3 text-xs sm:text-sm text-[var(--cx-text)] outline-none"
            />
          </div>

          <input
            type="text"
            required
            maxLength={120}
            value={location}
            onChange={(e) => setLocation(e.target.value)}
            placeholder="Location or Live Room link..."
            className="w-full min-h-[42px] rounded-xl bg-[var(--cx-input-bg)] border border-[var(--cx-border)] px-3.5 text-sm text-[var(--cx-text)] outline-none"
          />

          <textarea
            rows={3}
            maxLength={500}
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            placeholder="Agenda, topics, or what members should prepare..."
            className="w-full rounded-xl bg-[var(--cx-input-bg)] border border-[var(--cx-border)] p-3 text-sm text-[var(--cx-text)] outline-none resize-none"
          />

          <div className="grid grid-cols-6 gap-1.5">
            {GALLERY_PRESETS.map((p) => (
              <button
                key={p.url}
                type="button"
                onClick={() => setCoverUrl(p.url)}
                className={`h-10 rounded-lg overflow-hidden border-2 cursor-pointer ${
                  coverUrl === p.url ? 'border-[#22D3EE]' : 'border-transparent opacity-80'
                }`}
              >
                <img src={p.url} alt={p.label} referrerPolicy="no-referrer" className="w-full h-full object-cover" />
              </button>
            ))}
          </div>

          <button
            type="submit"
            className="w-full min-h-[44px] rounded-xl bg-gradient-to-r from-[#06B6D4] to-[#0891B2] hover:brightness-110 text-white text-sm font-semibold cursor-pointer"
          >
            Publish Event
          </button>
        </form>
      </div>
    </div>
  );
}

interface AddResourceModalProps {
  open: boolean;
  onClose: () => void;
  onAdd: (payload: {
    title: string;
    kind: CorexGroupResource['kind'];
    url: string;
    fileSize?: string;
  }) => void;
}

export function AddResourceModal({ open, onClose, onAdd }: AddResourceModalProps) {
  const [title, setTitle] = useState('');
  const [kind, setKind] = useState<CorexGroupResource['kind']>('image');
  const [url, setUrl] = useState<string>(GALLERY_PRESETS[0].url);
  const [fileSize, setFileSize] = useState('');

  useEffect(() => {
    if (!open) return;
    setTitle('');
    setKind('image');
    setUrl(GALLERY_PRESETS[0].url);
    setFileSize('');
  }, [open]);

  if (!open) return null;

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!title.trim() || !url.trim()) return;
    onAdd({
      title: title.trim(),
      kind,
      url: url.trim(),
      fileSize: fileSize.trim() || undefined,
    });
    onClose();
  }

  return (
    <div
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
      className="fixed inset-0 z-50 bg-black/75 backdrop-blur-sm flex items-center justify-center p-4"
    >
      <div className="w-full max-w-md rounded-2xl bg-[var(--cx-surface)] border border-[var(--cx-border)] shadow-2xl overflow-hidden">
        <div className="flex items-center justify-between px-4 py-3.5 border-b border-[var(--cx-border)]">
          <div className="flex items-center gap-2 font-display font-bold text-base text-[var(--cx-text)]">
            <Plus className="w-4 h-4 text-[#22D3EE]" />
            <span>Share Media or Resource</span>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="w-9 h-9 rounded-xl bg-[var(--cx-input-bg)] border border-[var(--cx-border)] flex items-center justify-center text-[var(--cx-text)] cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-4 space-y-3">
          <div className="grid grid-cols-4 gap-1.5">
            {(
              [
                { id: 'image', label: 'Photo', icon: ImageIcon },
                { id: 'video', label: 'Video', icon: Video },
                { id: 'file', label: 'File', icon: FileText },
                { id: 'link', label: 'Link', icon: Link2 },
              ] as const
            ).map((opt) => {
              const Icon = opt.icon;
              return (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => {
                    setKind(opt.id);
                    if (opt.id === 'image') setUrl(GALLERY_PRESETS[0].url);
                    else if (url === GALLERY_PRESETS[0].url) setUrl('https://');
                  }}
                  className={`min-h-[38px] rounded-xl border text-xs font-semibold flex items-center justify-center gap-1.5 cursor-pointer ${
                    kind === opt.id
                      ? 'bg-[#06B6D4]/15 border-cyan-400/50 text-[#22D3EE]'
                      : 'bg-[var(--cx-input-bg)] border-[var(--cx-border)] text-[var(--cx-text-secondary)]'
                  }`}
                >
                  <Icon className="w-3.5 h-3.5" />
                  <span>{opt.label}</span>
                </button>
              );
            })}
          </div>

          <input
            type="text"
            required
            maxLength={100}
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder={
              kind === 'file'
                ? 'Title (e.g. Shader Presets Pack.zip)'
                : kind === 'link'
                ? 'Title (e.g. Figma System Tokens)'
                : 'Media title or caption...'
            }
            className="w-full min-h-[42px] rounded-xl bg-[var(--cx-input-bg)] border border-[var(--cx-border)] px-3.5 text-sm text-[var(--cx-text)] outline-none"
          />

          <input
            type="text"
            required
            maxLength={500}
            value={url}
            onChange={(e) => setUrl(e.target.value)}
            placeholder="Paste URL (or choose a studio preset below)..."
            className="w-full min-h-[42px] rounded-xl bg-[var(--cx-input-bg)] border border-[var(--cx-border)] px-3.5 text-sm text-[var(--cx-text)] outline-none"
          />

          {kind === 'image' && (
            <div className="grid grid-cols-6 gap-1.5">
              {GALLERY_PRESETS.map((p) => (
                <button
                  key={p.url}
                  type="button"
                  onClick={() => {
                    setUrl(p.url);
                    if (!title.trim()) setTitle(p.label);
                  }}
                  className={`h-10 rounded-lg overflow-hidden border-2 cursor-pointer ${
                    url === p.url ? 'border-[#22D3EE]' : 'border-transparent opacity-80'
                  }`}
                >
                  <img src={p.url} alt={p.label} referrerPolicy="no-referrer" className="w-full h-full object-cover" />
                </button>
              ))}
            </div>
          )}

          {kind === 'file' && (
            <input
              type="text"
              maxLength={32}
              value={fileSize}
              onChange={(e) => setFileSize(e.target.value)}
              placeholder="File size (optional, e.g. 2.4 MB)"
              className="w-full min-h-[40px] rounded-xl bg-[var(--cx-input-bg)] border border-[var(--cx-border)] px-3.5 text-xs text-[var(--cx-text)] outline-none"
            />
          )}

          <button
            type="submit"
            className="w-full min-h-[44px] rounded-xl bg-gradient-to-r from-[#06B6D4] to-[#0891B2] hover:brightness-110 text-white text-sm font-semibold cursor-pointer"
          >
            Add to Community
          </button>
        </form>
      </div>
    </div>
  );
}

interface InviteFriendsModalProps {
  open: boolean;
  group: CorexGroup;
  users: CorexUser[];
  currentUserId: string;
  onClose: () => void;
  onInvite: (userId: string) => void;
}

export function InviteFriendsModal({
  open,
  group,
  users,
  currentUserId,
  onClose,
  onInvite,
}: InviteFriendsModalProps) {
  const [query, setQuery] = useState('');
  const [invitedIds, setInvitedIds] = useState<Set<string>>(new Set());

  useEffect(() => {
    if (!open) return;
    setQuery('');
  }, [open]);

  if (!open) return null;

  const memberIds = new Set((group.members || []).map((m) => m.userId));
  const candidates = users.filter((u) => {
    if (u.id === currentUserId || memberIds.has(u.id)) return false;
    if (!query.trim()) return true;
    const q = query.toLowerCase();
    return u.name.toLowerCase().includes(q) || u.handle.toLowerCase().includes(q);
  });

  return (
    <div
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
      className="fixed inset-0 z-50 bg-black/75 backdrop-blur-sm flex items-center justify-center p-4"
    >
      <div className="w-full max-w-md rounded-2xl bg-[var(--cx-surface)] border border-[var(--cx-border)] shadow-2xl overflow-hidden max-h-[82vh] flex flex-col">
        <div className="flex items-center justify-between px-4 py-3.5 border-b border-[var(--cx-border)]">
          <div className="flex items-center gap-2 font-display font-bold text-base text-[var(--cx-text)]">
            <UserPlus className="w-4 h-4 text-[#22D3EE]" />
            <span>Invite to {group.name}</span>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="w-9 h-9 rounded-xl bg-[var(--cx-input-bg)] border border-[var(--cx-border)] flex items-center justify-center text-[var(--cx-text)] cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-3 border-b border-[var(--cx-border)]">
          <div className="flex items-center gap-2 rounded-xl bg-[var(--cx-input-bg)] border border-[var(--cx-border)] px-3 min-h-[40px]">
            <Search className="w-4 h-4 text-[var(--cx-text-secondary)]" />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search friends to invite..."
              className="w-full bg-transparent text-sm text-[var(--cx-text)] outline-none"
            />
          </div>
        </div>

        <div className="p-3 space-y-2 overflow-y-auto cx-scroll">
          {candidates.length === 0 ? (
            <div className="py-8 text-center text-xs text-[var(--cx-text-secondary)]">
              No matching friends outside this community.
            </div>
          ) : (
            candidates.map((u) => {
              const sent = invitedIds.has(u.id);
              return (
                <div
                  key={u.id}
                  className="flex items-center justify-between gap-3 p-2.5 rounded-xl bg-[var(--cx-input-bg)] border border-[var(--cx-border)]"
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
                      <div className="text-xs sm:text-sm font-semibold text-[var(--cx-text)] truncate">
                        {u.name}
                      </div>
                      <div className="text-[11px] text-[var(--cx-text-secondary)] truncate">
                        {u.handle}
                      </div>
                    </div>
                  </div>
                  <button
                    type="button"
                    disabled={sent}
                    onClick={() => {
                      setInvitedIds((prev) => new Set(prev).add(u.id));
                      onInvite(u.id);
                    }}
                    className={`min-h-[34px] px-3.5 rounded-lg text-xs font-semibold shrink-0 cursor-pointer ${
                      sent
                        ? 'bg-emerald-500/15 text-emerald-300 border border-emerald-400/30'
                        : 'bg-[#06B6D4] hover:bg-[#22D3EE] text-[#090A0F]'
                    }`}
                  >
                    {sent ? (
                      <span className="inline-flex items-center gap-1">
                        <Check className="w-3.5 h-3.5" /> Invited
                      </span>
                    ) : (
                      'Invite'
                    )}
                  </button>
                </div>
              );
            })
          )}
        </div>
      </div>
    </div>
  );
}

interface ModerationModalProps {
  open: boolean;
  group: CorexGroup;
  pendingMembers: CorexGroupMember[];
  pendingPosts: CorexPost[];
  onClose: () => void;
  onApproveMember: (userId: string) => void;
  onDeclineMember: (userId: string) => void;
  onApprovePost: (postId: string) => void;
  onDeclinePost: (postId: string) => void;
  onOpenSettings: () => void;
}

export function ModerationModal({
  open,
  group,
  pendingMembers,
  pendingPosts,
  onClose,
  onApproveMember,
  onDeclineMember,
  onApprovePost,
  onDeclinePost,
  onOpenSettings,
}: ModerationModalProps) {
  if (!open) return null;

  return (
    <div
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
      className="fixed inset-0 z-50 bg-black/75 backdrop-blur-sm flex items-center justify-center p-4"
    >
      <div className="w-full max-w-lg rounded-2xl bg-[var(--cx-surface)] border border-[var(--cx-border)] shadow-2xl overflow-hidden max-h-[85vh] flex flex-col">
        <div className="flex items-center justify-between px-4 py-3.5 border-b border-[var(--cx-border)]">
          <div className="flex items-center gap-2 font-display font-bold text-base text-[var(--cx-text)]">
            <ShieldCheck className="w-4 h-4 text-[#22D3EE]" />
            <span>Moderation Queue · {group.name}</span>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="w-9 h-9 rounded-xl bg-[var(--cx-input-bg)] border border-[var(--cx-border)] flex items-center justify-center text-[var(--cx-text)] cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-4 space-y-5 overflow-y-auto cx-scroll">
          {/* Pending Member Join Requests */}
          <div className="space-y-2.5">
            <div className="flex items-center justify-between">
              <h3 className="text-xs font-semibold uppercase tracking-wider text-[var(--cx-text-secondary)]">
                Join Requests ({pendingMembers.length})
              </h3>
            </div>
            {pendingMembers.length === 0 ? (
              <div className="rounded-xl bg-[var(--cx-input-bg)] border border-[var(--cx-border)] p-4 text-xs text-[var(--cx-text-secondary)]">
                No pending member requests.
              </div>
            ) : (
              pendingMembers.map((m) => (
                <div
                  key={m.userId}
                  className="flex items-center justify-between gap-3 p-3 rounded-xl bg-[var(--cx-input-bg)] border border-[var(--cx-border)]"
                >
                  <div className="flex items-center gap-2.5 min-w-0">
                    <CorexAvatar name={m.name} gradient={m.avatarGradient} src={m.avatarUrl} size="sm" />
                    <div className="min-w-0">
                      <div className="text-sm font-semibold text-[var(--cx-text)] truncate">{m.name}</div>
                      <div className="text-[11px] text-[var(--cx-text-secondary)] truncate">
                        {m.handle} · {m.joinedAtLabel}
                      </div>
                    </div>
                  </div>
                  <div className="flex items-center gap-1.5 shrink-0">
                    <button
                      type="button"
                      onClick={() => onDeclineMember(m.userId)}
                      className="min-h-[34px] px-3 rounded-lg bg-[var(--cx-surface)] border border-[var(--cx-border)] text-xs font-semibold text-red-400 hover:bg-red-500/10 cursor-pointer"
                    >
                      Decline
                    </button>
                    <button
                      type="button"
                      onClick={() => onApproveMember(m.userId)}
                      className="min-h-[34px] px-3 rounded-lg bg-[#06B6D4] hover:bg-[#22D3EE] text-[#090A0F] text-xs font-semibold cursor-pointer"
                    >
                      Approve
                    </button>
                  </div>
                </div>
              ))
            )}
          </div>

          {/* Pending Posts */}
          <div className="space-y-2.5">
            <h3 className="text-xs font-semibold uppercase tracking-wider text-[var(--cx-text-secondary)]">
              Pending Posts ({pendingPosts.length})
            </h3>
            {pendingPosts.length === 0 ? (
              <div className="rounded-xl bg-[var(--cx-input-bg)] border border-[var(--cx-border)] p-4 text-xs text-[var(--cx-text-secondary)]">
                All community posts are reviewed.
              </div>
            ) : (
              pendingPosts.map((p) => (
                <div
                  key={p.id}
                  className="p-3 rounded-xl bg-[var(--cx-input-bg)] border border-[var(--cx-border)] space-y-2.5"
                >
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2 min-w-0">
                      <CorexAvatar
                        name={p.authorName}
                        gradient={p.authorGradient}
                        src={p.authorAvatarUrl}
                        size="xs"
                      />
                      <span className="text-xs font-semibold text-[var(--cx-text)] truncate">
                        {p.authorName}
                      </span>
                      <span className="text-[11px] text-[var(--cx-text-secondary)]">
                        · {p.createdAtLabel}
                      </span>
                    </div>
                  </div>
                  <p className="text-xs sm:text-sm text-[var(--cx-text)] line-clamp-3">{p.content}</p>
                  <div className="flex items-center justify-end gap-2">
                    <button
                      type="button"
                      onClick={() => onDeclinePost(p.id)}
                      className="min-h-[34px] px-3 rounded-lg bg-[var(--cx-surface)] border border-[var(--cx-border)] text-xs font-semibold text-red-400 hover:bg-red-500/10 inline-flex items-center gap-1 cursor-pointer"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                      Decline
                    </button>
                    <button
                      type="button"
                      onClick={() => onApprovePost(p.id)}
                      className="min-h-[34px] px-3.5 rounded-lg bg-[#06B6D4] hover:bg-[#22D3EE] text-[#090A0F] text-xs font-semibold inline-flex items-center gap-1 cursor-pointer"
                    >
                      <Check className="w-3.5 h-3.5" />
                      Approve
                    </button>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>

        <div className="p-3 border-t border-[var(--cx-border)] flex justify-end">
          <button
            type="button"
            onClick={() => {
              onClose();
              onOpenSettings();
            }}
            className="min-h-[38px] px-4 rounded-xl bg-[var(--cx-input-bg)] border border-[var(--cx-border)] hover:border-cyan-400/50 text-xs font-semibold text-[#22D3EE] cursor-pointer"
          >
            Edit Info & Rules
          </button>
        </div>
      </div>
    </div>
  );
}
