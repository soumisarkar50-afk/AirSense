# AirAware Firestore Security Specification

## 1. Data Invariants
- Every document in `/userPreferences/{userId}` belongs strictly to the authenticated, email-verified user whose `request.auth.uid == userId` and `data.ownerId == request.auth.uid`.
- No PII (email, phone, street address) is stored inside `/userPreferences/{userId}`.
- `ownerId` and `createdAt` are immutable after creation.
- `createdAt` and `updatedAt` must equal `request.time` (server timestamps).
- `plannedActivities` is bounded to at most 10 string elements, and `aqiThreshold` is bounded to `50 <= aqiThreshold <= 400`.
- `list` queries on `/userPreferences` are completely disabled (`allow list: if false`) so users can only `get` their own document by UID.

## 2. Dirty Dozen Adversarial Payloads (Must Return PERMISSION_DENIED)
1. Unauthenticated read of `/userPreferences/uid_123`.
2. Unauthenticated write to `/userPreferences/uid_123`.
3. Cross-user read: signed-in `uid_A` attempting `get` on `/userPreferences/uid_B`.
4. Collection listing: signed-in `uid_A` attempting `list` on `/userPreferences`.
5. Identity spoofing on create: `uid_A` writing `/userPreferences/uid_A` with `ownerId: "uid_B"`.
6. Shadow field injection on create: `uid_A` adding `isAdmin: true` or `role: "admin"`.
7. Unverified email write: `request.auth.token.email_verified == false` attempting `create` or `update`.
8. Invalid path variable ID poisoning: writing to `/userPreferences/bad$id` or >128-char ID.
9. Client-forged timestamp on create/update: setting `createdAt` or `updatedAt` to a past/future string instead of `serverTimestamp()`.
10. Immutable field mutation on update: attempting to change `ownerId` or `createdAt` on `/userPreferences/uid_A`.
11. Value poisoning / out-of-range threshold: setting `aqiThreshold: 999999` or `householdType: "<10KB string>"`.
12. Unbounded array injection: sending `plannedActivities` with 11+ items or non-string element `[123]`.
