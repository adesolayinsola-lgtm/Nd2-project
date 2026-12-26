# CanvrLab Firestore Security Specification

## 1. Data Invariants
1. **PII Isolation**: User profile documents in `/users/{userId}` contain `email` and can only be read or written by the authenticated owner (`request.auth.uid == userId`). Blanket `list` queries on `/users` are strictly denied.
2. **Master Gate Ownership**: All projects in `/projects/{projectId}` belong to `designerId == request.auth.uid`. Every subcollection (`assets`, `annotations`, `comments`, `transactions`) verifies parent project ownership via `get(/databases/$(database)/documents/projects/$(projectId)).data.designerId == request.auth.uid`.
3. **No Privilege Escalation**: Users can only hold `'designer'` or `'client'` roles. Creating or updating an `'admin'` role is rejected. Role changes on existing user profiles are blocked.
4. **Immutable Identities & Timestamps**: `id`, `designerId`, `userId`, `projectId`, `createdAt`, and `email` (on users) cannot be altered after creation. Timestamps must equal `request.time`.
5. **Terminal Escrow Lock**: Once a project reaches `approvalStage == 'approved'` and `escrowStatus == 'released'`, further updates to `approvalStage`, `escrowStatus`, or `escrowAmount` are denied.
6. **Immutable Ledger Records**: `/projects/{projectId}/transactions/{transactionId}` and `/auditLogs/{logId}` are append-only (`allow update, delete: if false;`).
7. **Strict Schema & Bounds**: Every write validates required/allowed keys (`hasAll`/`hasOnly`), data types, string `.size()` limits, numeric bounds, ID regex (`^[a-zA-Z0-9_\-]+$`), and bounded array lengths (`portfolioProjectIds.size() <= 50`, `teamMembers.size() <= 25`).
8. **Secure List Queries**: Every `allow list` rule enforces `resource.data.designerId == request.auth.uid` (or `resource.data.userId == request.auth.uid` on `auditLogs`).

## 2. The "Dirty Dozen" Attack Payloads (All Must Return PERMISSION_DENIED)
1. **Unauthenticated read of `/users/uid_a`**: `{ auth: null, op: "get", path: "users/uid_a" }`
2. **Cross-user PII read of `/users/uid_a` by `uid_b`**: `{ auth: { uid: "uid_b" }, op: "get", path: "users/uid_a" }`
3. **Blanket list scrape of `/users`**: `{ auth: { uid: "uid_a" }, op: "list", path: "users" }`
4. **Admin role self-assignment on user create**: `{ id: "uid_a", role: "admin", ... }`
5. **Shadow/ghost field injection on user update**: `{ ...validUser, isVerified: true }`
6. **Identity spoofing on project create**: `{ id: "proj_1", designerId: "someone_else", ... }`
7. **Unverified email write attempt**: `{ auth: { uid: "uid_a", email_verified: false }, op: "create", path: "projects/proj_1" }`
8. **ID poisoning with 200-char invalid document ID**: `path: "projects/" + "x!".repeat(100)`
9. **Post-terminal state mutation on approved+released project**: `{ approvalStage: "changes_requested" }`
10. **Tampering with immutable transaction ledger**: `{ op: "update", path: "projects/p1/transactions/tx1", data: { amount: 0 } }`
11. **Orphaned asset creation under non-existent project**: `{ op: "create", path: "projects/nonexistent/assets/a1" }`
12. **Blanket list query on `/projects` without `designerId == uid` filter**: `{ auth: { uid: "uid_a" }, op: "list", path: "projects" }`
