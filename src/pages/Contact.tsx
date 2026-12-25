import { Mail, MessageCircle, Phone } from 'lucide-react';
import { Accordion } from '../components/common/Accordion';
import { Breadcrumb } from '../components/common/Breadcrumb';
import { SectionHeading } from '../components/common/SectionHeading';
import { EnquiryForm } from '../components/forms/EnquiryForm';
import { getPublishedFaqs } from '../data/faqs';
import { siteConfig } from '../data/siteConfig';
import { usePageMeta } from '../hooks/usePageMeta';

export function Contact() {
  usePageMeta({
    title: 'Contact SSR Technologies | SSR Tech Hub',
    description:
      'Get in touch with SSR Tech Hub for program details, batch schedules, and general enquiries via form, phone, email, or WhatsApp.',
  });

  const contactFaqs = getPublishedFaqs().slice(0, 4);

  return (
    <div className="bg-white">
      <section className="bg-[#F4F8FA] border-b border-[#DDE6EC] py-12 sm:py-16">
        <div className="max-w-[1280px] mx-auto px-5 sm:px-8 lg:px-10">
          <Breadcrumb items={[{ label: 'Home', to: '/' }, { label: 'Contact' }]} />
          <h1 className="mt-5 font-display text-3xl sm:text-4xl font-extrabold tracking-tight text-[#0F273B]">
            Let&apos;s <span className="text-[#04798C]">connect</span>
          </h1>
          <p className="mt-3 text-base text-[#526270] max-w-2xl leading-relaxed">
            Have questions about a program, learning track, eligibility, or upcoming batch details?
            Send us an enquiry or reach out using the official contact channels below.
          </p>
        </div>
      </section>

      <section className="py-12 sm:py-16">
        <div className="max-w-[1280px] mx-auto px-5 sm:px-8 lg:px-10 grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12">
          {/* Verified Direct Contact Info */}
          <div className="lg:col-span-5 space-y-6">
            <div>
              <h2 className="font-display text-2xl font-bold text-[#0F273B]">
                Official contact details
              </h2>
              <p className="mt-2 text-sm text-[#56687A] leading-relaxed">
                Reach the SSR Technologies team directly via telephone, email, or WhatsApp.
              </p>
            </div>

            <div className="space-y-4">
              <a
                href={siteConfig.contact.phoneHref}
                className="flex items-start gap-4 rounded-xl border border-[#DCE6EC] bg-white p-5 hover:border-[#04798C]/50 transition-colors group"
              >
                <span className="inline-flex items-center justify-center w-11 h-11 rounded-lg bg-[#EAF4F6] text-[#04798C] shrink-0">
                  <Phone className="w-5 h-5" aria-hidden="true" />
                </span>
                <div>
                  <p className="text-xs font-medium text-[#56687A]">Telephone</p>
                  <p className="mt-0.5 font-display text-lg font-bold text-[#0F273B] group-hover:text-[#04798C] tabular-nums">
                    {siteConfig.contact.phoneDisplay}
                  </p>
                </div>
              </a>

              <a
                href={siteConfig.contact.emailHref}
                className="flex items-start gap-4 rounded-xl border border-[#DCE6EC] bg-white p-5 hover:border-[#04798C]/50 transition-colors group"
              >
                <span className="inline-flex items-center justify-center w-11 h-11 rounded-lg bg-[#EAF4F6] text-[#04798C] shrink-0">
                  <Mail className="w-5 h-5" aria-hidden="true" />
                </span>
                <div className="min-w-0">
                  <p className="text-xs font-medium text-[#56687A]">Email</p>
                  <p className="mt-0.5 font-display text-[16px] sm:text-[17px] font-bold text-[#0F273B] group-hover:text-[#04798C] break-all">
                    {siteConfig.contact.email}
                  </p>
                </div>
              </a>

              <a
                href={siteConfig.buildWhatsAppUrl()}
                target="_blank"
                rel="noopener noreferrer"
                className="flex items-start gap-4 rounded-[24px] border border-[#DDE6EC] bg-white p-5 hover:border-[#04798C]/50 transition-all hover:-translate-y-0.5 shadow-sm group"
              >
                <span className="inline-flex items-center justify-center w-11 h-11 rounded-full bg-[#6BD38B] text-[#0F273B] shrink-0">
                  <MessageCircle className="w-5 h-5" aria-hidden="true" />
                </span>
                <div>
                  <p className="text-xs font-medium text-[#526270]">WhatsApp</p>
                  <p className="mt-0.5 font-display text-[17px] font-bold text-[#0F273B] group-hover:text-[#04798C]">
                    Start a WhatsApp chat
                  </p>
                </div>
              </a>
            </div>
          </div>

          {/* Enquiry Form */}
          <div className="lg:col-span-7">
            <div className="rounded-[24px] border border-[#DDE6EC] bg-[#F4F8FA] p-6 sm:p-8 shadow-sm">
              <h2 className="font-display text-2xl font-bold text-[#0F273B]">Send an enquiry</h2>
              <p className="mt-1.5 text-sm text-[#56687A]">
                All fields marked with * are required. Your submission is validated and recorded
                with a unique reference ID.
              </p>

              <div className="mt-6">
                <EnquiryForm pageSource="/contact" idPrefix="contact-enquiry" />
              </div>
            </div>
          </div>
        </div>
      </section>

      <section className="py-14 sm:py-16 bg-[#F4F8FA] border-t border-[#DCE6EC]">
        <div className="max-w-[900px] mx-auto px-5 sm:px-8">
          <SectionHeading title="Quick answers" align="center" className="mb-8" />
          <Accordion
            items={contactFaqs.map((faq) => ({
              id: `contact-faq-${faq.id}`,
              title: faq.question,
              content: <p>{faq.answer}</p>,
            }))}
          />
        </div>
      </section>
    </div>
  );
}
