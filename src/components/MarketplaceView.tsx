import { useState } from 'react';
import { CheckCircle2, MapPin, MessageCircle, Plus, Search, Store, Trash2, X } from 'lucide-react';
import { GALLERY_PRESETS } from '../constants/assets';
import { createMarketplaceListing, deleteListing, markListingSold } from '../services/fbService';
import { MAX_LENGTHS, type MarketplaceListing, type UserProfile } from '../types';
import { Avatar } from './Avatar';

interface MarketplaceViewProps {
  currentUser: UserProfile;
  listings: MarketplaceListing[];
  usersMap: Record<string, UserProfile>;
  onOpenChat: (user: UserProfile) => void;
  onViewProfile: (uid: string) => void;
}

const CATEGORIES = ['All', 'Electronics', 'Vehicles', 'Home & Garden', 'Apparel', 'Hobbies'] as const;

export function MarketplaceView({
  currentUser,
  listings,
  usersMap,
  onOpenChat,
  onViewProfile,
}: MarketplaceViewProps) {
  const [category, setCategory] = useState<string>('All');
  const [search, setSearch] = useState('');
  const [selected, setSelected] = useState<MarketplaceListing | null>(null);
  const [showCreate, setShowCreate] = useState(false);

  // Create form
  const [title, setTitle] = useState('');
  const [price, setPrice] = useState('150');
  const [itemCategory, setItemCategory] = useState('Electronics');
  const [condition, setCondition] = useState<'New' | 'Used - Like New' | 'Used - Good' | 'Used - Fair'>('Used - Like New');
  const [location, setLocation] = useState(currentUser.location || 'Dhaka');
  const [description, setDescription] = useState('');
  const [imageUrl, setImageUrl] = useState<string>(GALLERY_PRESETS[4].url);
  const [submitting, setSubmitting] = useState(false);

  const q = search.trim().toLowerCase();
  const filtered = listings.filter((item) => {
    if (category !== 'All' && item.category !== category) return false;
    if (q && !item.title.toLowerCase().includes(q) && !item.location.toLowerCase().includes(q)) {
      return false;
    }
    return true;
  });

  async function handleCreate(e: React.FormEvent) {
    e.preventDefault();
    if (!title.trim()) return;
    setSubmitting(true);
    try {
      await createMarketplaceListing(currentUser, {
        title,
        price: Number(price) || 0,
        category: itemCategory,
        condition,
        location,
        description,
        imageUrl,
      });
      setTitle('');
      setDescription('');
      setShowCreate(false);
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="max-w-7xl mx-auto grid grid-cols-1 md:grid-cols-12 gap-5 px-3 sm:px-4 py-5">
      {/* Left Sidebar */}
      <aside className="md:col-span-4 lg:col-span-3 bg-white dark:bg-[#242526] rounded-xl border border-[#E4E6EB] dark:border-[#3E4042] p-4 h-fit space-y-4">
        <div className="flex items-center justify-between">
          <h2 className="font-display font-bold text-2xl text-[#050505] dark:text-[#E4E6EB]">
            Marketplace
          </h2>
          <Store className="w-6 h-6 text-[#1877F2]" />
        </div>

        <div className="flex items-center bg-[#F0F2F5] dark:bg-[#3A3B3C] rounded-full px-3 py-2">
          <Search className="w-4 h-4 text-[#65676B]" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search Marketplace"
            className="bg-transparent text-sm outline-none ml-2 w-full"
          />
        </div>

        <button
          type="button"
          onClick={() => setShowCreate(true)}
          className="w-full py-2.5 rounded-lg bg-[#E7F3FF] dark:bg-[#263951] text-[#1877F2] font-semibold text-sm flex items-center justify-center gap-2 hover:brightness-95 cursor-pointer"
        >
          <Plus className="w-4 h-4" /> Create new listing
        </button>

        <div className="border-t border-[#E4E6EB] dark:border-[#3E4042] pt-3 space-y-1">
          <div className="text-xs font-semibold text-[#65676B] dark:text-[#B0B3B8] px-2 mb-1">
            Categories
          </div>
          {CATEGORIES.map((cat) => (
            <button
              key={cat}
              type="button"
              onClick={() => setCategory(cat)}
              className={`w-full text-left px-3 py-2 rounded-lg text-sm font-medium cursor-pointer ${
                category === cat
                  ? 'bg-[#E7F3FF] dark:bg-[#263951] text-[#1877F2] font-semibold'
                  : 'hover:bg-[#F2F3F5] dark:hover:bg-[#3A3B3C]'
              }`}
            >
              {cat}
            </button>
          ))}
        </div>
      </aside>

      {/* Listings Grid */}
      <div className="md:col-span-8 lg:col-span-9 space-y-4">
        <div className="flex items-center justify-between">
          <h3 className="font-display font-bold text-lg text-[#050505] dark:text-[#E4E6EB]">
            Today's Picks
          </h3>
          <span className="text-xs text-[#65676B] dark:text-[#B0B3B8] tabular-nums">
            {filtered.length} {filtered.length === 1 ? 'listing' : 'listings'}
          </span>
        </div>

        {filtered.length === 0 ? (
          <div className="bg-white dark:bg-[#242526] rounded-xl border border-[#E4E6EB] dark:border-[#3E4042] p-10 text-center space-y-3">
            <Store className="w-10 h-10 text-[#1877F2] mx-auto" />
            <div className="font-semibold text-base">No listings found</div>
            <p className="text-sm text-[#65676B] dark:text-[#B0B3B8]">
              Be the first to sell something in this category.
            </p>
            <button
              type="button"
              onClick={() => setShowCreate(true)}
              className="px-5 py-2 rounded-lg bg-[#1877F2] text-white text-sm font-semibold cursor-pointer"
            >
              Create listing
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {filtered.map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => setSelected(item)}
                className="bg-white dark:bg-[#242526] rounded-xl border border-[#E4E6EB] dark:border-[#3E4042] overflow-hidden shadow-sm hover:shadow-md transition-shadow text-left flex flex-col cursor-pointer"
              >
                <div className="aspect-square w-full bg-[#E4E6EB] dark:bg-[#3A3B3C] relative overflow-hidden">
                  <img
                    src={item.imageUrl}
                    alt={item.title}
                    referrerPolicy="no-referrer"
                    className="w-full h-full object-cover"
                  />
                  {item.status === 'sold' && (
                    <div className="absolute inset-0 bg-black/55 flex items-center justify-center">
                      <span className="px-3 py-1 rounded-md bg-white text-[#050505] font-display font-bold text-sm">
                        SOLD
                      </span>
                    </div>
                  )}
                </div>
                <div className="p-3 space-y-1">
                  <div className="font-display font-bold text-lg text-[#050505] dark:text-[#E4E6EB] tabular-nums">
                    {item.currency}
                    {item.price.toLocaleString()}
                  </div>
                  <div className="text-sm font-medium text-[#050505] dark:text-[#E4E6EB] line-clamp-1">
                    {item.title}
                  </div>
                  <div className="text-xs text-[#65676B] dark:text-[#B0B3B8] flex items-center gap-1 truncate">
                    <MapPin className="w-3 h-3 shrink-0" />
                    <span>{item.location}</span>
                    <span>·</span>
                    <span>{item.condition}</span>
                  </div>
                </div>
              </button>
            ))}
          </div>
        )}
      </div>

      {/* Listing Detail Modal */}
      {selected && (
        <div className="fixed inset-0 z-50 bg-black/60 flex items-center justify-center p-4">
          <div className="bg-white dark:bg-[#242526] rounded-xl max-w-2xl w-full border border-[#E4E6EB] dark:border-[#3E4042] shadow-2xl overflow-hidden grid grid-cols-1 md:grid-cols-2">
            <div className="bg-black flex items-center justify-center min-h-[260px]">
              <img
                src={selected.imageUrl}
                alt={selected.title}
                referrerPolicy="no-referrer"
                className="w-full h-full max-h-[420px] object-cover"
              />
            </div>
            <div className="p-5 flex flex-col justify-between space-y-4">
              <div className="space-y-3">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <h3 className="font-display font-bold text-xl text-[#050505] dark:text-[#E4E6EB]">
                      {selected.title}
                    </h3>
                    <div className="font-display font-bold text-lg text-[#1877F2] tabular-nums mt-0.5">
                      {selected.currency}
                      {selected.price.toLocaleString()}
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => setSelected(null)}
                    className="w-8 h-8 rounded-full bg-[#E4E6EB] dark:bg-[#3A3B3C] flex items-center justify-center cursor-pointer shrink-0"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>

                <div className="text-xs text-[#65676B] dark:text-[#B0B3B8] flex flex-wrap gap-2">
                  <span>{selected.category}</span>
                  <span>·</span>
                  <span>{selected.condition}</span>
                  <span>·</span>
                  <span>{selected.location}</span>
                </div>

                <p className="text-sm text-[#050505] dark:text-[#E4E6EB] leading-relaxed">
                  {selected.description || 'No additional description provided.'}
                </p>

                <button
                  type="button"
                  onClick={() => {
                    onViewProfile(selected.sellerId);
                    setSelected(null);
                  }}
                  className="flex items-center gap-2.5 pt-2 border-t border-[#E4E6EB] dark:border-[#3E4042] w-full text-left cursor-pointer"
                >
                  <Avatar src={selected.sellerPhoto} name={selected.sellerName} size="sm" />
                  <div>
                    <div className="text-xs text-[#65676B]">Seller</div>
                    <div className="text-sm font-semibold hover:underline">{selected.sellerName}</div>
                  </div>
                </button>
              </div>

              <div className="space-y-2 pt-2">
                {selected.sellerId !== currentUser.uid ? (
                  <button
                    type="button"
                    onClick={() => {
                      const seller = usersMap[selected.sellerId] || {
                        uid: selected.sellerId,
                        displayName: selected.sellerName,
                        photoURL: selected.sellerPhoto,
                        coverURL: '',
                        bio: '',
                        isOnline: false,
                        isPublicProfile: true,
                        friendsCount: 0,
                      };
                      onOpenChat(seller);
                      setSelected(null);
                    }}
                    className="w-full py-2.5 rounded-lg bg-[#1877F2] hover:bg-[#166FE5] text-white font-semibold text-sm flex items-center justify-center gap-2 cursor-pointer"
                  >
                    <MessageCircle className="w-4 h-4" /> Message Seller
                  </button>
                ) : (
                  <div className="flex gap-2">
                    {selected.status === 'available' && (
                      <button
                        type="button"
                        onClick={async () => {
                          await markListingSold(selected.id);
                          setSelected(null);
                        }}
                        className="flex-1 py-2 rounded-lg bg-[#42B72A] text-white font-semibold text-sm flex items-center justify-center gap-1.5 cursor-pointer"
                      >
                        <CheckCircle2 className="w-4 h-4" /> Mark as Sold
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={async () => {
                        await deleteListing(selected.id);
                        setSelected(null);
                      }}
                      className="px-4 py-2 rounded-lg bg-red-50 dark:bg-red-950/40 text-red-600 font-semibold text-sm flex items-center justify-center gap-1.5 cursor-pointer"
                    >
                      <Trash2 className="w-4 h-4" /> Delete
                    </button>
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Create Listing Modal */}
      {showCreate && (
        <div className="fixed inset-0 z-50 bg-black/60 flex items-center justify-center p-4">
          <div className="bg-white dark:bg-[#242526] rounded-xl max-w-md w-full border border-[#E4E6EB] dark:border-[#3E4042] shadow-2xl overflow-hidden">
            <div className="flex items-center justify-between px-4 py-3 border-b border-[#E4E6EB] dark:border-[#3E4042]">
              <h3 className="font-display font-bold text-lg">Item for Sale</h3>
              <button
                type="button"
                onClick={() => setShowCreate(false)}
                className="w-8 h-8 rounded-full bg-[#E4E6EB] dark:bg-[#3A3B3C] flex items-center justify-center cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <form onSubmit={handleCreate} className="p-4 space-y-3 max-h-[82vh] overflow-y-auto fb-scroll">
              <div className="grid grid-cols-6 gap-1.5">
                {GALLERY_PRESETS.map((p) => (
                  <button
                    key={p.url}
                    type="button"
                    onClick={() => setImageUrl(p.url)}
                    className={`h-12 rounded-lg overflow-hidden border-2 cursor-pointer ${
                      imageUrl === p.url ? 'border-[#1877F2]' : 'border-transparent'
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
                required
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                maxLength={MAX_LENGTHS.LISTING_TITLE}
                placeholder="Title"
                className="w-full rounded-lg border border-[#CED0D4] dark:border-[#3E4042] px-3 py-2 text-sm bg-transparent outline-none"
              />
              <div className="grid grid-cols-2 gap-2">
                <input
                  type="number"
                  required
                  min={0}
                  value={price}
                  onChange={(e) => setPrice(e.target.value)}
                  placeholder="Price ($)"
                  className="rounded-lg border border-[#CED0D4] dark:border-[#3E4042] px-3 py-2 text-sm bg-transparent outline-none"
                />
                <select
                  value={itemCategory}
                  onChange={(e) => setItemCategory(e.target.value)}
                  className="rounded-lg border border-[#CED0D4] dark:border-[#3E4042] px-3 py-2 text-sm bg-white dark:bg-[#242526] outline-none"
                >
                  {CATEGORIES.filter((c) => c !== 'All').map((c) => (
                    <option key={c} value={c}>
                      {c}
                    </option>
                  ))}
                </select>
              </div>
              <div className="grid grid-cols-2 gap-2">
                <select
                  value={condition}
                  onChange={(e) => setCondition(e.target.value as typeof condition)}
                  className="rounded-lg border border-[#CED0D4] dark:border-[#3E4042] px-3 py-2 text-sm bg-white dark:bg-[#242526] outline-none"
                >
                  <option value="New">New</option>
                  <option value="Used - Like New">Used - Like New</option>
                  <option value="Used - Good">Used - Good</option>
                  <option value="Used - Fair">Used - Fair</option>
                </select>
                <input
                  type="text"
                  required
                  value={location}
                  onChange={(e) => setLocation(e.target.value)}
                  maxLength={80}
                  placeholder="Location"
                  className="rounded-lg border border-[#CED0D4] dark:border-[#3E4042] px-3 py-2 text-sm bg-transparent outline-none"
                />
              </div>
              <textarea
                rows={3}
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                maxLength={MAX_LENGTHS.LISTING_DESC}
                placeholder="Description"
                className="w-full rounded-lg border border-[#CED0D4] dark:border-[#3E4042] px-3 py-2 text-sm bg-transparent outline-none"
              />
              <button
                type="submit"
                disabled={submitting}
                className="w-full py-2.5 rounded-lg bg-[#1877F2] hover:bg-[#166FE5] text-white font-semibold text-sm cursor-pointer disabled:opacity-50"
              >
                {submitting ? 'Publishing...' : 'Publish Listing'}
              </button>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
