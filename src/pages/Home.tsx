import { useMemo, useState } from 'react';
import { motion } from 'framer-motion';
import {
  ArrowRight,
  BookOpen,
  Cloud,
  Code2,
  Database,
  Layers,
  Palette,
  Search,
  Terminal,
} from 'lucide-react';
import { Link, useNavigate } from 'react-router-dom';
import { Accordion } from '../components/common/Accordion';
import { Button } from '../components/common/Button';
import { FadeUp } from '../components/common/FadeUp';
import { ProgramVisual } from '../components/common/ProgramVisual';
import { SectionHeading } from '../components/common/SectionHeading';
import { ProgramCarousel } from '../components/programs/ProgramCarousel';
import { InteractiveJourneySection } from '../components/sections/InteractiveJourneySection';
import { PathFinderSection } from '../components/sections/PathFinderSection';
import { StudentStoriesSection } from '../components/sections/StudentStoriesSection';
import { TechMarqueeSection } from '../components/sections/TechMarqueeSection';
import { TrainersSection } from '../components/sections/TrainersSection';
import { useEnquiry } from '../context/EnquiryContext';
import { getCategories } from '../data/categories';
import { getPublishedFaqs } from '../data/faqs';
import { getFeaturedPrograms, getProgramsByCategory, getPublishedPrograms } from '../data/programs';
import { siteConfig } from '../data/siteConfig';
import { usePageMeta } from '../hooks/usePageMeta';

const HERO_IMAGE = '/src/assets/images/hero_tech_learners_1798029904204.jpg';

const categoryIconMap = {
  Code2,
  Database,
  Cloud,
  Terminal,
  Layers,
  Palette,
};

const popularTabs = [
  { id: 'all', label: 'All Programs' },
  { id: 'full-stack-development', label: 'Full-Stack' },
  { id: 'data-and-ai', label: 'Data & AI' },
  { id: 'cloud-and-devops', label: 'Cloud & DevOps' },
  { id: 'enterprise-systems', label: 'Backend & SQL' },
  { id: 'programming-foundations', label: 'Programming' },
  { id: 'ui-ux-and-frontend', label: 'UI/UX' },
] as const;

const projectsShowcase = [
  {
    title: 'Course Directory & Enquiry Portal',
    category: 'Full-Stack Web Development',
    description:
      'Searchable multi-page catalog featuring live category filters and a validated enquiry API.',
    techs: 'React · TypeScript · Express · SQL',
    image: '/src/assets/images/track_fullstack_1798029902459.jpg',
    slug: 'full-stack-web-development-react-node',
    accentTheme: 'teal' as const,
  },
  {
    title: 'Academic Enrollment SQL Workbook',
    category: 'Relational Databases & SQL',
    description:
      'Normalized multi-table schema analysis answering enrollment and program demand queries.',
    techs: 'SQL · PostgreSQL · Schema Design',
    image: '/src/assets/images/track_sql_database_1798045586095.jpg',
    slug: 'relational-databases-and-sql-mastery',
    accentTheme: 'slate' as const,
  },
  {
    title: 'Statistical Model Comparison Lab',
    category: 'Applied Machine Learning',
    description:
      'Clean train/validation splits comparing baseline regression and classification error profiles.',
    techs: 'Python · Pandas · Scikit-Learn',
    image: '/src/assets/images/track_ml_analytics_1798045586621.jpg',
    slug: 'applied-machine-learning-foundations',
    accentTheme: 'emerald' as const,
  },
  {
    title: 'Algorithmic Problem Workbook',
    category: 'Core Java & Problem Solving',
    description:
      'Structured Java exercises progressing from object-oriented design to hash maps and complexity.',
    techs: 'Java · OOP · Data Structures',
    image: '/src/assets/images/track_core_java_1798045587240.jpg',
    slug: 'core-java-and-problem-solving',
    accentTheme: 'cyan' as const,
  },
];

