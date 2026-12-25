import { useMemo, useState } from 'react';
import { ArrowUpRight, Search, X } from 'lucide-react';
import {
  HIGHLIGHT_COLORS,
  HIGHLIGHT_COLOR_META,
  type Book,
  type Highlight,
  type HighlightColor,
} from '../types/library';

interface HighlightsVaultProps {
  books: Book[];
  highlights: Highlight[];
  loading: boolean;
  onOpenHighlight: (bookId: string, highlightId: string) => void;
}

export function HighlightsVault({
  books,
  highlights,
  loading,
  onOpenHighlight,
}: HighlightsVaultProps) {
  const [queryText, setQueryText] = useState('');
  const [colorFilter, setColorFilter] = useState<'all' | HighlightColor>('all');

  const bookMap = useMemo(() => {
    const map = new Map<string, Book>();
    books.forEach((b) => map.set(b.id, b));
    return map;
  }, [books]);

  const filtered = useMemo(() => {
    const q = queryText.trim().toLowerCase();
    return highlights.filter((h) => {
      if (colorFilter !== 'all' && h.color !== colorFilter) return false;
      const book = bookMap.get(h.bookId);
      if (!book) return false;
      if (!q) return true;
      return (
        h.quote.toLowerCase().includes(q) ||
        h.note.toLowerCase().includes(q) ||
        book.title.toLowerCase().includes(q) ||
        book.author.toLowerCase().includes(q) ||
        book.topic.toLowerCase().includes(q)
      );
    });
  }, [highlights, colorFilter, queryText, bookMap]);

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 pb-6 border-b border-[#e4e7ec]">
        <div>
          <h1 className="font-serif text-3xl font-semibold tracking-tight text-[#16181d]">
            Highlights
          </h1>
          <p className="text-sm text-[#525965] mt-1">
            Every passage and note you have marked across your library.
          </p>
        </div>
        <span className="text-xs tabular-nums text-[#6e7684]">
          {filtered.length} {filtered.length === 1 ? 'highlight' : 'highlights'}
        </span>
      </div>

      <div className="flex flex-col md:flex-row md:items-center gap-3">
        <div className="relative flex-1">
          <Search className="w-4 h-4 text-[#6e7684] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="search"
            value={queryText}
            onChange={(e) => setQueryText(e.target.value)}
            placeholder="Search highlights, notes, book titles, or topics..."
            className="w-full pl-10 pr-9 py-2.5 text-sm bg-white border border-[#e4e7ec] rounded-lg text-[#16181d] placeholder:text-[#8f97a6] focus:outline-none focus:border-[#1e3a5f]"
          />
          {queryText && (
            <button
              type="button"
              onClick={() => setQueryText('')}
              aria-label="Clear highlight search"
              className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1 text-[#6e7684] hover:text-[#16181d]"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          )}
        </div>

        <div className="flex items-center gap-1 p-1 bg-[#f1f3f6] rounded-lg overflow-x-auto">
          <button
            type="button"
            onClick={() => setColorFilter('all')}
            className={`px-3 py-1.5 text-xs rounded-md transition-colors whitespace-nowrap ${
              colorFilter === 'all'
                ? 'bg-white text-[#16181d] font-medium shadow-xs'
                : 'text-[#525965] hover:text-[#16181d]'
            }`}
          >
            All colors
          </button>
          {HIGHLIGHT_COLORS.map((color) => {
            const meta = HIGHLIGHT_COLOR_META[color];
            return (
              <button
                key={color}
                type="button"
                onClick={() => setColorFilter(color)}
                className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 text-xs rounded-md transition-colors whitespace-nowrap ${
                  colorFilter === color
                    ? 'bg-white text-[#16181d] font-medium shadow-xs'
                    : 'text-[#525965] hover:text-[#16181d]'
                }`}
              >
                <span className={`w-2.5 h-2.5 rounded-full border ${meta.dotClass}`} />
                {meta.label}
              </button>
            );
          })}
        </div>
      </div>

      {loading ? (
        <p className="text-sm text-[#6e7684] py-8">Loading highlights...</p>
      ) : filtered.length === 0 ? (
        <div className="bg-white border border-[#e4e7ec] rounded-xl p-10 text-center">
          <p className="font-serif text-xl text-[#16181d] mb-2">
            {highlights.length === 0 ? 'No highlights saved yet' : 'No matching highlights'}
          </p>
          <p className="text-sm text-[#525965] max-w-md mx-auto">
            {highlights.length === 0
              ? 'Open any book summary and drag across a sentence to save your first highlight.'
              : 'Try a different keyword or clear the color filter.'}
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {filtered.map((h) => {
            const book = bookMap.get(h.bookId);
            if (!book) return null;
            const meta = HIGHLIGHT_COLOR_META[h.color];

            return (
              <button
                key={h.id}
                type="button"
                onClick={() => onOpenHighlight(book.id, h.id)}
                className="group text-left bg-white border border-[#e4e7ec] hover:border-[#cfd5de] rounded-xl p-5 transition-colors flex flex-col justify-between gap-4"
              >
                <div>
                  <div className="flex items-center justify-between gap-2 text-xs text-[#6e7684] mb-3">
                    <span className="truncate">
                      <span className="font-medium text-[#16181d]">{book.title}</span>
                      <span aria-hidden="true"> · </span>
                      <span>{book.topic}</span>
                    </span>
                    <span className="inline-flex items-center gap-1.5 shrink-0">
                      <span className={`w-2 h-2 rounded-full border ${meta.dotClass}`} />
                      {meta.label}
                    </span>
                  </div>

                  <p className="font-serif text-[15px] leading-relaxed text-[#1f2329]">
                    “{h.quote}”
                  </p>
                  {h.note && (
                    <p className="mt-3 text-xs text-[#525965] leading-relaxed">{h.note}</p>
                  )}
                </div>

                <div className="flex items-center justify-between text-xs text-[#6e7684] pt-3 border-t border-[#eef0f3]">
                  <span>{book.author}</span>
                  <span className="inline-flex items-center gap-1 font-medium text-[#1e3a5f] opacity-80 group-hover:opacity-100">
                    Open passage
                    <ArrowUpRight className="w-3.5 h-3.5" />
                  </span>
                </div>
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
}
