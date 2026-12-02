# ZanFest Firestore Security Specification (Phase 0 TDD)

## 1. Data Invariants
1. **PII Isolation**: `/users/{userId}` contains user email and preferences and may only be read or modified by `request.auth.uid == userId` or a verified Admin.
2. **Master Gate**: `/users/{userId}/savedProducts/{savedId}` can only exist when parent `/users/{userId}` exists and `userId == request.auth.uid`.
3. **Owner Immutability**: `ownerId` / `userId` and `createdAt` can never be mutated after document creation.
4. **Admin Bootstrapping**: Admin privileges require either `exists(/databases/$(database)/documents/admins/$(request.auth.uid))` or verified email `eagleath79083@gmail.com` with `request.auth.token.email_verified == true`.
5. **Strict Key Allowlists**: Shadow fields (e.g., `role: "admin"`, `isVerified: true`) are rejected on both `create` (`hasAll` + `hasOnly`) and `update` (`affectedKeys().hasOnly(...)`).
6. **Temporal Integrity**: `createdAt` must equal `request.time` on create; `updatedAt` must equal `request.time` on update.

## 2. The "Dirty Dozen" Adversarial Payloads (Must Return PERMISSION_DENIED)
1. **Identity Spoofing on Profile**: Authenticated User A creates `/users/userB` with `{ uid: "userB", ... }`.
2. **Privilege Escalation Shadow Field**: User A creates `/users/userA` with extra field `role: "admin"`.
3. **Unverified Admin Email Spoof**: Request with `email: "eagleath79083@gmail.com"` and `email_verified: false` attempts to write `/products/p1`.
4. **PII Blanket Read**: User A attempts `get` on `/users/userB`.
5. **Orphaned Saved Product**: User A writes `/users/userA/savedProducts/s1` before `/users/userA` exists.
6. **Resource Poisoning ID**: User A attempts to create `/pcBuilds/<200-char-junk-id>`.
7. **Timestamp Forgery**: User A creates `/pcBuilds/b1` with backdated `createdAt` instead of `request.time`.
8. **Immutable Field Tampering**: User A updates `/pcBuilds/b1` attempting to change `ownerId` or `createdAt`.
9. **Value Poisoning on Allowed Update Key**: User A updates `/pcBuilds/b1` setting `name` to a 500-character string or non-string number.
10. **Private Build Scraping**: User A attempts `list` on `/pcBuilds` without filtering to `isPublic == true` or `ownerId == request.auth.uid`.
11. **Non-Admin Catalog Tampering**: Standard user attempts to create/update `/products/p1` or `/settings/global`.
12. **Client Admin Roster Write**: Any user attempts to create `/admins/{uid}` directly from client SDK.
