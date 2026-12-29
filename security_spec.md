# Security Specification & Dirty Dozen TDD — Hanyu

## 1. Data Invariants
1. **Strict Ownership & PII Isolation**: `/users/{userId}` contains PII (`email`) and may only be read, created, updated, or deleted by the authenticated, email-verified user whose `request.auth.uid == userId`. No `list` access is permitted on `/users`.
2. **Master Gate on Subcollections**: `/users/{userId}/srsItems/{itemId}` cannot be created or updated unless the parent `/users/{userId}` document exists and belongs to `request.auth.uid`.
3. **Immutable Identity & Timestamps**: `uid`, `userId`, `id`, and `createdAt` can never be mutated after creation. `createdAt` must equal `request.time` on create; `updatedAt` must equal `request.time` on create and update.
4. **Bounded Volumetrics & Schema Validation**: All strings have explicit `.size()` limits, IDs match `^[a-zA-Z0-9_\-]+$`, `completedNodes` is bounded to `<= 100` strings, `pinyinMode` is restricted to the 3 enum values, and SM-2 numeric fields (`interval`, `repetition`, `easeFactor`) stay within valid mathematical bounds.
5. **Action-Based Updates & Anti-Shadow-Fields**: Updates must pass `isValidUserProfile` / `isValidSrsItem` AND `affectedKeys().hasOnly(...)` per action, preventing ghost/shadow fields or privilege escalation.
6. **Secure List Queries**: `allow list` on `/users/{userId}/srsItems` explicitly verifies `isOwner(userId) && resource.data.userId == request.auth.uid`.

## 2. The "Dirty Dozen" Payloads (Expected: PERMISSION_DENIED)
1. **Unauthenticated Profile Read**: Anonymous user attempts `get /users/user_a`.
2. **Cross-User PII Read**: Authenticated `user_b` attempts `get /users/user_a`.
3. **Unverified Email Write**: Authenticated user with `email_verified: false` attempts `create /users/user_a`.
4. **Identity Spoofing on Create**: `user_a` attempts `create /users/user_a` with `uid: "user_b"`.
5. **Shadow Field Injection on Profile**: `user_a` attempts `update /users/user_a` adding ghost field `isAdmin: true` or `role: "admin"`.
6. **Immutable Timestamp Tampering**: `user_a` attempts `update /users/user_a` modifying `createdAt` or passing client timestamp instead of `request.time`.
7. **Invalid Enum Value Poisoning**: `user_a` attempts `update /users/user_a` setting `pinyinMode: "hacked_mode"`.
8. **Array Resource Exhaustion**: `user_a` attempts `update /users/user_a` with `completedNodes` containing 101 items or a non-string element `[123]`.
9. **Path ID Poisoning**: `user_a` attempts `create /users/user_a/srsItems/bad$id!with*spaces`.
10. **Orphaned Subcollection Write**: `user_a` attempts `create /users/user_a/srsItems/vocab_ma` when parent `/users/user_a` does not exist.
11. **SRS Bounds Poisoning**: `user_a` attempts `update /users/user_a/srsItems/vocab_ma` with `easeFactor: 0.2` (below SM-2 minimum `1.3`) or `mnemonic` > 500 chars.
12. **Cross-User Subcollection List Scraping**: `user_b` attempts `list /users/user_a/srsItems`.
