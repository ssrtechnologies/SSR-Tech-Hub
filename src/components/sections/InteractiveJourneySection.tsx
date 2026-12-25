import {
  ArrowRight,
  CheckCircle2,
  Code2,
  Compass,
  Layers,
  Target,
  TrendingUp,
} from 'lucide-react';
import { Button } from '../common/Button';
import { SectionHeading } from '../common/SectionHeading';

const stages = [
  {
    num: '01',
    id: 'discover',
    title: 'Discover',
    heading: 'Start with clarity on prerequisites and scope',
    body: 'Compare syllabus modules, technologies covered, and skill-level notes side by side so you choose a learning path that fits your current foundation.',
    Icon: Compass,
    bgClass: 'bg-[#0F273B] text-white',
    badgeClass: 'bg-[#00ABC4] text-[#0F273B]',
    accentText: 'text-[#6BD38B]',
    bodyText: 'text-slate-200',
    panelClass: 'bg-white/8 border-white/15 text-slate-100',
    iconBg: 'bg-white/12 text-[#00ABC4]',
    checkColor: 'text-[#6BD38B]',
    points: [
      'Review Beginner vs. Intermediate prerequisites',
      'Compare up to 3 programs side by side',
      'Confirm current schedule with the SSR Technologies team',
    ],
  },
  {
    num: '02',
    id: 'learn',
    title: 'Learn',
    heading: 'Structured concepts layered step by step',
    body: 'Each program breaks down technical domains into clear sequenced modules—moving from core fundamentals into modern frameworks, APIs, and databases.',
    Icon: Layers,
    bgClass: 'bg-[#04798C] text-white',
    badgeClass: 'bg-[#6BD38B] text-[#0F273B]',
    accentText: 'text-white',
    bodyText: 'text-white',
    panelClass: 'bg-[#0F273B]/25 border-white/20 text-white',
    iconBg: 'bg-[#0F273B]/30 text-[#6BD38B]',
    checkColor: 'text-[#6BD38B]',
    points: [
      'Core concepts and engineering conventions first',
      'Language fundamentals and structured logic',
      'Modular architecture and data integration',
    ],
  },
  {
    num: '03',
    id: 'practice',
    title: 'Practice',
    heading: 'Consistent hands-on labs reinforce mastery',
    body: 'Apply new concepts directly through focused drills—building responsive layouts, writing SQL joins, debugging APIs, or working inside container workflows.',
    Icon: Code2,
    bgClass: 'bg-[#153650] text-white',
    badgeClass: 'bg-[#00ABC4] text-[#0F273B]',
    accentText: 'text-[#6BD38B]',
    bodyText: 'text-slate-200',
    panelClass: 'bg-white/8 border-white/15 text-slate-100',
    iconBg: 'bg-white/12 text-[#00ABC4]',
    checkColor: 'text-[#6BD38B]',
    points: [
      'Read exercise brief and inspect starter setup',
      'Implement working code in the target toolchain',
      'Verify edge cases, outputs, and readability',
    ],
  },
  {
    num: '04',
    id: 'build',
    title: 'Build',
    heading: 'Bring concepts together in applied projects',
    body: 'Combine interfaces, backend validation, SQL queries, or analytical charts into end-to-end sample applications you can inspect, test, and extend.',
    Icon: Target,
    bgClass: 'bg-[#0B5566] text-white',
    badgeClass: 'bg-[#6BD38B] text-[#0F273B]',
    accentText: 'text-[#6BD38B]',
    bodyText: 'text-white',
    panelClass: 'bg-[#0F273B]/25 border-white/20 text-white',
    iconBg: 'bg-[#0F273B]/30 text-[#6BD38B]',
    checkColor: 'text-[#6BD38B]',
    points: [
      'Responsive UI with interactive search and filters',
      'Validated backend routes and structured error handling',
      'Clean repository organization and documentation',
    ],
  },
  {
    num: '05',
    id: 'progress',
    title: 'Progress',
    heading: 'Review milestones and plan your next track',
    body: 'Reflect on mastered concepts, identify topics worth reinforcing, and map out your next step—whether an advanced cohort or independent build goals.',
    Icon: TrendingUp,
    bgClass: 'bg-[#6BD38B] text-[#0F273B]',
    badgeClass: 'bg-[#0F273B] text-white',
    accentText: 'text-[#0F273B]',
    bodyText: 'text-[#0F273B]/85',
    panelClass: 'bg-[#0F273B]/8 border-[#0F273B]/15 text-[#0F273B]',
    iconBg: 'bg-[#0F273B] text-[#6BD38B]',
    checkColor: 'text-[#0F273B]',
    points: [
      'Summarize completed modules and core builds',
      'Spot technical gaps to revisit with mentors',
      'Choose follow-on specialization tracks confidently',
    ],
  },
] as const;

