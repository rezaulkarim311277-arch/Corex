import { useState } from 'react';
import { Check, Play, Plus, RotateCcw, Trash2 } from 'lucide-react';
import {
  COREX_ACCENTS,
  DEFAULT_COREX_BRAND,
  type CorexAccentKey,
  type CorexBrandSettings,
  type CorexModuleItem,
} from '../../config/corexConfig';

interface CorexWorkspaceProps {
  modules: CorexModuleItem[];
  onToggleModule: (id: string) => void;
  onAddModule: (name: string, description: string, domain: CorexModuleItem['domain']) => void;
  onRemoveModule: (id: string) => void;
  brand: CorexBrandSettings;
  onUpdateBrand: (next: CorexBrandSettings) => void;
  onReplaySplash: () => void;
  onReplayHeader: () => void;
  mode: 'workspace' | 'customize';
}

export function CorexWorkspace({
  modules,
  onToggleModule,
  onAddModule,
  onRemoveModule,
  brand,
  onUpdateBrand,
  onReplaySplash,
  onReplayHeader,
  mode,
}: CorexWorkspaceProps) {
  const palette = COREX_ACCENTS[brand.accent];
  const [domainFilter, setDomainFilter] = useState<'All' | CorexModuleItem['domain']>('All');
  const [newName, setNewName] = useState('');
  const [newDesc, setNewDesc] = useState('');
  const [newDomain, setNewDomain] = useState<CorexModuleItem['domain']>('Automation');

  const filteredModules =
    domainFilter === 'All' ? modules : modules.filter((m) => m.domain === domainFilter);

  function handleCreateModule(e: React.FormEvent) {
    e.preventDefault();
    if (!newName.trim()) return;
    onAddModule(
      newName.trim(),
      newDesc.trim() || 'Custom modular feature added to your Corex workspace.',
      newDomain
    );
    setNewName('');
    setNewDesc('');
  }

  return (
    <section className="max-w-[1280px] mx-auto px-4 sm:px-6 py-10 sm:py-14 border-t border-white/[0.06]">
      {mode === 'workspace' ? (
        <div className="space-y-6">
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
            <div>
              <div className="text-xs font-medium text-[#94A3B8]">Modular Workspace</div>
              <h2 className="font-display font-bold text-2xl sm:text-3xl tracking-tight text-white mt-1">
                Active Feature Modules
              </h2>
            </div>

            <div className="flex flex-wrap items-center gap-1 p-1 rounded-xl bg-[#10121A] border border-white/[0.08]">
              {(['All', 'Automation', 'Speed', 'Security'] as const).map((tab) => (
                <button
                  key={tab}
                  type="button"
                  onClick={() => setDomainFilter(tab)}
                  className={`min-h-[38px] px-3.5 py-1.5 rounded-lg text-xs font-medium transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                    domainFilter === tab
                      ? 'bg-[#171A26] text-white border border-white/[0.1]'
                      : 'text-[#94A3B8] hover:text-white'
                  }`}
                >
                  {tab}
                </button>
              ))}
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
            {/* Module List */}
            <div className="lg:col-span-7 space-y-3">
              {filteredModules.length === 0 ? (
                <div className="rounded-2xl bg-[#10121A] border border-white/[0.08] p-8 text-center text-sm text-[#94A3B8]">
                  No modules in this category yet.
                </div>
              ) : (
                filteredModules.map((mod) => (
                  <div
                    key={mod.id}
                    className="rounded-2xl bg-[#10121A] border border-white/[0.08] p-4 sm:p-5 flex items-center justify-between gap-4"
                  >
                    <div className="min-w-0 space-y-1">
                      <div className="flex items-center gap-2 text-xs text-[#94A3B8]">
                        <span>{mod.domain}</span>
                        <span aria-hidden="true">·</span>
                        <span className="font-mono-num">{mod.latencyLabel}</span>
                      </div>
                      <div className="font-display font-semibold text-base text-white truncate">
                        {mod.name}
                      </div>
                      <p className="text-sm text-[#94A3B8] leading-snug">{mod.description}</p>
                    </div>

                    <div className="flex items-center gap-2 shrink-0">
                      <button
                        type="button"
                        onClick={() => onToggleModule(mod.id)}
                        aria-pressed={mod.enabled}
                        className={`min-h-[40px] px-3.5 py-2 rounded-xl text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap shrink-0 border ${
                          mod.enabled
                            ? 'bg-white/[0.08] text-white border-white/[0.16]'
                            : 'bg-[#090A0F] text-[#94A3B8] border-white/[0.06] hover:text-white'
                        }`}
                      >
                        {mod.enabled ? 'Enabled' : 'Disabled'}
                      </button>
                      <button
                        type="button"
                        aria-label={`Remove ${mod.name}`}
                        onClick={() => onRemoveModule(mod.id)}
                        className="min-h-[40px] min-w-[40px] rounded-xl bg-[#090A0F] border border-white/[0.06] hover:border-red-400/40 text-[#94A3B8] hover:text-red-300 flex items-center justify-center transition-colors cursor-pointer shrink-0"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                ))
              )}
            </div>

            {/* Add Custom Module Card */}
            <form
              onSubmit={handleCreateModule}
              className="lg:col-span-5 rounded-2xl bg-[#10121A] border border-white/[0.08] p-5 sm:p-6 space-y-4"
            >
              <div>
                <h3 className="font-display font-semibold text-base text-white">
                  Add Custom Module
                </h3>
                <p className="text-xs text-[#94A3B8] mt-1">
                  Extend your workspace with new features stored cleanly in your browser.
                </p>
              </div>

              <div className="space-y-3">
                <div>
                  <label htmlFor="mod-name" className="block text-xs font-medium text-[#94A3B8] mb-1.5">
                    Module Name
                  </label>
                  <input
                    id="mod-name"
                    type="text"
                    value={newName}
                    onChange={(e) => setNewName(e.target.value)}
                    placeholder="e.g. Webhook Dispatcher"
                    maxLength={48}
                    className="w-full min-h-[44px] rounded-xl bg-[#090A0F] border border-white/[0.1] px-3.5 text-sm text-white placeholder-[#64748B] outline-none focus:border-cyan-400/70"
                  />
                </div>

                <div>
                  <label htmlFor="mod-domain" className="block text-xs font-medium text-[#94A3B8] mb-1.5">
                    Category
                  </label>
                  <select
                    id="mod-domain"
                    value={newDomain}
                    onChange={(e) => setNewDomain(e.target.value as CorexModuleItem['domain'])}
                    className="w-full min-h-[44px] rounded-xl bg-[#090A0F] border border-white/[0.1] px-3.5 text-sm text-white outline-none focus:border-cyan-400/70 cursor-pointer"
                  >
                    <option value="Automation">Automation</option>
                    <option value="Speed">Speed</option>
                    <option value="Security">Security</option>
                  </select>
                </div>

                <div>
                  <label htmlFor="mod-desc" className="block text-xs font-medium text-[#94A3B8] mb-1.5">
                    Description
                  </label>
                  <textarea
                    id="mod-desc"
                    rows={2}
                    value={newDesc}
                    onChange={(e) => setNewDesc(e.target.value)}
                    placeholder="Describe what this module handles..."
                    maxLength={140}
                    className="w-full rounded-xl bg-[#090A0F] border border-white/[0.1] p-3 text-sm text-white placeholder-[#64748B] outline-none resize-none focus:border-cyan-400/70"
                  />
                </div>
              </div>

              <button
                type="submit"
                disabled={!newName.trim()}
                className={`w-full min-h-[44px] rounded-xl text-sm font-semibold text-white inline-flex items-center justify-center gap-2 transition-all cursor-pointer disabled:opacity-45 ${palette.buttonBg}`}
              >
                <Plus className="w-4 h-4" />
                <span>Add Module</span>
              </button>
            </form>
          </div>
        </div>
      ) : (
        /* Live Brand & Motion Customizer Section */
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          <div className="lg:col-span-5 space-y-3">
            <div className="text-xs font-medium text-[#94A3B8]">Brand & Motion Customizer</div>
            <h2 className="font-display font-bold text-2xl sm:text-3xl tracking-tight text-white text-balance">
              Tailor wordmark, tagline, and accent palette live.
            </h2>
            <p className="text-sm text-[#94A3B8] leading-relaxed">
              Adjust your app identity below and replay either the 2.8-second volumetric smoke entry or the 0.68-second top header slide reveal.
            </p>

            <div className="pt-2 flex flex-wrap gap-3">
              <button
                type="button"
                onClick={onReplaySplash}
                className={`min-h-[44px] px-4 py-2 rounded-xl text-sm font-semibold text-white inline-flex items-center gap-2 cursor-pointer whitespace-nowrap shrink-0 ${palette.buttonBg}`}
              >
                <Play className="w-4 h-4" />
                <span>Replay Splash</span>
              </button>
              <button
                type="button"
                onClick={onReplayHeader}
                className="min-h-[44px] px-4 py-2 rounded-xl border border-white/[0.12] bg-[#10121A] hover:bg-[#171A26] text-sm font-medium text-white inline-flex items-center gap-2 cursor-pointer whitespace-nowrap shrink-0"
              >
                <span>Replay Header</span>
              </button>
              <button
                type="button"
                onClick={() => onUpdateBrand(DEFAULT_COREX_BRAND)}
                className="min-h-[44px] px-3.5 py-2 rounded-xl text-xs font-medium text-[#94A3B8] hover:text-white inline-flex items-center gap-1.5 cursor-pointer whitespace-nowrap shrink-0"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                <span>Reset</span>
              </button>
            </div>
          </div>

          <div className="lg:col-span-7 rounded-2xl bg-[#10121A] border border-white/[0.08] p-5 sm:p-6 space-y-5">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label htmlFor="cx-appname" className="block text-xs font-medium text-[#94A3B8] mb-1.5">
                  App Name
                </label>
                <input
                  id="cx-appname"
                  type="text"
                  value={brand.appName}
                  maxLength={24}
                  onChange={(e) =>
                    onUpdateBrand({ ...brand, appName: e.target.value || DEFAULT_COREX_BRAND.appName })
                  }
                  className="w-full min-h-[44px] rounded-xl bg-[#090A0F] border border-white/[0.1] px-3.5 text-sm text-white outline-none focus:border-cyan-400/70"
                />
              </div>

              <div>
                <label htmlFor="cx-tagline" className="block text-xs font-medium text-[#94A3B8] mb-1.5">
                  Splash Tagline
                </label>
                <input
                  id="cx-tagline"
                  type="text"
                  value={brand.tagline}
                  maxLength={64}
                  onChange={(e) =>
                    onUpdateBrand({ ...brand, tagline: e.target.value || DEFAULT_COREX_BRAND.tagline })
                  }
                  className="w-full min-h-[44px] rounded-xl bg-[#090A0F] border border-white/[0.1] px-3.5 text-sm text-white outline-none focus:border-cyan-400/70"
                />
              </div>
            </div>

            <div>
              <div className="text-xs font-medium text-[#94A3B8] mb-2">Accent Theme</div>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                {(Object.keys(COREX_ACCENTS) as CorexAccentKey[]).map((key) => {
                  const opt = COREX_ACCENTS[key];
                  const selected = brand.accent === key;
                  return (
                    <button
                      key={key}
                      type="button"
                      onClick={() => onUpdateBrand({ ...brand, accent: key })}
                      className={`min-h-[44px] px-3.5 py-2.5 rounded-xl border text-left flex items-center justify-between gap-2 transition-colors cursor-pointer ${
                        selected
                          ? 'bg-[#171A26] border-white/25 text-white'
                          : 'bg-[#090A0F] border-white/[0.08] text-[#94A3B8] hover:text-white'
                      }`}
                    >
                      <span className="flex items-center gap-2 text-xs font-medium whitespace-nowrap">
                        <span
                          className="w-3 h-3 rounded-full shrink-0"
                          style={{
                            background: `linear-gradient(135deg, ${opt.primaryHex}, ${opt.secondaryHex})`,
                          }}
                        />
                        {opt.label}
                      </span>
                      {selected && <Check className="w-3.5 h-3.5 text-white shrink-0" />}
                    </button>
                  );
                })}
              </div>
            </div>
          </div>
        </div>
      )}
    </section>
  );
}
