# JobTrack profile photos and Gmail automation

## 1. Profile pictures
- Add a reusable avatar with initials fallback to the profile page and dashboard header.
- Let signed-in users upload, replace, and remove JPG, JPEG, PNG, or WebP photos; resize and compress in the browser before upload.
- Create private `profile-photos` storage with owner-only access and save only the user's own photo path on their profile.
- Test upload validation, replacement, removal, persistence, and cross-account storage restrictions.

## 2. Optional Gmail connection
- Add an Email automation page linked from the existing navigation, without changing manual tracking.
- Connect each signed-in user's own Gmail through the App User Connector OAuth popup, requesting read-only Gmail access plus basic profile identity.
- Store the per-user connection handle encrypted and server-side; show genuine connected, disconnected, reconnect-needed, loading, and error states.
- Support disconnecting Gmail and manually starting a sync. Do not show successful detection until the OAuth client and real Gmail connection work.

## 3. Recruitment email detection and review
- On manual sync, read a bounded set of recent message metadata, fetch candidates, and use Lovable AI to classify recruitment emails and extract company, title, date, location, URL, status, and confidence.
- Ignore unrelated/promotional mail. Automatically create or update only high-confidence results; put ambiguous or uncertain matches in a review queue for confirmation, editing, or discard.
- Deduplicate by Gmail message ID and by matched application; record detected applications and status changes in a private activity feed.
- Extend statuses with Under Review, Assessment, Offer, and Withdrawn while preserving existing saved records and manual Interested/Offer Received labels.
- Keep automation modular so browser-extension and recruitment-platform sources can be added later; do not claim those sources are active.

## 4. Dashboard integration
- Keep existing cards and add under-review/rejection totals, recently detected applications, and an automation activity feed.
- Add clear sync notifications and links to review uncertain detections.

## 5. Verification
- Run focused unit tests for summaries, statuses, duplicate matching, and confidence rules, plus account/storage privacy checks.
- Exercise profile-photo upload/change/removal and signed-in dashboard flows in the browser.
- Real Gmail sync remains explicitly unverified until the user completes Google consent with a real mailbox.

## Technical details
- Reuse the existing TanStack Start routes, React Query account cache, Cloud authentication, applications JSON records, and owner-only RLS patterns.
- Add server functions for OAuth, Gmail, AI, sync, review, and disconnect operations; no credentials or raw provider responses reach browser code.
- Add private tables for encrypted connections, processed messages/review items, and activity; all user-facing rows receive owner-only RLS and grants.
- Use the Lovable AI Gateway SDK with structured output and its workspace-default text model.
