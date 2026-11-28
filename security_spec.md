# Security Specification — SensorQuiz FP

## 1. Data Invariants
1. **PII Isolation**: User email addresses reside exclusively inside `/users/{uid}` and are readable only by `request.auth.uid == uid`. `/leaderboard/{uid}` never stores emails or private identifiers.
2. **Identity Integrity**: Every document written to `/users/{uid}`, `/users/{uid}/mastery/{sensorId}`, `/users/{uid}/sessions/{sessionId}`, and `/leaderboard/{uid}` must have `data.uid == request.auth.uid` and match the path `{uid}` parameter, with verified email (`request.auth.token.email_verified == true`).
3. **Master Gate & Atomicity**: Mastery records and game sessions cannot exist without a parent `/users/{uid}` document (`existsAfter`). Sessions are append-only (immutable after creation).
4. **Strict Schema & Bounds**: Every string field enforces `.size()`, every enum is strictly allowlisted, numeric counters have realistic non-negative bounds (`masteredCount <= 33`, `accuracy <= 100`, `box <= 5`), and all write timestamps must equal `request.time`.
5. **Secure List Queries**: `allow list` on `/leaderboard` explicitly validates `resource.data.visibility == 'public'`; `allow list` on private subcollections validates `resource.data.uid == request.auth.uid`.

## 2. The "Dirty Dozen" Adversarial Payloads (Must Return PERMISSION_DENIED)
1. **PII Read Leak**: User B reads `/users/userA` -> DENIED.
2. **Identity Spoofing**: User A writes `/leaderboard/userB` or sets `uid: "userB"` -> DENIED.
3. **Unverified Email Write**: Authenticated user with `email_verified: false` writes `/users/uid` -> DENIED.
4. **Shadow Ghost Field (Create)**: Payload on `/leaderboard/uid` includes `isAdmin: true` -> DENIED (`hasOnly`).
5. **Shadow Ghost Field (Update)**: Update on `/users/uid` attempts to modify `email` or `createdAt` -> DENIED (`affectedKeys().hasOnly(...)`).
6. **Value Poisoning**: Update on `/leaderboard/uid` sets `masteredCount: 999` or `accuracy: 150` -> DENIED (`isValidLeaderboardEntry`).
7. **ID Poisoning**: Creating `/users/{uid}/sessions/{200-char-invalid-id}` -> DENIED (`isValidId`).
8. **Timestamp Forgery**: Create `/users/uid/sessions/s1` with client timestamp instead of `request.time` -> DENIED.
9. **Immutable Session Tampering**: Updating or deleting an existing `/users/uid/sessions/s1` -> DENIED.
10. **Invalid Enum Injection**: Setting `fpGroup: "HACKED_GROUP"` on `/users/uid` or `/leaderboard/uid` -> DENIED.
11. **Oversized String DoW**: Setting `alias` with 5000 chars or `photoURL` > 500 chars -> DENIED.
12. **Blanket Unfiltered List Scrape**: Listing `/users` collection -> DENIED (no `allow list` on `/users`).
