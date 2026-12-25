import type { Timestamp } from 'firebase/firestore';

export const BLUEPRINT_LIMITS = {
  idPattern: /^[a-zA-Z0-9_-]+$/,
  idMaxLength: 128,
  displayNameMaxLength: 120,
  titleMaxLength: 180,
  authorMaxLength: 120,
  topicMaxLength: 60,
  summaryMaxLength: 20000,
  keyPointsMaxCount: 12,
  keyPointMaxLength: 320,
  yearMin: 1900,
  yearMax: 2100,
  highlightCountMax: 500,
  quoteMaxLength: 1200,
  noteMaxLength: 600,
  maxOffset: 20000,
} as const;

export const COVER_KEYS = [
  'systems',
  'habits',
  'craft',
  'ideas',
  'slate',
  'forest',
  'indigo',
  'stone',
] as const;

export type CoverKey = (typeof COVER_KEYS)[number];

export const HIGHLIGHT_COLORS = ['amber', 'mint', 'sky', 'rose'] as const;

export type HighlightColor = (typeof HIGHLIGHT_COLORS)[number];

export const HIGHLIGHT_COLOR_META: Record<
  HighlightColor,
  { label: string; swatchClass: string; markClass: string; activeMarkClass: string; dotClass: string }
> = {
  amber: {
    label: 'Amber',
    swatchClass: 'bg-amber-200 border-amber-400',
    markClass: 'mark-amber',
    activeMarkClass: 'mark-amber-active',
    dotClass: 'bg-amber-300 border-amber-500/40',
  },
  mint: {
    label: 'Mint',
    swatchClass: 'bg-emerald-200 border-emerald-400',
    markClass: 'mark-mint',
    activeMarkClass: 'mark-mint-active',
    dotClass: 'bg-emerald-300 border-emerald-500/40',
  },
  sky: {
    label: 'Sky',
    swatchClass: 'bg-sky-200 border-sky-400',
    markClass: 'mark-sky',
    activeMarkClass: 'mark-sky-active',
    dotClass: 'bg-sky-300 border-sky-500/40',
  },
  rose: {
    label: 'Rose',
    swatchClass: 'bg-rose-200 border-rose-400',
    markClass: 'mark-rose',
    activeMarkClass: 'mark-rose-active',
    dotClass: 'bg-rose-300 border-rose-500/40',
  },
};

export const SUGGESTED_TOPICS = [
  'Habits',
  'Systems',
  'Psychology',
  'Creativity',
  'History',
  'Philosophy',
  'Finance',
  'Science',
  'Biography',
] as const;

export interface UserProfile {
  uid: string;
  displayName: string;
  seededSampleBooks: boolean;
  createdAt: Timestamp | null;
  updatedAt: Timestamp | null;
}

export interface Book {
  id: string;
  ownerId: string;
  title: string;
  author: string;
  topic: string;
  yearRead: number;
  summary: string;
  keyPoints: string[];
  coverKey: CoverKey;
  isFavorite: boolean;
  highlightCount: number;
  lastReviewedAt: Timestamp | null;
  createdAt: Timestamp | null;
  updatedAt: Timestamp | null;
}

export interface Highlight {
  id: string;
  ownerId: string;
  bookId: string;
  quote: string;
  startOffset: number;
  endOffset: number;
  color: HighlightColor;
  note: string;
  createdAt: Timestamp | null;
  updatedAt: Timestamp | null;
}

export interface BookFormInput {
  title: string;
  author: string;
  topic: string;
  yearRead: number;
  summary: string;
  keyPoints: string[];
  coverKey: CoverKey;
}

export type AppView = 'library' | 'highlights' | 'recall' | 'favorites';

export function sanitizeText(value: string, maxLength: number): string {
  return value.trim().slice(0, maxLength);
}

export function validateBookInput(input: BookFormInput): string | null {
  const title = input.title.trim();
  const author = input.author.trim();
  const topic = input.topic.trim();
  const summary = input.summary.trim();
  const year = Math.round(Number(input.yearRead));

  if (!title) return 'Please enter a book title.';
  if (title.length > BLUEPRINT_LIMITS.titleMaxLength) {
    return `Title must be ${BLUEPRINT_LIMITS.titleMaxLength} characters or fewer.`;
  }
  if (!author) return 'Please enter an author name.';
  if (author.length > BLUEPRINT_LIMITS.authorMaxLength) {
    return `Author must be ${BLUEPRINT_LIMITS.authorMaxLength} characters or fewer.`;
  }
  if (!topic) return 'Please choose or enter a topic.';
  if (topic.length > BLUEPRINT_LIMITS.topicMaxLength) {
    return `Topic must be ${BLUEPRINT_LIMITS.topicMaxLength} characters or fewer.`;
  }
  if (!Number.isFinite(year) || year < BLUEPRINT_LIMITS.yearMin || year > BLUEPRINT_LIMITS.yearMax) {
    return `Year read must be between ${BLUEPRINT_LIMITS.yearMin} and ${BLUEPRINT_LIMITS.yearMax}.`;
  }
  if (!summary) return 'Please enter a book summary.';
  if (summary.length > BLUEPRINT_LIMITS.summaryMaxLength) {
    return `Summary must be ${BLUEPRINT_LIMITS.summaryMaxLength.toLocaleString()} characters or fewer.`;
  }

  const cleanedPoints = input.keyPoints.map((p) => p.trim()).filter(Boolean);
  if (cleanedPoints.length > BLUEPRINT_LIMITS.keyPointsMaxCount) {
    return `You can save up to ${BLUEPRINT_LIMITS.keyPointsMaxCount} key points.`;
  }
  for (const point of cleanedPoints) {
    if (point.length > BLUEPRINT_LIMITS.keyPointMaxLength) {
      return `Each key point must be ${BLUEPRINT_LIMITS.keyPointMaxLength} characters or fewer.`;
    }
  }
  if (!COVER_KEYS.includes(input.coverKey)) {
    return 'Please select a valid cover style.';
  }
  return null;
}

export function formatRelativeDate(timestamp: Timestamp | null): string {
  if (!timestamp) return 'Just now';
  const date = timestamp.toDate();
  const now = new Date();
  const diffMs = now.getTime() - date.getTime();
  const diffDays = Math.floor(diffMs / (1000 * 60 * 60 * 24));
  if (diffDays <= 0) return 'Today';
  if (diffDays === 1) return 'Yesterday';
  if (diffDays < 30) return `${diffDays} days ago`;
  return date.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
}

export function generateSafeId(prefix: string): string {
  const randomPart =
    typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function'
      ? crypto.randomUUID().replace(/-/g, '')
      : `${Date.now().toString(36)}${Math.random().toString(36).slice(2, 12)}`;
  return `${prefix}_${randomPart}`.slice(0, BLUEPRINT_LIMITS.idMaxLength);
}
