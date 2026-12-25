# PRODUCT REQUIREMENTS DOCUMENT (PRD)
# SSR TECH HUB — PREMIUM EDUCATIONAL TECHNOLOGY PLATFORM

**Organization:** SSR Technologies  
**Product:** SSR Tech Hub  
**Primary design reference:** https://www.upgrad.com/  
**Existing information reference:** https://ssr-techhub.vercel.app/  
**Deployment target:** Vercel  
**Product type:** Responsive, multi-page EdTech website  
**Document type:** Product Requirements + UI/UX Specification + Technical Development Brief

---

# 1. PROJECT VISION

## 1.1 Objective

Design and develop a premium educational technology platform for SSR Technologies under the brand name **SSR Tech Hub**.

The platform should deliver a sophisticated experience comparable in design quality, navigation, content organization and usability to upGrad.

It must communicate the organization's identity, educational offerings, programs, learning opportunities and relevant student services through an attractive, well-structured and easy-to-use website.

The website must not look like a conventional coaching institute website or a generic HTML template. It must feel like a professionally established EdTech brand.

## 1.2 Product objectives

The website must:

1. Establish SSR Tech Hub as a recognizable and credible technology education brand.
2. Present the organization's actual training programs and services.
3. Help visitors discover suitable programs.
4. Explain program structure, curriculum and learning outcomes.
5. Encourage prospective students to submit enquiries.
6. Provide accessible company and contact information.
7. Create a scalable foundation for future programs and services.
8. Deliver a consistent experience across all device categories.

## 1.3 Product positioning

**Core positioning:** A modern technology education platform connecting learning, practical skills and professional development.

The final positioning statement and marketing copy must be validated against the company's actual business information.

## 1.4 Design philosophy

Use this creative formula:

**upGrad-level user experience + SSR Technologies visual identity + authentic SSR content + premium modern interface.**

Do not reproduce upGrad's proprietary graphics, exact layouts, copywriting or branding. Use its design conventions as inspiration and develop a distinct SSR Tech Hub experience.

---

# 2. DISCOVERY AND REQUIREMENTS VALIDATION

This phase is mandatory and must be completed before implementation.

## 2.1 Analyze the primary reference

Study https://www.upgrad.com/ and document:

- Header dimensions and structure.
- Navigation categories.
- Mega menu behavior.
- Homepage layout.
- Hero section hierarchy.
- Program cards.
- Category discovery.
- Content grids.
- Learner testimonials.
- Instructor presentation.
- Career development sections.
- CTA placement.
- Footer organization.
- Mobile menu behavior.
- Responsive image handling.
- Typography hierarchy.
- Interactive states.

Pay particular attention to how upGrad organizes large amounts of information without overwhelming users.

## 2.2 Analyze the SSR source website

Inspect https://ssr-techhub.vercel.app/ thoroughly.

Review the entire existing website, including:

- Every accessible page.
- Every navigation item.
- All course and service listings.
- All text content.
- Images and logos.
- Forms.
- Contact information.
- Existing links.
- Existing functional features.
- Existing brand language.

Create a content inventory before writing new website copy.

For every discovered item, record:

| Field | Required information |
|---|---|
| Content name | Actual name |
| Content type | Course, service, company detail, etc. |
| Description | Existing description |
| Source | Original page or section |
| Image | Existing asset, if available |
| Destination | Existing URL, if applicable |
| Status | Verified, missing or needs approval |

Do not invent business information to fill missing areas.

If the live website cannot be fully inspected, inspect its source repository if available. Otherwise, document the missing information and keep the corresponding content configurable.

## 2.3 Discovery deliverables

Before development, create:

1. `docs/content-inventory.md`
2. `docs/reference-analysis.md`
3. `docs/sitemap.md`
4. `docs/design-system.md`
5. `docs/functional-requirements.md`

Do not silently replace existing SSR information with generic EdTech content.

---

# 3. TARGET USERS AND USER JOURNEYS

The actual audience segments must be validated using SSR's existing offerings. Use the following provisional user groups to guide the UX.

## 3.1 User groups

### Group A — Students

People exploring technology training opportunities, courses and practical learning.

Primary needs:
- Understand available programs.
- Discover course details.
- Understand learning requirements.
- Submit enquiries.

### Group B — Fresh Graduates

People looking to improve technical capabilities and prepare for professional opportunities.

Primary needs:
- Identify relevant training.
- Review learning outcomes.
- Understand project exposure.
- Access available career guidance.

### Group C — Working Professionals

People who may want to expand their skills or learn additional technologies.

Primary needs:
- Explore relevant programs.
- Compare learning options.
- Understand program structure.
- Contact the organization.

### Group D — Parents and Decision Makers

People evaluating educational options for students.

Primary needs:
- Understand SSR Technologies.
- Review training information.
- Obtain reliable contact details.
- Submit enquiries.

## 3.2 Main user journey

Visitor opens website → Understands the brand → Explores programs → Selects a program → Reviews details and curriculum → Submits enquiry → Receives confirmation → SSR team follows up.

## 3.3 Secondary user journey

Visitor opens website → Explores About Us → Understands the organization → Reviews available services → Visits Contact → Contacts SSR Technologies.

Every page must make the next logical action obvious.

---

# 4. COMPLETE WEBSITE INFORMATION ARCHITECTURE

Create the following page structure.

## Primary routes

| Route | Page |
|---|---|
| `/` | Homepage |
| `/programs` | Programs / Courses |
| `/programs/:slug` | Individual Program Details |
| `/categories/:slug` | Program Category |
| `/about` | About SSR Technologies |
| `/learning-experience` | Learning Methodology |
| `/career-support` | Career Support, if offered |
| `/success-stories` | Student Success Stories, if available |
| `/contact` | Contact |
| `/enquiry-success` | Enquiry Confirmation |
| `/privacy-policy` | Privacy Policy |
| `/terms-and-conditions` | Terms and Conditions |
| `/404` | Not Found |

