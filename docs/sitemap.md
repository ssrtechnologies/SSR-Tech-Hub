# SSR Tech Hub — Sitemap & Design System Summary

## Active Routes
- `/` — Homepage (Hero, Organization Highlights, Learning Categories, Featured Programs, Why SSR Tech Hub, Learning Journey, Practical Outcomes, FAQs, Final CTA)
- `/programs` — Program Catalog (live search, category/level/mode filters, mobile filter drawer, active filter chips, results count)
- `/categories/:slug` — Dynamic Category Landing Page (category intro, matching programs, related categories)
- `/programs/:slug` — Individual Program Detail Page (outcomes, accordion curriculum, technologies, practical learning, eligibility, FAQs, sticky enquiry panel)
- `/about` — About SSR Technologies (overview, vision/mission placeholders clearly marked for org alignment, offerings, approach)
- `/learning-experience` — Learning Methodology (5-stage progression timeline, practice model, assessments, learner support)
- `/contact` — Contact & Direct Enquiry (verified phone, email, WhatsApp, validated enquiry form, FAQs)
- `/enquiry-success` — Verified Submission Confirmation (only displays submitted confirmation when routed from a successful backend API response with reference ID)
- `/privacy-policy` — Privacy Policy (enquiry data handling summary)
- `/terms-and-conditions` — Terms and Conditions
- `/ssr-pass` — Rent a computer by the hour: plans, details form and payment
- `/verify`, `/verify/:number` — Anyone can check a certificate
- `/reset-password`, `/confirm-email` — Opened from one-time links in emails
- `/dashboard/:tab` — My Learning, My Exams, My Purchases, SSR Pass, Profile (student login)
- `/learn/:course` — Course path with `/chapter/:id`, `/notes/:id`, `/quiz/:id` and `/exam/:id` (student login)
- `/exams/attempt/:id`, `/exams/result/:id`, `/certificates/:number` — Exam room, result and own certificate
- `/faculty` — My classes, batch details with exam code, student work, profile (faculty login)
- `/admin` — Overview, Courses and course builder, Classes, People, Student work, Certificates, Enquiries, Payments, SSR Pass desk, Hour plans and PCs, Emails (admin login)
- `/lab` — Login screen of the office computers
- `*` — 404 Not Found Page

## Intentionally Unpublished Optional Routes
- `/career-support` (pending verified service confirmation from SSR Technologies)
- `/success-stories` (pending approved learner stories & image permissions)

## Design Tokens
- Brand Teal (Artwork): `#009EB7`
- Brand Teal Action (WCAG AA on white): `#04798C` / hover `#036272`
- Brand Green Highlight: `#5FCB75`
- Deep Navy (Headings / Dark Surfaces): `#0F273B`
- Primary Body Text: `#243647`
- Secondary Text: `#56687A`
- Alternate Surface: `#F4F8FA`
- Hairline Border: `#DCE6EC`
- Headings Font: `Manrope`
- Body Font: `DM Sans`
- Monospace Font (reference IDs / module indices): `JetBrains Mono`
