import { useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowLeft,
  Bookmark,
  Check,
  Edit3,
  Highlighter,
  Plus,
  Trash2,
  X,
} from 'lucide-react';
import {
  BLUEPRINT_LIMITS,
  HIGHLIGHT_COLORS,
  HIGHLIGHT_COLOR_META,
  formatRelativeDate,
  type Book,
  type Highlight,
  type HighlightColor,
} from '../types/library';
import { BookCover } from './BookCover';

interface ParagraphRange {
  start: number;
  end: number;
  text: string;
}

interface ResolvedHighlight {
  highlight: Highlight;
  start: number;
  end: number;
  detached: boolean;
}

interface TextSegment {
  text: string;
  highlight?: Highlight;
  detached?: boolean;
}

interface PendingSelection {
  quote: string;
  startOffset: number;
  endOffset: number;
  top: number;
  left: number;
}

interface BookReaderProps {
  book: Book;
  highlights: Highlight[];
  loadingHighlights: boolean;
  focusHighlightId: string | null;
  onClearFocusHighlight: () => void;
  onBack: () => void;
  onEditBook: () => void;
  onToggleFavorite: () => Promise<void>;
  onMarkReviewed: () => Promise<void>;
  onDeleteBook: () => Promise<void>;
  onAddHighlight: (params: {
    quote: string;
    startOffset: number;
    endOffset: number;
    color: HighlightColor;
    note: string;
  }) => Promise<void>;
  onUpdateHighlight: (highlightId: string, color: HighlightColor, note: string) => Promise<void>;
  onDeleteHighlight: (highlightId: string) => Promise<void>;
}

function getParagraphRanges(summary: string): ParagraphRange[] {
  const ranges: ParagraphRange[] = [];
  const regex = /[^\n]+/g;
  let match: RegExpExecArray | null;
  while ((match = regex.exec(summary)) !== null) {
    ranges.push({
      start: match.index,
      end: match.index + match[0].length,
      text: match[0],
    });
  }
  return ranges;
}

function resolveHighlights(summary: string, highlights: Highlight[]): ResolvedHighlight[] {
  return highlights.map((h) => {
    if (
      h.startOffset >= 0 &&
      h.endOffset <= summary.length &&
      summary.slice(h.startOffset, h.endOffset) === h.quote
    ) {
      return { highlight: h, start: h.startOffset, end: h.endOffset, detached: false };
    }
    const fallbackIdx = summary.indexOf(h.quote);
    if (fallbackIdx >= 0) {
      return {
        highlight: h,
        start: fallbackIdx,
        end: fallbackIdx + h.quote.length,
        detached: false,
      };
    }
    return { highlight: h, start: -1, end: -1, detached: true };
  });
}

function buildParagraphSegments(
  para: ParagraphRange,
  resolved: ResolvedHighlight[],
): TextSegment[] {
  const relevant = resolved
    .filter((r) => !r.detached && r.end > para.start && r.start < para.end)
    .sort((a, b) => a.start - b.start || a.end - b.end);

  if (relevant.length === 0) {
    return [{ text: para.text }];
  }

  const segments: TextSegment[] = [];
  let cursor = para.start;

  for (const item of relevant) {
    const segStart = Math.max(para.start, item.start);
    const segEnd = Math.min(para.end, item.end);
    if (segEnd <= cursor) continue;

    if (segStart > cursor) {
      segments.push({ text: para.text.slice(cursor - para.start, segStart - para.start) });
    }
    segments.push({
      text: para.text.slice(segStart - para.start, segEnd - para.start),
      highlight: item.highlight,
    });
    cursor = segEnd;
  }

  if (cursor < para.end) {
    segments.push({ text: para.text.slice(cursor - para.start) });
  }

  return segments;
}

function findParagraphElement(node: Node | null, root: HTMLElement): HTMLElement | null {
  let current: Node | null = node;
  while (current && current !== root) {
    if (current instanceof HTMLElement && current.dataset.paraStart !== undefined) {
      return current;
    }
    current = current.parentNode;
  }
  return null;
}

