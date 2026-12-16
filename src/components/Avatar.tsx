import { useState } from 'react';

interface AvatarProps {
  src?: string;
  name: string;
  size?: 'xs' | 'sm' | 'md' | 'lg' | 'xl' | '2xl';
  online?: boolean;
  ring?: boolean;
  className?: string;
}

const SIZE_MAP = {
  xs: 'w-7 h-7 text-xs',
  sm: 'w-8 h-8 text-xs',
  md: 'w-10 h-10 text-sm',
  lg: 'w-12 h-12 text-base',
  xl: 'w-16 h-16 text-xl',
  '2xl': 'w-32 h-32 md:w-40 md:h-40 text-4xl',
};

const COLORS = [
  'from-[#1877F2] to-[#0A52B5]',
  'from-[#0EA5E9] to-[#2563EB]',
  'from-[#10B981] to-[#059669]',
  'from-[#F59E0B] to-[#D97706]',
  'from-[#EC4899] to-[#DB2777]',
  'from-[#6366F1] to-[#4F46E5]',
];

function getInitials(name: string) {
  const parts = name.trim().split(/\s+/);
  if (parts.length >= 2) {
    return `${parts[0][0]}${parts[1][0]}`.toUpperCase();
  }
  return (name.slice(0, 2) || 'FB').toUpperCase();
}

function getColorClass(name: string) {
  let hash = 0;
  for (let i = 0; i < name.length; i++) {
    hash = name.charCodeAt(i) + ((hash << 5) - hash);
  }
  return COLORS[Math.abs(hash) % COLORS.length];
}

export function Avatar({
  src,
  name,
  size = 'md',
  online = false,
  ring = false,
  className = '',
}: AvatarProps) {
  const [imgError, setImgError] = useState(false);

  return (
    <div className={`relative inline-flex shrink-0 ${className}`}>
      {src && !imgError ? (
        <img
          src={src}
          alt={name}
          referrerPolicy="no-referrer"
          onError={() => setImgError(true)}
          className={`${SIZE_MAP[size]} rounded-full object-cover bg-[#E4E6EB] dark:bg-[#3A3B3C] ${
            ring ? 'ring-3 ring-[#1877F2] ring-offset-2 ring-offset-white dark:ring-offset-[#242526]' : ''
          }`}
        />
      ) : (
        <div
          aria-label={name}
          className={`${SIZE_MAP[size]} rounded-full bg-gradient-to-br ${getColorClass(
            name
          )} text-white font-display font-bold flex items-center justify-center select-none ${
            ring ? 'ring-3 ring-[#1877F2] ring-offset-2 ring-offset-white dark:ring-offset-[#242526]' : ''
          }`}
        >
          {getInitials(name)}
        </div>
      )}
      {online && (
        <span
          aria-label="Online"
          className="absolute bottom-0 right-0 w-3 h-3 rounded-full bg-[#31A24C] border-2 border-white dark:border-[#242526]"
        />
      )}
    </div>
  );
}
