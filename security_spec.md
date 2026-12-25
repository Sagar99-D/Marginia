# Marginia Security Specification (Phase 0)

## 1. Data Invariants

1. Every `/users/{userId}` document belongs exclusively to `request.auth.uid == userId`, stores no email/phone/address PII, and requires `email_verified == true` for writes.
2. Every `/books/{bookId}` document requires an authenticated, email-verified user whose UID matches `ownerId`. `ownerId` and `createdAt` are immutable after creation.
3. Every `/books/{bookId}/highlights/{highlightId}` document requires an existing parent `/books/{bookId}` owned by `request.auth.uid` (Master Gate). `ownerId`, `bookId`, and `createdAt` are immutable.
4. Highlight `startOffset` must be `>= 0` and strictly less than `endOffset` (`endOffset <= 20000`).
5. `keyPoints` on a book is strictly bounded to `<= 12` entries, and when non-empty the first entry must be a string.
6. Every document ID (`userId`, `bookId`, `highlightId`) must satisfy `^[a-zA-Z0-9_\-]+$` and length `<= 128`.
7. No blanket `allow read` or client-delegated `allow list` rules exist; `allow list` strictly evaluates `resource.data.ownerId == request.auth.uid`.
8. Every `create` checks `keys().hasAll(...)` and `keys().hasOnly(...)`. Every `update` invokes `isValid[Entity](incoming())` and splits permissions into named actions using `affectedKeys().hasOnly(...)`.
9. Every timestamp (`createdAt`, `updatedAt`, `lastReviewedAt`) must equal `request.time` when written.

## 2. The "Dirty Dozen" Payloads

1. **Identity Spoofing on Book Create**: User A submits `{ ownerId: "userB", title: "X", ... }` -> DENIED (`ownerId == request.auth.uid` fails).
2. **Unverified Email Write**: User with `email_verified: false` creates a book -> DENIED (`isVerified()` fails).
3. **Shadow Field Injection on Create**: Book payload includes `isAdmin: true` -> DENIED (`keys().hasOnly(...)` fails).
4. **Shadow Field Injection on Update**: Book update changes `title` and injects `verified: true` -> DENIED (`affectedKeys().hasOnly(...)` and `keys().hasOnly(...)` fail).
5. **Cross-User Read on Book**: User A attempts `get /books/userBBookId` -> DENIED (`existing().ownerId == request.auth.uid` fails).
6. **Unbounded List Query**: User A attempts `list /books` without `where('ownerId', '==', 'userA')` -> DENIED (`resource.data.ownerId == request.auth.uid` fails).
7. **Orphan Highlight Create**: User A creates `/books/nonExistent/highlights/h1` -> DENIED (Master Gate `exists()` fails).
8. **Cross-Owner Highlight Create**: User A creates `/books/userBBookId/highlights/h1` -> DENIED (Master Gate `get().data.ownerId == request.auth.uid` fails).
9. **Path ID Poisoning**: User A writes `/books/` with a 150-char or symbol-filled ID -> DENIED (`isValidId(bookId)` fails).
10. **Value Poisoning on Update**: User A updates `title` with a 500-char string or non-string -> DENIED (`isValidBook(incoming())` fails).
11. **Offset Inversion**: Highlight with `startOffset: 50, endOffset: 10` -> DENIED (`endOffset > startOffset` fails).
12. **Client Timestamp Forgery**: Book create sends `createdAt: "2020-01-01T00:00:00Z"` instead of `serverTimestamp()` -> DENIED (`createdAt == request.time` fails).