Optional pages must only be published when SSR has the corresponding content or service. Do not create empty pages just to fill the sitemap.

## Global navigation structure

**Header:**
- SSR Tech Hub logo.
- Home.
- Explore Programs.
- Learning Experience.
- Career Support, if applicable.
- About Us.
- Contact.
- Main CTA: Enquire Now.

**Footer:**
- Company information.
- Program categories.
- Important pages.
- Contact details.
- Social media links, if verified.
- Legal links.
- Copyright information.

---

# 5. GLOBAL DESIGN SYSTEM

## 5.1 Brand identity

Use the provided SSR Technologies logo as the definitive brand asset.

Requirements:
- Preserve original logo proportions.
- Do not distort the logo.
- Do not recreate the logo using text.
- Do not replace the official logo with an AI-generated variation.
- Ensure sufficient clear space around it.
- Prepare visually compatible light and dark surface treatments without modifying the official artwork.

## 5.2 Color palette

Derive final colors from the supplied brand logo.

Initial proposed tokens:

| Token | Color | Usage |
|---|---|---|
| Brand Green | `#63CD92` | Highlights |
| Brand Teal | `#13A6B5` | Primary identity |
| Deep Teal | `#078D99` | Hover states |
| Dark Navy | `#102A43` | Headings |
| Primary Text | `#263746` | Body content |
| Secondary Text | `#64748B` | Descriptions |
| Background | `#F5F9FA` | Alternate sections |
| White | `#FFFFFF` | Main surfaces |
| Border | `#E5EBEF` | Separators |

These are initial design tokens; validate them against the actual logo before finalizing.

## 5.3 Typography

Use a professional typography system.

Suggested:
- Headings: Manrope.
- Body: Inter.
- Fallback: system sans-serif.

Typography requirements:
- Strong heading hierarchy.
- Comfortable paragraph line-height.
- Consistent font weights.
- No overly decorative fonts.
- No unnecessarily small text.
- Consistent numerical typography.

## 5.4 Layout system

Use a consistent content grid.

Proposed:
- Maximum content width: 1240–1320px.
- Desktop side gutters: 48–64px.
- Tablet side gutters: 28–36px.
- Mobile side gutters: 18–22px.
- Standard section spacing: 80–112px on desktop.
- Tablet section spacing: 60–80px.
- Mobile section spacing: 44–64px.

Use consistent spacing tokens throughout the application.

## 5.5 Component visual language

Create a unified system for:

- Primary buttons.
- Secondary buttons.
- Outline buttons.
- Course cards.
- Category cards.
- Testimonial cards.
- Navigation items.
- Breadcrumbs.
- Badges.
- Form fields.
- Modals.
- Accordions.
- Section headings.
- CTA panels.
- Footer links.

All components must share consistent radii, spacing, typography and interaction states.

---

# 6. PAGE-BY-PAGE REQUIREMENTS

# PAGE 01 — HOMEPAGE

**Route:** `/`  
**Purpose:** Introduce SSR Tech Hub, communicate its offerings and guide visitors towards exploring programs or submitting enquiries.

The homepage is the most important page. It must be carefully composed rather than becoming a collection of unrelated sections.

## Section 1: Announcement Bar

**Purpose:** Display a relevant announcement.

Content:
- A verified announcement, admission notification or important message.
- Optional link to the relevant page.
- Close button.

Behavior:
- Can be dismissed.
- Does not cover navigation.
- On mobile, long text must truncate or wrap cleanly.
- Do not display fabricated admission deadlines.

## Section 2: Main Navigation

**Purpose:** Provide the primary navigation experience.

Desktop:
- Logo on the left.
- Navigation in the center.
- Main enquiry CTA on the right.
- Sticky behavior on scroll.

Navigation labels:
- Home.
- Explore Programs.
- Learning Experience.
- Career Support, if applicable.
- About Us.
- Contact.

Implement interactive mega menus where the number of programs or categories justifies them.

Mega menu design:
- Two or three columns.
- Category heading.
- Program links.
- Short supporting descriptions.
- View All Programs link.

Mobile:
- Logo.
- Menu icon.
- Expandable navigation drawer.
- Nested menu support.
- Prominent enquiry CTA.

## Section 3: Hero Section

**Purpose:** Communicate the value proposition immediately.

Layout:
- Two-column desktop composition.
- Text on the left.
- Brand-related educational/technology visual on the right.

Content:

Eyebrow: `WELCOME TO SSR TECH HUB`

Proposed heading: `Build Skills for the Technology-Driven Future.`

Supporting text: `Discover technology-focused learning opportunities designed to help you develop practical capabilities and grow with confidence.`

The final headline and description must be adapted to verified company positioning.

Buttons:
- Explore Programs.
- Talk to Our Team.

Supporting content:
- Optional verified brand or training highlights.

Visual:
- Use an authentic educational/technology image or premium custom visual.
- A subtle combination of floating course cards, interface panels or technology-themed visuals is acceptable.
- Use the SSR gradient as an accent.
- Do not create excessive decorative elements.

Mobile behavior:
- Stacked composition.
- Text first.
- Visual second.
- Full-width or comfortably sized CTAs.
- No text overlay on complex imagery.

## Section 4: Brand Trust / Credibility Strip

**Purpose:** Present evidence that helps visitors understand the organization.

Possible information:
- Verified affiliations.
- Actual certifications.
- Real partners.
- Industry associations.
- Verified achievements.

Do not display third-party company logos without authorization.

If there are no verified credentials, replace the section with an informative company introduction rather than fabricated logos.

## Section 5: Explore Learning Categories

**Purpose:** Help users discover the available learning domains.

