import { useState } from 'react';
import type { CoverKey } from '../types/library';

const ARTWORK_PATHS: Partial<Record<CoverKey, string>> = {
  habits: '/src/assets/images/cover_behavioral_habits_1798205756877.jpg',
  systems: '/src/assets/images/cover_systems_thinking_1798205755121.jpg',
  craft: '/src/assets/images/cover_creative_craft_1798205757173.jpg',
  ideas: '/src/assets/images/cover_history_ideas_1798205755648.jpg',
};

const CLOTH_STYLES: Record<CoverKey, { bg: string; text: string; muted: string; border: string }> = {
  habits: { bg: 'bg-[#dde5e1]', text: 'text-[#1c2b26]', muted: 'text-[#485d55]', border: 'border-[#c5d1cb]' },
  systems: { bg: 'bg-[#2c3e50]', text: 'text-[#f3f5f8]', muted: 'text-[#cbd4df]', border: 'border-[#233240]' },
  craft: { bg: 'bg-[#e6e8ec]', text: 'text-[#1d2129]', muted: 'text-[#555c68]', border: 'border-[#d2d6dd]' },
  ideas: { bg: 'bg-[#1a2538]', text: 'text-[#f4f1ea]', muted: 'text-[#c2c9d4]', border: 'border-[#121a28]' },
  slate: { bg: 'bg-[#334155]', text: 'text-[#f8fafc]', muted: 'text-[#cbd5e1]', border: 'border-[#293548]' },
  forest: { bg: 'bg-[#234239]', text: 'text-[#f3f7f5]', muted: 'text-[#b7ccc5]', border: 'border-[#1b332c]' },
  indigo: { bg: 'bg-[#1e3a5f]', text: 'text-[#f4f6fa]', muted: 'text-[#bcc9da]', border: 'border-[#162b47]' },
  stone: { bg: 'bg-[#e9e8e4]', text: 'text-[#1f2023]', muted: 'text-[#5d5e64]', border: 'border-[#d5d3cd]' },
};

interface BookCoverProps {
  title: string;
  author: string;
  topic: string;
  coverKey: CoverKey;
  className?: string;
  compact?: boolean;
}

export function BookCover({ title, author, topic, coverKey, className = '', compact = false }: BookCoverProps) {
  const [imgFailed, setImgFailed] = useState(false);
  const src = ARTWORK_PATHS[coverKey];
  const palette = CLOTH_STYLES[coverKey] ?? CLOTH_STYLES.slate;

  if (src && !imgFailed) {
    return (
      <div
        className={`relative aspect-[3/4] w-full overflow-hidden rounded-lg border border-[#e4e7ec] bg-[#eef0f3] ${className}`}
      >
        <img
          src={src}
          alt={`Cover artwork for ${title}`}
          referrerPolicy="no-referrer"
          onError={() => setImgFailed(true)}
          className="h-full w-full object-cover transition-transform duration-300 ease-out group-hover:scale-[1.03]"
        />
      </div>
    );
  }

  return (
    <div
      className={`relative aspect-[3/4] w-full overflow-hidden rounded-lg border ${palette.border} ${palette.bg} ${palette.text} flex flex-col justify-between ${compact ? 'p-3' : 'p-5'} ${className}`}
    >
      <div className="flex items-start justify-between gap-2">
        <span className={`text-[11px] font-medium tracking-wide truncate ${palette.muted}`}>{topic}</span>
      </div>

      <div className="my-auto py-2">
        <p
          className={`font-serif font-semibold leading-tight tracking-tight line-clamp-3 ${compact ? 'text-xs' : 'text-lg'}`}
        >
          {title}
        </p>
      </div>

      <div className="pt-2 border-t border-current/15">
        <p className={`truncate ${compact ? 'text-[10px]' : 'text-xs'} ${palette.muted}`}>{author}</p>
      </div>
    </div>
  );
}
