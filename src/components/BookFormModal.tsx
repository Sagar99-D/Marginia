import { useEffect, useState } from 'react';
import { Plus, Trash2, X } from 'lucide-react';
import {
  BLUEPRINT_LIMITS,
  COVER_KEYS,
  SUGGESTED_TOPICS,
  validateBookInput,
  type Book,
  type BookFormInput,
  type CoverKey,
} from '../types/library';
import { BookCover } from './BookCover';

const COVER_LABELS: Record<CoverKey, string> = {
  habits: 'Ripples',
  systems: 'Blocks',
  craft: 'Paper',
  ideas: 'Compass',
  slate: 'Slate',
  forest: 'Forest',
  indigo: 'Indigo',
  stone: 'Stone',
};

interface BookFormModalProps {
  open: boolean;
  editingBook: Book | null;
  saving: boolean;
  onClose: () => void;
  onSubmit: (input: BookFormInput) => Promise<void>;
}

export function BookFormModal({ open, editingBook, saving, onClose, onSubmit }: BookFormModalProps) {
  const [title, setTitle] = useState('');
  const [author, setAuthor] = useState('');
  const [topic, setTopic] = useState('Habits');
  const [yearRead, setYearRead] = useState(String(new Date().getFullYear()));
  const [summary, setSummary] = useState('');
  const [keyPoints, setKeyPoints] = useState<string[]>(['']);
  const [coverKey, setCoverKey] = useState<CoverKey>('slate');
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!open) return;
    if (editingBook) {
      setTitle(editingBook.title);
      setAuthor(editingBook.author);
      setTopic(editingBook.topic);
      setYearRead(String(editingBook.yearRead));
      setSummary(editingBook.summary);
      setKeyPoints(editingBook.keyPoints.length > 0 ? editingBook.keyPoints : ['']);
      setCoverKey(editingBook.coverKey);
    } else {
      setTitle('');
      setAuthor('');
      setTopic('Habits');
      setYearRead(String(new Date().getFullYear()));
      setSummary('');
      setKeyPoints(['']);
      setCoverKey('slate');
    }
    setError(null);
  }, [open, editingBook]);

  useEffect(() => {
    if (!open) return;
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [open, onClose]);

  if (!open) return null;

  const handlePointChange = (index: number, value: string) => {
    setKeyPoints((prev) => prev.map((item, i) => (i === index ? value : item)));
  };

  const handleAddPoint = () => {
    if (keyPoints.length >= BLUEPRINT_LIMITS.keyPointsMaxCount) return;
    setKeyPoints((prev) => [...prev, '']);
  };

  const handleRemovePoint = (index: number) => {
    setKeyPoints((prev) => (prev.length <= 1 ? [''] : prev.filter((_, i) => i !== index)));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const input: BookFormInput = {
      title,
      author,
      topic,
      yearRead: Number(yearRead),
      summary,
      keyPoints: keyPoints.map((p) => p.trim()).filter(Boolean),
      coverKey,
    };
    const validationError = validateBookInput(input);
    if (validationError) {
      setError(validationError);
      return;
    }
    setError(null);
    try {
      await onSubmit(input);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not save book. Please try again.');
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4 sm:p-6 overflow-y-auto"
      role="dialog"
      aria-modal="true"
      aria-labelledby="book-modal-title"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="w-full max-w-3xl bg-white border border-[#e4e7ec] rounded-xl overflow-hidden my-auto">
        <div className="flex items-center justify-between px-6 py-4 border-b border-[#e4e7ec]">
          <h2 id="book-modal-title" className="font-serif text-xl font-semibold text-[#16181d]">
            {editingBook ? 'Edit book summary' : 'Add a book'}
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close modal"
            className="p-2 text-[#525965] hover:text-[#16181d] rounded-lg hover:bg-[#f1f3f6] transition-colors"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-6 max-h-[82vh] overflow-y-auto space-y-6">
          {error && (
            <p
              role="alert"
              className="text-sm text-rose-700 bg-rose-50 border border-rose-200 rounded-lg px-4 py-2.5"
            >
              {error}
            </p>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label htmlFor="book-title" className="block text-xs font-medium text-[#525965] mb-1.5">
                Book title
              </label>
              <input
                id="book-title"
                type="text"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                maxLength={BLUEPRINT_LIMITS.titleMaxLength}
                placeholder="e.g. Deep Work"
                required
                className="w-full px-3.5 py-2.5 text-sm bg-white border border-[#e4e7ec] rounded-lg text-[#16181d] placeholder:text-[#98a0ae] focus:outline-none focus:border-[#1e3a5f]"
              />
            </div>

            <div>
              <label htmlFor="book-author" className="block text-xs font-medium text-[#525965] mb-1.5">
                Author
              </label>
              <input
                id="book-author"
                type="text"
                value={author}
                onChange={(e) => setAuthor(e.target.value)}
                maxLength={BLUEPRINT_LIMITS.authorMaxLength}
                placeholder="e.g. Cal Newport"
                required
                className="w-full px-3.5 py-2.5 text-sm bg-white border border-[#e4e7ec] rounded-lg text-[#16181d] placeholder:text-[#98a0ae] focus:outline-none focus:border-[#1e3a5f]"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div className="sm:col-span-2">
              <label htmlFor="book-topic" className="block text-xs font-medium text-[#525965] mb-1.5">
                Topic
              </label>
              <input
                id="book-topic"
                type="text"
                value={topic}
                onChange={(e) => setTopic(e.target.value)}
                maxLength={BLUEPRINT_LIMITS.topicMaxLength}
                placeholder="e.g. Focus, Habits, History"
                required
                className="w-full px-3.5 py-2.5 text-sm bg-white border border-[#e4e7ec] rounded-lg text-[#16181d] placeholder:text-[#98a0ae] focus:outline-none focus:border-[#1e3a5f]"
              />
              <div className="flex flex-wrap gap-1.5 mt-2">
                {SUGGESTED_TOPICS.map((item) => (
                  <button
                    key={item}
                    type="button"
                    onClick={() => setTopic(item)}
                    className={`px-2.5 py-1 text-xs rounded-md transition-colors whitespace-nowrap ${
                      topic === item
                        ? 'bg-[#1e3a5f] text-white'
                        : 'bg-[#f1f3f6] text-[#525965] hover:text-[#16181d]'
                    }`}
                  >
                    {item}
                  </button>
                ))}
              </div>
            </div>

            <div>
              <label htmlFor="book-year" className="block text-xs font-medium text-[#525965] mb-1.5">
                Year read
              </label>
              <input
                id="book-year"
                type="number"
                min={BLUEPRINT_LIMITS.yearMin}
                max={BLUEPRINT_LIMITS.yearMax}
                value={yearRead}
                onChange={(e) => setYearRead(e.target.value)}
                required
                className="w-full px-3.5 py-2.5 text-sm tabular-nums bg-white border border-[#e4e7ec] rounded-lg text-[#16181d] focus:outline-none focus:border-[#1e3a5f]"
              />
            </div>
          </div>

          <div>
            <div className="flex items-center justify-between mb-1.5">
              <label htmlFor="book-summary" className="text-xs font-medium text-[#525965]">
                Book summary
              </label>
              <span className="text-xs tabular-nums text-[#6e7684]">
                {summary.length.toLocaleString()} / {BLUEPRINT_LIMITS.summaryMaxLength.toLocaleString()}
              </span>
            </div>
            <textarea
              id="book-summary"
              rows={7}
              value={summary}
              onChange={(e) => setSummary(e.target.value)}
              maxLength={BLUEPRINT_LIMITS.summaryMaxLength}
              placeholder="Write the main ideas and chapters in your own words. Leave a blank line between paragraphs so it reads comfortably."
              required
              className="w-full px-3.5 py-3 text-sm leading-relaxed bg-white border border-[#e4e7ec] rounded-lg text-[#16181d] placeholder:text-[#98a0ae] focus:outline-none focus:border-[#1e3a5f] resize-y"
            />
          </div>

          <div>
            <div className="flex items-center justify-between mb-2">
              <span className="text-xs font-medium text-[#525965]">
                Important points ({keyPoints.length}/{BLUEPRINT_LIMITS.keyPointsMaxCount})
              </span>
              {keyPoints.length < BLUEPRINT_LIMITS.keyPointsMaxCount && (
                <button
                  type="button"
                  onClick={handleAddPoint}
                  className="inline-flex items-center gap-1 text-xs font-medium text-[#1e3a5f] hover:underline whitespace-nowrap"
                >
                  <Plus className="w-3.5 h-3.5" />
                  Add point
                </button>
              )}
            </div>
            <div className="space-y-2">
              {keyPoints.map((point, index) => (
                <div key={index} className="flex items-center gap-2">
                  <span className="w-6 text-xs tabular-nums text-[#6e7684] text-right shrink-0">
                    {String(index + 1).padStart(2, '0')}.
                  </span>
                  <input
                    type="text"
                    value={point}
                    onChange={(e) => handlePointChange(index, e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter' && index === keyPoints.length - 1) {
                        e.preventDefault();
                        handleAddPoint();
                      }
                    }}
                    maxLength={BLUEPRINT_LIMITS.keyPointMaxLength}
                    placeholder="Key takeaway to remember later..."
                    className="flex-1 px-3 py-2 text-sm bg-white border border-[#e4e7ec] rounded-lg text-[#16181d] placeholder:text-[#98a0ae] focus:outline-none focus:border-[#1e3a5f]"
                  />
                  <button
                    type="button"
                    onClick={() => handleRemovePoint(index)}
                    aria-label={`Remove point ${index + 1}`}
                    className="p-2 text-[#6e7684] hover:text-rose-600 rounded-lg hover:bg-rose-50 transition-colors shrink-0"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              ))}
            </div>
          </div>

          <div>
            <span className="block text-xs font-medium text-[#525965] mb-2">Cover style</span>
            <div className="grid grid-cols-4 sm:grid-cols-8 gap-2.5">
              {COVER_KEYS.map((key) => {
                const selected = coverKey === key;
                return (
                  <button
                    key={key}
                    type="button"
                    onClick={() => setCoverKey(key)}
                    className={`group flex flex-col items-center gap-1.5 rounded-lg p-1 transition-all focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1e3a5f] ${
                      selected ? 'ring-2 ring-[#1e3a5f] bg-[#f1f4f8]' : 'hover:bg-[#f4f5f7]'
                    }`}
                  >
                    <div className="w-full">
                      <BookCover
                        title={title || 'Title'}
                        author={author || 'Author'}
                        topic={topic || 'Topic'}
                        coverKey={key}
                        compact
                      />
                    </div>
                    <span className={`text-[11px] truncate max-w-full ${selected ? 'font-semibold text-[#1e3a5f]' : 'text-[#6e7684]'}`}>
                      {COVER_LABELS[key]}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>

          <div className="flex items-center justify-end gap-3 pt-4 border-t border-[#e4e7ec]">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 text-sm font-medium text-[#525965] hover:text-[#16181d] hover:bg-[#f1f3f6] rounded-lg transition-colors whitespace-nowrap"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={saving}
              className="px-5 py-2 text-sm font-medium text-white bg-[#1e3a5f] hover:bg-[#152b47] disabled:opacity-60 rounded-lg transition-colors whitespace-nowrap"
            >
              {saving ? 'Saving...' : editingBook ? 'Save changes' : 'Save book'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
