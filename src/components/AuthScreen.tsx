import { useEffect, useRef, useState } from 'react';
import {
  auth,
  RecaptchaVerifier,
  signInWithGoogle,
  signInWithPhoneNumber,
  type ConfirmationResult,
} from '../firebase';
import { ASSETS } from '../constants/assets';
import { CheckCircle2, Film, KeyRound, MessageCircle, Phone, Play, ShieldCheck, Users } from 'lucide-react';
import { AnimatedAppTitle } from './AnimatedAppTitle';

interface AuthScreenProps {
  onReplaySplash?: () => void;
  titleActive?: boolean;
  titleRevealKey?: number;
}

export function AuthScreen({
  onReplaySplash,
  titleActive = true,
  titleRevealKey = 0,
}: AuthScreenProps) {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  // Phone OTP Auth state
  const [phoneNumber, setPhoneNumber] = useState('+880');
  const [otpCode, setOtpCode] = useState('');
  const [confirmationResult, setConfirmationResult] = useState<ConfirmationResult | null>(null);
  const recaptchaRef = useRef<RecaptchaVerifier | null>(null);

  useEffect(() => {
    return () => {
      recaptchaRef.current?.clear();
      recaptchaRef.current = null;
    };
  }, []);

  async function handleGoogleLogin() {
    setLoading(true);
    setError('');
    try {
      await signInWithGoogle();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to sign in. Please try again.');
    } finally {
      setLoading(false);
    }
  }

  async function handleSendOtp(e: React.FormEvent) {
    e.preventDefault();
    const cleaned = phoneNumber.trim();
    if (!cleaned.startsWith('+') || cleaned.length < 8) {
      setError('Please enter a valid phone number with country code (e.g. +8801712345678).');
      return;
    }

    setLoading(true);
    setError('');
    try {
      if (recaptchaRef.current) {
        recaptchaRef.current.clear();
        recaptchaRef.current = null;
      }
      const verifier = new RecaptchaVerifier(auth, 'recaptcha-container', {
        size: 'invisible',
      });
      recaptchaRef.current = verifier;
      const result = await signInWithPhoneNumber(auth, cleaned, verifier);
      setConfirmationResult(result);
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Failed to send verification code.';
      if (msg.includes('operation-not-allowed')) {
        setError('Phone sign-in is not enabled yet in Firebase Console > Authentication > Sign-in method.');
      } else {
        setError(msg);
      }
      recaptchaRef.current?.clear();
      recaptchaRef.current = null;
    } finally {
      setLoading(false);
    }
  }

  async function handleVerifyOtp(e: React.FormEvent) {
    e.preventDefault();
    if (!confirmationResult || !otpCode.trim()) return;
    setLoading(true);
    setError('');
    try {
      await confirmationResult.confirm(otpCode.trim());
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Invalid verification code.';
      if (msg.includes('invalid-verification-code')) {
        setError('The verification code entered was invalid. Please try again.');
      } else {
        setError(msg);
      }
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="min-h-screen bg-[#F0F2F5] dark:bg-[#18191A] flex flex-col justify-between">
      <main className="flex-1 flex items-center justify-center px-4 py-10">
        <div className="max-w-5xl w-full grid grid-cols-1 lg:grid-cols-12 gap-10 items-center">
          {/* Left brand story */}
          <div className="lg:col-span-7 text-center lg:text-left">
            <h1 className="mb-4">
              <AnimatedAppTitle
                text="Facebook"
                active={titleActive}
                revealKey={titleRevealKey}
                size="hero"
              />
            </h1>
            <p className="text-xl sm:text-2xl text-[#050505] dark:text-[#E4E6EB] font-normal leading-snug max-w-lg mx-auto lg:mx-0">
              Connect with friends and the world around you on Facebook.
            </p>

            <div className="mt-8 grid grid-cols-2 sm:grid-cols-4 gap-3 max-w-lg mx-auto lg:mx-0">
              <div className="bg-white dark:bg-[#242526] rounded-xl p-3 border border-[#E4E6EB] dark:border-[#3E4042] text-left hover:-translate-y-0.5 hover:shadow-md transition-all duration-200">
                <Users className="w-5 h-5 text-[#1877F2] mb-1.5" />
                <div className="text-xs font-semibold text-[#050505] dark:text-[#E4E6EB]">News Feed</div>
                <div className="text-[11px] text-[#65676B] dark:text-[#B0B3B8]">Stories & Reactions</div>
              </div>
              <div className="bg-white dark:bg-[#242526] rounded-xl p-3 border border-[#E4E6EB] dark:border-[#3E4042] text-left hover:-translate-y-0.5 hover:shadow-md transition-all duration-200">
                <MessageCircle className="w-5 h-5 text-[#0084FF] mb-1.5" />
                <div className="text-xs font-semibold text-[#050505] dark:text-[#E4E6EB]">Messenger</div>
                <div className="text-[11px] text-[#65676B] dark:text-[#B0B3B8]">Chat & Notes</div>
              </div>
              <div className="bg-white dark:bg-[#242526] rounded-xl p-3 border border-[#E4E6EB] dark:border-[#3E4042] text-left hover:-translate-y-0.5 hover:shadow-md transition-all duration-200">
                <Film className="w-5 h-5 text-[#FF4D6D] mb-1.5" />
                <div className="text-xs font-semibold text-[#050505] dark:text-[#E4E6EB]">Reels</div>
                <div className="text-[11px] text-[#65676B] dark:text-[#B0B3B8]">9:16 Video Feed</div>
              </div>
              <div className="bg-white dark:bg-[#242526] rounded-xl p-3 border border-[#E4E6EB] dark:border-[#3E4042] text-left hover:-translate-y-0.5 hover:shadow-md transition-all duration-200">
                <CheckCircle2 className="w-5 h-5 text-[#42B72A] mb-1.5" />
                <div className="text-xs font-semibold text-[#050505] dark:text-[#E4E6EB]">Marketplace</div>
                <div className="text-[11px] text-[#65676B] dark:text-[#B0B3B8]">Buy & Sell Locally</div>
              </div>
            </div>
          </div>

          {/* Right login card */}
          <div className="lg:col-span-5 flex flex-col items-center">
            <div className="w-full max-w-[396px] bg-white dark:bg-[#242526] rounded-xl shadow-[0_2px_12px_rgba(0,0,0,0.12)] border border-[#E4E6EB] dark:border-[#3E4042] p-6">
              <div className="rounded-lg overflow-hidden mb-4 h-28 relative bg-[#1877F2]/10">
                <img
                  src={ASSETS.COVER_CITY_SKYLINE}
                  alt="Facebook Community"
                  referrerPolicy="no-referrer"
                  className="w-full h-full object-cover"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-black/75 via-black/30 to-transparent flex items-end p-3.5">
                  <div className="text-white">
                    <div className="font-display font-bold text-base leading-tight">Log in to Facebook</div>
                    <div className="text-xs text-white/85">Sign in with Phone OTP or Google</div>
                  </div>
                </div>
              </div>

              {error && (
                <div className="mb-3 rounded-lg bg-red-50 dark:bg-red-950/50 border border-red-200 dark:border-red-900 px-3 py-2 text-xs text-red-700 dark:text-red-300 break-words">
                  {error}
                </div>
              )}

              {/* Phone Number OTP Form */}
              {!confirmationResult ? (
                <form onSubmit={handleSendOtp} className="space-y-3">
                  <div className="relative">
                    <Phone className="w-4 h-4 text-[#65676B] absolute left-3.5 top-1/2 -translate-y-1/2" />
                    <input
                      type="tel"
                      value={phoneNumber}
                      onChange={(e) => setPhoneNumber(e.target.value)}
                      placeholder="Phone number (+88017...)"
                      className="w-full h-11 pl-10 pr-3 rounded-lg border border-[#CED0D4] dark:border-[#3E4042] bg-white dark:bg-[#3A3B3C] text-sm text-[#050505] dark:text-[#E4E6EB] outline-none focus:border-[#1877F2]"
                    />
                  </div>
                  <button
                    type="submit"
                    disabled={loading}
                    className="w-full h-11 rounded-lg bg-[#1877F2] hover:bg-[#166FE5] text-white font-display font-bold text-sm transition-colors cursor-pointer disabled:opacity-60"
                  >
                    {loading ? 'Sending OTP...' : 'Log in with Phone'}
                  </button>
                </form>
              ) : (
                <form onSubmit={handleVerifyOtp} className="space-y-3">
                  <div className="text-xs text-[#65676B] dark:text-[#B0B3B8]">
                    Enter the 6-digit SMS code sent to <span className="font-semibold text-[#050505] dark:text-[#E4E6EB]">{phoneNumber}</span>
                  </div>
                  <div className="relative">
                    <KeyRound className="w-4 h-4 text-[#65676B] absolute left-3.5 top-1/2 -translate-y-1/2" />
                    <input
                      type="text"
                      inputMode="numeric"
                      value={otpCode}
                      onChange={(e) => setOtpCode(e.target.value)}
                      maxLength={6}
                      placeholder="6-digit OTP code"
                      className="w-full h-11 pl-10 pr-3 rounded-lg border border-[#CED0D4] dark:border-[#3E4042] bg-white dark:bg-[#3A3B3C] text-sm tracking-widest text-[#050505] dark:text-[#E4E6EB] outline-none focus:border-[#1877F2] tabular-nums"
                    />
                  </div>
                  <div className="flex gap-2">
                    <button
                      type="button"
                      onClick={() => {
                        setConfirmationResult(null);
                        setOtpCode('');
                        setError('');
                      }}
                      className="px-3 h-11 rounded-lg bg-[#E4E6EB] dark:bg-[#3A3B3C] text-xs font-semibold cursor-pointer"
                    >
                      Change
                    </button>
                    <button
                      type="submit"
                      disabled={loading || otpCode.trim().length < 4}
                      className="flex-1 h-11 rounded-lg bg-[#42B72A] hover:brightness-95 text-white font-display font-bold text-sm transition cursor-pointer disabled:opacity-60"
                    >
                      {loading ? 'Verifying...' : 'Verify & Log In'}
                    </button>
                  </div>
                </form>
              )}

              <div id="recaptcha-container" />

              <div className="my-4 flex items-center gap-3">
                <div className="flex-1 border-t border-[#E4E6EB] dark:border-[#3E4042]" />
                <span className="text-xs text-[#65676B] dark:text-[#B0B3B8]">or</span>
                <div className="flex-1 border-t border-[#E4E6EB] dark:border-[#3E4042]" />
              </div>

              <button
                type="button"
                onClick={handleGoogleLogin}
                disabled={loading}
                className="w-full h-11 rounded-lg bg-[#F0F2F5] dark:bg-[#3A3B3C] hover:bg-[#E4E6EB] dark:hover:bg-[#4E4F50] text-[#050505] dark:text-[#E4E6EB] font-display font-semibold text-sm flex items-center justify-center gap-2.5 border border-[#CED0D4] dark:border-[#3E4042] transition-colors cursor-pointer disabled:opacity-60"
              >
                <svg className="w-4 h-4 shrink-0" viewBox="0 0 24 24">
                  <path
                    fill="#4285F4"
                    d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"
                  />
                  <path
                    fill="#34A853"
                    d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"
                  />
                  <path
                    fill="#FBBC05"
                    d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z"
                  />
                  <path
                    fill="#EA4335"
                    d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z"
                  />
                </svg>
                Continue with Google
              </button>

              <div className="mt-4 flex items-start gap-2 text-[11px] text-[#65676B] dark:text-[#B0B3B8]">
                <ShieldCheck className="w-4 h-4 text-[#42B72A] shrink-0 mt-0.5" />
                <span>
                  Verified account sign-in syncs your profile, posts, friend requests, and real-time Messenger chats.
                </span>
              </div>
            </div>
          </div>
        </div>
      </main>

      <footer className="bg-white dark:bg-[#242526] border-t border-[#E4E6EB] dark:border-[#3E4042] py-5 px-4">
        <div className="max-w-5xl mx-auto text-xs text-[#65676B] dark:text-[#B0B3B8] flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap gap-x-4 gap-y-1">
            <span>English (US)</span>
            <span>বাংলা</span>
            <span>Español</span>
            <span>Français</span>
            <span>العربية</span>
          </div>
          <div className="flex flex-wrap items-center gap-4">
            <span>Facebook · News Feed · Messenger · Watch · Marketplace · Groups</span>
            {onReplaySplash && (
              <button
                type="button"
                onClick={onReplaySplash}
                className="inline-flex items-center gap-1.5 text-[#1877F2] hover:underline font-medium cursor-pointer whitespace-nowrap shrink-0"
              >
                <Play className="w-3 h-3" />
                Replay Intro
              </button>
            )}
          </div>
        </div>
      </footer>
    </div>
  );
}