Content:
- Section heading.
- Short description.
- Category cards generated from verified SSR program data.

Each category card:
- Category name.
- Description.
- Relevant visual.
- Number of programs only when accurate.
- Explore link.

Interaction:
- Clicking a category navigates to its filtered category page.
- Cards respond to hover and keyboard focus.

Layout:
- Desktop: 3–4 columns, depending on card width.
- Tablet: 2 columns.
- Mobile: 1 column or a deliberately designed horizontal carousel.

## Section 6: Featured / Trending Programs

**Purpose:** Highlight important programs and encourage exploration.

Content:
- Section heading.
- Short supporting description.
- Featured program cards.
- View All Programs CTA.

Each card must contain:
1. Program image or category visual.
2. Program title.
3. Category.
4. Short description.
5. Relevant technology tags.
6. Duration, only if available.
7. Program level, only if available.
8. Explore Program CTA.

Do not repeat every available program on the homepage. Use a curated subset managed through program data.

Interactions:
- Horizontal carousel on suitable desktop layouts.
- Touch-friendly horizontal scrolling on mobile.
- Card opens corresponding program detail page.

## Section 7: Why Choose SSR Tech Hub?

**Purpose:** Explain the actual educational value proposition.

Use 3–5 evidence-supported feature cards.

Potential topics, only if applicable:
- Structured learning.
- Practical exposure.
- Guided instruction.
- Project-based learning.
- Learning support.
- Industry-relevant technologies.

Each feature:
- Icon.
- Heading.
- Explanation.

Do not publish unsupported claims.

## Section 8: Learning Experience

**Purpose:** Explain how a student progresses through training.

Present a visual process such as:

1. **Discover** — Understand the program and learning goals.
2. **Learn** — Study the concepts and technologies.
3. **Practice** — Apply knowledge through exercises and practical work.
4. **Build** — Create projects, where the program supports this.
5. **Progress** — Review learning outcomes and relevant next steps.

Adjust the steps based on SSR's actual teaching methodology.

Desktop: Horizontal progression timeline or connected cards.  
Mobile: Vertical timeline with clearly ordered steps.

## Section 9: Practical Projects / Learning Outcomes

**Purpose:** Show what learners may gain from their chosen programs.

Display:
- Project examples.
- Technologies used.
- Practical outcomes.
- Learning examples.

Every displayed project must be real, available or approved as illustrative educational content.

Where actual projects are unavailable, keep the section unpublished until approved.

## Section 10: Career Development

**Purpose:** Explain available professional development support.

Possible services:
- Resume preparation.
- Interview preparation.
- Career guidance.
- Mock interviews.
- Placement assistance.

Only show the services actually offered.

Display:
- Short introduction.
- Available support services.
- Explanation of each.
- Career Support CTA.

Never promise guaranteed employment unless there is an explicitly verified and approved guarantee.

## Section 11: Student Testimonials

**Purpose:** Build trust through authentic learner experiences.

Each testimonial:
- Student name.
- Photograph, with permission.
- Program name.
- Testimonial.
- Current role or organization, if verified.

Interactions:
- Carousel controls.
- Keyboard-accessible navigation.
- Touch swipe.

If no approved testimonials exist, do not create fabricated students or quotes.

## Section 12: Trainer / Instructor Showcase

**Purpose:** Introduce the people delivering educational programs.

Each trainer profile:
- Photo.
- Name.
- Professional title.
- Relevant qualifications.
- Expertise.
- Experience, if verified.

Display only approved trainer information. If information is insufficient, omit the section.

## Section 13: Frequently Asked Questions

**Purpose:** Answer common questions before enquiry submission.

Suggested question categories:
- Courses.
- Eligibility.
- Learning methodology.
- Training format.
- Course duration.
- Fees.
- Certification.
- Career support.
- Contact and admissions.

Answers must reflect actual SSR policies.

Interaction:
- Accordion.
- Single-open or multiple-open behavior.
- Keyboard controls.
- Smooth transition.

## Section 14: Final CTA

**Purpose:** Convert interested visitors into leads.

Suggested heading: `Ready to Take Your Next Step?`

Supporting text: `Explore available learning opportunities and connect with the SSR Tech Hub team.`

Buttons:
- Explore Programs.
- Enquire Now.

## Section 15: Footer

**Column 1 — Brand:**
- SSR Technologies logo.
- Short company description.

**Column 2 — Explore:**
- All Programs.
- Categories.
- Learning Experience.

**Column 3 — Company:**
- About Us.
- Career Support, if available.
- Contact.

**Column 4 — Connect:**
- Verified email.
- Verified telephone.
- Verified address.
- Approved social links.

Bottom:
- Copyright.
- Privacy Policy.
- Terms and Conditions.

Mobile: Stacked columns; collapsible footer groups may be used where appropriate.

---

# PAGE 02 — PROGRAM / COURSE CATALOG

**Route:** `/programs`  
**Purpose:** Allow users to explore, search and filter all available SSR learning programs.

## Section 1: Page Header

Content:
- Breadcrumb.
- Heading: `Explore Our Programs`.
- Description explaining what visitors can discover.

## Section 2: Search and Filters

Search by:
- Program name.
- Relevant technology.
- Category keywords.

Filters:
- Category.
- Skill level, if provided.
- Duration, if provided.
- Delivery mode, if provided.
- Other actual program attributes.

Available filters must be derived from the course dataset.

Behavior:
- Search updates results.
- Multiple filters combine correctly.
- Clear All resets selections.
- Show active filter indicators.
- Display the number of results.
- Empty search results show a useful message.
- Filters must work on mobile through an accessible drawer or modal.

## Section 3: Program Results

Display a responsive grid of program cards. Every card must follow the global course-card design.

Support:
- Pagination or Load More when necessary.
- Stable ordering.
- Clear loading states.

Card CTA: `View Program`.

