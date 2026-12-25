# Functional & Backend Requirements

## Enquiry Workflow
1. User opens enquiry form (Contact page, Program Detail sticky panel, or global Enquiry modal/drawer).
2. Client validates with `zod`: full name (min 2 chars), valid email, 10–15 digit phone number, enquiry type, optional program slug, message, and explicit consent checkbox.
3. Submission sends `POST /api/enquiries` with JSON payload (`Content-Type: application/json`).
4. Express backend (`server.ts`):
   - Validates payload with the same `zod` schema (rejects invalid input with HTTP 400).
   - Sanitizes text fields and applies per-IP sliding-window rate limiting (max 10 requests per 15 minutes).
   - Prevents exact duplicate submissions within 60 seconds (HTTP 409 with friendly message).
   - Generates a unique reference ID (`SSR-YYYYMMDD-XXXX`) and stores enquiries in the database (Firestore, or local files while developing), where admins read them under **Admin > Enquiries**.
   - Returns HTTP 201 with `{ referenceId, submittedAt, programTitle }` only after persistence succeeds.
5. Frontend redirects to `/enquiry-success` passing the confirmed state via React Router state. Accessing `/enquiry-success` directly without a confirmed submission shows a neutral prompt to submit an enquiry instead of a false success screen.

## Accounts, payments, exams and SSR Pass
See "Rules the server follows" in `README.md`.