export function Home() {
  usePageMeta({
    title: 'SSR Tech Hub | Technology Training & Learning Platform by SSR Technologies',
    description:
      'Explore structured technology training programs in Full-Stack Web Development, Data & AI, Cloud & DevOps, Java, SQL, and UI/UX with SSR Technologies.',
  });

  const navigate = useNavigate();
  const { openEnquiry } = useEnquiry();
  const allPrograms = getPublishedPrograms();
  const trendingPrograms = useMemo(() => {
    const featured = getFeaturedPrograms();
    const rest = allPrograms.filter((p) => !p.featured);
    return [...featured, ...rest];
  }, [allPrograms]);
  const homeFaqs = getPublishedFaqs().slice(0, 6);

  // Hero Live Search
  const [searchQuery, setSearchQuery] = useState('');
  const [searchFocused, setSearchFocused] = useState(false);

  const searchMatches = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return [];
    return allPrograms
      .filter((prog) =>
        [prog.title, prog.categoryName, prog.level || '', ...prog.technologies]
          .join(' ')
          .toLowerCase()
          .includes(q)
      )
      .slice(0, 5);
  }, [allPrograms, searchQuery]);

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = searchQuery.trim();
    setSearchFocused(false);
    navigate(trimmed ? `/programs?q=${encodeURIComponent(trimmed)}` : '/programs');
  };

  // Most Popular Programs Category Tabs
  const [activeTab, setActiveTab] = useState<string>('all');
  const popularPrograms = useMemo(() => {
    if (activeTab === 'all') return allPrograms;
    return getProgramsByCategory(activeTab);
  }, [activeTab, allPrograms]);

  return (
    <div>
      {/* 1. HERO: Full-width background video slot + image fallback, navy overlay, rounded bottom corners */}
      <section className="relative bg-white -mt-[76px] sm:-mt-[82px]">
        <div className="relative min-h-[560px] sm:min-h-[620px] lg:min-h-[660px] bg-[#0F273B] rounded-b-[32px] sm:rounded-b-[44px] flex items-center justify-center pt-28 sm:pt-32 pb-16 sm:pb-20 px-5 sm:px-8 lg:px-10">
          {/* Background media wrapper (clipped cleanly to rounded bottom corners) */}
          <div className="absolute inset-0 rounded-b-[32px] sm:rounded-b-[44px] overflow-hidden pointer-events-none">
            {siteConfig.heroVideoUrl ? (
              <video
                autoPlay
                loop
                muted
                playsInline
                poster={HERO_IMAGE}
                className="w-full h-full object-cover object-center"
              >
                <source src={siteConfig.heroVideoUrl} />
              </video>
            ) : (
              <img
                src={HERO_IMAGE}
                alt="Students collaborating around laptops in a modern technology training studio"
                referrerPolicy="no-referrer"
                className="w-full h-full object-cover object-center"
              />
            )}
            <div
              className="absolute inset-0 bg-gradient-to-b from-[#0F273B]/88 via-[#0F273B]/78 to-[#0F273B]/92"
              aria-hidden="true"
            />
            <div
              className="absolute inset-0 bg-[radial-gradient(ellipse_at_top,rgba(0,171,196,0.22),transparent_60%)]"
              aria-hidden="true"
            />
          </div>

          <div className="relative z-10 max-w-4xl mx-auto text-center w-full">
            <motion.p
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.35 }}
              className="inline-flex items-center rounded-full bg-[#6BD38B] text-[#0F273B] px-4 py-1.5 text-xs font-extrabold tracking-tight"
            >
              SSR Technologies · Technology Training Platform
            </motion.p>

            <motion.h1
              initial={{ opacity: 0, y: 14 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.42, delay: 0.05, ease: [0.16, 1, 0.3, 1] }}
              className="mt-5 font-display text-[32px] sm:text-[46px] lg:text-[56px] font-extrabold tracking-[-0.03em] leading-[1.1] text-white"
            >
              Build practical tech skills for{' '}
              <span className="text-[#00ABC4]">real engineering work</span>
            </motion.h1>

            <motion.p
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.42, delay: 0.1 }}
              className="mt-4 text-[15.5px] sm:text-lg leading-relaxed text-slate-200 max-w-2xl mx-auto"
            >
              Structured, hands-on programs across Full-Stack Web, Data &amp; AI, Cloud &amp; DevOps,
              Java, SQL, and UI/UX—designed around clear modules and guided practice.
            </motion.p>

            {/* Large Pill Search Bar with Live Suggestions */}
            <motion.div
              initial={{ opacity: 0, y: 14 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.45, delay: 0.15 }}
              className="relative mt-8 max-w-2xl mx-auto z-20"
            >
              <form onSubmit={handleSearchSubmit} className="relative">
                <Search
                  className="w-5 h-5 text-[#526270] absolute left-5 top-1/2 -translate-y-1/2 pointer-events-none"
                  aria-hidden="true"
                />
                <input
                  type="search"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  onFocus={() => setSearchFocused(true)}
                  onBlur={() => setTimeout(() => setSearchFocused(false), 180)}
                  placeholder="Search courses or skills (React, Python, SQL, Docker...)"
                  aria-label="Search SSR Tech Hub courses"
                  className="w-full h-[58px] sm:h-[62px] pl-13 pr-28 sm:pr-32 rounded-full bg-white text-[15px] sm:text-base text-[#202020] placeholder:text-[#667887] shadow-[0_20px_50px_-18px_rgba(0,0,0,0.45)] focus:outline-none focus:ring-4 focus:ring-[#00ABC4]/35"
                />
                <button
                  type="submit"
                  className="absolute right-2 top-1/2 -translate-y-1/2 h-[44px] sm:h-[48px] px-5 sm:px-6 rounded-full bg-[#04798C] hover:bg-[#036272] text-white text-sm font-bold transition-colors cursor-pointer whitespace-nowrap"
                >
                  Search
                </button>
              </form>

              {searchFocused && searchQuery.trim().length > 0 && (
                <div className="absolute left-0 right-0 mt-2.5 rounded-[24px] bg-white border border-[#DDE6EC] shadow-2xl overflow-hidden text-left z-30">
                  {searchMatches.length === 0 ? (
                    <div className="px-5 py-4 text-sm text-[#526270]">
                      No direct match for &ldquo;{searchQuery}&rdquo;. Press Search to browse all
                      programs.
                    </div>
                  ) : (
                    <ul className="divide-y divide-[#EEF3F6]">
                      {searchMatches.map((prog) => (
                        <li key={prog.id}>
                          <Link
                            to={`/programs/${prog.slug}`}
                            className="flex items-center justify-between gap-3 px-5 py-3.5 hover:bg-[#F4F8FA] transition-colors"
                          >
                            <div className="flex items-center gap-3 min-w-0">
                              {prog.image && (
                                <img
                                  src={prog.image}
                                  alt=""
                                  aria-hidden="true"
                                  referrerPolicy="no-referrer"
                                  className="w-11 h-8 rounded-lg object-cover shrink-0 bg-[#0F273B]"
                                />
                              )}
                              <div className="min-w-0">
                                <p className="text-sm font-bold text-[#0F273B] truncate">
                                  {prog.title}
                                </p>
                                <p className="text-xs text-[#526270] truncate">
                                  {prog.categoryName} · {prog.level || 'Guided'}
                                </p>
                              </div>
                            </div>
                            <ArrowRight
                              className="w-4 h-4 text-[#04798C] shrink-0"
                              aria-hidden="true"
                            />
                          </Link>
                        </li>
                      ))}
                    </ul>
                  )}
                </div>
              )}
            </motion.div>

            {/* One Row of Category Pills with Icons */}
            <motion.div
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.45, delay: 0.22 }}
              className="mt-7 flex items-center justify-start sm:justify-center gap-2.5 overflow-x-auto no-scrollbar pb-1 px-1"
            >
              {getCategories().map((cat) => {
                const Icon = categoryIconMap[cat.iconName];
                return (
                  <Link
                    key={cat.id}
                    to={`/categories/${cat.slug}`}
                    className="inline-flex items-center gap-2 px-4 py-2.5 rounded-full bg-white/12 border border-white/25 text-white hover:bg-[#00ABC4] hover:text-[#0F273B] hover:border-[#00ABC4] text-xs sm:text-[13px] font-semibold whitespace-nowrap shrink-0 transition-colors backdrop-blur-sm"
                  >
                    <Icon className="w-4 h-4 shrink-0" aria-hidden="true" />
                    <span>{cat.shortName}</span>
                  </Link>
                );
              })}
            </motion.div>
          </div>
        </div>
      </section>

      {/* 2. Slow Auto-Scrolling Strip of Technologies Taught (Pause on Hover) */}
      <TechMarqueeSection />

      {/* 3. Trending Courses: Navy Background with Subtle Circuit Lines + Carousel */}
      <section className="py-16 sm:py-20 lg:py-24 bg-navy-circuit text-white">
        <div className="max-w-[1280px] mx-auto px-5 sm:px-8 lg:px-10">
          <FadeUp>
            <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-6">
              <SectionHeading
                tone="dark"
                kicker="Featured learning tracks"
                title="[Trending courses] to explore right now"
                description="Browse our curated technology programs. Swipe or use arrows to explore every track—each with its own structured syllabus."
              />
              <Button to="/programs" variant="cyan" size="md" className="self-start sm:self-auto">
                View All ({allPrograms.length})
                <ArrowRight className="w-4 h-4" aria-hidden="true" />
              </Button>
            </div>
          </FadeUp>

          <ProgramCarousel programs={trendingPrograms} tone="dark" label="Trending courses" />
        </div>
      </section>

      {/* 4. Most Popular Programs: White Background, Category Tabs & Card Carousel */}
      <section id="popular-programs" className="py-16 sm:py-20 lg:py-24 bg-white scroll-mt-24">
        <div className="max-w-[1280px] mx-auto px-5 sm:px-8 lg:px-10">
          <FadeUp>
            <SectionHeading
              kicker="Browse by track"
              title="Explore our [most popular programs]"
              description="Filter by learning domain, preview any module syllabus, or compare up to three programs side by side."
              className="mb-8"
            />
          </FadeUp>

          <div
            role="tablist"
            aria-label="Filter popular programs by category"
            className="flex items-center gap-2 overflow-x-auto no-scrollbar pb-2 mb-6"
          >
            {popularTabs.map((tab) => {
              const active = activeTab === tab.id;
              return (
                <button
                  key={tab.id}
                  role="tab"
                  type="button"
                  aria-selected={active}
                  onClick={() => setActiveTab(tab.id)}
                  className={`px-5 py-2.5 rounded-full text-sm font-semibold whitespace-nowrap shrink-0 transition-colors cursor-pointer border ${
                    active
                      ? 'bg-[#04798C] text-white border-[#04798C] shadow-sm'
                      : 'bg-[#F4F8FA] text-[#202020] border-[#DDE6EC] hover:border-[#04798C] hover:text-[#04798C]'
                  }`}
                >
                  {tab.label}
                </button>
              );
            })}
          </div>

          <ProgramCarousel
            key={activeTab}
            programs={popularPrograms}
            tone="light"
            label="Most popular programs"
          />
        </div>
      </section>

      {/* 5. Program Finder: Light Background, Keep 3-Step Logic */}
      <PathFinderSection />

      {/* 6. Choose Your Area of Interest: White Background, Numbered Tiles with Icon & Course Count */}
      <section className="py-16 sm:py-20 lg:py-24 bg-white">
        <div className="max-w-[1280px] mx-auto px-5 sm:px-8 lg:px-10">
          <FadeUp>
            <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-10">
              <SectionHeading
                kicker="Learning domains"
                title="Choose your [area of interest]"
                description="Pick a technical domain below to view matching programs, prerequisites, and core highlights."
              />
              <Link
                to="/programs"
                className="inline-flex items-center gap-1.5 text-sm font-bold text-[#04798C] hover:text-[#036272] whitespace-nowrap shrink-0"
              >
                Full course catalog
                <ArrowRight className="w-4 h-4" aria-hidden="true" />
              </Link>
            </div>
          </FadeUp>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
            {getCategories().map((cat, idx) => {
              const Icon = categoryIconMap[cat.iconName];
              const count = getProgramsByCategory(cat.slug).length;
              const num = String(idx + 1).padStart(2, '0');
              return (
                <FadeUp key={cat.id} delay={idx * 0.04}>
                  <Link
                    to={`/categories/${cat.slug}`}
                    className="group h-full rounded-[24px] bg-[#F4F8FA] border border-[#E2EBEF] p-6 sm:p-7 flex flex-col justify-between shadow-[0_10px_28px_-18px_rgba(15,39,59,0.16)] hover:bg-white hover:border-[#04798C]/50 hover:-translate-y-1.5 hover:shadow-[0_22px_44px_-18px_rgba(15,39,59,0.22)] transition-all duration-200"
                  >
                    <div>
                      <div className="flex items-start justify-between gap-4">
                        <span className="inline-flex items-center justify-center w-12 h-12 rounded-2xl bg-[#0F273B] text-[#00ABC4] group-hover:bg-[#04798C] group-hover:text-white transition-colors shrink-0">
                          <Icon className="w-5 h-5" aria-hidden="true" />
                        </span>
                        <span className="font-mono text-2xl font-extrabold text-[#04798C]/35 group-hover:text-[#04798C] transition-colors tabular-nums">
                          {num}
                        </span>
                      </div>

                      <h3 className="mt-5 font-display text-xl font-extrabold text-[#0F273B] group-hover:text-[#04798C] transition-colors leading-snug">
                        {cat.name}
                      </h3>
                      <p className="mt-2 text-sm text-[#526270] leading-relaxed">
                        {cat.description}
                      </p>
                    </div>

                    <div className="mt-6 pt-4 border-t border-[#DDE6EC] flex items-center justify-between gap-3">
                      <span className="inline-flex items-center rounded-full bg-[#6BD38B] text-[#0F273B] px-3 py-1 text-xs font-bold tabular-nums">
                        {count} {count === 1 ? 'Course' : 'Courses'}
                      </span>
                      <span className="inline-flex items-center gap-1 text-sm font-bold text-[#04798C]">
                        Explore
                        <ArrowRight
                          className="w-4 h-4 transition-transform group-hover:translate-x-1"
                          aria-hidden="true"
                        />
                      </span>
                    </div>
                  </Link>
                </FadeUp>
              );
            })}
          </div>
        </div>
      </section>

      {/* 7. Learning Journey: 5 Full-Width Sticky Stacking Panels Joined by One Curved Cyan Ribbon */}
      <InteractiveJourneySection />

      {/* 8. Projects You Will Build: Light Background */}
      <section className="py-16 sm:py-20 lg:py-24 bg-[#F4F8FA]">
        <div className="max-w-[1280px] mx-auto px-5 sm:px-8 lg:px-10">
          <FadeUp>
            <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-10">
              <SectionHeading
                kicker="Hands-on application"
                title="Projects [you will build]"
                description="Representative exercises and sample applications woven across SSR Tech Hub tracks."
              />
              <Button to="/programs" variant="outline" size="sm" className="self-start sm:self-auto">
                Explore All Tracks
              </Button>
            </div>
          </FadeUp>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
            {projectsShowcase.map((card, idx) => (
              <FadeUp key={card.title} delay={idx * 0.05}>
                <Link
                  to={`/programs/${card.slug}`}
                  className="group h-full rounded-[24px] border border-[#E2EBEF] bg-white overflow-hidden flex flex-col shadow-[0_12px_30px_-18px_rgba(15,39,59,0.18)] hover:-translate-y-1.5 hover:border-[#04798C]/50 hover:shadow-[0_22px_44px_-18px_rgba(15,39,59,0.24)] transition-all duration-200"
                >
                  <div className="overflow-hidden">
                    <div className="transition-transform duration-300 group-hover:scale-[1.04]">
                      <ProgramVisual
                        theme={card.accentTheme}
                        label={card.category}
                        image={card.image}
                        alt={card.title}
                        compact
                        hideLabel
                      />
                    </div>
                  </div>
                  <div className="p-5 sm:p-6 flex flex-col flex-1">
                    <p className="text-xs font-semibold text-[#04798C]">{card.category}</p>
                    <h3 className="mt-2 font-display text-[17px] font-extrabold text-[#0F273B] group-hover:text-[#04798C] transition-colors leading-snug">
                      {card.title}
                    </h3>
                    <p className="mt-2 text-sm text-[#526270] leading-relaxed flex-1">
                      {card.description}
                    </p>
                    <p className="mt-4 pt-3 border-t border-[#EDF2F5] text-xs font-medium text-[#202020] truncate">
                      {card.techs}
                    </p>
                  </div>
                </Link>
              </FadeUp>
            ))}
          </div>
        </div>
      </section>

      {/* 9. Faculty chosen by the admin, and student stories (hidden until verified content is provided) */}
      <TrainersSection />
      <StudentStoriesSection visible={false} stories={[]} />

      {/* 10. FAQ: White Background */}
      <section className="py-16 sm:py-20 lg:py-24 bg-white">
        <div className="max-w-[1280px] mx-auto px-5 sm:px-8 lg:px-10">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12">
            <FadeUp className="lg:col-span-4">
              <SectionHeading
                kicker="Common questions"
                title="Frequently asked [questions]"
                description="Clear answers on selecting programs, prerequisites, formats, and reaching SSR Technologies."
              />
              <div className="mt-7 flex flex-wrap items-center gap-3">
                <Button to="/contact" variant="outline" size="md">
                  Ask a Question
                </Button>
                <Link
                  to="/programs"
                  className="inline-flex items-center gap-1.5 text-sm font-bold text-[#04798C] hover:underline"
                >
                  <BookOpen className="w-4 h-4" aria-hidden="true" />
                  All Courses
                </Link>
              </div>
            </FadeUp>

            <FadeUp delay={0.06} className="lg:col-span-8">
              <Accordion
                defaultOpenIds={[homeFaqs[0]?.id || '']}
                items={homeFaqs.map((item) => ({
                  id: item.id,
                  title: item.question,
                  content: <p>{item.answer}</p>,
                }))}
              />
            </FadeUp>
          </div>
        </div>
      </section>

      {/* Final Call to Action (Light wrapper framing Navy Circuit Card so Footer navy stays distinct) */}
      <section className="py-14 sm:py-20 bg-[#F4F8FA]">
        <div className="max-w-[1280px] mx-auto px-5 sm:px-8 lg:px-10">
          <FadeUp>
            <div className="rounded-[32px] bg-navy-circuit px-7 py-12 sm:px-12 sm:py-16 text-white shadow-[0_24px_56px_-22px_rgba(15,39,59,0.45)] flex flex-col lg:flex-row lg:items-center justify-between gap-8">
              <div className="max-w-xl">
                <span className="inline-block rounded-full bg-[#6BD38B] text-[#0F273B] px-3.5 py-1 text-xs font-extrabold mb-4">
                  SSR Technologies
                </span>
                <h2 className="font-display text-[26px] lg:text-[36px] font-extrabold tracking-tight leading-[1.18] text-white">
                  Your next learning journey <span className="text-[#00ABC4]">starts here</span>
                </h2>
                <p className="mt-3 text-[15px] sm:text-base text-slate-200 leading-relaxed">
                  Explore our available programs and connect with the SSR Technologies team for
                  current syllabus details and batch schedules.
                </p>
              </div>
              <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3 shrink-0">
                <Button to="/programs" variant="white" size="lg">
                  Explore Programs
                </Button>
                <Button
                  variant="cyan"
                  size="lg"
                  onClick={() => openEnquiry({ source: 'Homepage Final CTA' })}
                >
                  Enquire Now
                  <ArrowRight className="w-4 h-4" aria-hidden="true" />
                </Button>
              </div>
            </div>
          </FadeUp>
        </div>
      </section>
    </div>
  );
}