## Section 4: Discovery CTA

Display a compact enquiry panel: `Need help choosing a program?`

Button: `Talk to Our Team`.

## Section 5: Footer

Use the global footer.

---

# PAGE 03 — PROGRAM CATEGORY

**Route:** `/categories/:slug`  
**Purpose:** Display all programs associated with a specific learning category.

Required sections:

1. Breadcrumb.
2. Category title.
3. Category introduction.
4. Relevant category image.
5. Available programs.
6. Category-specific learning information, where available.
7. Related categories.
8. Enquiry CTA.

The page must automatically display the appropriate programs based on the selected category. Do not manually duplicate course information across pages.

---

# PAGE 04 — INDIVIDUAL PROGRAM DETAILS

**Route:** `/programs/:slug`  
**Purpose:** Provide comprehensive information about an individual learning program and encourage enquiries.

This page is a high-priority conversion page.

## Section 1: Breadcrumb

Home → Programs → Category → Program Name.

## Section 2: Program Hero

Desktop:
- Main information on the left.
- Enquiry panel or program summary on the right.

Content:
- Category.
- Program title.
- Detailed summary.
- Technology tags.
- Duration, if verified.
- Level, if verified.
- Learning format, if verified.

CTAs:
- Enquire About This Program.
- Download Brochure, only when an approved brochure exists.

Mobile:
- Stacked layout.
- Enquiry CTA remains easily accessible.

## Section 3: Program Overview

Explain:
- What this program teaches.
- Who it is designed for.
- Why a learner might choose it.
- What the learner can expect.

## Section 4: Learning Outcomes

Show specific, measurable learning outcomes where supported. Use concise bullet points or structured cards. Avoid vague marketing claims.

## Section 5: Curriculum

Present a structured module-based curriculum.

Each module:
- Module number.
- Module title.
- Topics covered.
- Short description.
- Estimated hours, if verified.

Use expandable module panels.

## Section 6: Technologies Covered

Display relevant technologies using clean badges, grouped by topic. Only include technologies genuinely taught in the program.

## Section 7: Practical Learning

Explain:
- Exercises.
- Assignments.
- Labs.
- Projects.
- Other practical activities.

Include project examples only when approved.

## Section 8: Requirements / Eligibility

Display:
- Prerequisites.
- Required knowledge.
- Intended learners.
- Equipment or software requirements, if relevant.

If no eligibility restrictions exist, do not invent them.

## Section 9: Teaching Methodology

Explain:
- Instruction format.
- Guided practice.
- Assessment.
- Learning resources.
- Available learner support.

Show only confirmed program features.

## Section 10: Trainer Profile

Include the instructor's approved profile if available.

## Section 11: Career Relevance

Explain relevant skills and possible application areas. Do not promise employment or salary outcomes.

## Section 12: Related Programs

Display related programs from the same or relevant categories.

## Section 13: Program FAQs

Display questions specific to the selected program.

## Section 14: Final Enquiry CTA

Form fields:
- Name.
- Email.
- Phone.
- Program name, preselected.
- Message.
- Consent to receive a response.

CTA: `Submit Enquiry`.

## Sticky CTA behavior

Desktop: Optional sticky enquiry summary panel.  
Mobile: Optional bottom enquiry bar. It must never obscure page content, must include safe-area spacing, and must disappear when an overlapping enquiry form is open.

---

# PAGE 05 — ABOUT SSR TECHNOLOGIES

**Route:** `/about`  
**Purpose:** Establish the company's identity, credibility, values and organizational background.

## Section 1: About Hero

Heading: `About SSR Technologies`.

Supporting text: A verified introduction to the organization.

Visual: Official logo and authentic company-related imagery.

## Section 2: Company Overview

Include:
- Company introduction.
- What the organization does.
- Its educational or technology focus.
- Its intended audience.

Use actual company information.

## Section 3: Vision and Mission

Separate cards:
- **Our Vision:** The organization's approved future direction.
- **Our Mission:** The organization's approved purpose.

Do not invent official statements.

## Section 4: What We Do

Present actual business activities as separate service or offering cards.

Each card:
- Name.
- Description.
- Relevant image or icon.
- Learn More link, where applicable.

## Section 5: Our Approach

Explain the company's actual approach to education, training or technology services.

## Section 6: Team / Leadership

Include approved team profiles only.

## Section 7: Why SSR Technologies?

Present verified differentiators supported by company information.

## Section 8: CTA

Invite visitors to explore programs or contact the company.

---

# PAGE 06 — LEARNING EXPERIENCE

**Route:** `/learning-experience`  
**Purpose:** Explain the learning methodology and how programs are delivered.

Sections:

1. Hero with learning-oriented headline.
2. Learning philosophy.
3. Training methodology.
4. Instructor-led or self-paced format, if applicable.
5. Practical learning approach.
6. Projects and assessments.
7. Student engagement and support.
8. Learning resources.
9. Common questions.
10. Explore Programs CTA.

Each section must explain the learning experience with meaningful content rather than decorative labels.

Create a visual journey/timeline.

- **Desktop:** Horizontal journey or well-organized section cards.
- **Tablet:** Two-column progression or vertically stacked sections.
- **Mobile:** Vertical progression.

Only advertise actual features of the SSR learning experience.

---

# PAGE 07 — CAREER SUPPORT

**Route:** `/career-support`  
**Publish only if SSR Technologies actually provides career-related support.**

**Purpose:** Describe available professional preparation services.

Sections:

1. Career Support Hero.
2. Career development introduction.
3. Available support services.
4. Resume preparation.
5. Interview preparation.
6. Mock interview support.
7. Professional guidance.
8. Relevant projects or portfolio development.
9. Real student outcomes, if verified.
10. FAQs.
11. Enquiry CTA.

Each service card must explain what the learner receives and any applicable limitations. Do not claim guaranteed placement or employment.

