import { CheckCircle2, Cloud, Loader2, ShieldCheck, Users, X } from 'lucide-react';

interface CorexAuthModalProps {
  open: boolean;
  loading: boolean;
  error: string | null;
  onGoogleSignIn: () => void;
  onContinueLocal: () => void;
}

export function CorexAuthModal({
  open,
  loading,
  error,
  onGoogleSignIn,
  onContinueLocal,
}: CorexAuthModalProps) {
  if (!open) return null;

  return (
    <div
      onClick={(e) => {
        if (e.target === e.currentTarget && !loading) onContinueLocal();
      }}
      className="fixed inset-0 z-[70] bg-black/80 backdrop-blur-md flex items-center justify-center p-4"
    >
      <div className="relative w-full max-w-md rounded-3xl bg-[#10121A] border border-white/[0.1] shadow-2xl overflow-hidden">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-0 top-0 h-44 bg-[radial-gradient(ellipse_at_top,rgba(34,211,238,0.18)_0%,rgba(139,92,246,0.1)_45%,transparent_75%)]"
        />

        <button
          type="button"
          aria-label="Continue in Local Preview"
          disabled={loading}
          onClick={onContinueLocal}
          className="absolute top-4 right-4 z-10 min-h-[36px] min-w-[36px] rounded-xl bg-[#090A0F]/70 border border-white/10 hover:border-cyan-400/50 text-slate-300 hover:text-white flex items-center justify-center cursor-pointer disabled:opacity-40"
        >
          <X className="w-4 h-4" />
        </button>

        <div className="relative z-10 p-6 sm:p-7 space-y-5">
          {/* Corex Brand Header */}
          <div className="flex items-center gap-3">
            <svg width="36" height="36" viewBox="0 0 28 28" fill="none" aria-hidden="true">
              <rect
                x="1.5"
                y="1.5"
                width="25"
                height="25"
                rx="7"
                fill="#090A0F"
                stroke="rgba(34,211,238,0.45)"
              />
              <path
                d="M9.5 9.5L14 14L9.5 18.5M14.5 9.5L19 14L14.5 18.5"
                stroke="#22D3EE"
                strokeWidth="2.1"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            </svg>
            <div>
              <h2 className="font-display font-bold text-xl text-white tracking-tight">
                Sign in to Corex
              </h2>
              <p className="text-xs text-[#94A3B8]">
                Enable real-time multi-user sync across tabs & devices
              </p>
            </div>
          </div>

          {/* Real-time feature highlights */}
          <div className="rounded-2xl bg-[#090A0F]/85 border border-white/[0.08] p-4 space-y-2.5 text-xs text-slate-300">
            <div className="flex items-center gap-2.5">
              <Cloud className="w-4 h-4 text-[#22D3EE] shrink-0" />
              <span>Live Cloud Firestore Messenger, Notes, Typing & Read Receipts</span>
            </div>
            <div className="flex items-center gap-2.5">
              <Users className="w-4 h-4 text-[#8B5CF6] shrink-0" />
              <span>Real-time profile, online presence & friend connections</span>
            </div>
            <div className="flex items-center gap-2.5">
              <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
              <span>Instant feed posts, reactions, comments & notifications</span>
            </div>
          </div>

          {error && (
            <div className="rounded-xl bg-red-500/10 border border-red-400/35 px-3.5 py-2.5 text-xs text-red-300 leading-relaxed">
              {error}
            </div>
          )}

          <div className="space-y-2.5">
            <button
              type="button"
              disabled={loading}
              onClick={onGoogleSignIn}
              className="w-full min-h-[46px] px-4 rounded-xl bg-gradient-to-r from-[#06B6D4] to-[#0891B2] hover:brightness-110 text-white font-semibold text-sm flex items-center justify-center gap-2.5 shadow-lg shadow-cyan-500/20 transition-all cursor-pointer disabled:opacity-60"
            >
              {loading ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  <span>Connecting to Google...</span>
                </>
              ) : (
                <>
                  <svg width="18" height="18" viewBox="0 0 24 24" aria-hidden="true">
                    <path
                      fill="#FFFFFF"
                      d="M21.35 11.1h-9.17v2.73h6.51c-.33 3.81-3.5 5.44-6.5 5.44C8.36 19.27 5 16.25 5 12c0-4.1 3.2-7.27 7.2-7.27 3.09 0 4.9 1.97 4.9 1.97L19 4.72S16.56 2 12.1 2C6.42 2 2.03 6.8 2.03 12c0 5.05 4.13 10 10.22 10 5.35 0 9.25-3.67 9.25-9.09 0-1.15-.15-1.81-.15-1.81Z"
                    />
                  </svg>
                  <span>Continue with Google</span>
                </>
              )}
            </button>

            <button
              type="button"
              disabled={loading}
              onClick={onContinueLocal}
              className="w-full min-h-[42px] px-4 rounded-xl bg-[#090A0F] border border-white/[0.1] hover:border-cyan-400/40 text-xs font-semibold text-[#94A3B8] hover:text-white transition-colors cursor-pointer disabled:opacity-50"
            >
              Continue in Local Preview (Offline Demo)
            </button>
          </div>

          <div className="flex items-center justify-center gap-1.5 text-[11px] text-[#64748B]">
            <ShieldCheck className="w-3.5 h-3.5 text-[#22D3EE]" />
            <span>You can switch between Local Preview and Cloud Sync anytime</span>
          </div>
        </div>
      </div>
    </div>
  );
}
