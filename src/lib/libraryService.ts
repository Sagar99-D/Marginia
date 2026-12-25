import {
  collection,
  collectionGroup,
  doc,
  getDoc,
  getDocs,
  limit,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
  writeBatch,
  type Timestamp,
} from 'firebase/firestore';
import { SAMPLE_BOOKS } from '../data/sampleBooks';
import {
  BLUEPRINT_LIMITS,
  generateSafeId,
  sanitizeText,
  type Book,
  type BookFormInput,
  type Highlight,
  type HighlightColor,
  type UserProfile,
} from '../types/library';
import { db, handleFirestoreError, OperationType } from './firebase';

const BOOKS_COL = 'books';
const USERS_COL = 'users';

function sortByTimestampDesc<T extends { updatedAt?: Timestamp | null; createdAt?: Timestamp | null }>(
  items: T[],
): T[] {
  return [...items].sort((a, b) => {
    const aMs = a.updatedAt?.toMillis() ?? a.createdAt?.toMillis() ?? 0;
    const bMs = b.updatedAt?.toMillis() ?? b.createdAt?.toMillis() ?? 0;
    return bMs - aMs;
  });
}

export async function ensureUserProfile(uid: string, rawDisplayName: string | null): Promise<UserProfile> {
  const path = `${USERS_COL}/${uid}`;
  const ref = doc(db, USERS_COL, uid);
  try {
    const snap = await getDoc(ref);
    if (snap.exists()) {
      const data = snap.data() as UserProfile;
      return data;
    }
    const cleanName = sanitizeText(rawDisplayName || 'Reader', BLUEPRINT_LIMITS.displayNameMaxLength);
    await setDoc(ref, {
      uid,
      displayName: cleanName,
      seededSampleBooks: false,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    const created = await getDoc(ref);
    return created.data() as UserProfile;
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function fetchUserBooks(uid: string): Promise<Book[]> {
  try {
    const q = query(collection(db, BOOKS_COL), where('ownerId', '==', uid), limit(150));
    const snap = await getDocs(q);
    const items = snap.docs.map((d) => ({
      id: d.id,
      ...(d.data() as Omit<Book, 'id'>),
    }));
    return sortByTimestampDesc(items);
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, BOOKS_COL);
  }
}

export async function fetchBookHighlights(uid: string, bookId: string): Promise<Highlight[]> {
  const path = `${BOOKS_COL}/${bookId}/highlights`;
  try {
    const q = query(collection(db, BOOKS_COL, bookId, 'highlights'), where('ownerId', '==', uid), limit(200));
    const snap = await getDocs(q);
    const items = snap.docs.map((d) => ({
      id: d.id,
      ...(d.data() as Omit<Highlight, 'id'>),
    }));
    return [...items].sort((a, b) => a.startOffset - b.startOffset);
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function fetchAllUserHighlights(uid: string): Promise<Highlight[]> {
  try {
    const q = query(collectionGroup(db, 'highlights'), where('ownerId', '==', uid), limit(200));
    const snap = await getDocs(q);
    const items = snap.docs.map((d) => ({
      id: d.id,
      ...(d.data() as Omit<Highlight, 'id'>),
    }));
    return sortByTimestampDesc(items);
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, 'highlights');
  }
}

export async function createBook(uid: string, input: BookFormInput): Promise<Book> {
  const bookId = generateSafeId('bk');
  const path = `${BOOKS_COL}/${bookId}`;
  const cleanedPoints = input.keyPoints
    .map((p) => sanitizeText(p, BLUEPRINT_LIMITS.keyPointMaxLength))
    .filter(Boolean)
    .slice(0, BLUEPRINT_LIMITS.keyPointsMaxCount);

  const payload = {
    ownerId: uid,
    title: sanitizeText(input.title, BLUEPRINT_LIMITS.titleMaxLength),
    author: sanitizeText(input.author, BLUEPRINT_LIMITS.authorMaxLength),
    topic: sanitizeText(input.topic, BLUEPRINT_LIMITS.topicMaxLength),
    yearRead: Math.min(
      BLUEPRINT_LIMITS.yearMax,
      Math.max(BLUEPRINT_LIMITS.yearMin, Math.round(Number(input.yearRead))),
    ),
    summary: sanitizeText(input.summary, BLUEPRINT_LIMITS.summaryMaxLength),
    keyPoints: cleanedPoints,
    coverKey: input.coverKey,
    isFavorite: false,
    highlightCount: 0,
    lastReviewedAt: serverTimestamp(),
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  };

  try {
    const ref = doc(db, BOOKS_COL, bookId);
    await setDoc(ref, payload);
    const snap = await getDoc(ref);
    return {
      id: snap.id,
      ...(snap.data() as Omit<Book, 'id'>),
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function updateBook(bookId: string, input: BookFormInput): Promise<void> {
  const path = `${BOOKS_COL}/${bookId}`;
  const cleanedPoints = input.keyPoints
    .map((p) => sanitizeText(p, BLUEPRINT_LIMITS.keyPointMaxLength))
    .filter(Boolean)
    .slice(0, BLUEPRINT_LIMITS.keyPointsMaxCount);

  try {
    await updateDoc(doc(db, BOOKS_COL, bookId), {
      title: sanitizeText(input.title, BLUEPRINT_LIMITS.titleMaxLength),
      author: sanitizeText(input.author, BLUEPRINT_LIMITS.authorMaxLength),
      topic: sanitizeText(input.topic, BLUEPRINT_LIMITS.topicMaxLength),
      yearRead: Math.min(
        BLUEPRINT_LIMITS.yearMax,
        Math.max(BLUEPRINT_LIMITS.yearMin, Math.round(Number(input.yearRead))),
      ),
      summary: sanitizeText(input.summary, BLUEPRINT_LIMITS.summaryMaxLength),
      keyPoints: cleanedPoints,
      coverKey: input.coverKey,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function toggleBookFavorite(bookId: string, nextValue: boolean): Promise<void> {
  const path = `${BOOKS_COL}/${bookId}`;
  try {
    await updateDoc(doc(db, BOOKS_COL, bookId), {
      isFavorite: nextValue,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function markBookReviewed(bookId: string): Promise<void> {
  const path = `${BOOKS_COL}/${bookId}`;
  try {
    await updateDoc(doc(db, BOOKS_COL, bookId), {
      lastReviewedAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function deleteBookWithHighlights(uid: string, bookId: string): Promise<void> {
  const path = `${BOOKS_COL}/${bookId}`;
  try {
    const hQuery = query(collection(db, BOOKS_COL, bookId, 'highlights'), where('ownerId', '==', uid), limit(200));
    const hSnap = await getDocs(hQuery);
    const batch = writeBatch(db);
    hSnap.docs.forEach((d) => batch.delete(d.ref));
    batch.delete(doc(db, BOOKS_COL, bookId));
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function createHighlight(
  uid: string,
  book: Book,
  params: {
    quote: string;
    startOffset: number;
    endOffset: number;
    color: HighlightColor;
    note: string;
  },
): Promise<Highlight> {
  const highlightId = generateSafeId('hl');
  const path = `${BOOKS_COL}/${book.id}/highlights/${highlightId}`;
  const cleanQuote = params.quote.slice(0, BLUEPRINT_LIMITS.quoteMaxLength);
  const startOffset = Math.max(0, Math.round(params.startOffset));
  const endOffset = Math.min(
    BLUEPRINT_LIMITS.maxOffset,
    Math.max(startOffset + 1, Math.round(params.endOffset)),
  );
  const cleanNote = sanitizeText(params.note, BLUEPRINT_LIMITS.noteMaxLength);
  const nextCount = Math.min(BLUEPRINT_LIMITS.highlightCountMax, book.highlightCount + 1);

  try {
    const batch = writeBatch(db);
    const highlightRef = doc(db, BOOKS_COL, book.id, 'highlights', highlightId);
    const bookRef = doc(db, BOOKS_COL, book.id);
    batch.set(highlightRef, {
      ownerId: uid,
      bookId: book.id,
      quote: cleanQuote,
      startOffset,
      endOffset,
      color: params.color,
      note: cleanNote,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    batch.update(bookRef, {
      highlightCount: nextCount,
      updatedAt: serverTimestamp(),
    });
    await batch.commit();
    const snap = await getDoc(highlightRef);
    return {
      id: snap.id,
      ...(snap.data() as Omit<Highlight, 'id'>),
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function updateHighlight(
  bookId: string,
  highlightId: string,
  color: HighlightColor,
  note: string,
): Promise<void> {
  const path = `${BOOKS_COL}/${bookId}/highlights/${highlightId}`;
  try {
    await updateDoc(doc(db, BOOKS_COL, bookId, 'highlights', highlightId), {
      color,
      note: sanitizeText(note, BLUEPRINT_LIMITS.noteMaxLength),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function deleteHighlight(book: Book, highlightId: string): Promise<void> {
  const path = `${BOOKS_COL}/${book.id}/highlights/${highlightId}`;
  const nextCount = Math.max(0, book.highlightCount - 1);
  try {
    const batch = writeBatch(db);
    batch.delete(doc(db, BOOKS_COL, book.id, 'highlights', highlightId));
    batch.update(doc(db, BOOKS_COL, book.id), {
      highlightCount: nextCount,
      updatedAt: serverTimestamp(),
    });
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function seedSampleBooksOnce(uid: string): Promise<void> {
  const profilePath = `${USERS_COL}/${uid}`;
  try {
    const profileRef = doc(db, USERS_COL, uid);
    const profileSnap = await getDoc(profileRef);
    if (profileSnap.exists() && (profileSnap.data() as UserProfile).seededSampleBooks) {
      return;
    }

    // Batch 1: Create the 4 sample books with highlightCount: 0
    const createdRefs: Array<{ bookId: string; seed: (typeof SAMPLE_BOOKS)[number] }> = [];
    const batch1 = writeBatch(db);
    for (const seed of SAMPLE_BOOKS) {
      const bookId = generateSafeId('bk');
      const bookRef = doc(db, BOOKS_COL, bookId);
      batch1.set(bookRef, {
        ownerId: uid,
        title: sanitizeText(seed.title, BLUEPRINT_LIMITS.titleMaxLength),
        author: sanitizeText(seed.author, BLUEPRINT_LIMITS.authorMaxLength),
        topic: sanitizeText(seed.topic, BLUEPRINT_LIMITS.topicMaxLength),
        yearRead: seed.yearRead,
        summary: sanitizeText(seed.summary, BLUEPRINT_LIMITS.summaryMaxLength),
        keyPoints: seed.keyPoints.slice(0, BLUEPRINT_LIMITS.keyPointsMaxCount),
        coverKey: seed.coverKey,
        isFavorite: seed.title === 'Atomic Habits',
        highlightCount: 0,
        lastReviewedAt: serverTimestamp(),
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
      createdRefs.push({ bookId, seed });
    }
    batch1.update(profileRef, {
      seededSampleBooks: true,
      updatedAt: serverTimestamp(),
    });
    await batch1.commit();

    // Add starter highlights one atomic increment at a time per book to respect rules
    for (const { bookId, seed } of createdRefs) {
      let runningCount = 0;
      for (const h of seed.initialHighlights) {
        const startIdx = seed.summary.indexOf(h.quote);
        if (startIdx < 0) continue;
        const endIdx = startIdx + h.quote.length;
        const hId = generateSafeId('hl');
        const batchH = writeBatch(db);
        batchH.set(doc(db, BOOKS_COL, bookId, 'highlights', hId), {
          ownerId: uid,
          bookId,
          quote: h.quote.slice(0, BLUEPRINT_LIMITS.quoteMaxLength),
          startOffset: startIdx,
          endOffset: endIdx,
          color: h.color,
          note: sanitizeText(h.note, BLUEPRINT_LIMITS.noteMaxLength),
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
        runningCount += 1;
        batchH.update(doc(db, BOOKS_COL, bookId), {
          highlightCount: runningCount,
          updatedAt: serverTimestamp(),
        });
        await batchH.commit();
      }
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, profilePath);
  }
}