---

# PAGE 08 — STUDENT SUCCESS STORIES

**Route:** `/success-stories`  
**Publish only when authentic, approved stories are available.**

**Purpose:** Build trust through actual learner experiences.

Page structure:

1. Hero introduction.
2. Featured learner story.
3. Student testimonial grid.
4. Program-wise stories.
5. Videos, if available.
6. Relevant achievements, if verified.
7. Explore Programs CTA.

Each story should contain:
- Student name.
- Photograph or video.
- Program.
- Background, where approved.
- Learning experience.
- Outcome, where verified.

Student privacy and image permissions are mandatory.

---

# PAGE 09 — CONTACT

**Route:** `/contact`  
**Purpose:** Help prospective students and other visitors reach SSR Technologies.

## Section 1: Contact Hero

Heading: `Let's Connect`.

Supporting content: Invite questions regarding programs, training and organizational information.

## Section 2: Contact Information

Display only verified details:
- Official telephone.
- Official email.
- Physical address.
- Business hours.
- Official social media links.

Use clickable telephone and email links.

## Section 3: Contact Form

Fields:
1. Full Name.
2. Email Address.
3. Phone Number.
4. Enquiry Type.
5. Program Selection, where relevant.
6. Message.
7. Consent checkbox.

Required behavior:
- Required-field validation.
- Email format validation.
- Phone validation appropriate to the configured markets.
- Clear error messages.
- Loading indicator.
- Success state.
- Failure state.
- Duplicate-submission protection.

## Section 4: Location

Display an interactive map only if an accurate, approved business address is available.

## Section 5: FAQs

Include common contact and admission questions supported by SSR information.

---

# PAGE 10 — ENQUIRY SUCCESS

**Route:** `/enquiry-success`  
**Purpose:** Confirm successful enquiry submission.

Display:
- Success icon.
- Confirmation heading.
- Explanation that the enquiry has been received.
- Reference number, if generated by the backend.
- Expected response time, only if approved.
- Return Home button.
- Explore Programs link.

The page must only be accessible as a true success state after successful form submission. It must not falsely indicate that an unsuccessful submission was received.

---

# PAGE 11 — LEGAL PAGES

Create:
- Privacy Policy.
- Terms and Conditions.

Requirements:
- Use approved legal content.
- Explain relevant data processing and enquiry form handling.
- Link both pages from every global footer.
- Maintain readable, responsive typography.

Do not invent legal commitments or certifications.

---

# 7. GLOBAL HEADER AND MEGA MENU SPECIFICATION

The header is a reusable global component.

## Desktop header

Layout:
- Left: Logo.
- Center: Navigation.
- Right: Primary CTA.

Behavior:
- Sticky on scroll.
- Subtle background/shadow transition.
- Active navigation indication.
- Hover and click support for nested menus.

## Mega menu

Program menu:
- Category links.
- Relevant featured programs.
- View All Programs.

Each menu item must have:
- Title.
- Optional short explanation.
- Correct route.

Do not put large decorative visuals in menus if they reduce readability.

## Tablet navigation

- Compact horizontal navigation where space permits.
- Otherwise switch to a menu drawer.
- Avoid compressing labels until they become unreadable.

## Mobile navigation

- Full-width slide-in drawer or well-designed dropdown.
- Accessible close button.
- Expandable submenu.
- Body scroll lock while the drawer is open.
- Escape key support.
- Focus management.
- Enquiry CTA.

---

# 8. MULTI-DEVICE RESPONSIVE DESIGN REQUIREMENTS

Responsive behavior is mandatory and must be designed intentionally for every device category. A desktop layout must not simply be scaled down to fit smaller screens.

## 8.1 Target viewport widths

Use these as reference testing widths, not the only supported sizes.

| Device class | Width |
|---|---:|
| Small mobile | 320–374px |
| Standard mobile | 375–429px |
| Large mobile | 430–599px |
| Small tablet | 600–767px |
| Tablet | 768–1023px |
| Small laptop | 1024–1279px |
| Desktop | 1280–1535px |
| Large desktop | 1536px and above |

Test both portrait and landscape where relevant.

## 8.2 Mobile specifications

Priorities:
- Mobile-first layout.
- Minimal header height.
- Easy thumb navigation.
- Single-column content where appropriate.
- Responsive cards.
- Readable text without zooming.
- Comfortable form fields.
- No horizontal page overflow.
- Sticky CTA only when useful.
- Touch-friendly controls.
- Proper image cropping.

Navigation:
- Hamburger menu.
- Expandable categories.
- Clear CTA.

Course catalog:
- Search at the top.
- Filter drawer.
- Stacked course cards.

Program detail:
- Title and overview first.
- Program information in logical order.
- Easy-to-access enquiry CTA.

Forms:
- One column.
- Large touch targets.
- Appropriate keyboard input types.
- Clear validation.

## 8.3 Tablet specifications

Tablet must be treated as its own design class.

Requirements:
- Two-column layouts when they remain readable.
- Compact navigation or drawer.
- Optimized card grids.
- Adapted mega menus.
- Properly proportioned hero imagery.
- Adequate touch targets.
- Avoid cramped desktop three-column designs.

## 8.4 Laptop specifications

Requirements:
- Balanced content width.
- No excessive whitespace.
- Well-organized navigation.
- Properly proportioned hero composition.
- Readable program cards.
- Consistent section spacing.

## 8.5 Desktop specifications

Requirements:
- Full navigation.
- Appropriate mega menus.
- Strong visual hierarchy.
- Multi-column program grids.
- Richer content compositions.
- Hover interactions.
- Large professional imagery.
- Sticky elements where useful.

## 8.6 Large desktop specifications

Do not allow content to stretch excessively. Use a maximum-width container and distribute whitespace intelligently.

