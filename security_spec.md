# HAH?! Security Specification & Threat Model

## 1. Data Invariants
1. **No PII in public collections**: `email` exists strictly in `/users/{userId}` readable only by the owner or verified admin. Public leaderboard and friend lookup use `/publicProfiles/{userId}` containing zero email/phone/address fields.
2. **Verified identities for writes**: Every client mutation requires `request.auth != null && request.auth.token.email_verified == true`.
3. **Immutable score submissions**: `/leaderboardEntries/{entryId}` cannot be updated by clients once created. Score upper bounds are mathematically constrained by `correctCount * 150 + 50 + int(correctCount / 5) * 100`.
4. **Server timestamps**: `createdAt` and `updatedAt` must equal `request.time`.
5. **Protected admin actions**: Question CRUD, daily challenges, announcements, and report moderation are restricted strictly to `isAdmin()` (verified bootstrap admin email `fawwaaz946@gmail.com` with `email_verified == true` OR presence in `/admins/{uid}`).
6. **Strict key whitelists**: Every `create` checks `hasAll` + `hasOnly`, and every `update` uses `diff(existing()).affectedKeys().hasOnly(...)` inside a validation helper call.

## 2. Adversarial "Dirty Dozen" Payloads (All Must Fail with PERMISSION_DENIED)
1. Unauthenticated write to `publicProfiles/{uid}`.
2. Spoofed `uid` in `leaderboardEntries` (`incoming().uid != request.auth.uid`).
3. Inflated score in `leaderboardEntries` (`correctCount: 5, score: 99999`).
4. Shadow field injection (`isAdmin: true`) during `publicProfiles` creation.
5. Reading another user's private `/users/{otherUid}` document.
6. Unverified email attempting admin question creation (`email: "fawwaaz946@gmail.com", email_verified: false`).
7. Updating a finalized `leaderboardEntries` document.
8. Non-admin deleting an announcement or modifying a question.
9. Injecting a 1.5KB junk document ID into `/questions/{badId}`.
10. Player creating a `reports` document with `status: "resolved"` instead of `"open"`.
11. Fake client timestamp (`createdAt: "2020-01-01T00:00:00Z"`) bypassing `request.time`.
12. Stranger reading a `friendships` doc they do not participate in.