export function InteractiveJourneySection() {
  return (
    <section className="relative py-16 sm:py-20 lg:py-24 bg-[#0F273B] text-white">
      <div className="max-w-[1280px] mx-auto px-5 sm:px-8 lg:px-10">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-12 lg:mb-14">
          <SectionHeading
            tone="dark"
            kicker="The learning journey"
            title="Five stages from [discovery to progress]"
            description="Scroll through the stacking panels below to see how SSR Tech Hub guides learners step by step."
          />
          <Button to="/learning-experience" variant="green" size="md">
            Full Methodology
            <ArrowRight className="w-4 h-4" aria-hidden="true" />
          </Button>
        </div>

        {/* Stacking Panels joined by one continuous curved cyan ribbon */}
        <div className="relative">
          {/* Curved Cyan Ribbon SVG spanning the full journey height */}
          <svg
            aria-hidden="true"
            viewBox="0 0 1200 1800"
            preserveAspectRatio="none"
            className="hidden lg:block pointer-events-none absolute inset-0 w-full h-full z-0"
          >
            <path
              d="M 110 0 C 420 220, 1080 180, 1020 520 C 960 860, 120 760, 180 1120 C 240 1480, 1080 1380, 960 1800"
              fill="none"
              stroke="#00ABC4"
              strokeWidth="12"
              strokeLinecap="round"
              strokeOpacity="0.32"
            />
          </svg>

          <div className="relative z-10 space-y-6 lg:space-y-10">
            {stages.map((stage, index) => {
              const Icon = stage.Icon;
              const isProgress = stage.id === 'progress';
              const stickyOffsetPx = 92 + index * 14;

              return (
                <article
                  key={stage.id}
                  style={{ top: `${stickyOffsetPx}px` }}
                  className={`lg:sticky rounded-[28px] shadow-[0_24px_54px_-22px_rgba(0,0,0,0.45)] border border-white/10 p-7 sm:p-10 lg:p-12 transition-transform ${stage.bgClass}`}
                >
                  <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
                    <div className="lg:col-span-7">
                      <div className="flex flex-wrap items-center gap-3 mb-5">
                        <span
                          className={`inline-flex items-center justify-center rounded-full px-3.5 py-1 text-xs font-extrabold tabular-nums ${stage.badgeClass}`}
                        >
                          Stage {stage.num} · {stage.title}
                        </span>
                      </div>

                      <div className="flex items-start gap-4">
                        <span
                          className={`hidden sm:inline-flex items-center justify-center w-12 h-12 rounded-2xl shrink-0 mt-1 ${stage.iconBg}`}
                        >
                          <Icon className="w-6 h-6" aria-hidden="true" />
                        </span>
                        <div>
                          <h3
                            className={`font-display text-2xl sm:text-[30px] font-extrabold tracking-tight leading-[1.2] ${
                              isProgress ? 'text-[#0F273B]' : 'text-white'
                            }`}
                          >
                            {stage.heading}
                          </h3>
                          <p
                            className={`mt-3 text-[15px] sm:text-base leading-relaxed max-w-xl ${stage.bodyText}`}
                          >
                            {stage.body}
                          </p>
                        </div>
                      </div>
                    </div>

                    <div className="lg:col-span-5">
                      <div className={`rounded-[20px] border p-5 sm:p-6 ${stage.panelClass}`}>
                        <p
                          className={`text-xs font-mono font-bold mb-3.5 ${stage.accentText}`}
                        >
                          {stage.num} · Key outcomes in {stage.title}
                        </p>
                        <ul className="space-y-2.5 text-sm font-medium">
                          {stage.points.map((point) => (
                            <li key={point} className="flex items-start gap-2.5">
                              <CheckCircle2
                                className={`w-4 h-4 shrink-0 mt-0.5 ${stage.checkColor}`}
                                aria-hidden="true"
                              />
                              <span>{point}</span>
                            </li>
                          ))}
                        </ul>
                      </div>
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
        </div>
      </div>
    </section>
  );
}
