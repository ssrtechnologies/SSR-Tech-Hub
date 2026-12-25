import { ArrowRight, CheckCircle2, Code2, Compass, Layers, MessageSquare } from 'lucide-react';
import { Accordion } from '../components/common/Accordion';
import { Breadcrumb } from '../components/common/Breadcrumb';
import { Button } from '../components/common/Button';
import { SectionHeading } from '../components/common/SectionHeading';
import { getPublishedFaqs } from '../data/faqs';
import { usePageMeta } from '../hooks/usePageMeta';

const stages = [
  {
    step: 'Stage 01',
    title: 'Discover & align your starting point',
    detail:
      'Review skill level indicators, prerequisite notes, and module topics across tracks so you begin where your foundation is solid rather than guessing.',
    deliverable: 'Clear learning track selection',
  },
  {
    step: 'Stage 02',
    title: 'Build core conceptual clarity',
    detail:
      'Progress module by module through structured lessons covering underlying principles, architecture, and best practices before moving into heavier abstractions.',
    deliverable: 'Ordered foundation notes & examples',
  },
  {
    step: 'Stage 03',
    title: 'Practice through guided exercises',
    detail:
      'Apply each lesson immediately using hands-on drills—writing functions, querying databases, debugging layouts, or inspecting container configs.',
    deliverable: 'Completed practice problem sets',
  },
  {
    step: 'Stage 04',
    title: 'Integrate concepts in applied builds',
    detail:
      'Combine frontend, backend, data, or systems concepts into coherent mini-projects where the selected track supports project work.',
    deliverable: 'End-to-end sample build',
  },
  {
    step: 'Stage 05',
    title: 'Review progress & plan next steps',
    detail:
      'Reflect on mastered concepts, spot areas worth reinforcing, and explore follow-on tracks or independent practice goals.',
    deliverable: 'Next-stage learning roadmap',
  },
];

const pillars = [
  {
    title: 'Clarity before complexity',
    desc: 'Every module introduces concepts in small, understandable steps before layering tools or frameworks on top.',
    Icon: Compass,
  },
  {
    title: 'Active coding & problem solving',
    desc: 'Skills stick through doing. Sessions emphasize working through code, SQL queries, and troubleshooting systematically.',
    Icon: Code2,
  },
  {
    title: 'Modular curriculum design',
    desc: 'Programs are organized into clear topical blocks so learners can see what is covered upfront and track steady progress.',
    Icon: Layers,
  },
  {
    title: 'Straightforward support',
    desc: 'Learners can reach SSR Technologies directly for clarification on course structure, prerequisites, or upcoming batches.',
    Icon: MessageSquare,
  },
];