export function BookReader({
  book,
  highlights,
  loadingHighlights,
  focusHighlightId,
  onClearFocusHighlight,
  onBack,
  onEditBook,
  onToggleFavorite,
  onMarkReviewed,
  onDeleteBook,
  onAddHighlight,
  onUpdateHighlight,
  onDeleteHighlight,
}: BookReaderProps) {
  const summaryRef = useRef<HTMLDivElement>(null);
  const popoverRef = useRef<HTMLDivElement>(null);

  const [defaultColor, setDefaultColor] = useState<HighlightColor>('amber');
  const [highlightFilter, setHighlightFilter] = useState<'all' | HighlightColor>('all');
  const [pendingSelection, setPendingSelection] = useState<PendingSelection | null>(null);
  const [pendingColor, setPendingColor] = useState<HighlightColor>('amber');
  const [pendingNote, setPendingNote] = useState('');
  const [savingHighlight, setSavingHighlight] = useState(false);

  const [activeHighlightId, setActiveHighlightId] = useState<string | null>(null);
  const [flashedHighlightId, setFlashedHighlightId] = useState<string | null>(null);
  const [editingHighlightId, setEditingHighlightId] = useState<string | null>(null);
  const [editNoteDraft, setEditNoteDraft] = useState('');
  const [editColorDraft, setEditColorDraft] = useState<HighlightColor>('amber');

  const [confirmDeleteBook, setConfirmDeleteBook] = useState(false);
  const [deletingBook, setDeletingBook] = useState(false);
  const [reviewedFeedback, setReviewedFeedback] = useState(false);
  const [actionError, setActionError] = useState<string | null>(null);

  const paragraphs = useMemo(() => getParagraphRanges(book.summary), [book.summary]);
  const resolved = useMemo(() => resolveHighlights(book.summary, highlights), [book.summary, highlights]);
  const detachedIds = useMemo(
    () => new Set(resolved.filter((r) => r.detached).map((r) => r.highlight.id)),
    [resolved],
  );

  const visibleHighlights = useMemo(() => {
    const filtered =
      highlightFilter === 'all'
        ? highlights
        : highlights.filter((h) => h.color === highlightFilter);
    return filtered;
  }, [highlights, highlightFilter]);

  useEffect(() => {
    if (!focusHighlightId || loadingHighlights) return;
    setActiveHighlightId(focusHighlightId);
    setFlashedHighlightId(focusHighlightId);
    const el = document.querySelector(`[data-highlight-id="${focusHighlightId}"]`);
    if (el) {
      el.scrollIntoView({ behavior: 'smooth', block: 'center' });
    }
    const timer = window.setTimeout(() => {
      setFlashedHighlightId(null);
      onClearFocusHighlight();
    }, 1400);
    return () => window.clearTimeout(timer);
  }, [focusHighlightId, loadingHighlights, onClearFocusHighlight]);

  useEffect(() => {
    const handleOutside = (e: MouseEvent) => {
      if (
        pendingSelection &&
        popoverRef.current &&
        !popoverRef.current.contains(e.target as Node) &&
        summaryRef.current &&
        !summaryRef.current.contains(e.target as Node)
      ) {
        setPendingSelection(null);
      }
    };
    document.addEventListener('mousedown', handleOutside);
    return () => document.removeEventListener('mousedown', handleOutside);
  }, [pendingSelection]);

  const handleTextSelection = () => {
    const container = summaryRef.current;
    if (!container) return;
    const selection = window.getSelection();
    if (!selection || selection.isCollapsed || selection.rangeCount === 0) {
      return;
    }

    const range = selection.getRangeAt(0);
    if (!container.contains(range.startContainer) || !container.contains(range.endContainer)) {
      return;
    }

    const startParaEl = findParagraphElement(range.startContainer, container);
    const endParaEl = findParagraphElement(range.endContainer, container);
    if (!startParaEl || !endParaEl || startParaEl !== endParaEl) {
      // Keep selection cleanly inside one paragraph for exact offset anchoring
      setActionError('Please highlight text within a single paragraph.');
      window.setTimeout(() => setActionError(null), 2600);
      return;
    }

    const paraStart = Number(startParaEl.dataset.paraStart);
    const preRange = document.createRange();
    preRange.setStart(startParaEl, 0);
    preRange.setEnd(range.startContainer, range.startOffset);
    const localStart = preRange.toString().length;

    const rawSelected = range.toString();
    const leadingSpaces = rawSelected.length - rawSelected.trimStart().length;
    const trimmed = rawSelected.trim();
    if (trimmed.length < 2) return;

    const startOffset = paraStart + localStart + leadingSpaces;
    const endOffset = startOffset + trimmed.length;
    if (endOffset > book.summary.length || trimmed.length > BLUEPRINT_LIMITS.quoteMaxLength) {
      setActionError(`Highlights can be up to ${BLUEPRINT_LIMITS.quoteMaxLength} characters.`);
      window.setTimeout(() => setActionError(null), 2600);
      return;
    }

    const rect = range.getBoundingClientRect();
    const containerRect = container.getBoundingClientRect();
    const desiredLeft = rect.left - containerRect.left + rect.width / 2;
    const clampedLeft = Math.max(160, Math.min(containerRect.width - 160, desiredLeft));
    const desiredTop = rect.top - containerRect.top - 12;

    setPendingColor(defaultColor);
    setPendingNote('');
    setPendingSelection({
      quote: book.summary.slice(startOffset, endOffset),
      startOffset,
      endOffset,
      top: Math.max(0, desiredTop),
      left: clampedLeft,
    });
  };

  const handleSaveNewHighlight = async () => {
    if (!pendingSelection) return;
    setSavingHighlight(true);
    setActionError(null);
    try {
      await onAddHighlight({
        quote: pendingSelection.quote,
        startOffset: pendingSelection.startOffset,
        endOffset: pendingSelection.endOffset,
        color: pendingColor,
        note: pendingNote,
      });
      setPendingSelection(null);
      setPendingNote('');
      window.getSelection()?.removeAllRanges();
    } catch (err) {
      setActionError(err instanceof Error ? err.message : 'Failed to save highlight.');
    } finally {
      setSavingHighlight(false);
    }
  };

  const startEditingHighlight = (h: Highlight) => {
    setEditingHighlightId(h.id);
    setEditColorDraft(h.color);
    setEditNoteDraft(h.note);
  };

  const handleSaveEditedHighlight = async (highlightId: string) => {
    setActionError(null);
    try {
      await onUpdateHighlight(highlightId, editColorDraft, editNoteDraft);
      setEditingHighlightId(null);
    } catch (err) {
      setActionError(err instanceof Error ? err.message : 'Could not update highlight.');
    }
  };

  const handleJumpToHighlight = (highlightId: string) => {
    setActiveHighlightId(highlightId);
    setFlashedHighlightId(highlightId);
    const el = document.querySelector(`[data-highlight-id="${highlightId}"]`);
    if (el) {
      el.scrollIntoView({ behavior: 'smooth', block: 'center' });
    }
    window.setTimeout(() => setFlashedHighlightId(null), 1100);
  };

  const handleReviewedClick = async () => {
    await onMarkReviewed();
    setReviewedFeedback(true);
    window.setTimeout(() => setReviewedFeedback(false), 2000);
  };

  const handleConfirmDelete = async () => {
    setDeletingBook(true);
    try {
      await onDeleteBook();
    } finally {
      setDeletingBook(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <button
          type="button"
          onClick={onBack}
          className="inline-flex items-center gap-2 text-sm font-medium text-[#525965] hover:text-[#16181d] transition-colors whitespace-nowrap"
        >
          <ArrowLeft className="w-4 h-4" />
          Back to library
        </button>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={handleReviewedClick}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium bg-white border border-[#e4e7ec] text-[#16181d] hover:bg-[#f4f5f7] rounded-lg transition-colors whitespace-nowrap"
          >
            <Check className="w-3.5 h-3.5" />
            {reviewedFeedback ? 'Reviewed today' : 'Mark reviewed'}
          </button>

          <button
            type="button"
            onClick={() => void onToggleFavorite()}
            className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium border rounded-lg transition-colors whitespace-nowrap ${
              book.isFavorite
                ? 'bg-[#1e3a5f] border-[#1e3a5f] text-white'
                : 'bg-white border-[#e4e7ec] text-[#16181d] hover:bg-[#f4f5f7]'
            }`}
          >
            <Bookmark className="w-3.5 h-3.5" fill={book.isFavorite ? 'currentColor' : 'none'} />
            {book.isFavorite ? 'Pinned' : 'Pin'}
          </button>

          <button
            type="button"
            onClick={onEditBook}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium bg-white border border-[#e4e7ec] text-[#16181d] hover:bg-[#f4f5f7] rounded-lg transition-colors whitespace-nowrap"
          >
            <Edit3 className="w-3.5 h-3.5" />
            Edit
          </button>

          {!confirmDeleteBook ? (
            <button
              type="button"
              onClick={() => setConfirmDeleteBook(true)}
              aria-label="Delete book"
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium bg-white border border-[#e4e7ec] text-[#525965] hover:text-rose-700 hover:border-rose-200 hover:bg-rose-50 rounded-lg transition-colors whitespace-nowrap"
            >
              <Trash2 className="w-3.5 h-3.5" />
              Delete
            </button>
          ) : (
            <div className="inline-flex items-center gap-1.5 bg-rose-50 border border-rose-200 rounded-lg px-2.5 py-1">
              <span className="text-xs text-rose-800 whitespace-nowrap">Delete book?</span>
              <button
                type="button"
                disabled={deletingBook}
                onClick={() => void handleConfirmDelete()}
                className="px-2 py-0.5 text-xs font-semibold text-white bg-rose-600 hover:bg-rose-700 rounded transition-colors whitespace-nowrap"
              >
                {deletingBook ? 'Deleting...' : 'Confirm'}
              </button>
              <button
                type="button"
                onClick={() => setConfirmDeleteBook(false)}
                className="px-1.5 py-0.5 text-xs text-rose-700 hover:text-rose-900 whitespace-nowrap"
              >
                Cancel
              </button>
            </div>
          )}
        </div>
      </div>

      {actionError && (
        <div
          role="alert"
          className="text-sm text-rose-700 bg-rose-50 border border-rose-200 rounded-lg px-4 py-2.5 flex items-center justify-between"
        >
          <span>{actionError}</span>
          <button type="button" onClick={() => setActionError(null)} aria-label="Dismiss error">
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        {/* Main Reading Sheet */}
        <article className="lg:col-span-8 bg-white border border-[#e4e7ec] rounded-xl p-6 sm:p-10">
          <div className="flex flex-col sm:flex-row sm:items-start gap-6 pb-8 border-b border-[#e4e7ec]">
            <div className="w-24 sm:w-28 shrink-0">
              <BookCover
                title={book.title}
                author={book.author}
                topic={book.topic}
                coverKey={book.coverKey}
                compact
              />
            </div>

            <div className="flex-1 min-w-0">
              <div className="flex flex-wrap items-center gap-2 text-xs text-[#6e7684] mb-2">
                <span>{book.topic}</span>
                <span aria-hidden="true">·</span>
                <span className="tabular-nums">{book.yearRead}</span>
                <span aria-hidden="true">·</span>
                <span>Reviewed {formatRelativeDate(book.lastReviewedAt)}</span>
              </div>
              <h1 className="font-serif text-3xl sm:text-4xl font-semibold tracking-tight text-[#16181d] leading-[1.12] [text-wrap:balance] mb-2">
                {book.title}
              </h1>
              <p className="text-base text-[#525965]">{book.author}</p>
            </div>
          </div>

          {book.keyPoints.length > 0 && (
            <section className="py-8 border-b border-[#e4e7ec]">
              <h2 className="font-serif text-xl font-semibold text-[#16181d] mb-4">Key points</h2>
              <ol className="space-y-3">
                {book.keyPoints.map((point, index) => (
                  <li key={index} className="flex items-start gap-3.5 text-[15px] leading-relaxed text-[#272c35]">
                    <span className="text-xs font-semibold tabular-nums text-[#6e7684] pt-1 w-6 shrink-0">
                      {String(index + 1).padStart(2, '0')}.
                    </span>
                    <span>{point}</span>
                  </li>
                ))}
              </ol>
            </section>
          )}

          {/* Summary & Highlighting Canvas */}
          <section className="pt-8">
            <div className="flex flex-wrap items-center justify-between gap-3 mb-6">
              <div className="flex items-center gap-2">
                <Highlighter className="w-4 h-4 text-[#1e3a5f]" strokeWidth={1.75} />
                <h2 className="font-serif text-xl font-semibold text-[#16181d]">Summary</h2>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <span className="text-xs text-[#6e7684] mr-1">Select any text to highlight</span>
                <div className="flex items-center gap-1 p-1 bg-[#f4f5f7] rounded-lg" role="group" aria-label="Default highlighter color">
                  {HIGHLIGHT_COLORS.map((color) => {
                    const meta = HIGHLIGHT_COLOR_META[color];
                    const active = defaultColor === color;
                    return (
                      <button
                        key={color}
                        type="button"
                        onClick={() => setDefaultColor(color)}
                        title={`Highlight ink: ${meta.label}`}
                        className={`inline-flex items-center gap-1.5 px-2.5 py-1 text-xs rounded-md transition-colors whitespace-nowrap ${
                          active ? 'bg-white text-[#16181d] font-medium shadow-xs' : 'text-[#525965] hover:text-[#16181d]'
                        }`}
                      >
                        <span className={`w-2.5 h-2.5 rounded-full border ${meta.dotClass}`} />
                        <span className="hidden sm:inline">{meta.label}</span>
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>

            <div className="relative" ref={summaryRef} onMouseUp={handleTextSelection} onTouchEnd={handleTextSelection}>
              {pendingSelection && (
                <div
                  ref={popoverRef}
                  style={{ top: `${Math.max(0, pendingSelection.top - 118)}px`, left: `${pendingSelection.left}px` }}
                  className="absolute z-30 -translate-x-1/2 w-[310px] sm:w-[340px] bg-white border border-[#d6dae2] rounded-xl p-3.5 shadow-lg"
                >
                  <div className="flex items-center justify-between mb-2.5">
                    <div className="flex items-center gap-1.5">
                      {HIGHLIGHT_COLORS.map((color) => {
                        const meta = HIGHLIGHT_COLOR_META[color];
                        const active = pendingColor === color;
                        return (
                          <button
                            key={color}
                            type="button"
                            onClick={() => setPendingColor(color)}
                            className={`inline-flex items-center gap-1 px-2 py-1 text-xs rounded-md border transition-colors ${
                              active
                                ? 'border-[#1e3a5f] bg-[#f4f6fa] text-[#16181d] font-medium'
                                : 'border-transparent hover:bg-[#f4f5f7] text-[#525965]'
                            }`}
                          >
                            <span className={`w-2.5 h-2.5 rounded-full border ${meta.dotClass}`} />
                            {meta.label}
                          </button>
                        );
                      })}
                    </div>
                    <button
                      type="button"
                      onClick={() => setPendingSelection(null)}
                      aria-label="Cancel highlight"
                      className="p-1 text-[#6e7684] hover:text-[#16181d] rounded"
                    >
                      <X className="w-3.5 h-3.5" />
                    </button>
                  </div>

                  <input
                    type="text"
                    value={pendingNote}
                    onChange={(e) => setPendingNote(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter') {
                        e.preventDefault();
                        void handleSaveNewHighlight();
                      }
                    }}
                    maxLength={BLUEPRINT_LIMITS.noteMaxLength}
                    placeholder="Optional recall note..."
                    className="w-full px-3 py-2 text-xs bg-[#f8f9fa] border border-[#e4e7ec] rounded-lg text-[#16181d] placeholder:text-[#98a0ae] focus:outline-none focus:border-[#1e3a5f] mb-2.5"
                  />

                  <button
                    type="button"
                    disabled={savingHighlight}
                    onClick={() => void handleSaveNewHighlight()}
                    className="w-full inline-flex items-center justify-center gap-1.5 px-3 py-2 text-xs font-medium text-white bg-[#1e3a5f] hover:bg-[#152b47] disabled:opacity-60 rounded-lg transition-colors"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    {savingHighlight ? 'Saving...' : 'Save highlight'}
                  </button>
                </div>
              )}

              <div className="summary-prose max-w-[66ch] space-y-5 select-text">
                {paragraphs.map((para) => {
                  const segments = buildParagraphSegments(para, resolved);
                  return (
                    <p key={para.start} data-para-start={para.start}>
                      {segments.map((seg, idx) => {
                        if (!seg.highlight) {
                          return <span key={idx}>{seg.text}</span>;
                        }
                        const h = seg.highlight;
                        const meta = HIGHLIGHT_COLOR_META[h.color];
                        const isActive = activeHighlightId === h.id;
                        const isFlashed = flashedHighlightId === h.id;
                        return (
                          <mark
                            key={`${h.id}-${idx}`}
                            data-highlight-id={h.id}
                            onClick={() => {
                              setActiveHighlightId(h.id);
                              const card = document.querySelector(`[data-note-card="${h.id}"]`);
                              if (card) {
                                card.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
                              }
                            }}
                            title={h.note ? `Note: ${h.note}` : 'Click to edit note or remove highlight'}
                            className={`cursor-pointer rounded-[3px] px-0.5 py-0.5 text-inherit transition-colors ${meta.markClass} ${
                              isActive ? meta.activeMarkClass : ''
                            } ${isFlashed ? 'highlight-flash' : ''}`}
                          >
                            {seg.text}
                          </mark>
                        );
                      })}
                    </p>
                  );
                })}
              </div>
            </div>
          </section>
        </article>

        {/* Right Marginalia Panel */}
        <aside className="lg:col-span-4 lg:sticky lg:top-6 bg-white border border-[#e4e7ec] rounded-xl p-5">
          <div className="flex items-center justify-between gap-2 pb-4 border-b border-[#e4e7ec]">
            <div>
              <h3 className="font-serif text-lg font-semibold text-[#16181d]">Highlights</h3>
              <p className="text-xs tabular-nums text-[#6e7684] mt-0.5">
                {highlights.length} saved {highlights.length === 1 ? 'passage' : 'passages'}
              </p>
            </div>
          </div>

          {highlights.length > 0 && (
            <div className="flex flex-wrap items-center gap-1 py-3 border-b border-[#e4e7ec]">
              <button
                type="button"
                onClick={() => setHighlightFilter('all')}
                className={`px-2.5 py-1 text-xs rounded-md transition-colors ${
                  highlightFilter === 'all'
                    ? 'bg-[#1e3a5f] text-white font-medium'
                    : 'text-[#525965] hover:bg-[#f4f5f7]'
                }`}
              >
                All
              </button>
              {HIGHLIGHT_COLORS.map((color) => {
                const count = highlights.filter((h) => h.color === color).length;
                if (count === 0) return null;
                const meta = HIGHLIGHT_COLOR_META[color];
                return (
                  <button
                    key={color}
                    type="button"
                    onClick={() => setHighlightFilter(color)}
                    className={`inline-flex items-center gap-1.5 px-2 py-1 text-xs rounded-md transition-colors tabular-nums ${
                      highlightFilter === color
                        ? 'bg-[#1e3a5f] text-white font-medium'
                        : 'text-[#525965] hover:bg-[#f4f5f7]'
                    }`}
                  >
                    <span className={`w-2 h-2 rounded-full border ${meta.dotClass}`} />
                    {meta.label} {count}
                  </button>
                );
              })}
            </div>
          )}

          <div className="pt-4 space-y-3 max-h-[65vh] overflow-y-auto">
            {loadingHighlights ? (
              <p className="text-sm text-[#6e7684] py-4">Loading highlights...</p>
            ) : visibleHighlights.length === 0 ? (
              <div className="py-6 text-center">
                <p className="text-sm text-[#525965] mb-1">
                  {highlights.length === 0 ? 'No highlights yet' : 'No highlights in this color'}
                </p>
                <p className="text-xs text-[#6e7684] leading-relaxed">
                  Drag across any sentence in the summary to highlight it and attach a recall note.
                </p>
              </div>
            ) : (
              visibleHighlights.map((h) => {
                const meta = HIGHLIGHT_COLOR_META[h.color];
                const isEditing = editingHighlightId === h.id;
                const isActive = activeHighlightId === h.id;
                const isDetached = detachedIds.has(h.id);

                return (
                  <div
                    key={h.id}
                    data-note-card={h.id}
                    className={`rounded-lg border p-3.5 transition-colors ${
                      isActive ? 'border-[#1e3a5f] bg-[#f8faff]' : 'border-[#e4e7ec] bg-[#fafbfc]'
                    }`}
                  >
                    <button
                      type="button"
                      onClick={() => handleJumpToHighlight(h.id)}
                      className="w-full text-left group"
                    >
                      <div className="flex items-center justify-between gap-2 text-[11px] text-[#6e7684] mb-2">
                        <span className="inline-flex items-center gap-1.5">
                          <span className={`w-2 h-2 rounded-full border ${meta.dotClass}`} />
                          {meta.label}
                          {isDetached && (
                            <>
                              <span aria-hidden="true">·</span>
                              <span>From earlier summary</span>
                            </>
                          )}
                        </span>
                      </div>
                      <p className="font-serif text-sm leading-relaxed text-[#16181d] group-hover:text-[#1e3a5f] transition-colors">
                        “{h.quote}”
                      </p>
                    </button>

                    {!isEditing ? (
                      <div className="mt-2.5 pt-2.5 border-t border-[#e4e7ec]/80">
                        {h.note && <p className="text-xs text-[#525965] leading-relaxed mb-2">{h.note}</p>}
                        <div className="flex items-center justify-end gap-3 text-xs">
                          <button
                            type="button"
                            onClick={() => startEditingHighlight(h)}
                            className="text-[#525965] hover:text-[#1e3a5f] transition-colors"
                          >
                            {h.note ? 'Edit note' : 'Add note'}
                          </button>
                          <button
                            type="button"
                            onClick={() => void onDeleteHighlight(h.id)}
                            className="text-[#6e7684] hover:text-rose-600 transition-colors"
                          >
                            Remove
                          </button>
                        </div>
                      </div>
                    ) : (
                      <div className="mt-3 pt-2.5 border-t border-[#e4e7ec] space-y-2.5">
                        <div className="flex flex-wrap items-center gap-1">
                          {HIGHLIGHT_COLORS.map((color) => {
                            const cm = HIGHLIGHT_COLOR_META[color];
                            return (
                              <button
                                key={color}
                                type="button"
                                onClick={() => setEditColorDraft(color)}
                                className={`inline-flex items-center gap-1 px-2 py-1 text-[11px] rounded border transition-colors ${
                                  editColorDraft === color
                                    ? 'border-[#1e3a5f] bg-white font-medium text-[#16181d]'
                                    : 'border-transparent text-[#525965] hover:bg-white'
                                }`}
                              >
                                <span className={`w-2 h-2 rounded-full border ${cm.dotClass}`} />
                                {cm.label}
                              </button>
                            );
                          })}
                        </div>
                        <textarea
                          rows={2}
                          value={editNoteDraft}
                          onChange={(e) => setEditNoteDraft(e.target.value)}
                          maxLength={BLUEPRINT_LIMITS.noteMaxLength}
                          placeholder="Add a personal note..."
                          className="w-full px-2.5 py-2 text-xs bg-white border border-[#e4e7ec] rounded-lg text-[#16181d] focus:outline-none focus:border-[#1e3a5f] resize-none"
                        />
                        <div className="flex items-center justify-end gap-2">
                          <button
                            type="button"
                            onClick={() => setEditingHighlightId(null)}
                            className="px-2.5 py-1 text-xs text-[#525965] hover:text-[#16181d]"
                          >
                            Cancel
                          </button>
                          <button
                            type="button"
                            onClick={() => void handleSaveEditedHighlight(h.id)}
                            className="px-3 py-1 text-xs font-medium text-white bg-[#1e3a5f] hover:bg-[#152b47] rounded-md"
                          >
                            Save
                          </button>
                        </div>
                      </div>
                    )}
                  </div>
                );
              })
            )}
          </div>
        </aside>
      </div>
    </div>
  );
}
