# Security Spec — Topper Shiksha Firebase Rules

## Data Invariants
1. **Single Verified Admin**: Only an authenticated user with `request.auth.token.email == 'yeshashwinin50@gmail.com'` AND `request.auth.token.email_verified == true` may perform admin actions in Firestore and Firebase Storage.
2. **Enquiries Are Write-Only for Visitors**: Public visitors (including unauthenticated users) may `create` an enquiry document only with `status == 'New'`, `notes == ''`, `consent == true`, valid 10-digit Indian mobile number, no `registrationId`, and server timestamps (`request.time`). They can never `get`, `list`, `update`, or `delete` enquiries.
3. **PII Isolation**: Both `enquiries` and `registrations` contain parent PII (`parentName`, `phone`, `email`) and are strictly readable only by the verified admin.
4. **Courses Visibility Gate**: Public visitors can `get` or `list` a course only when `resource.data.hidden == false`. Hidden courses are strictly admin-only.
5. **Testimonials Approval Gate**: Public visitors can `get` or `list` a testimonial only when `resource.data.approved == true`. Unapproved drafts are strictly admin-only.
6. **Gallery Storage Safety**: Public visitors can read gallery images. Only the verified admin may upload, overwrite, or delete files in `gallery/*`, restricted to image MIME types (`image/jpeg`, `image/png`, `image/webp`, `image/gif`) under 5 MB.
7. **Immutable Creation Timestamps**: `createdAt` cannot be modified after creation on any collection; `updatedAt` must equal `request.time`.
8. **Latest Videos Integrity**: Public visitors can `get` or `list` `/videos`. Only the verified admin can create, reorder, update, or delete video entries, and `youtubeUrl` / `youtubeId` must match validated `youtube.com` / `youtu.be` formats.

## The "Dirty Dozen" Attack Payloads (All Must Yield PERMISSION_DENIED)
1. **Unverified Admin Email Spoof**: Auth token `{ email: 'yeshashwinin50@gmail.com', email_verified: false }` attempting `list` on `/enquiries`.
2. **Wrong Signed-In User**: Auth token `{ email: 'attacker@gmail.com', email_verified: true }` attempting `get` on `/registrations/{id}` or `create` on `/courses/{id}`.
3. **Visitor Reading Enquiries**: Unauthenticated visitor running `list` on `/enquiries`.
4. **Shadow Field on Enquiry Create**: Public visitor submitting an enquiry with extra ghost field `{ isAdmin: true }`.
5. **Status Forgery on Enquiry Create**: Public visitor submitting an enquiry with `status: 'Enrolled'` instead of `'New'`.
6. **Notes Forgery on Enquiry Create**: Public visitor submitting an enquiry with non-empty `notes: 'Free seat approved'`.
7. **Consent Bypass on Enquiry Create**: Public visitor submitting an enquiry with `consent: false`.
8. **Invalid Phone Format**: Public visitor submitting `phone: '12345'` or `phone: '+919876543210'`.
9. **Client Timestamp Forgery**: Public visitor submitting `createdAt: '2020-01-01T00:00:00Z'` instead of `request.time`.
10. **ID Poisoning**: Creating `/courses/bad$id!!` or a 200-character document ID.
11. **Public Reading Hidden Course / Unapproved Testimonial**: Unauthenticated visitor calling `get` or `list` without matching `hidden == false` / `approved == true`.
12. **Non-Image / Oversized Upload to Storage**: Uploading `payload.html` (`text/html`) or a 20 MB file to `gallery/test.png`.