export function LearningExperience() {
  usePageMeta({
    title: 'Learning Experience & Methodology | SSR Tech Hub',
    description:
      'Explore how SSR Tech Hub structures technical training—from conceptual foundations and guided labs to applied builds.',
  });

  const learningFaqs = getPublishedFaqs('Learning').concat(getPublishedFaqs('Admissions').slice(0, 2));

  return (
    <div className="bg-white">
      <section className="bg-navy-circuit text-white -mt-[76px] sm:-mt-[82px] pt-28 sm:pt-32 pb-14 sm:pb-18 rounded-b-[32px]">
        <div className="max-w-[1280px] mx-auto px-5 sm:px-8 lg:px-10">
          <Breadcrumb
            tone="dark"
            items={[{ label: 'Home', to: '/' }, { label: 'Learning Experience' }]}
          />
          <div className="mt-7 grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-center">
            <div className="lg:col-span-7">
              <h1 className="font-display text-3xl sm:text-4xl lg:text-[2.75rem] font-extrabold tracking-tight text-white">
                A structured learning methodology built for practical confidence
              </h1>
              <p className="mt-4 text-base sm:text-[17px] leading-relaxed text-slate-200 max-w-2xl">
                Every SSR Tech Hub program follows a deliberate sequence: understand the concept,
                practice it directly, debug real mistakes, and combine skills into meaningful
                builds.
              </p>
            </div>
            <div className="lg:col-span-5">
              <div className="rounded-2xl overflow-hidden border border-white/15 aspect-[16/10] shadow-2xl">
                <img
                  src="/src/assets/images/showcase_project_lab_1798045585519.jpg"
                  alt="Students actively collaborating in a sunlit coding workshop"
                  referrerPolicy="no-referrer"
                  className="w-full h-full object-cover object-center"
                />
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Philosophy Pillars */}
      <section className="py-16 sm:py-20 bg-white">
        <div className="max-w-[1280px] mx-auto px-5 sm:px-8 lg:px-10">
          <SectionHeading
            kicker="Learning philosophy"
            title="Four principles behind our programs"
            className="mb-10"
          />
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
            {pillars.map((pillar) => {
              const Icon = pillar.Icon;
              return (
                <div
                  key={pillar.title}
                  className="rounded-xl border border-[#DCE6EC] bg-[#F9FCFD] p-6"
                >
                  <Icon className="w-6 h-6 text-[#04798C]" aria-hidden="true" />
                  <h2 className="mt-4 font-display text-[17px] font-bold text-[#0F273B]">
                    {pillar.title}
                  </h2>
                  <p className="mt-2 text-sm leading-relaxed text-[#56687A]">{pillar.desc}</p>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* 5-Stage Visual Timeline */}
      <section className="py-16 sm:py-20 bg-[#F4F8FA] border-y border-[#DCE6EC]">
        <div className="max-w-[1280px] mx-auto px-5 sm:px-8 lg:px-10">
          <SectionHeading
            kicker="Step-by-step journey"
            title="From first concept to applied capability"
            className="mb-12"
          />

          <ol className="space-y-4">
            {stages.map((item) => (
              <li
                key={item.step}
                className="rounded-xl border border-[#DCE6EC] bg-white p-6 sm:p-7 grid grid-cols-1 md:grid-cols-12 gap-4 md:gap-6 items-start"
              >
                <div className="md:col-span-2">
                  <span className="font-mono text-sm font-semibold text-[#04798C]">
                    {item.step}
                  </span>
                </div>
                <div className="md:col-span-6">
                  <h3 className="font-display text-xl font-bold text-[#0F273B]">{item.title}</h3>
                  <p className="mt-2 text-[15px] leading-relaxed text-[#56687A]">{item.detail}</p>
                </div>
                <div className="md:col-span-4 md:text-right flex md:justify-end items-center gap-2 text-sm font-medium text-[#0F273B]">
                  <CheckCircle2 className="w-4 h-4 text-[#04798C] shrink-0" aria-hidden="true" />
                  <span>{item.deliverable}</span>
                </div>
              </li>
            ))}
          </ol>
        </div>
      </section>

      {/* Delivery Formats & Resources */}
      <section className="py-16 sm:py-20 bg-white">
        <div className="max-w-[1280px] mx-auto px-5 sm:px-8 lg:px-10">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10">
            <div className="lg:col-span-5">
              <SectionHeading
                kicker="How training is delivered"
                title="Flexible program formats"
                description="Format availability varies by track. Contact our team for current schedule options on your chosen program."
              />
            </div>
            <div className="lg:col-span-7 grid grid-cols-1 sm:grid-cols-3 gap-5">
              <div className="rounded-xl border border-[#DCE6EC] p-5">
                <h3 className="font-display text-[17px] font-bold text-[#0F273B]">Instructor-Led</h3>
                <p className="mt-2 text-sm text-[#56687A] leading-relaxed">
                  Structured sessions walking through concepts, examples, and live Q&amp;A.
                </p>
              </div>
              <div className="rounded-xl border border-[#DCE6EC] p-5">
                <h3 className="font-display text-[17px] font-bold text-[#0F273B]">Guided Hybrid</h3>
                <p className="mt-2 text-sm text-[#56687A] leading-relaxed">
                  Guided explanations balanced with independent lab practice between sessions.
                </p>
              </div>
              <div className="rounded-xl border border-[#DCE6EC] p-5">
                <h3 className="font-display text-[17px] font-bold text-[#0F273B]">
                  Practical Workshop
                </h3>
                <p className="mt-2 text-sm text-[#56687A] leading-relaxed">
                  Focused build-oriented sessions centered on applying a specific tool or skillset.
                </p>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* FAQs */}
      <section className="py-14 sm:py-16 bg-[#F4F8FA] border-t border-[#DCE6EC]">
        <div className="max-w-[900px] mx-auto px-5 sm:px-8">
          <SectionHeading
            title="Questions about our learning experience"
            align="center"
            className="mb-8"
          />
          <Accordion
            items={learningFaqs.map((faq) => ({
              id: `exp-${faq.id}`,
              title: faq.question,
              content: <p>{faq.answer}</p>,
            }))}
          />

          <div className="mt-10 text-center">
            <Button to="/programs" variant="primary" size="lg">
              Explore Available Programs
              <ArrowRight className="w-4 h-4" aria-hidden="true" />
            </Button>
          </div>
        </div>
      </section>
    </div>
  );
}
