import { useEffect, useState } from 'react';

interface CorexAvatarProps {
  name: string;
  gradient?: string;
  src?: string;
  size?: 'xs' | 'sm' | 'md' | 'lg' | 'xl';
  online?: boolean;
  storyRing?: boolean;
  className?: string;
}

const SIZE_MAP = {
  xs: 'w-7 h-7 text-[10px]',
  sm: 'w-9 h-9 text-xs',
  md: 'w-10 h-10 text-sm',
  lg: 'w-14 h-14 text-lg',
  xl: 'w-24 h-24 sm:w-28 sm:h-28 text-2xl sm:text-3xl',
};

export function CorexAvatar({
  name,
  gradient = 'from-[#06B6D4] to-[#7C3AED]',
  src,
  size = 'md',
  online,
  storyRing = false,
  className = '',
}: CorexAvatarProps) {
  const cleanSrc = src?.trim() || '';
  const [imgFailed, setImgFailed] = useState(false);

  useEffect(() => {
    setImgFailed(false);
  }, [cleanSrc]);

  const initials = name
    .split(' ')
    .filter(Boolean)
    .slice(0, 2)
    .map((p) => p[0]?.toUpperCase() || '')
    .join('');

  return (
    <div
      className={`relative inline-flex items-center justify-center shrink-0 rounded-full ${
        storyRing ? 'p-[2px] ring-2 ring-[#22D3EE] shadow-[0_0_12px_rgba(34,211,238,0.35)]' : ''
      } ${className}`}
    >
      <div
        className={`${SIZE_MAP[size]} rounded-full overflow-hidden flex items-center justify-center font-display font-bold text-white bg-gradient-to-br ${gradient} select-none border border-white/15`}
      >
        {cleanSrc && !imgFailed ? (
          <img
            src={cleanSrc}
            alt={name}
            referrerPolicy="no-referrer"
            onError={() => setImgFailed(true)}
            className="w-full h-full object-cover"
          />
        ) : (
          <span>{initials || 'CX'}</span>
        )}
      </div>

      {online && (
        <span
          aria-label="Online"
          className={`absolute bottom-0 right-0 rounded-full bg-[#10B981] border-2 border-[var(--cx-bg)] ${
            size === 'xs' || size === 'sm' ? 'w-2.5 h-2.5' : 'w-3 h-3'
          }`}
        />
      )}
    </div>
  );
}
