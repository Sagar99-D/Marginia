import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { onAuthStateChanged, signOut, type User } from 'firebase/auth';
import { Bookmark, Plus, Search, X } from 'lucide-react';
import { BookCover } from './components/BookCover';
import { BookFormModal } from './components/BookFormModal';
import { BookReader } from './components/BookReader';
import { ErrorBoundary } from './components/ErrorBoundary';
import { HighlightsVault } from './components/HighlightsVault';
import { LandingView } from './components/LandingView';
import { RecallView } from './components/RecallView';
import { auth, getAuthErrorMessage, signInWithGoogle } from './lib/firebase';
import {
  createBook,
  createHighlight,
  deleteBookWithHighlights,
  deleteHighlight,
  ensureUserProfile,
  fetchAllUserHighlights,
  fetchBookHighlights,
  fetchUserBooks,
  markBookReviewed,
  seedSampleBooksOnce,
  toggleBookFavorite,
  updateBook,
  updateHighlight,
} from './lib/libraryService';
import {
  formatRelativeDate,
  type AppView,
  type Book,
  type BookFormInput,
  type Highlight,
  type HighlightColor,
  type UserProfile,
} from './types/library';

type SortOption = 'recent' | 'reviewed' | 'title' | 'highlights';

function MarginiaApp() {
  const [authReady, setAuthReady] = useState(false);
  const [user, setUser] = useState<User | null>(null);
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [signingIn, setSigningIn] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);
  const [authShowNewTabHint, setAuthShowNewTabHint] = useState(false);

  const [books, setBooks] = useState<Book[]>([]);
  const [allHighlights, setAllHighlights] = useState<Highlight[]>([]);
  const [loadingLibrary, setLoadingLibrary] = useState(false);
  const [seeding, setSeeding] = useState(false);

  const [view, setView] = useState<AppView>('library');
  const [selectedBookId, setSelectedBookId] = useState<string | null>(null);
  const [focusHighlightId, setFocusHighlightId] = useState<string | null>(null);
  const [bookHighlights, setBookHighlights] = useState<Highlight[]>([]);
  const [loadingBookHighlights, setLoadingBookHighlights] = useState(false);

  const [searchQuery, setSearchQuery] = useState('');
  const [activeTopic, setActiveTopic] = useState<string>('all');
  const [sortBy, setSortBy] = useState<SortOption>('recent');

  const [modalOpen, setModalOpen] = useState(false);
  const [editingBook, setEditingBook] = useState<Book | null>(null);
  const [savingBook, setSavingBook] = useState(false);
  const [bannerError, setBannerError] = useState<string | null>(null);

  const searchInputRef = useRef<HTMLInputElement>(null);

  const loadLibrary = useCallback(async (uid: string, displayName: string | null) => {
    setLoadingLibrary(true);
    setBannerError(null);
    try {
      const [userProf, userBooks] = await Promise.all([
        ensureUserProfile(uid, displayName),
        fetchUserBooks(uid),
      ]);
      const highlightsList = await fetchAllUserHighlights(uid, userBooks);
      setProfile(userProf);
      setBooks(userBooks);
      setAllHighlights(highlightsList);
    } catch (err) {
      setBannerError(err instanceof Error ? err.message : 'Unable to load your reading library.');
    } finally {
      setLoadingLibrary(false);
    }
  }, []);

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, (nextUser) => {
      setUser(nextUser);
      setAuthReady(true);
      if (nextUser) {
        void loadLibrary(nextUser.uid, nextUser.displayName);
      } else {
        setProfile(null);
        setBooks([]);
        setAllHighlights([]);
        setSelectedBookId(null);
        setBookHighlights([]);
      }
    });
    return unsubscribe;
  }, [loadLibrary]);

  useEffect(() => {
    if (!user || !selectedBookId) {
      setBookHighlights([]);
      return;
    }
    let cancelled = false;
    setLoadingBookHighlights(true);
    void fetchBookHighlights(user.uid, selectedBookId)
      .then((list) => {
        if (!cancelled) setBookHighlights(list);
      })
      .catch((err) => {
        if (!cancelled) {
          setBannerError(err instanceof Error ? err.message : 'Could not load highlights for this book.');
        }
      })
      .finally(() => {
        if (!cancelled) setLoadingBookHighlights(false);
      });
    return () => {
      cancelled = true;
    };
  }, [user, selectedBookId]);

  useEffect(() => {
    const handleShortcut = (e: KeyboardEvent) => {
      if (
        e.key === '/' &&
        !modalOpen &&
        !selectedBookId &&
        document.activeElement?.tagName !== 'INPUT' &&
        document.activeElement?.tagName !== 'TEXTAREA' &&
        document.activeElement?.tagName !== 'SELECT'
      ) {
        e.preventDefault();
        searchInputRef.current?.focus();
      }
    };
    window.addEventListener('keydown', handleShortcut);
    return () => window.removeEventListener('keydown', handleShortcut);
  }, [modalOpen, selectedBookId]);

  const handleSignIn = async () => {
    setSigningIn(true);
    setAuthError(null);
    setAuthShowNewTabHint(false);
    try {
      await signInWithGoogle();
    } catch (err) {
      const formatted = getAuthErrorMessage(err);
      if (formatted) {
        setAuthError(formatted.message);
        setAuthShowNewTabHint(formatted.showNewTabHint);
      }
    } finally {
      setSigningIn(false);
    }
  };

  const handleSignOut = async () => {
    await signOut(auth);
    setView('library');
    setSelectedBookId(null);
    setSearchQuery('');
    setActiveTopic('all');
  };

  const selectedBook = useMemo(
    () => books.find((b) => b.id === selectedBookId) ?? null,
    [books, selectedBookId],
  );

  const topics = useMemo(() => {
    const counts = new Map<string, number>();
    books.forEach((b) => counts.set(b.topic, (counts.get(b.topic) ?? 0) + 1));
    return Array.from(counts.entries()).sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]));
  }, [books]);

  const highlightsByBook = useMemo(() => {
    const map = new Map<string, Highlight[]>();
    allHighlights.forEach((h) => {
      const arr = map.get(h.bookId) ?? [];
      arr.push(h);
      map.set(h.bookId, arr);
    });
    return map;
  }, [allHighlights]);

  const visibleBooks = useMemo(() => {
    const base = view === 'favorites' ? books.filter((b) => b.isFavorite) : books;
    const q = searchQuery.trim().toLowerCase();

    const filtered = base.filter((book) => {
      if (activeTopic !== 'all' && book.topic !== activeTopic) return false;
      if (!q) return true;
      const bHighlights = highlightsByBook.get(book.id) ?? [];
      return (
        book.title.toLowerCase().includes(q) ||
        book.author.toLowerCase().includes(q) ||
        book.topic.toLowerCase().includes(q) ||
        book.summary.toLowerCase().includes(q) ||
        book.keyPoints.some((pt) => pt.toLowerCase().includes(q)) ||
        bHighlights.some(
          (h) => h.quote.toLowerCase().includes(q) || h.note.toLowerCase().includes(q),
        )
      );
    });

    return [...filtered].sort((a, b) => {
      if (sortBy === 'title') return a.title.localeCompare(b.title);
      if (sortBy === 'highlights') return b.highlightCount - a.highlightCount;
      if (sortBy === 'reviewed') {
        return (a.lastReviewedAt?.toMillis() ?? 0) - (b.lastReviewedAt?.toMillis() ?? 0);
      }
      return (b.updatedAt?.toMillis() ?? 0) - (a.updatedAt?.toMillis() ?? 0);
    });
  }, [books, view, searchQuery, activeTopic, sortBy, highlightsByBook]);

  const handleLoadSamples = async () => {
    if (!user) return;
    setSeeding(true);
    setBannerError(null);
    try {
      await seedSampleBooksOnce(user.uid);
      await loadLibrary(user.uid, user.displayName);
    } catch (err) {
      setBannerError(err instanceof Error ? err.message : 'Unable to load sample books.');
    } finally {
      setSeeding(false);
    }
  };

  const handleSaveBook = async (input: BookFormInput) => {
    if (!user) return;
    setSavingBook(true);
    try {
      if (editingBook) {
        await updateBook(editingBook.id, input);
        const refreshed = await fetchUserBooks(user.uid);
        setBooks(refreshed);
      } else {
        const created = await createBook(user.uid, input);
        setBooks((prev) => [created, ...prev]);
        setSelectedBookId(created.id);
      }
      setModalOpen(false);
      setEditingBook(null);
    } finally {
      setSavingBook(false);
    }
  };

  const handleToggleFavorite = async (book: Book) => {
    const nextVal = !book.isFavorite;
    setBooks((prev) => prev.map((b) => (b.id === book.id ? { ...b, isFavorite: nextVal } : b)));
    try {
      await toggleBookFavorite(book.id, nextVal);
    } catch (err) {
      setBooks((prev) => prev.map((b) => (b.id === book.id ? { ...b, isFavorite: !nextVal } : b)));
      setBannerError(err instanceof Error ? err.message : 'Could not update pin state.');
    }
  };

  const handleMarkReviewed = async (bookId: string) => {
    if (!user) return;
    await markBookReviewed(bookId);
    const refreshed = await fetchUserBooks(user.uid);
    setBooks(refreshed);
  };

  const handleDeleteBook = async (bookId: string) => {
    if (!user) return;
    await deleteBookWithHighlights(user.uid, bookId);
    setBooks((prev) => prev.filter((b) => b.id !== bookId));
    setAllHighlights((prev) => prev.filter((h) => h.bookId !== bookId));
    setSelectedBookId(null);
  };

  const handleAddHighlight = async (params: {
    quote: string;
    startOffset: number;
    endOffset: number;
    color: HighlightColor;
    note: string;
  }) => {
    if (!user || !selectedBook) return;
    const created = await createHighlight(user.uid, selectedBook, params);
    setBookHighlights((prev) => [...prev, created].sort((a, b) => a.startOffset - b.startOffset));
    setAllHighlights((prev) => [created, ...prev]);
    setBooks((prev) =>
      prev.map((b) =>
        b.id === selectedBook.id ? { ...b, highlightCount: b.highlightCount + 1 } : b,
      ),
    );
  };

  const handleUpdateHighlight = async (highlightId: string, color: HighlightColor, note: string) => {
    if (!selectedBook) return;
    await updateHighlight(selectedBook.id, highlightId, color, note);
    setBookHighlights((prev) =>
      prev.map((h) => (h.id === highlightId ? { ...h, color, note } : h)),
    );
    setAllHighlights((prev) =>
      prev.map((h) => (h.id === highlightId ? { ...h, color, note } : h)),
    );
  };

  const handleDeleteHighlight = async (highlightId: string) => {
    if (!selectedBook) return;
    await deleteHighlight(selectedBook, highlightId);
    setBookHighlights((prev) => prev.filter((h) => h.id !== highlightId));
    setAllHighlights((prev) => prev.filter((h) => h.id !== highlightId));
    setBooks((prev) =>
      prev.map((b) =>
        b.id === selectedBook.id
          ? { ...b, highlightCount: Math.max(0, b.highlightCount - 1) }
          : b,
      ),
    );
  };

  if (!authReady) {
    return (
      <div className="min-h-screen bg-[#f8f9fa] flex items-center justify-center">
        <p className="font-serif text-lg text-[#525965]">Opening Marginia...</p>
      </div>
    );
  }

  if (!user) {
    return (
      <LandingView
        onSignIn={() => void handleSignIn()}
        signingIn={signingIn}
        authError={authError}
        showNewTabHint={authShowNewTabHint}
      />
    );
  }

  const navItems: Array<{ id: AppView; label: string }> = [
    { id: 'library', label: 'Library' },
    { id: 'highlights', label: 'Highlights' },
    { id: 'recall', label: 'Recall' },
    { id: 'favorites', label: 'Favorites' },
  ];

  return (
    <div className="min-h-screen bg-[#f8f9fa] flex flex-col">
      {/* 3-Zone Top Bar */}
      <header className="w-full border-b border-[#e4e7ec] bg-[#f8f9fa]">
        <div className="max-w-[1280px] mx-auto px-6 sm:px-10 h-16 flex items-center justify-between gap-8">
          <button
            type="button"
            onClick={() => {
              setSelectedBookId(null);
              setView('library');
            }}
            className="font-serif text-xl font-semibold tracking-tight text-[#16181d] whitespace-nowrap shrink-0"
          >
            Marginia
          </button>

          <nav className="hidden md:flex items-center gap-7 text-sm font-medium" aria-label="Main navigation">
            {navItems.map((item) => {
              const active = !selectedBook && view === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => {
                    setSelectedBookId(null);
                    setView(item.id);
                  }}
                  className={`py-1 border-b-2 transition-colors whitespace-nowrap shrink-0 ${
                    active
                      ? 'border-[#1e3a5f] text-[#16181d]'
                      : 'border-transparent text-[#525965] hover:text-[#16181d]'
                  }`}
                >
                  {item.label}
                </button>
              );
            })}
          </nav>

          <button
            type="button"
            onClick={() => {
              setEditingBook(null);
              setModalOpen(true);
            }}
            className="inline-flex items-center gap-1.5 px-4 py-2 text-sm font-medium text-white bg-[#1e3a5f] hover:bg-[#152b47] rounded-lg transition-colors whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1e3a5f]"
          >
            <Plus className="w-4 h-4" />
            Add book
          </button>
        </div>

        {/* Mobile navigation row */}
        <nav
          className="md:hidden border-t border-[#eef0f3] px-6 py-2 flex items-center gap-5 overflow-x-auto text-sm font-medium"
          aria-label="Mobile navigation"
        >
          {navItems.map((item) => {
            const active = !selectedBook && view === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => {
                  setSelectedBookId(null);
                  setView(item.id);
                }}
                className={`py-1 border-b-2 transition-colors whitespace-nowrap shrink-0 ${
                  active
                    ? 'border-[#1e3a5f] text-[#16181d]'
                    : 'border-transparent text-[#525965]'
                }`}
              >
                {item.label}
              </button>
            );
          })}
        </nav>
      </header>

      <main className="flex-1 w-full max-w-[1280px] mx-auto px-6 sm:px-10 py-8 sm:py-10">
        {bannerError && (
          <div
            role="alert"
            className="mb-6 text-sm text-rose-700 bg-rose-50 border border-rose-200 rounded-lg px-4 py-3 flex items-center justify-between gap-4"
          >
            <span>{bannerError}</span>
            <button type="button" onClick={() => setBannerError(null)} aria-label="Dismiss error">
              <X className="w-4 h-4" />
            </button>
          </div>
        )}

        {selectedBook ? (
          <BookReader
            book={selectedBook}
            highlights={bookHighlights}
            loadingHighlights={loadingBookHighlights}
            focusHighlightId={focusHighlightId}
            onClearFocusHighlight={() => setFocusHighlightId(null)}
            onBack={() => setSelectedBookId(null)}
            onEditBook={() => {
              setEditingBook(selectedBook);
              setModalOpen(true);
            }}
            onToggleFavorite={() => handleToggleFavorite(selectedBook)}
            onMarkReviewed={() => handleMarkReviewed(selectedBook.id)}
            onDeleteBook={() => handleDeleteBook(selectedBook.id)}
            onAddHighlight={handleAddHighlight}
            onUpdateHighlight={handleUpdateHighlight}
            onDeleteHighlight={handleDeleteHighlight}
          />
        ) : view === 'highlights' ? (
          <HighlightsVault
            books={books}
            highlights={allHighlights}
            loading={loadingLibrary}
            onOpenHighlight={(bookId, highlightId) => {
              setSelectedBookId(bookId);
              setFocusHighlightId(highlightId);
            }}
          />
        ) : view === 'recall' ? (
          <RecallView
            books={books}
            allHighlights={allHighlights}
            onOpenBook={(bookId) => setSelectedBookId(bookId)}
            onMarkReviewed={handleMarkReviewed}
          />
        ) : (
          <div className="space-y-7">
            {/* Workspace heading & Search bar */}
            <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-5 pb-6 border-b border-[#e4e7ec]">
              <div>
                <h1 className="font-serif text-3xl sm:text-[34px] font-semibold tracking-tight text-[#16181d]">
                  {view === 'favorites' ? 'Favorites' : 'Your library'}
                </h1>
                <p className="text-sm text-[#525965] mt-1 tabular-nums">
                  {books.length} {books.length === 1 ? 'book' : 'books'}
                  <span aria-hidden="true"> · </span>
                  {allHighlights.length} {allHighlights.length === 1 ? 'highlight' : 'highlights'}
                  <span aria-hidden="true"> · </span>
                  {topics.length} {topics.length === 1 ? 'topic' : 'topics'}
                </p>
              </div>

              <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3 w-full lg:w-auto">
                <div className="relative flex-1 sm:w-[340px]">
                  <Search className="w-4 h-4 text-[#6e7684] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                  <input
                    ref={searchInputRef}
                    type="search"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    placeholder="Search title, topic, summary, or highlight..."
                    aria-label="Search books by title, topic, summary, or highlight"
                    className="w-full pl-10 pr-9 py-2.5 text-sm bg-white border border-[#e4e7ec] rounded-lg text-[#16181d] placeholder:text-[#8f97a6] focus:outline-none focus:border-[#1e3a5f]"
                  />
                  {searchQuery && (
                    <button
                      type="button"
                      onClick={() => setSearchQuery('')}
                      aria-label="Clear search"
                      className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1 text-[#6e7684] hover:text-[#16181d]"
                    >
                      <X className="w-3.5 h-3.5" />
                    </button>
                  )}
                </div>

                <select
                  value={sortBy}
                  onChange={(e) => setSortBy(e.target.value as SortOption)}
                  aria-label="Sort books"
                  className="px-3.5 py-2.5 text-sm bg-white border border-[#e4e7ec] rounded-lg text-[#16181d] focus:outline-none focus:border-[#1e3a5f]"
                >
                  <option value="recent">Recently updated</option>
                  <option value="reviewed">Least recently reviewed</option>
                  <option value="title">Title A–Z</option>
                  <option value="highlights">Most highlights</option>
                </select>
              </div>
            </div>

            {/* Topic filter tabs */}
            {topics.length > 0 && (
              <div className="flex items-center gap-1.5 overflow-x-auto pb-1">
                <button
                  type="button"
                  onClick={() => setActiveTopic('all')}
                  className={`px-3 py-1.5 text-xs rounded-md transition-colors whitespace-nowrap shrink-0 tabular-nums ${
                    activeTopic === 'all'
                      ? 'bg-[#1e3a5f] text-white font-medium'
                      : 'bg-[#eef0f3] text-[#525965] hover:text-[#16181d]'
                  }`}
                >
                  All topics {books.length}
                </button>
                {topics.map(([topicName, count]) => (
                  <button
                    key={topicName}
                    type="button"
                    onClick={() => setActiveTopic(topicName)}
                    className={`px-3 py-1.5 text-xs rounded-md transition-colors whitespace-nowrap shrink-0 tabular-nums ${
                      activeTopic === topicName
                        ? 'bg-[#1e3a5f] text-white font-medium'
                        : 'bg-[#eef0f3] text-[#525965] hover:text-[#16181d]'
                    }`}
                  >
                    {topicName} {count}
                  </button>
                ))}
              </div>
            )}

            {/* Loading / Empty / Book Grid */}
            {loadingLibrary ? (
              <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-6">
                {Array.from({ length: 4 }).map((_, i) => (
                  <div key={i} className="space-y-3 animate-pulse">
                    <div className="aspect-[3/4] rounded-lg bg-[#e8ebef]" />
                    <div className="h-4 w-3/4 rounded bg-[#e8ebef]" />
                    <div className="h-3 w-1/2 rounded bg-[#e8ebef]" />
                  </div>
                ))}
              </div>
            ) : books.length === 0 ? (
              <div className="bg-white border border-[#e4e7ec] rounded-xl p-10 sm:p-14 text-center">
                <h2 className="font-serif text-2xl font-semibold text-[#16181d] mb-2">
                  Start your reading archive
                </h2>
                <p className="text-sm text-[#525965] max-w-md mx-auto leading-relaxed mb-7">
                  Save the summary and key takeaways of a book you have finished, or load four example books to try
                  out highlighting and search right away.
                </p>
                <div className="flex flex-wrap items-center justify-center gap-3">
                  <button
                    type="button"
                    onClick={() => {
                      setEditingBook(null);
                      setModalOpen(true);
                    }}
                    className="inline-flex items-center gap-1.5 px-5 py-2.5 text-sm font-medium text-white bg-[#1e3a5f] hover:bg-[#152b47] rounded-lg transition-colors whitespace-nowrap"
                  >
                    <Plus className="w-4 h-4" />
                    Add your first book
                  </button>
                  {!profile?.seededSampleBooks && (
                    <button
                      type="button"
                      disabled={seeding}
                      onClick={() => void handleLoadSamples()}
                      className="px-5 py-2.5 text-sm font-medium text-[#16181d] bg-white border border-[#e4e7ec] hover:bg-[#f4f5f7] disabled:opacity-60 rounded-lg transition-colors whitespace-nowrap"
                    >
                      {seeding ? 'Loading samples...' : 'Load 4 sample books'}
                    </button>
                  )}
                </div>
              </div>
            ) : visibleBooks.length === 0 ? (
              <div className="bg-white border border-[#e4e7ec] rounded-xl p-10 text-center">
                <p className="font-serif text-xl text-[#16181d] mb-2">
                  {view === 'favorites' ? 'No pinned books yet' : 'No matching books found'}
                </p>
                <p className="text-sm text-[#525965] mb-5">
                  {view === 'favorites'
                    ? 'Open any book and pin it to keep it close for frequent review.'
                    : 'Try another title, author, topic, or clear your search filter.'}
                </p>
                {(searchQuery || activeTopic !== 'all') && (
                  <button
                    type="button"
                    onClick={() => {
                      setSearchQuery('');
                      setActiveTopic('all');
                    }}
                    className="px-4 py-2 text-xs font-medium text-[#16181d] bg-[#f1f3f6] hover:bg-[#e5e8ed] rounded-lg transition-colors"
                  >
                    Clear filters
                  </button>
                )}
              </div>
            ) : (
              <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-x-6 gap-y-9">
                {visibleBooks.map((book) => (
                  <article key={book.id} className="group flex flex-col">
                    <div className="relative mb-3">
                      <button
                        type="button"
                        onClick={() => setSelectedBookId(book.id)}
                        className="block w-full text-left rounded-lg focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1e3a5f]"
                        aria-label={`Open ${book.title} by ${book.author}`}
                      >
                        <BookCover
                          title={book.title}
                          author={book.author}
                          topic={book.topic}
                          coverKey={book.coverKey}
                        />
                      </button>

                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          void handleToggleFavorite(book);
                        }}
                        aria-label={book.isFavorite ? `Unpin ${book.title}` : `Pin ${book.title}`}
                        className={`absolute top-2.5 right-2.5 p-2 rounded-lg border transition-opacity ${
                          book.isFavorite
                            ? 'bg-white/95 border-[#d6dae2] text-[#1e3a5f] opacity-100'
                            : 'bg-white/90 border-[#e4e7ec] text-[#525965] opacity-0 group-hover:opacity-100 focus:opacity-100'
                        }`}
                      >
                        <Bookmark className="w-3.5 h-3.5" fill={book.isFavorite ? 'currentColor' : 'none'} />
                      </button>
                    </div>

                    <button
                      type="button"
                      onClick={() => setSelectedBookId(book.id)}
                      className="text-left flex flex-col gap-1 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1e3a5f] rounded"
                    >
                      <h2 className="font-serif text-lg font-semibold leading-snug text-[#16181d] group-hover:text-[#1e3a5f] transition-colors line-clamp-2">
                        {book.title}
                      </h2>
                      <p className="text-sm text-[#525965] truncate">{book.author}</p>
                      <p className="text-xs text-[#6e7684] tabular-nums mt-0.5 truncate">
                        {book.topic}
                        <span aria-hidden="true"> · </span>
                        {book.yearRead}
                        <span aria-hidden="true"> · </span>
                        {book.highlightCount} {book.highlightCount === 1 ? 'highlight' : 'highlights'}
                      </p>
                      <p className="text-[11px] text-[#838b98] truncate">
                        Reviewed {formatRelativeDate(book.lastReviewedAt)}
                      </p>
                    </button>
                  </article>
                ))}
              </div>
            )}
          </div>
        )}
      </main>

      <footer className="w-full border-t border-[#e4e7ec] mt-12">
        <div className="max-w-[1280px] mx-auto px-6 sm:px-10 py-5 flex flex-wrap items-center justify-between gap-4 text-xs text-[#6e7684]">
          <span>Marginia · Personal reading library</span>
          <div className="flex items-center gap-3">
            <span className="truncate max-w-[200px]">
              Signed in as {profile?.displayName || user.displayName || user.email || 'Reader'}
            </span>
            <span aria-hidden="true">·</span>
            <button
              type="button"
              onClick={() => void handleSignOut()}
              className="font-medium text-[#16181d] hover:text-[#1e3a5f] hover:underline whitespace-nowrap"
            >
              Sign out
            </button>
          </div>
        </div>
      </footer>

      <BookFormModal
        open={modalOpen}
        editingBook={editingBook}
        saving={savingBook}
        onClose={() => {
          setModalOpen(false);
          setEditingBook(null);
        }}
        onSubmit={handleSaveBook}
      />
    </div>
  );
}

export default function App() {
  return (
    <ErrorBoundary>
      <MarginiaApp />
    </ErrorBoundary>
  );
}
