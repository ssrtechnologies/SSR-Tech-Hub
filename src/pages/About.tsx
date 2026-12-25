import { ArrowRight, BookOpen, Compass, Layers, MessageSquare } from 'lucide-react';
import { BrandLogo } from '../components/common/BrandLogo';
import { Breadcrumb } from '../components/common/Breadcrumb';
import { Button } from '../components/common/Button';
import { SectionHeading } from '../components/common/SectionHeading';
import { useEnquiry } from '../context/EnquiryContext';
import { usePageMeta } from '../hooks/usePageMeta';

const offerings = [
  {
    title: 'Structured technology tracks',
    description:
      'Modular programs covering web engineering, data analytics, cloud fundamentals, programming basics, backend APIs, and UI/UX.',
    Icon: Layers,
  },
  {
    title: 'Hands-on learning exercises',
    description:
      'Practical assignments and guided coding drills built to translate theory directly into working software and analytical outputs.',
    Icon: BookOpen,
  },
  {
    title: 'Program discovery guidance',
    description:
      'Clear track outlines, eligibility notes, and direct enquiry responses to help students and graduates select appropriate learning paths.',
    Icon: Compass,
  },
  {
    title: 'Responsive learner communication',
    description:
      'Accessible contact channels via web enquiry, email, phone, and WhatsApp for schedule, syllabus, and training questions.',
    Icon: MessageSquare,
  },
];

export function About() {
  usePageMeta({
    title: 'About SSR Technologies | SSR Tech Hub',
    description:
      'Learn about SSR Technologies, our educational focus through SSR Tech Hub, and how we approach practical technology education.',
  });

  const { openEnquiry } = useEnquiry();

  return (
    <div className="bg-white">
      {/* Hero */}
      <section className="bg-[#F4F8FA] border-b border-[#DCE6EC] py-14 sm:py-18">
        <div className="max-w-[1280px] mx-auto px-5 sm:px-8 lg:px-10">
          <Breadcrumb items={[{ label: 'Home', to: '/' }, { label: 'About Us' }]} />
          <div className="mt-8 grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-center">
            <div className="lg:col-span-8">
              <h1 className="font-display text-3xl sm:text-4xl lg:text-[2.75rem] font-extrabold tracking-tight text-[#0F273B]">
                About <span className="text-[#04798C]">SSR Technologies</span>
              </h1>
              <p className="mt-4 text-base sm:text-[17px] leading-relaxed text-[#56687A] max-w-2xl">
                SSR Tech Hub is the educational technology platform of SSR Technologies—created to
                help students, fresh graduates, and learners build practical technical foundations
                through structured, approachable training programs.
              </p>
            </div>
            <div className="lg:col-span-4 flex lg:justify-end">
              <div className="rounded-2xl border border-[#DCE6EC] bg-white px-8 py-7 shadow-sm">
                <BrandLogo variant="light" size="lg" />
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Company Overview with Editorial Photography */}
      <section className="py-16 sm:py-20">
        <div className="max-w-[1280px] mx-auto px-5 sm:px-8 lg:px-10 grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-center">
          <div className="lg:col-span-6 space-y-5">
            <SectionHeading
              kicker="Who we are"
              title="Connecting clear concepts with real technical practice"
            />
            <div className="space-y-4 text-[15.5px] leading-[1.75] text-[#243746]">
              <p>
                Technology education works best when learners understand both why a concept matters
                and how to apply it cleanly. SSR Tech Hub organizes learning tracks in logical
                stages—moving from foundational syntax and reasoning into real toolchains,
                databases, APIs, and deployment concepts.
              </p>
              <p>
                Rather than relying on exaggerated claims or generic templates, our focus stays on
                transparent course outlines, practical exercises, and direct communication with
                prospective learners and families evaluating training options.
              </p>
            </div>
          </div>
          <div className="lg:col-span-6">
            <div className="rounded-[24px] overflow-hidden bg-[#0F273B] aspect-[4/3] shadow-[0_20px_50px_-24px_rgba(15,39,59,0.28)]">
              <img
                src="/src/assets/images/hero_mentor_session_1798045585774.jpg"
                alt="SSR instructor guiding students through software concepts on a laptop"
                loading="lazy"
                referrerPolicy="no-referrer"
                className="w-full h-full object-cover object-center"
              />
            </div>
          </div>
        </div>
      </section>

      {/* Vision & Mission */}
      <section className="py-14 sm:py-16 bg-[#F4F8FA] border-y border-[#DCE6EC]">
        <div className="max-w-[1280px] mx-auto px-5 sm:px-8 lg:px-10 grid grid-cols-1 md:grid-cols-2 gap-6">
          <div className="rounded-xl border border-[#DCE6EC] bg-white p-7 sm:p-8">
            <p className="text-sm font-semibold text-[#04798C]">Educational direction</p>
            <h2 className="mt-2 font-display text-2xl font-bold text-[#0F273B]">Our vision</h2>
            <p className="mt-3 text-[15px] leading-relaxed text-[#56687A]">
              To make structured, modern technology education accessible and understandable—helping
              learners develop durable engineering and analytical skills ready for continuous
              growth.
            </p>
          </div>

          <div className="rounded-xl border border-[#DCE6EC] bg-white p-7 sm:p-8">
            <p className="text-sm font-semibold text-[#04798C]">Purpose</p>
            <h2 className="mt-2 font-display text-2xl font-bold text-[#0F273B]">Our mission</h2>
            <p className="mt-3 text-[15px] leading-relaxed text-[#56687A]">
              To deliver organized program discovery, practical module-based instruction, and
              honest guidance for students, graduates, and lifelong technology learners.
            </p>
          </div>
        </div>
      </section>

      {/* What We Do */}
      <section className="py-16 sm:py-20">
        <div className="max-w-[1280px] mx-auto px-5 sm:px-8 lg:px-10">
          <SectionHeading
            kicker="What we focus on"
            title="Core offerings through SSR Tech Hub"
            className="mb-10"
          />

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
            {offerings.map((item) => {
              const Icon = item.Icon;
              return (
                <div
                  key={item.title}
                  className="rounded-xl border border-[#DCE6EC] bg-white p-6 sm:p-7"
                >
                  <Icon className="w-6 h-6 text-[#04798C]" aria-hidden="true" />
                  <h3 className="mt-4 font-display text-[19px] font-bold text-[#0F273B]">
                    {item.title}
                  </h3>
                  <p className="mt-2 text-[15px] leading-relaxed text-[#56687A]">
                    {item.description}
                  </p>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* CTA */}
      <section className="py-14 sm:py-16 bg-[#0F273B] text-white">
        <div className="max-w-[1280px] mx-auto px-5 sm:px-8 lg:px-10 flex flex-col md:flex-row md:items-center justify-between gap-6">
          <div className="max-w-xl">
            <h2 className="font-display text-2xl sm:text-3xl font-bold text-white">
              Have questions about SSR Technologies?
            </h2>
            <p className="mt-2.5 text-slate-200 text-[15px] leading-relaxed">
              Browse available learning tracks or reach out directly to discuss training options.
            </p>
          </div>
          <div className="flex flex-col sm:flex-row gap-3 shrink-0">
            <Button to="/programs" variant="white" size="lg">
              Explore Programs
              <ArrowRight className="w-4 h-4" aria-hidden="true" />
            </Button>
            <Button
              variant="cyan"
              size="lg"
              onClick={() => openEnquiry({ source: 'About Page CTA' })}
            >
              Contact Our Team
            </Button>
          </div>
        </div>
      </section>
    </div>
  );
}
