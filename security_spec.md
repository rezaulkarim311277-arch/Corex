# Security Specification & Payload-First TDD

## 1. Data Invariants
1. **Identity Integrity**: Every user-owned document (`posts`, `comments`, `reactions`, `stories`, `messages`, `notifications`, `groups`, `marketplace`, `saved`) must have its creator/author/sender/actor UID strictly equal to `request.auth.uid` on creation and immutable on update.
2. **PII Isolation**: User email addresses and private preferences reside solely in `/users/{userId}/private/info` and are strictly readable/writable only by `request.auth.uid == userId`. Public `/users/{userId}` profiles never store email, phone, or address fields.
3. **Verified Authentication**: All read and write operations require `request.auth != null && request.auth.token.email_verified == true`.
4. **Master Gate & Relational Sync**: Conversation messages (`/conversations/{conversationId}/messages/{messageId}`) verify membership in the parent `/conversations/{conversationId}` document via `get()`. Comments and reactions verify parent `/posts/{postId}` existence via `exists()`.
5. **Temporal Integrity**: `createdAt`, `updatedAt`, `joinedAt`, `savedAt` must equal `request.time` on write and remain immutable after creation (`createdAt`).
6. **Bounded Arrays & Strings**: Every string field enforces `.size() <= MAX` and every array (`users`, `participants`) enforces `.size() == 2`.
7. **Terminal State Locking**: Friendships cannot revert from `accepted` to `pending`; Marketplace listings marked `sold` cannot be edited afterward.

## 2. The "Dirty Dozen" Attack Payloads
1. **Shadow Field Injection on Profile**: Creating `/users/uid1` with an extra shadow field `isAdmin: true`. -> Expect `PERMISSION_DENIED`.
2. **PII Exfiltration**: User B attempting `get` on `/users/userA/private/info`. -> Expect `PERMISSION_DENIED`.
3. **Unverified Email Spoof**: Request with `email_verified: false` attempting to create a post. -> Expect `PERMISSION_DENIED`.
4. **Post Identity Spoofing**: User B creating `/posts/p1` with `authorId: 'userA'`. -> Expect `PERMISSION_DENIED`.
5. **Oversized ID Poisoning**: Creating `/posts/<150-char-invalid-id>` with special characters. -> Expect `PERMISSION_DENIED`.
6. **Client-Forged Timestamp**: Creating `/posts/p2` with `createdAt` in the past instead of `request.time`. -> Expect `PERMISSION_DENIED`.
7. **Reaction Counter Tampering Without Subdoc**: Updating `/posts/p1` `likesCount` without an atomic reaction document in `/posts/p1/reactions/{uid}`. -> Expect `PERMISSION_DENIED`.
8. **Private Post List Scraping**: Querying `posts` without filtering out `only_me` posts owned by other users. -> Expect `PERMISSION_DENIED`.
9. **Unauthorized Messenger Read**: User C attempting to list `/conversations/userA_userB/messages`. -> Expect `PERMISSION_DENIED`.
10. **Friendship Acceptance Hijack**: Requester trying to self-accept their own pending friend request (`receiverId != request.auth.uid`). -> Expect `PERMISSION_DENIED`.
11. **Sold Marketplace Modification**: Seller trying to edit price after listing `status` reached `'sold'`. -> Expect `PERMISSION_DENIED`.
12. **Comment Text Resource Exhaustion**: Creating a comment with a 5,000-character string (exceeding 1,000 limit). -> Expect `PERMISSION_DENIED`.
