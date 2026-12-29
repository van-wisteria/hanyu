# Security Specification & Dirty Dozen TDD — Hanyu

## 1. Data Invariants
1. **Strict Ownership & PII Isolation**: `/users/{userId}` contains PII (`email`) and may only be read, created, updated, or deleted by the authenticated, email-verified user whose `request.auth.uid == userId`. No `list` access is permitted on `/users`.
2. **Master Gate on Subcollections**: `/users/{userId}/srsItems/{itemId}` and `/users/{userId}/unitProgress/{unitId}` cannot be created, updated, or deleted unless the parent `/users/{userId}` document exists and belongs to `request.auth.uid`.
3. **Immutable Identity & Timestamps**: `uid`, `userId`, `id`, `unitId`, and `createdAt` can never be mutated after creation. `createdAt` must equal `request.time` on create; `updatedAt` must equal `request.time` on create and update.
4. **Bounded Volumetrics & Schema Validation**: All strings have explicit `.size()` limits, IDs match `^[a-zA-Z0-9_\-]+$`, `completedNodes` remains bounded to `<= 100` strings for legacy compatibility, scalable progress lives inside `/users/{userId}/unitProgress/{unitId}` (bounded `completedSessionIds <= 5`, `skillScores` exact map keys `listenSpeak/hanzi/grammar` in `0..1`, `bestAccuracy` in `0..100`, `attemptsCount` in `0..10000`), `pinyinMode` is restricted to the 3 enum values, and SM-2 numeric fields stay within valid bounds.
5. **Action-Based Updates & Anti-Shadow-Fields**: Updates must pass `isValidUserProfile` / `isValidSrsItem` / `isValidUnitProgress` AND `affectedKeys().hasOnly(...)` per action, preventing ghost/shadow fields or privilege escalation.
6. **Monotonic Mastery & Secure List Queries**: Once `canDoPassed == true` on `unitProgress`, it cannot be downgraded to `false` by a client update. `allow list` on both `srsItems` and `unitProgress` explicitly verifies `isOwner(userId) && resource.data.userId == request.auth.uid`.

## 2. The "Dirty Dozen" Payloads (Expected: PERMISSION_DENIED)
1. **Unauthenticated Profile Read**: Anonymous user attempts `get /users/user_a`.
2. **Cross-User PII Read**: Authenticated `user_b` attempts `get /users/user_a`.
3. **Unverified Email Write**: Authenticated user with `email_verified: false` attempts `create /users/user_a`.
4. **Identity Spoofing on Create**: `user_a` attempts `create /users/user_a` with `uid: "user_b"`.
5. **Shadow Field Injection on Profile**: `user_a` attempts `update /users/user_a` adding ghost field `isAdmin: true` or `role: "admin"`.
6. **Immutable Timestamp Tampering**: `user_a` attempts `update /users/user_a` modifying `createdAt` or passing client timestamp instead of `request.time`.
7. **Invalid Enum Value Poisoning**: `user_a` attempts `update /users/user_a` setting `pinyinMode: "hacked_mode"` or `unitProgress.status: "skipped"`.
8. **Array Resource Exhaustion**: `user_a` attempts `update /users/user_a` with `completedNodes` containing 101 items or `unitProgress.completedSessionIds` containing 6 items.
9. **Path ID Poisoning**: `user_a` attempts `create /users/user_a/unitProgress/bad$id!with*spaces`.
10. **Orphaned Subcollection Write**: `user_a` attempts `create /users/user_a/unitProgress/m0-u01` when parent `/users/user_a` does not exist.
11. **Domain Bounds Poisoning**: `user_a` attempts `update /users/user_a/srsItems/vocab_ma` with `easeFactor: 0.2`, or `unitProgress` with `bestAccuracy: 150` / `skillScores.listenSpeak: 2.0`.
12. **Cross-User Subcollection List Scraping**: `user_b` attempts `list /users/user_a/srsItems` or `list /users/user_a/unitProgress`.