## 8.7 Responsive acceptance rules

- No horizontal overflow at target widths.
- No cut-off text.
- No overlapping controls.
- No distorted images.
- No unreadable navigation.
- No inaccessible hover-only functionality.
- No fixed-width sections that break mobile.
- No dialogs extending beyond the viewport.
- Proper safe-area support on modern mobile devices.

---

# 9. INTERACTION AND ANIMATION SPECIFICATION

Animations must be premium, subtle and purposeful.

## Required animations

### Navigation
- Smooth mega menu opening.
- Subtle header transition.
- Active-item feedback.

### Hero
- Text reveal.
- Visual entrance.
- Optional subtle floating elements.

### Scroll sections
- Fade and slight upward movement.
- Staggered reveal for grouped items.

### Course cards
- Small elevation change.
- Image scale transition, if appropriate.
- Border or shadow feedback.

### Buttons
- Hover.
- Active.
- Focus.
- Loading.
- Disabled states.

### FAQs
- Smooth expand/collapse.

### Page transitions
- Restrained transition effects.

## Technical recommendations

Prefer:
- CSS transitions for basic interactions.
- Framer Motion for component-level motion.
- GSAP only for complex effects that genuinely require it.

## Animation constraints

- Respect `prefers-reduced-motion`.
- Avoid unnecessary scroll hijacking.
- Avoid excessive parallax.
- Do not animate every element.
- Prioritize performance.
- Preserve accessibility.
- Avoid motion that delays access to important content.

---

# 10. CONTENT MANAGEMENT AND DATA STRUCTURE

All repeatable website content must be centrally managed. Do not duplicate course content across the homepage, catalog and detail pages.

## 10.1 Program data model

Create a reusable program data structure with fields such as:

- `id`
- `slug`
- `title`
- `category`
- `shortDescription`
- `fullDescription`
- `image`
- `technologies`
- `duration`
- `level`
- `learningMode`
- `eligibility`
- `outcomes`
- `curriculum`
- `projects`
- `instructor`
- `faqs`
- `featured`
- `published`
- `displayOrder`

Optional values must remain optional. Only populate fields supported by actual SSR information.

## 10.2 Category data model

Fields:
- `id`
- `slug`
- `name`
- `description`
- `image`
- `programIds`
- `published`
- `displayOrder`

## 10.3 Testimonials data model

Fields:
- `id`
- `name`
- `role`
- `program`
- `testimonial`
- `image`
- `organization`
- `published`
- `permissionStatus`

## 10.4 Trainer data model

Fields:
- `id`
- `name`
- `designation`
- `photograph`
- `biography`
- `qualifications`
- `expertise`
- `approvedForDisplay`

## 10.5 FAQ data model

Fields:
- `id`
- `question`
- `answer`
- `category`
- `programId`
- `displayOrder`
- `published`

## 10.6 Data management requirements

For the initial release, structured local data or a connected CMS may be used depending on the existing project. The architecture should allow migration to a CMS or backend without rewriting the complete frontend.

---

# 11. ENQUIRY AND LEAD MANAGEMENT

Lead generation must be a genuine working feature.

## 11.1 Enquiry sources

Visitors can enquire through:
- Homepage hero.
- Program cards.
- Program details.
- Contact page.
- Global header.
- Footer.
- WhatsApp, if configured.

## 11.2 Enquiry form workflow

User opens enquiry form → User enters details → Client-side validation occurs → Data is sent securely to the configured backend or CRM → Backend validates the submission → Submission status is returned → Confirmation is displayed only when the backend confirms success.

## 11.3 Data fields

- Name.
- Email.
- Phone.
- Program interest.
- Message.
- Consent.
- Page source.
- Submission timestamp.

Collect only necessary information.

## 11.4 Backend integration

Use an existing SSR backend or an approved integration. If none exists, implement a clearly documented server-side endpoint and provide an integration recommendation.

Never expose private API keys or secrets in frontend code.

## 11.5 Error handling

Support:
- Missing fields.
- Invalid email.
- Invalid phone.
- Network failure.
- Server error.
- Duplicate submissions.
- Successful submission.

Never show a success screen when data has not been saved or transmitted successfully.

---

# 12. WHATSAPP AND COMMUNICATION INTEGRATION

If the organization provides an official WhatsApp business number, configure:
- Floating WhatsApp contact.
- Contact-page CTA.
- Optional enquiry-specific WhatsApp messages.

The number must be obtained from verified company information. Do not invent a WhatsApp number.

Requirements:
- Correct mobile deep link.
- Correct desktop web link.
- Contextual prefilled message.
- Accessible label.
- No obstruction of important mobile controls.

Phone and email links must use the official contact details.

---

# 13. TECHNICAL REQUIREMENTS

## 13.1 Project preservation

First inspect the existing project.

Determine:
- Frontend framework.
- Existing dependencies.
- Existing routes.
- Existing components.
- Build configuration.
- Environment variables.
- Deployment setup.
- Backend integrations.

Preserve the working stack wherever possible. If the project currently uses React + Vite, retain React + Vite unless there is a documented and justified reason to migrate.

Do not rebuild the project blindly.

## 13.2 Recommended technology stack

Frontend:
- React.
- TypeScript.
- Vite.
- Tailwind CSS or the existing styling system.
- React Router.
- Framer Motion.

Additional:
- React Hook Form for form handling.
- Zod for validation.
- Lucide icons.
- Reusable custom components.

Use current package versions compatible with the existing project. Do not add unnecessary libraries.

## 13.3 Code organization

Recommended structure:

