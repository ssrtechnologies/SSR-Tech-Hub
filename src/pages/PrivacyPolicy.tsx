import { Breadcrumb } from '../components/common/Breadcrumb';
import { siteConfig } from '../data/siteConfig';
import { usePageMeta } from '../hooks/usePageMeta';

export function PrivacyPolicy() {
  usePageMeta({
    title: 'Privacy Policy | SSR Tech Hub',
    description: 'Information about how SSR Technologies collects and handles account, payment and enquiry data on SSR Tech Hub.',
  });

  return (
    <div className="bg-white">
      <section className="bg-[#F4F8FA] border-b border-[#DCE6EC] py-12">
        <div className="max-w-[820px] mx-auto px-5 sm:px-8">
          <Breadcrumb items={[{ label: 'Home', to: '/' }, { label: 'Privacy Policy' }]} />
          <h1 className="mt-4 font-display text-3xl sm:text-4xl font-bold text-[#0F273B]">
            Privacy Policy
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
              1. Information we collect
            </h2>
            <p>
              When you submit an enquiry form on SSR Tech Hub, we collect only the details you
              voluntarily provide: your full name, email address, phone number, enquiry type,
              selected program of interest, optional message, and your consent to be contacted.
            </p>
            <p className="mt-3">
              When you create an account, we also keep your name, email address, phone number, and a
              protected form of your password that cannot be read back. As you use the site, we keep your
              courses, the parts of videos you watched, notes opened, quiz and exam answers, activities,
              results, certificates and purchases.
            </p>
            <p className="mt-3">
              For an SSR Pass we also keep who you are, your purpose, and when and on which computer you
              used your hours. Your PIN is kept in a protected form that cannot be read back.
            </p>
            <p className="mt-3">
              Anyone with a certificate number can see the name, course, study mode, date and final score
              on that certificate. This lets employers check that it is genuine.
            </p>
            <p className="mt-3">
              Online payments are handled by Razorpay. We receive the payment reference, amount and
              status. We never see or store your card, UPI PIN or bank login details. If you choose
              Google sign-in, Google shares your name and email address with us.
            </p>
          </div>

          <div>
            <h2 className="font-display text-xl font-bold text-[#0F273B] mb-2">
              2. How we use your information
            </h2>
            <p>
              Enquiry submissions are used strictly to respond to your request—for example, sharing
              program syllabus details, answering eligibility questions, or providing current batch
              information. Account details are used to open your courses, run exams, confirm payments
              and manage your SSR Pass. We send emails such as password links, receipts, your SSR Pass card
              and certificates. Your instructor sees your progress, results and activities. We do not sell your contact details to third parties.
            </p>
            <p className="mt-3">
              The site uses one essential cookie to keep you logged in. It is removed when you log out.
            </p>
          </div>

          <div>
            <h2 className="font-display text-xl font-bold text-[#0F273B] mb-2">
              3. Data retention &amp; contact requests
            </h2>
            <p>
              You may request correction or deletion of your account or enquiry information at any
              time by contacting SSR Technologies directly at{' '}
              <a
                href={siteConfig.contact.emailHref}
                className="text-[#04798C] underline underline-offset-2"
              >
                {siteConfig.contact.email}
              </a>{' '}
              or{' '}
              <a
                href={siteConfig.contact.phoneHref}
                className="text-[#04798C] underline underline-offset-2"
              >
                {siteConfig.contact.phoneDisplay}
              </a>
              .
            </p>
          </div>
        </div>
      </section>
    </div>
  );
}
