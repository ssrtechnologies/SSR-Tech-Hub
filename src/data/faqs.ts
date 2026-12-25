import type { FAQItem } from '../types';

export const faqs: FAQItem[] = [
  {
    id: 'faq-choose-program',
    question: 'How do I choose the right program for my current background?',
    answer:
      'Start by checking the skill level and eligibility notes listed on each program page. Beginners generally start with Programming Foundations or Python for Data Analytics & SQL, while learners with prior coding exposure often pick Full-Stack Web Development, Cloud & DevOps, or Java & Spring Boot. You can also submit an enquiry for direct guidance from the SSR Technologies team.',
    category: 'Programs',
    displayOrder: 1,
    published: true,
  },
  {
    id: 'faq-prerequisites',
    question: 'Do I need prior coding experience before enrolling?',
    answer:
      'Not for beginner tracks. Programs such as Python Programming Foundations, Core Java & Problem Solving, and Python for Data Analytics & SQL start from core concepts. Intermediate tracks recommend basic familiarity with programming logic or web fundamentals.',
    category: 'Admissions',
    displayOrder: 2,
    published: true,
  },
  {
    id: 'faq-format-schedule',
    question: 'How are classes delivered and what are the batch schedules?',
    answer:
      'Program delivery modes vary across tracks, including instructor-led, guided hybrid, and practical workshop formats. Because batch timings and cohort calendars are updated periodically, please enquire directly or call +91 93988 90796 for current schedule details.',
    category: 'Learning',
    displayOrder: 3,
    published: true,
  },
  {
    id: 'faq-fees-duration',
    question: 'Where can I get exact fee and duration details for a program?',
    answer:
      'Program duration and fee structures depend on the selected track and delivery format. Submit an enquiry from any program page or contact ssrtechnologiesofficial@gmail.com so our team can share the latest syllabus breakdown, schedule, and fee details.',
    category: 'Admissions',
    displayOrder: 4,
    published: true,
  },
  {
    id: 'faq-practical-work',
    question: 'How much hands-on practice is included in the training?',
    answer:
      'Each program is structured around guided exercises, practical assignments, and applied build tasks so learners practice writing code, designing schemas, or inspecting systems directly alongside core concepts.',
    category: 'Learning',
    displayOrder: 5,
    published: true,
  },
  {
    id: 'faq-placement-policy',
    question: 'Do you guarantee job placement after completion?',
    answer:
      'We do not promise guaranteed employment. Our focus is on structured technical education, practical skill development, and project readiness so learners can build verifiable capability and apply confidently to relevant opportunities.',
    category: 'Support',
    displayOrder: 6,
    published: true,
  },
  {
    id: 'faq-contact-response',
    question: 'How can I reach the SSR Technologies team directly?',
    answer:
      'You can submit the enquiry form on this website, email us at ssrtechnologiesofficial@gmail.com, or call/message us on WhatsApp at +91 93988 90796.',
    category: 'Contact',
    displayOrder: 7,
    published: true,
  },
];

export function getPublishedFaqs(category?: FAQItem['category']): FAQItem[] {
  return faqs
    .filter((item) => item.published && (!category || item.category === category))
    .sort((a, b) => a.displayOrder - b.displayOrder);
}
