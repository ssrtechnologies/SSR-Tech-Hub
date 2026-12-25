import { Breadcrumb } from '../components/common/Breadcrumb';
import { siteConfig } from '../data/siteConfig';
import { usePageMeta } from '../hooks/usePageMeta';

export function TermsAndConditions() {
  usePageMeta({
    title: 'Terms and Conditions | SSR Tech Hub',
    description: 'Terms for using the SSR Tech Hub website, accounts, courses, exams, certificates and SSR Pass.',
  });

  return (
    <div className="bg-white">
      <section className="bg-[#F4F8FA] border-b border-[#DCE6EC] py-12">
        <div className="max-w-[820px] mx-auto px-5 sm:px-8">
          <Breadcrumb items={[{ label: 'Home', to: '/' }, { label: 'Terms and Conditions' }]} />
          <h1 className="mt-4 font-display text-3xl sm:text-4xl font-bold text-[#0F273B]">
            Terms and Conditions
          </h1>
          <p className="mt-2 text-sm text-[#56687A]">
            SSR Technologies — SSR Tech Hub
          </p>
        </div>
      </section>

      <section className="py-12 sm:py-16">
        <div className="max-w-[820px] mx-auto px-5 sm:px-8 space-y-8 text-[15px] leading-[1.75] text-[#243647]">
          <div>
            <h2 className="font-display text-xl font-bold text-[#0F273B] mb-2">
              1. Informational purpose
            </h2>
            <p>
              SSR Tech Hub provides an overview of technology training programs, learning tracks,
              and enquiry channels operated by SSR Technologies. Program topics, schedules, fees,
              and delivery formats are subject to confirmation at the time of admission.
            </p>
          </div>

          <div>
            <h2 className="font-display text-xl font-bold text-[#0F273B] mb-2">
              2. No employment guarantees
            </h2>
            <p>
              Descriptions of relevant roles or skill applications are provided strictly for
              educational context. SSR Technologies does not guarantee employment, specific job
              offers, or salary outcomes.
            </p>
          </div>

          <div>
            <h2 className="font-display text-xl font-bold text-[#0F273B] mb-2">
              3. Acceptable use &amp; branding
            </h2>
            <p>
              The SSR Technologies name, logo, and original website content may not be copied,
              altered, or redistributed without written permission. Please submit genuine enquiries
              only.
            </p>
          </div>

          <div>
            <h2 className="font-display text-xl font-bold text-[#0F273B] mb-2">
              4. Accounts, courses and exams
            </h2>
            <p>
              Your account and courses are for your own use and may not be shared. Exams must be taken by
              the account holder. For questions about a payment or a refund, contact SSR Technologies
              using the details below.
            </p>
            <p className="mt-3">
              A certificate shows that you finished every step of a course and passed its exams. Anyone can
              check it with its number. SSR Technologies may withdraw a certificate that was obtained
              unfairly.
            </p>
          </div>

          <div>
            <h2 className="font-display text-xl font-bold text-[#0F273B] mb-2">
              5. SSR Pass and office computers
            </h2>
            <p>
              An SSR Pass gives the hours of its plan on computers at our office. It is personal, so keep
              your PIN private. Time is counted while you are logged in. Hours that are not used before the
              last date are lost, unless you recharge earlier.
            </p>
            <p className="mt-3">
              Use the computers only for the lawful purpose you told us. Save your files to your own drive
              before your time ends, because files left on a computer may be deleted.
            </p>
          </div>

          <div>
            <h2 className="font-display text-xl font-bold text-[#0F273B] mb-2">6. Contact</h2>
            <p>
              For questions regarding these terms, write to{' '}
              <a
                href={siteConfig.contact.emailHref}
                className="text-[#04798C] underline underline-offset-2"
              >
                {siteConfig.contact.email}
              </a>
              .
            </p>
          </div>
        </div>
      </section>
    </div>
  );
}
