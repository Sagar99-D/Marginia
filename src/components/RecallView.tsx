import { useEffect, useMemo, useState } from 'react';
import { BookOpen, Check, ChevronRight, Shuffle } from 'lucide-react';
import { formatRelativeDate, HIGHLIGHT_COLOR_META, type Book, type Highlight } from '../types/library';
import { BookCover } from './BookCover';

interface RecallViewProps {
  books: Book[];
  allHighlights: Highlight[];
  onOpenBook: (bookId: string) => void;
  onMarkReviewed: (bookId: string) => Promise<void>;
}

export function RecallView({ books, allHighlights, onOpenBook, onMarkReviewed }: RecallViewProps) {
  const ordered = useMemo(() => {
    return [...books].sort((a, b) => {
      const aTime = a.lastReviewedAt?.toMillis() ?? 0;
      const bTime = b.lastReviewedAt?.toMillis() ?? 0;
      return aTime - bTime;
    });
  }, [books]);

  const [currentIndex, setCurrentIndex] = useState(0);
  const [showKeyPoints, setShowKeyPoints] = useState(false);
  const [showHighlights, setShowHighlights] = useState(false);
  const [showSummary, setShowSummary] = useState(false);
  const [marking, setMarking] = useState(false);

  const currentBook = ordered[currentIndex % Math.max(ordered.length, 1)];

  useEffect(() => {
    setShowKeyPoints(false);
    setShowHighlights(false);
    setShowSummary(false);
  }, [currentBook?.id]);

  const bookHighlights = useMemo(() => {
    if (!currentBook) return [];
    return allHighlights.filter((h) => h.bookId === currentBook.id);
  }, [allHighlights, currentBook]);

  if (books.length === 0) {
    return (
      <div className="bg-white border border-[#e4e7ec] rounded-xl p-10 text-center">
        <h1 className="font-serif text-2xl font-semibold text-[#16181d] mb-2">Nothing to recall yet</h1>
        <p className="text-sm text-[#525965] max-w-md mx-auto">
          Add a book summary first, and Marginia will surface older reads here so you never lose track of them.
        </p>
      </div>
    );
  }

  const handleNext = () => {
    setCurrentIndex((prev) => (prev + 1) % ordered.length);
  };

  const handleShuffle = () => {
    if (ordered.length <= 1) return;
    let next = currentIndex;
    while (next === currentIndex) {
      next = Math.floor(Math.random() * ordered.length);
    }
    setCurrentIndex(next);
  };

  const handleMarkAndAdvance = async () => {
    if (!currentBook) return;
    setMarking(true);
    try {
      await onMarkReviewed(currentBook.id);
      setCurrentIndex(0);
    } finally {
      setMarking(false);
    }
  };

  return (
    <div className="max-w-3xl mx-auto space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 pb-6 border-b border-[#e4e7ec]">
        <div>
          <h1 className="font-serif text-3xl font-semibold tracking-tight text-[#16181d]">Recall</h1>
          <p className="text-sm text-[#525965] mt-1">
            Books you haven&apos;t revisited in the longest time appear first. Try recalling the core ideas before revealing.
          </p>
        </div>

        <button
          type="button"
          onClick={handleShuffle}
          disabled={ordered.length <= 1}
          className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium bg-white border border-[#e4e7ec] text-[#16181d] hover:bg-[#f4f5f7] disabled:opacity-50 rounded-lg transition-colors whitespace-nowrap self-start sm:self-auto"
        >
          <Shuffle className="w-3.5 h-3.5" />
          Shuffle book
        </button>
      </div>

      {currentBook && (
        <div className="bg-white border border-[#e4e7ec] rounded-xl p-6 sm:p-10 space-y-8">
          <div className="flex flex-col sm:flex-row sm:items-center gap-6">
            <div className="w-24 sm:w-28 shrink-0">
              <BookCover
                title={currentBook.title}
                author={currentBook.author}
                topic={currentBook.topic}
                coverKey={currentBook.coverKey}
                compact
              />
            </div>

            <div className="flex-1 min-w-0">
              <p className="text-xs text-[#6e7684] mb-2">
                {currentBook.topic} · {currentBook.yearRead} · Last reviewed{' '}
                {formatRelativeDate(currentBook.lastReviewedAt)}
              </p>
              <h2 className="font-serif text-3xl font-semibold tracking-tight text-[#16181d] leading-tight mb-1.5">
                {currentBook.title}
              </h2>
              <p className="text-base text-[#525965]">{currentBook.author}</p>
            </div>
          </div>

          <div className="space-y-4">
            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                onClick={() => setShowKeyPoints((v) => !v)}
                className={`px-4 py-2 text-xs font-medium rounded-lg border transition-colors whitespace-nowrap ${
                  showKeyPoints
                    ? 'bg-[#1e3a5f] border-[#1e3a5f] text-white'
                    : 'bg-white border-[#e4e7ec] text-[#16181d] hover:bg-[#f4f5f7]'
                }`}
              >
                {showKeyPoints ? 'Hide key points' : `Reveal key points (${currentBook.keyPoints.length})`}
              </button>

              <button
                type="button"
                onClick={() => setShowHighlights((v) => !v)}
                className={`px-4 py-2 text-xs font-medium rounded-lg border transition-colors whitespace-nowrap ${
                  showHighlights
                    ? 'bg-[#1e3a5f] border-[#1e3a5f] text-white'
                    : 'bg-white border-[#e4e7ec] text-[#16181d] hover:bg-[#f4f5f7]'
                }`}
              >
                {showHighlights ? 'Hide highlights' : `Reveal highlights (${bookHighlights.length})`}
              </button>

              <button
                type="button"
                onClick={() => setShowSummary((v) => !v)}
                className={`px-4 py-2 text-xs font-medium rounded-lg border transition-colors whitespace-nowrap ${
                  showSummary
                    ? 'bg-[#1e3a5f] border-[#1e3a5f] text-white'
                    : 'bg-white border-[#e4e7ec] text-[#16181d] hover:bg-[#f4f5f7]'
                }`}
              >
                {showSummary ? 'Hide summary' : 'Reveal summary'}
              </button>
            </div>

            {showKeyPoints && (
              <div className="pt-4 border-t border-[#e4e7ec]">
                <h3 className="font-serif text-lg font-semibold text-[#16181d] mb-3">Key points</h3>
                {currentBook.keyPoints.length === 0 ? (
                  <p className="text-sm text-[#6e7684]">No key points saved for this book yet.</p>
                ) : (
                  <ol className="space-y-2.5">
                    {currentBook.keyPoints.map((pt, i) => (
                      <li key={i} className="flex items-start gap-3 text-sm leading-relaxed text-[#272c35]">
                        <span className="text-xs font-semibold tabular-nums text-[#6e7684] pt-0.5 w-6 shrink-0">
                          {String(i + 1).padStart(2, '0')}.
                        </span>
                        <span>{pt}</span>
                      </li>
                    ))}
                  </ol>
                )}
              </div>
            )}

            {showHighlights && (
              <div className="pt-4 border-t border-[#e4e7ec] space-y-3">
                <h3 className="font-serif text-lg font-semibold text-[#16181d]">Saved highlights</h3>
                {bookHighlights.length === 0 ? (
                  <p className="text-sm text-[#6e7684]">No highlights saved for this book yet.</p>
                ) : (
                  bookHighlights.map((h) => {
                    const meta = HIGHLIGHT_COLOR_META[h.color];
                    return (
                      <div key={h.id} className="p-3.5 rounded-lg bg-[#fafbfc] border border-[#e4e7ec]">
                        <div className="flex items-center gap-1.5 text-[11px] text-[#6e7684] mb-1.5">
                          <span className={`w-2 h-2 rounded-full border ${meta.dotClass}`} />
                          {meta.label}
                        </div>
                        <p className="font-serif text-sm leading-relaxed text-[#16181d]">“{h.quote}”</p>
                        {h.note && <p className="text-xs text-[#525965] mt-2">{h.note}</p>}
                      </div>
                    );
                  })
                )}
              </div>
            )}

            {showSummary && (
              <div className="pt-4 border-t border-[#e4e7ec]">
                <h3 className="font-serif text-lg font-semibold text-[#16181d] mb-3">Summary</h3>
                <div className="summary-prose space-y-4">
                  {currentBook.summary.split(/\n+/).map((para, idx) => (
                    <p key={idx}>{para}</p>
                  ))}
                </div>
              </div>
            )}
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3 pt-6 border-t border-[#e4e7ec]">
            <button
              type="button"
              onClick={() => onOpenBook(currentBook.id)}
              className="inline-flex items-center gap-1.5 text-sm font-medium text-[#525965] hover:text-[#16181d] transition-colors whitespace-nowrap"
            >
              <BookOpen className="w-4 h-4" />
              Open in reader
            </button>

            <div className="flex items-center gap-2.5">
              {ordered.length > 1 && (
                <button
                  type="button"
                  onClick={handleNext}
                  className="inline-flex items-center gap-1 px-4 py-2 text-sm font-medium text-[#525965] hover:text-[#16181d] hover:bg-[#f1f3f6] rounded-lg transition-colors whitespace-nowrap"
                >
                  Skip
                  <ChevronRight className="w-4 h-4" />
                </button>
              )}
              <button
                type="button"
                disabled={marking}
                onClick={() => void handleMarkAndAdvance()}
                className="inline-flex items-center gap-1.5 px-5 py-2 text-sm font-medium text-white bg-[#1e3a5f] hover:bg-[#152b47] disabled:opacity-60 rounded-lg transition-colors whitespace-nowrap"
              >
                <Check className="w-4 h-4" />
                {marking ? 'Saving...' : 'Mark reviewed'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