```text
src/
  assets/
    images/
    logos/
  components/
    common/
      Button
      SectionHeading
      Breadcrumb
      Badge
    layout/
      Header
      Footer
      MainLayout
    navigation/
      DesktopNavigation
      MobileNavigation
      MegaMenu
    programs/
      ProgramCard
      ProgramGrid
      ProgramFilters
      ProgramSearch
      ProgramDetails
    forms/
      EnquiryForm
      ContactForm
    sections/
      Hero
      CategorySection
      Testimonials
      LearningJourney
      CTASection
      FAQSection
  pages/
    Home
    Programs
    ProgramCategory
    ProgramDetails
    About
    LearningExperience
    CareerSupport
    SuccessStories
    Contact
    EnquirySuccess
    NotFound
  data/
    programs
    categories
    navigation
    testimonials
    faqs
  hooks/
  services/
  utils/
  types/
```

This structure is a recommendation. Adapt to the existing project where appropriate.

## 13.4 Routing

Implement:
- Correct routes.
- Dynamic program slugs.
- Unknown-route handling.
- Proper redirects where necessary.
- Consistent global layout.
- Browser back/forward support.
- Working direct URLs on Vercel.

## 13.5 State management

Use the simplest suitable approach. Do not introduce a large state management library for a mostly content-driven public website.

Use local state for:
- Menu.
- Filters.
- Search.
- Modal.
- FAQ.

Use shared state or a suitable store only when required.

---

# 14. SEO REQUIREMENTS

Every indexable page must support:
- Unique page title.
- Unique meta description.
- Canonical URL.
- Open Graph title.
- Open Graph description.
- Relevant social preview image.
- Semantic headings.
- Descriptive image alt text.
- Internal links.
- Sitemap.
- Robots.txt.

Structured data:
- Organization schema where appropriate.
- Breadcrumb schema.
- Course schema only where applicable and accurate.
- FAQ schema only when eligible and properly implemented.

Avoid duplicate metadata between programs. Do not create fake review ratings or unsupported educational credentials.

---

# 15. ACCESSIBILITY

Target WCAG 2.2 AA where practical.

Requirements:
- Semantic HTML.
- Keyboard-accessible navigation.
- Visible focus indicators.
- Proper form labels.
- Helpful validation messages.
- Sufficient color contrast.
- Descriptive alternative text.
- Accessible dialogs.
- Accessible mega menus.
- Screen-reader-friendly controls.
- Reduced-motion support.
- Meaningful button names.
- Proper heading order.

Do not use color alone to communicate errors or active states.

---

# 16. PERFORMANCE REQUIREMENTS

The website must load quickly and remain smooth on mobile networks.

Targets:
- Good Core Web Vitals.
- Responsive image sizes.
- WebP/AVIF where appropriate.
- Lazy-load below-the-fold images.
- Prioritize the main hero image appropriately.
- Avoid oversized assets.
- Minimize unused JavaScript.
- Code split larger routes where useful.
- Avoid excessive animation.
- Limit third-party scripts.

Suggested performance objectives:

| Metric | Target |
|---|---:|
| LCP | ≤ 2.5 seconds |
| INP | ≤ 200 ms |
| CLS | ≤ 0.1 |

Measure actual production performance before claiming these targets have been achieved.

---

# 17. SECURITY AND PRIVACY

Implement:
- Server-side form validation.
- Secure handling of environment variables.
- Spam protection.
- Rate limiting for public forms.
- Appropriate data access restrictions.
- Safe external links.
- Input sanitization.
- No exposure of private keys.
- Data collection transparency.

Do not store sensitive user information unnecessarily. Use appropriate consent and privacy notices for enquiry forms.

---

# 18. ANALYTICS AND CONVERSION MEASUREMENT

Prepare the architecture for an approved analytics integration.

Potential events:
- Homepage view.
- Programs page view.
- Category selection.
- Program detail view.
- Search usage.
- Filter usage.
- Enquiry form opened.
- Enquiry submitted.
- WhatsApp click.
- Phone click.
- Email click.

Analytics must respect the organization's consent and privacy requirements. Do not hardcode tracking IDs.

---

# 19. ADMINISTRATION AND FUTURE SCALABILITY

Initial scope: A public-facing marketing and program discovery website.

Do not assume that a complete learning management system or student portal is included.

Prepare the architecture so future functionality can be added.

Possible future extensions:
- CMS-based course management.
- Batch management.
- Student registration.
- Student dashboard.
- Learning management system.
- Video lessons.
- Assessments.
- Certificates.
- Payment gateway.
- Student progress tracking.
- Notifications.
- Admin dashboard.

These are future roadmap possibilities, not release-one requirements.

---

# 20. TESTING REQUIREMENTS

## 20.1 Functional testing

Verify:
- All navigation links.
- Mega menus.
- Mobile menus.
- Program search.
- Category filters.
- Program details.
- Related programs.
- Enquiry forms.
- Validation.
- Success and error states.
- Contact links.
- WhatsApp links.
- Breadcrumbs.
- FAQs.
- Footer links.
- 404 route.

## 20.2 Responsive testing

Test at minimum:
- 320px mobile.
- 375px mobile.
- 390px mobile.
- 430px mobile.
- 768px tablet.
- 1024px tablet/small laptop.
- 1280px laptop.
- 1440px desktop.
- 1920px large desktop.

Test both portrait and landscape where relevant.

## 20.3 Browser testing

Verify:
- Chrome.
- Edge.
- Firefox.
- Safari.
- Android browsers.
- iOS Safari.

## 20.4 Accessibility testing

Verify:
- Keyboard navigation.
- Focus order.
- Form labels.
- Contrast.
- Screen reader labels.
- Menu accessibility.
- Reduced motion.

## 20.5 Performance testing

Use:
- Lighthouse.
- PageSpeed Insights.
- Browser performance tools.

Identify and fix:
- Oversized images.
- Layout shifts.
- Unnecessary JavaScript.
- Slow-loading sections.
- Excessive animations.

---

# 21. ACCEPTANCE CRITERIA

The project is complete only when the following requirements are satisfied.

