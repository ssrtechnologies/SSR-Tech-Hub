import { CheckCircle2, Info } from 'lucide-react';
import { useLocation } from 'react-router-dom';
import { Button } from '../components/common/Button';
import { siteConfig } from '../data/siteConfig';
import { usePageMeta } from '../hooks/usePageMeta';

interface SuccessState {
  confirmed?: boolean;
  referenceId?: string;
  submittedAt?: string;
  fullName?: string;
  programTitle?: string;
  enquiryType?: string;
}

export function EnquirySuccess() {
  const location = useLocation();
  const state = (location.state || {}) as SuccessState;
  const isConfirmed = Boolean(state.confirmed && state.referenceId);

  usePageMeta({
    title: isConfirmed ? 'Enquiry Received | SSR Tech Hub' : 'Enquiry Status | SSR Tech Hub',
    description: 'Confirmation status for SSR Tech Hub enquiries.',
  });

  if (!isConfirmed) {
    return (
      <section className="py-20 sm:py-24 bg-white">
        <div className="max-w-lg mx-auto px-5 text-center">
          <span className="inline-flex items-center justify-center w-14 h-14 rounded-full bg-[#EAF4F6] text-[#04798C]">
            <Info className="w-7 h-7" aria-hidden="true" />
          </span>
          <h1 className="mt-5 font-display text-2xl sm:text-3xl font-bold text-[#0F273B]">
            No recent enquiry found
          </h1>
          <p className="mt-3 text-[15px] text-[#56687A] leading-relaxed">
            This confirmation page only appears after a successful form submission. To reach SSR
            Tech Hub, please submit an enquiry or contact us directly.
          </p>
          <div className="mt-8 flex flex-col sm:flex-row justify-center gap-3">
            <Button to="/contact" variant="primary" size="lg">
              Go to Contact Form
            </Button>
            <Button to="/programs" variant="outline" size="lg">
              Explore Programs
            </Button>
          </div>
        </div>
      </section>
    );
  }

  return (
    <section className="py-18 sm:py-24 bg-[#F4F8FA]">
      <div className="max-w-xl mx-auto px-5">
        <div className="rounded-[24px] border border-[#DDE6EC] bg-white p-8 sm:p-10 text-center shadow-sm">
          <span className="inline-flex items-center justify-center w-14 h-14 rounded-full bg-[#6BD38B] text-[#0F273B]">
            <CheckCircle2 className="w-8 h-8" aria-hidden="true" />
          </span>

          <h1 className="mt-5 font-display text-2xl sm:text-3xl font-extrabold text-[#0F273B]">
            Enquiry received
          </h1>
          <p className="mt-3 text-[15.5px] text-[#526270] leading-relaxed">
            Thank you{state.fullName ? `, ${state.fullName}` : ''}. Your enquiry has been recorded
            by the SSR Technologies team.
          </p>

          <div className="mt-6 rounded-xl border border-[#DCE6EC] bg-[#F9FCFD] p-5 text-left space-y-2.5 text-sm">
            <div className="flex items-center justify-between gap-4">
              <span className="text-[#56687A]">Reference ID</span>
              <span className="font-mono font-semibold text-[#0F273B] tabular-nums">
                {state.referenceId}
              </span>
            </div>
            {state.enquiryType && (
              <div className="flex items-center justify-between gap-4">
                <span className="text-[#56687A]">Type</span>
                <span className="font-medium text-[#0F273B] text-right">{state.enquiryType}</span>
              </div>
            )}
            {state.programTitle && (
              <div className="flex items-start justify-between gap-4">
                <span className="text-[#56687A] shrink-0">Program</span>
                <span className="font-medium text-[#0F273B] text-right">{state.programTitle}</span>
              </div>
            )}
          </div>

          <p className="mt-5 text-xs text-[#56687A]">
            Need to share something urgent? Call{' '}
            <a href={siteConfig.contact.phoneHref} className="text-[#04798C] font-medium hover:underline">
              {siteConfig.contact.phoneDisplay}
            </a>{' '}
            or email{' '}
            <a href={siteConfig.contact.emailHref} className="text-[#04798C] font-medium hover:underline">
              {siteConfig.contact.email}
            </a>
            .
          </p>

          <div className="mt-8 flex flex-col sm:flex-row justify-center gap-3">
            <Button to="/" variant="primary" size="lg">
              Return Home
            </Button>
            <Button to="/programs" variant="outline" size="lg">
              Explore Programs
            </Button>
          </div>
        </div>
      </div>
    </section>
  );
}
