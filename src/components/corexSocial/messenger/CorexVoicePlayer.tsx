import { useEffect, useState } from 'react';
import { Pause, Play } from 'lucide-react';
import { formatVoiceDuration } from './messengerConstants';

interface CorexVoicePlayerProps {
  durationSec: number;
  isMine: boolean;
}

const WAVE_BARS = [32, 65, 48, 88, 72, 40, 92, 60, 44, 78, 56, 86, 52, 68, 38, 74, 46, 62];

export function CorexVoicePlayer({ durationSec, isMine }: CorexVoicePlayerProps) {
  const [playing, setPlaying] = useState(false);
  const [progress, setProgress] = useState(0);

  useEffect(() => {
    if (!playing) return;
    const totalMs = Math.max(2000, durationSec * 1000);
    const start = performance.now() - progress * totalMs;
    let raf = 0;

    function step(now: number) {
      const next = Math.min(1, (now - start) / totalMs);
      setProgress(next);
      if (next >= 1) {
        setPlaying(false);
        setProgress(0);
        return;
      }
      raf = requestAnimationFrame(step);
    }

    raf = requestAnimationFrame(step);
    return () => cancelAnimationFrame(raf);
  }, [playing, durationSec]);

  const elapsedSec = playing || progress > 0 ? Math.ceil(progress * durationSec) : durationSec;

  return (
    <div className="flex items-center gap-2.5 min-w-[190px] sm:min-w-[220px] py-0.5">
      <button
        type="button"
        aria-label={playing ? 'Pause voice message' : 'Play voice message'}
        onClick={() => setPlaying((p) => !p)}
        className={`w-8 h-8 rounded-full flex items-center justify-center shrink-0 transition-transform active:scale-95 cursor-pointer ${
          isMine
            ? 'bg-white/20 hover:bg-white/30 text-white'
            : 'bg-[#06B6D4]/20 hover:bg-[#06B6D4]/30 text-[#22D3EE]'
        }`}
      >
        {playing ? (
          <Pause className="w-3.5 h-3.5 fill-current" />
        ) : (
          <Play className="w-3.5 h-3.5 fill-current ml-0.5" />
        )}
      </button>

      <div className="flex-1 flex items-center gap-[3px] h-6">
        {WAVE_BARS.map((heightPct, idx) => {
          const barThreshold = (idx + 1) / WAVE_BARS.length;
          const active = progress >= barThreshold;
          return (
            <span
              key={idx}
              style={{ height: `${heightPct}%` }}
              className={`flex-1 rounded-full transition-colors ${
                active
                  ? isMine
                    ? 'bg-white'
                    : 'bg-[#22D3EE]'
                  : isMine
                  ? 'bg-white/40'
                  : 'bg-[var(--cx-text-secondary)]/35'
              }`}
            />
          );
        })}
      </div>

      <span
        className={`text-[11px] font-mono-num tabular-nums shrink-0 ${
          isMine ? 'text-white/90' : 'text-[var(--cx-text-secondary)]'
        }`}
      >
        {formatVoiceDuration(elapsedSec)}
      </span>
    </div>
  );
}