## Design

- [ ] SSR Technologies logo is preserved.
- [ ] Brand colors are consistently applied.
- [ ] Typography system is consistent.
- [ ] Homepage has a premium visual experience.
- [ ] Navigation and mega menus function correctly.
- [ ] Course cards are consistent.
- [ ] All pages share a common design language.
- [ ] Visual hierarchy is clear.

## Page completeness

- [ ] Homepage completed.
- [ ] Programs catalog completed.
- [ ] Program category pages completed, where applicable.
- [ ] Program detail template completed.
- [ ] About page completed.
- [ ] Learning Experience page completed.
- [ ] Career Support page completed, where applicable.
- [ ] Success Stories page completed, where applicable.
- [ ] Contact page completed.
- [ ] Success state completed.
- [ ] Legal pages completed with approved content.
- [ ] 404 page completed.

## Functionality

- [ ] Navigation works.
- [ ] Search works.
- [ ] Filters work.
- [ ] Program links work.
- [ ] Forms validate correctly.
- [ ] Backend submission works.
- [ ] Confirmation reflects actual submission status.
- [ ] Contact links work.
- [ ] No decorative non-functional buttons remain.

## Responsive behavior

- [ ] Mobile layout verified.
- [ ] Tablet layout verified.
- [ ] Laptop layout verified.
- [ ] Desktop layout verified.
- [ ] Large desktop layout verified.
- [ ] No horizontal overflow.
- [ ] No overlapping content.
- [ ] Mobile forms are usable.

## Quality

- [ ] SEO metadata added.
- [ ] Accessibility tested.
- [ ] Performance measured.
- [ ] No broken images.
- [ ] No broken routes.
- [ ] No console errors.
- [ ] No fabricated business information.
- [ ] Vercel production deployment verified.

---

# 22. IMPLEMENTATION PHASES

Follow the implementation sequence.

## Phase 1 — Discovery

Deliver:
- Existing project audit.
- upGrad reference audit.
- SSR content inventory.
- Sitemap.
- Feature inventory.
- Missing content report.

Do not begin by replacing all existing code.

## Phase 2 — Design System

Create:
- Brand color tokens.
- Typography.
- Spacing.
- Buttons.
- Cards.
- Navigation.
- Form components.
- Responsive grid.
- Interaction states.

## Phase 3 — Core Layout

Build:
- Global header.
- Desktop navigation.
- Mobile navigation.
- Mega menus.
- Footer.
- Global page layout.

## Phase 4 — Homepage

Implement every approved homepage section in the specified order. Test all breakpoints.

## Phase 5 — Program Ecosystem

Build:
- Programs catalog.
- Search.
- Filters.
- Category pages.
- Program detail template.
- Related programs.

Use centralized program data.

## Phase 6 — Organization Pages

Build:
- About.
- Learning Experience.
- Career Support, where applicable.
- Success Stories, where applicable.
- Contact.

## Phase 7 — Functionality

Implement:
- Enquiry forms.
- Backend integration.
- Contact actions.
- Search and filtering.
- Navigation behavior.
- Validation.
- Error handling.

## Phase 8 — Quality Assurance

Perform:
- Responsive testing.
- Browser testing.
- Accessibility testing.
- Performance testing.
- SEO checks.
- Functional testing.

Fix all critical issues.

## Phase 9 — Deployment

Deploy to Vercel.

Verify:
- Production routes.
- Direct page access.
- Environment configuration.
- Form submissions.
- Production assets.
- Mobile rendering.
- Domain configuration, if applicable.

Provide deployment documentation.

---

# 23. REQUIRED FINAL DELIVERABLES

The development team must deliver:

1. Complete responsive SSR Tech Hub website.
2. Reusable component architecture.
3. Centralized program and category data.
4. Complete page routing.
5. Working navigation and interactions.
6. Working enquiry integration.
7. Approved branding and assets.
8. Responsive layouts for every target device.
9. SEO implementation.
10. Accessibility implementation.
11. Testing report.
12. Vercel deployment.
13. Source code.
14. README with setup and deployment instructions.
15. Documentation of environment variables and integrations.

---

# 24. FINAL INSTRUCTIONS TO THE AI DEVELOPMENT AGENT

You are acting as a senior product designer, UI/UX architect, frontend engineer and technical lead.

You must not treat this brief as a request for a simple homepage. You are responsible for delivering a complete, professional, multi-page product.

## Before writing code

1. Inspect the existing SSR Tech Hub website.
2. Study the upGrad reference.
3. Inspect the existing project.
4. Identify actual company information.
5. Establish the sitemap.
6. Build the design system.

## During implementation

1. Build reusable components.
2. Preserve verified content.
3. Maintain the official SSR branding.
4. Ensure every page has its own meaningful purpose.
5. Implement real functionality.
6. Design separately for mobile, tablet, laptop and desktop.
7. Keep the code organized and maintainable.
8. Do not compromise performance for visual effects.

## Never

- Invent company statistics.
- Fabricate testimonials.
- Create false placement claims.
- Invent partnerships.
- Display fake certification badges.
- Use unverified contact information.
- Create empty, decorative pages.
- Leave non-functional buttons.
- Publish placeholder text as final content.
- Break existing project functionality without justification.

When information is missing, document it and use a clearly identified placeholder pending approval.

The final implementation must be visually polished, functionally complete, responsive and ready for a real production deployment.

## FINAL PRODUCT STANDARD

Create an EdTech platform that demonstrates the quality, information architecture and user experience expected from a premium educational technology company.

- **Design inspiration:** upGrad.
- **Brand:** SSR Technologies.
- **Product:** SSR Tech Hub.
- **Content:** Authentic SSR information.
- **Responsive scope:** Mobile, tablet, laptop, desktop and large desktop.

**Build a complete product, not just a landing page.**
