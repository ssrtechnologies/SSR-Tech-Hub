import { Check, MessageCircle, Phone, Mail } from 'lucide-react';
import { Link, useParams } from 'react-router-dom';
import { Accordion } from '../components/common/Accordion';
import { Breadcrumb } from '../components/common/Breadcrumb';
import { Button } from '../components/common/Button';
import { ProgramVisual } from '../components/common/ProgramVisual';
import { EnquiryForm } from '../components/forms/EnquiryForm';
import { CourseContents, JoinCourse } from '../components/platform/JoinCourse';
import { ProgramCard } from '../components/programs/ProgramCard';
import { useAuth } from '../context/AuthContext';
import { useEnquiry } from '../context/EnquiryContext';
import { getPublishedFaqs } from '../data/faqs';
import { getProgramBySlug, getPublishedPrograms } from '../data/programs';
import { siteConfig } from '../data/siteConfig';
import { usePageMeta } from '../hooks/usePageMeta';
import { api } from '../lib/api';
import { plural, rupees } from '../lib/format';
import { useLoad } from '../lib/hooks';
import type { PublicCourseOffer } from '../types/platform';
import { NotFound } from './NotFound';

export function ProgramDetails() {
  const { slug = '' } = useParams();
  const { openEnquiry, isOpen } = useEnquiry();
  const program = getProgramBySlug(slug);
  const { user } = useAuth();
  // The page works without this. It only adds the join cards and the real lesson list.
  const offer = useLoad(() => api.get<{ offer: PublicCourseOffer }>(`/courses/${slug}`), [slug, user?.id]).data?.offer;
  // Once the course is on sale, the real modules and price replace the planned ones.
  const moduleCount = offer?.modules.length || program?.curriculum.length || 0;
  const prices = offer ? [offer.online?.pricePaise, offer.classroom?.pricePaise].filter((price) => price !== undefined) : [];
  const fee = prices.length > 0 ? `${new Set(prices).size > 1 ? 'From ' : ''}${rupees(Math.min(...prices))}` : program?.fee;
  const canJoin = Boolean(offer && (offer.online || offer.classroom || offer.enrolledMode));

  usePageMeta({
    title: program ? `${program.title} | SSR Tech Hub` : 'Program Not Found | SSR Tech Hub',
    description:
      program?.shortDescription || 'View program curriculum, outcomes, and enquiry options at SSR Tech Hub.',
  });

  if (!program) {
    return <NotFound />;
  }

  const relatedPrograms = getPublishedPrograms()
    .filter((p) => p.slug !== program.slug)
    .sort((a, b) =>
      a.categorySlug === program.categorySlug && b.categorySlug !== program.categorySlug
        ? -1
        : b.categorySlug === program.categorySlug && a.categorySlug !== program.categorySlug
          ? 1
          : a.displayOrder - b.displayOrder
    )
    .slice(0, 3);

  const generalFaqs = getPublishedFaqs().slice(0, 4);

  const openModalForProgram = () =>
    openEnquiry({
      programSlug: program.slug,
      programTitle: program.title,
      source: `Program Detail: ${program.title}`,
    });

  return (
    <div className="bg-white pb-20 lg:pb-0">
      {/* Program Hero */}
      <section className="bg-navy-circuit text-white -mt-[76px] sm:-mt-[82px] pt-28 sm:pt-32 pb-12 sm:pb-16 rounded-b-[32px]">
        <div className="max-w-[1280px] mx-auto px-5 sm:px-8 lg:px-10">
          <Breadcrumb
            tone="dark"
            items={[
              { label: 'Home', to: '/' },
              { label: 'Courses', to: '/programs' },
              { label: program.categoryName, to: `/categories/${program.categorySlug}` },
              { label: program.title },
            ]}
          />

          <div className="mt-6 grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-10 items-start">
            <div className="lg:col-span-8">
              <span className="inline-block rounded-full bg-[#6BD38B] text-[#0F273B] px-3 py-1 text-xs font-extrabold">
                {program.categoryName}
              </span>
              <h1 className="mt-3 font-display text-3xl sm:text-4xl lg:text-[2.625rem] font-extrabold tracking-tight leading-[1.14] text-white">
                {program.title}
              </h1>
              <p className="mt-4 text-base sm:text-[17px] leading-relaxed text-slate-200 max-w-2xl">
                {program.shortDescription}
              </p>

              <p className="mt-5 text-sm text-slate-300">
                {[program.level || 'Ask for details', program.learningMode || 'Ask for details', moduleCount > 0 ? plural(moduleCount, 'module') : '']
                  .filter(Boolean)
                  .join(' · ')}
              </p>

              <p className="mt-3 text-sm text-[#00ABC4] font-medium">
                {program.technologies.join(' · ')}
              </p>

              <div className="mt-7 flex flex-col sm:flex-row items-stretch sm:items-center gap-3">
                {canJoin && (
                  <Button variant="green" size="lg" href="#join">
                    {offer?.enrolledMode ? 'Continue learning' : 'Join this course'}
                  </Button>
                )}
                <Button variant={canJoin ? 'outlineDark' : 'cyan'} size="lg" onClick={openModalForProgram}>
                  Enquire About This Program
                </Button>
                <Button
                  variant="outlineDark"
                  size="lg"
                  href={siteConfig.buildWhatsAppUrl(
                    `Hello SSR Technologies team, I would like syllabus and batch details for "${program.title}".`
                  )}
                  target="_blank"
                  rel="noopener noreferrer"
                >
                  <MessageCircle className="w-4 h-4 text-[#6BD38B]" aria-hidden="true" />
                  Ask on WhatsApp
                </Button>
              </div>
            </div>

            {/* Right Visual Summary Card (desktop) */}
            <div className="hidden lg:block lg:col-span-4">
              <div className="rounded-[24px] overflow-hidden bg-white text-[#0F273B] shadow-2xl border border-white/10">
                <ProgramVisual
                  theme={program.accentTheme}
                  label={program.categoryName}
                  image={program.image}
                  alt={program.title}
                  compact
                  hideLabel
                />
                <div className="p-6 space-y-4">
                  <h2 className="font-display text-lg font-extrabold">Program snapshot</h2>
                  <dl className="space-y-2.5 text-sm border-y border-[#EBF0F4] py-4">
                    <div className="flex justify-between gap-4">
                      <dt className="text-[#526270]">Level</dt>
                      <dd className="font-semibold text-right">{program.level || 'Ask for details'}</dd>
                    </div>
                    <div className="flex justify-between gap-4">
                      <dt className="text-[#526270]">Format</dt>
                      <dd className="font-semibold text-right">
                        {program.learningMode || 'Ask for details'}
                      </dd>
                    </div>
                    <div className="flex justify-between gap-4">
                      <dt className="text-[#526270]">Duration</dt>
                      <dd className="font-semibold text-[#04798C] text-right">
                        {program.duration || 'Ask for details'}
                      </dd>
                    </div>
                    {moduleCount > 0 && (
                      <div className="flex justify-between gap-4">
                        <dt className="text-[#526270]">Modules</dt>
                        <dd className="font-semibold tabular-nums">{moduleCount}</dd>
                      </div>
                    )}
                    <div className="flex justify-between gap-4">
                      <dt className="text-[#526270]">Fee</dt>
                      <dd className="font-semibold text-[#04798C] text-right">{fee || 'Ask for details'}</dd>
                    </div>
                  </dl>
                  <a
                    href="#program-enquiry-form"
                    className="inline-flex w-full min-h-[44px] items-center justify-center rounded-full bg-[#04798C] hover:bg-[#036272] text-white text-sm font-semibold transition-colors"
                  >
                    Request syllabus &amp; batch details
                  </a>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {canJoin && offer && (
        <section id="join" className="pt-12 sm:pt-16 scroll-mt-16">
          <div className="max-w-[1280px] mx-auto px-5 sm:px-8 lg:px-10">
            <JoinCourse key={`${offer.slug}-${offer.enrolledMode}`} offer={offer} title={program.title} />
          </div>
        </section>
      )}

      {/* Main Content + Sticky Enquiry Column */}
      <section className="py-12 sm:py-16">
        <div className="max-w-[1280px] mx-auto px-5 sm:px-8 lg:px-10">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-start">
            <div className="lg:col-span-8 space-y-12 sm:space-y-14">
              {/* Overview */}
              <div>
                <h2 className="font-display text-2xl font-bold text-[#0F273B]">Program overview</h2>
                <p className="mt-3.5 text-[15.5px] leading-[1.7] text-[#243647]">
                  {program.fullDescription}
                </p>
              </div>

              {/* Learning Outcomes */}
              {program.outcomes.length > 0 && (
                <div>
                  <h2 className="font-display text-2xl font-bold text-[#0F273B]">
                    What you will learn
                  </h2>
                  <ul className="mt-5 grid grid-cols-1 sm:grid-cols-2 gap-4">
                    {program.outcomes.map((outcome) => (
                      <li
                        key={outcome}
                        className="rounded-xl border border-[#DCE6EC] bg-[#F9FCFD] p-4 flex items-start gap-3 text-sm leading-relaxed text-[#243647]"
                      >
                        <Check className="w-4 h-4 text-[#04798C] shrink-0 mt-0.5" aria-hidden="true" />
                        <span>{outcome}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              )}

              {/* The real modules and videos once the admin has added them, otherwise the planned curriculum */}
              {offer && offer.modules.length > 0 && (
                <div>
                  <h2 className="font-display text-2xl font-bold text-[#0F273B]">What is inside</h2>
                  <div className="mt-5">
                    <CourseContents offer={offer} />
                  </div>
                </div>
              )}
              {program.curriculum.length > 0 && !offer?.modules.length && (
                <div>
                  <h2 className="font-display text-2xl font-bold text-[#0F273B]">
                    Structured curriculum
                  </h2>
                  <p className="mt-2 text-sm text-[#56687A]">
                    Expand any module below to inspect the core topics covered. Final cohort pacing is
                    shared upon enquiry.
                  </p>
                  <div className="mt-5">
                    <Accordion
                      allowMultiple
                      defaultOpenIds={[`${program.id}-mod-1`]}
                      items={program.curriculum.map((mod) => ({
                        id: `${program.id}-mod-${mod.moduleNumber}`,
                        title: `${String(mod.moduleNumber).padStart(2, '0')}. ${mod.title}`,
                        meta: mod.estimatedHours,
                        content: (
                          <div className="space-y-3">
                            <p className="text-[#56687A]">{mod.description}</p>
                            <ul className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-sm text-[#0F273B]">
                              {mod.topics.map((topic) => (
                                <li key={topic} className="flex items-center gap-2">
                                  <span
                                    className="w-1.5 h-1.5 rounded-full bg-[#04798C] shrink-0"
                                    aria-hidden="true"
                                  />
                                  {topic}
                                </li>
                              ))}
                            </ul>
                          </div>
                        ),
                      }))}
                    />
                  </div>
                </div>
              )}

              {/* Technologies Covered */}
              {program.technologies.length > 0 && (
                <div>
                  <h2 className="font-display text-2xl font-bold text-[#0F273B]">
                    Technologies &amp; concepts covered
                  </h2>
                  {program.technologyGroups ? (
                    <div className="mt-5 grid grid-cols-1 sm:grid-cols-3 gap-5">
                      {program.technologyGroups.map((group) => (
                        <div
                          key={group.group}
                          className="rounded-xl border border-[#DCE6EC] bg-white p-5"
                        >
                          <h3 className="font-display text-sm font-bold text-[#04798C] mb-3">
                            {group.group}
                          </h3>
                          <ul className="space-y-1.5 text-sm text-[#243647]">
                            {group.items.map((item) => (
                              <li key={item}>{item}</li>
                            ))}
                          </ul>
                        </div>
                      ))}
                    </div>
                  ) : (
                    <p className="mt-4 text-[15px] text-[#243647] leading-relaxed">
                      {program.technologies.join(' · ')}
                    </p>
                  )}
                </div>
              )}

              {/* Practical Learning & Projects */}
              {(program.practicalLearning.length > 0 || (program.projects?.length ?? 0) > 0) && (
                <div>
                  <h2 className="font-display text-2xl font-bold text-[#0F273B]">
                    Practical learning approach
                  </h2>
                  <ul className="mt-4 space-y-2.5 text-[15px] text-[#243647]">
                    {program.practicalLearning.map((item) => (
                      <li key={item} className="flex items-start gap-2.5">
                        <Check className="w-4 h-4 text-[#04798C] shrink-0 mt-1" aria-hidden="true" />
                        <span>{item}</span>
                      </li>
                    ))}
                  </ul>

                  {program.projects && program.projects.length > 0 && (
                    <div className="mt-6 grid grid-cols-1 sm:grid-cols-2 gap-4">
                      {program.projects.map((proj) => (
                        <div
                          key={proj.title}
                          className="rounded-xl border border-[#DCE6EC] bg-[#F4F8FA] p-5"
                        >
                          <p className="text-xs font-medium text-[#04798C]">Sample build</p>
                          <h3 className="mt-1 font-display text-[16px] font-bold text-[#0F273B]">
                            {proj.title}
                          </h3>
                          <p className="mt-2 text-sm text-[#56687A] leading-relaxed">
                            {proj.description}
                          </p>
                          <p className="mt-3 text-xs text-[#56687A]">
                            {proj.technologies.join(' · ')}
                          </p>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              )}

              {/* Eligibility & Career Relevance */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-6 pt-4 border-t border-[#DCE6EC]">
                <div>
                  <h2 className="font-display text-xl font-bold text-[#0F273B]">
                    Eligibility &amp; requirements
                  </h2>
                  <ul className="mt-3 space-y-2 text-sm text-[#243647] leading-relaxed">
                    {(
                      program.eligibility || [
                        'Open to learners interested in building foundational to intermediate capability in this domain.',
                      ]
                    ).map((item) => (
                      <li key={item} className="flex items-start gap-2">
                        <Check className="w-4 h-4 text-[#04798C] shrink-0 mt-0.5" aria-hidden="true" />
                        <span>{item}</span>
                      </li>
                    ))}
                  </ul>
                </div>

                {program.careerRelevance.length > 0 && (
                  <div>
                    <h2 className="font-display text-xl font-bold text-[#0F273B]">
                      Relevant roles &amp; pathways
                    </h2>
                    <p className="mt-2 text-xs text-[#56687A]">
                      Skills developed align with the following role areas (employment outcomes depend
                      on individual effort and external hiring).
                    </p>
                    <ul className="mt-3 space-y-2 text-sm text-[#243647]">
                      {program.careerRelevance.map((role) => (
                        <li key={role} className="flex items-center gap-2">
                          <span
                            className="w-1.5 h-1.5 rounded-full bg-[#6BD38B] shrink-0"
                            aria-hidden="true"
                          />
                          {role}
                        </li>
                      ))}
                    </ul>
                  </div>
                )}
              </div>

              {/* Program FAQs */}
              <div>
                <h2 className="font-display text-2xl font-bold text-[#0F273B]">
                  Common questions
                </h2>
                <div className="mt-4">
                  <Accordion
                    items={generalFaqs.map((faq) => ({
                      id: `prog-faq-${faq.id}`,
                      title: faq.question,
                      content: <p>{faq.answer}</p>,
                    }))}
                  />
                </div>
              </div>
            </div>

            {/* Sticky Right Enquiry Panel */}
            <aside id="program-enquiry-form" className="lg:col-span-4 scroll-mt-24">
              <div className="lg:sticky lg:top-24 rounded-[24px] border border-[#DDE6EC] bg-[#F4F8FA] p-6 shadow-sm">
                <h2 className="font-display text-xl font-bold text-[#0F273B]">
                  Enquire about this program
                </h2>
                <p className="mt-1.5 text-sm text-[#56687A]">
                  Receive the latest syllabus breakdown, batch availability, and fee details.
                </p>

                <div className="mt-5">
                  <EnquiryForm
                    key={program.slug}
                    defaultProgramSlug={program.slug}
                    pageSource={`/programs/${program.slug}`}
                    compact
                    idPrefix="program-page-enquiry"
                  />
                </div>

                <div className="mt-5 pt-4 border-t border-[#DCE6EC] space-y-2 text-sm text-[#56687A]">
                  <a
                    href={siteConfig.contact.phoneHref}
                    className="flex items-center gap-2 text-[#04798C] font-medium hover:underline"
                  >
                    <Phone className="w-4 h-4 shrink-0" aria-hidden="true" />
                    {siteConfig.contact.phoneDisplay}
                  </a>
                  <a
                    href={siteConfig.contact.emailHref}
                    className="flex items-center gap-2 text-[#04798C] font-medium hover:underline break-all"
                  >
                    <Mail className="w-4 h-4 shrink-0" aria-hidden="true" />
                    {siteConfig.contact.email}
                  </a>
                </div>
              </div>
            </aside>
          </div>
        </div>
      </section>

      {/* Related Programs */}
      <section className="py-14 sm:py-16 bg-[#F4F8FA] border-t border-[#DCE6EC]">
        <div className="max-w-[1280px] mx-auto px-5 sm:px-8 lg:px-10">
          <div className="flex items-end justify-between gap-4 mb-8">
            <h2 className="font-display text-2xl font-bold text-[#0F273B]">Related programs</h2>
            <Link to="/programs" className="text-sm font-semibold text-[#04798C] hover:underline">
              View all
            </Link>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
            {relatedPrograms.map((prog) => (
              <ProgramCard key={prog.id} program={prog} />
            ))}
          </div>
        </div>
      </section>

      {/* Mobile Bottom Enquiry Bar (compact, safe-area aware, hides when drawer is open) */}
      {!isOpen && (
        <div className="fixed inset-x-0 bottom-0 z-30 lg:hidden bg-white/95 backdrop-blur-md border-t border-[#DCE6EC] px-4 py-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] flex items-center justify-between gap-3 shadow-[0_-6px_20px_-10px_rgba(15,39,59,0.16)]">
          <div className="min-w-0">
            <p className="text-xs text-[#56687A] truncate">{program.categoryName}</p>
            <p className="text-sm font-bold text-[#0F273B] truncate">{program.title}</p>
          </div>
          {canJoin ? (
            <Button variant="primary" size="sm" href="#join">
              {offer?.enrolledMode ? 'Continue' : 'Join'}
            </Button>
          ) : (
            <Button variant="primary" size="sm" onClick={openModalForProgram}>
              Enquire Now
            </Button>
          )}
        </div>
      )}
    </div>
  );
}
