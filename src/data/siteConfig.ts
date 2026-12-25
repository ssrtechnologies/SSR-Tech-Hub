export const siteConfig = {
  brandName: 'SSR Technologies',
  productName: 'SSR Tech Hub',
  tagline: 'Technology Training & Practical Learning Platform',
  logoUrl: '/assets/aistudio/SSR_Technologies_Transparent_Logo_fa176622.png',
  contact: {
    phoneDisplay: '+91 93988 90796',
    phoneHref: 'tel:+919398890796',
    whatsappNumber: '919398890796',
    email: 'ssrtechnologiesofficial@gmail.com',
    emailHref: 'mailto:ssrtechnologiesofficial@gmail.com',
  },
  announcement: {
    id: 'ssr-enquiry-open-2026',
    message: 'Exploring technology training options? Connect with the SSR Technologies team for current syllabus and batch schedules.',
    linkLabel: 'Enquire now',
    linkTo: '/contact',
  },
  // Optional MP4/WebM background video URL for the hero section.
  // When empty or unavailable, the hero seamlessly displays the fallback photo.
  heroVideoUrl: '' as string,
  buildWhatsAppUrl(customMessage?: string): string {
    const text =
      customMessage ||
      'Hello SSR Technologies team, I would like to learn more about your technology training programs.';
    return `https://wa.me/${this.contact.whatsappNumber}?text=${encodeURIComponent(text)}`;
  },
} as const;
