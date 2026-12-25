import { useMemo, useState } from 'react';
import {
  ArrowRight,
  Check,
  Cloud,
  Code2,
  Database,
  Palette,
  RotateCcw,
} from 'lucide-react';
import { Link } from 'react-router-dom';
import { useCompare } from '../../context/CompareContext';
import { getPublishedPrograms } from '../../data/programs';
import { Button } from '../common/Button';
import { ProgramVisual } from '../common/ProgramVisual';
import { SectionHeading } from '../common/SectionHeading';

const levels = [
  { id: 'Beginner', label: 'Starting fresh', sub: 'New to coding or structured tech' },
  { id: 'Beginner to Intermediate', label: 'Know the basics', sub: 'Some syntax or college exposure' },
  { id: 'Intermediate', label: 'Comfortable coding', sub: 'Ready for cloud, ML, or systems' },
] as const;

const interests = [
  { id: 'web', label: 'Websites & full-stack apps', slugs: ['full-stack-development'], Icon: Code2 },
  { id: 'data', label: 'Data, SQL & applied AI', slugs: ['data-and-ai'], Icon: Database },
  { id: 'cloud', label: 'Cloud, DevOps & backend APIs', slugs: ['cloud-and-devops', 'enterprise-systems'], Icon: Cloud },
  { id: 'ui', label: 'Design, UI/UX & fundamentals', slugs: ['ui-ux-and-frontend', 'programming-foundations'], Icon: Palette },
] as const;

const formats = [
  { id: 'any', label: 'Any format' },
  { id: 'Instructor-Led', label: 'Instructor-Led' },
  { id: 'Guided Hybrid', label: 'Guided Hybrid' },
  { id: 'Practical Workshop', label: 'Practical Workshop' },
] as const;

export function PathFinderSection() {
  const allPrograms = getPublishedPrograms();
  const { openQuickView } = useCompare();

  const [selectedLevel, setSelectedLevel] = useState<string>('Beginner');
  const [selectedInterest, setSelectedInterest] = useState<string>('web');
  const [selectedFormat, setSelectedFormat] = useState<string>('any');

  const recommendations = useMemo(() => {
    const interest = interests.find((i) => i.id === selectedInterest) || interests[0];

    return allPrograms
      .map((prog) => {
        const matchedReasons: string[] = [];
        let weight = 0;

        if ((interest.slugs as readonly string[]).includes(prog.categorySlug)) {
          weight += 3;
          matchedReasons.push(`Matches ${prog.categoryName}`);
        }
        if (prog.level === selectedLevel) {
          weight += 2;
          matchedReasons.push(`Fits ${prog.level}`);
        } else if (selectedLevel === 'Beginner' && prog.level === 'Beginner to Intermediate') {
          weight += 1;
          matchedReasons.push('Beginner-accessible ramp');
        }
        if (selectedFormat !== 'any' && prog.learningMode === selectedFormat) {
          weight += 1;
          matchedReasons.push(`${selectedFormat} format`);
        }

        return { prog, weight, matchedReasons };
      })
      .sort((a, b) => b.weight - a.weight || a.prog.displayOrder - b.prog.displayOrder)
      .slice(0, 2);
  }, [allPrograms, selectedLevel, selectedInterest, selectedFormat]);

  const resetFinder = () => {
    setSelectedLevel('Beginner');
    setSelectedInterest('web');
    setSelectedFormat('any');
  };

  return (
    <section
      id="path-finder"
      className="py-16 sm:py-20 lg:py-24 bg-[#F4F8FA] scroll-mt-24"
    >
      <div className="max-w-[1280px] mx-auto px-5 sm:px-8 lg:px-10">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-10">
          <SectionHeading
            kicker="Interactive program finder"
            title="Find the [right program] in 3 steps"
            description="Pick your starting level, technical interest, and preferred format to preview matching SSR Tech Hub tracks right away."
          />
          <button
            type="button"
            onClick={resetFinder}
            className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#526270] hover:text-[#04798C] cursor-pointer whitespace-nowrap self-start sm:self-auto"
          >
            <RotateCcw className="w-4 h-4" aria-hidden="true" />
            Reset choices
          </button>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 lg:gap-8 items-stretch">
          {/* Interactive Controls */}
          <div className="lg:col-span-7 rounded-[24px] bg-white border border-[#E2EBEF] shadow-[0_14px_34px_-18px_rgba(15,39,59,0.16)] p-6 sm:p-8 space-y-7">
            <div>
              <p className="text-sm font-bold text-[#0F273B] mb-3">
                1. Where are you starting from?
              </p>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                {levels.map((lvl) => {
                  const active = selectedLevel === lvl.id;
                  return (
                    <button
                      key={lvl.id}
                      type="button"
                      onClick={() => setSelectedLevel(lvl.id)}
                      aria-pressed={active}
                      className={`text-left rounded-[20px] p-4 border transition-all cursor-pointer ${
                        active
                          ? 'bg-[#0F273B] text-white border-[#0F273B] shadow-md'
                          : 'bg-[#F4F8FA] text-[#0F273B] border-[#DDE6EC] hover:border-[#04798C]'
                      }`}
                    >
                      <p className="text-sm font-bold">{lvl.label}</p>
                      <p
                        className={`mt-1 text-xs leading-snug ${
                          active ? 'text-slate-200' : 'text-[#526270]'
                        }`}
                      >
                        {lvl.sub}
                      </p>
                    </button>
                  );
                })}
              </div>
            </div>

            <div>
              <p className="text-sm font-bold text-[#0F273B] mb-3">
                2. What do you want to explore?
              </p>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {interests.map((item) => {
                  const Icon = item.Icon;
                  const active = selectedInterest === item.id;
                  return (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => setSelectedInterest(item.id)}
                      aria-pressed={active}
                      className={`flex items-center gap-3 text-left rounded-[20px] p-3.5 border transition-all cursor-pointer ${
                        active
                          ? 'bg-[#F4F8FA] border-[#04798C] ring-2 ring-[#00ABC4]/25'
                          : 'bg-white border-[#DDE6EC] hover:border-[#04798C]'
                      }`}
                    >
                      <span
                        className={`w-10 h-10 rounded-full flex items-center justify-center shrink-0 ${
                          active ? 'bg-[#04798C] text-white' : 'bg-[#F4F8FA] text-[#04798C]'
                        }`}
                      >
                        <Icon className="w-4 h-4" aria-hidden="true" />
                      </span>
                      <span className="text-sm font-semibold text-[#0F273B] leading-snug">
                        {item.label}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>

            <div>
              <p className="text-sm font-bold text-[#0F273B] mb-3">
                3. Preferred learning format
              </p>
              <div className="flex flex-wrap gap-2">
                {formats.map((fmt) => {
                  const active = selectedFormat === fmt.id;
                  return (
                    <button
                      key={fmt.id}
                      type="button"
                      onClick={() => setSelectedFormat(fmt.id)}
                      aria-pressed={active}
                      className={`min-h-[42px] px-5 rounded-full text-sm font-semibold border transition-colors cursor-pointer whitespace-nowrap ${
                        active
                          ? 'bg-[#04798C] text-white border-[#04798C]'
                          : 'bg-white text-[#202020] border-[#DDE6EC] hover:border-[#04798C] hover:text-[#04798C]'
                      }`}
                    >
                      {fmt.label}
                    </button>
                  );
                })}
              </div>
            </div>
          </div>

          {/* Live Matching Results */}
          <div className="lg:col-span-5 flex flex-col gap-4">
            {recommendations.map(({ prog, matchedReasons }, idx) => (
              <div
                key={prog.id}
                className="flex-1 rounded-[24px] bg-white border border-[#E2EBEF] overflow-hidden flex flex-col shadow-[0_14px_34px_-18px_rgba(15,39,59,0.16)] transition-transform duration-200 hover:-translate-y-1"
              >
                <div className="grid grid-cols-12 flex-1">
                  <div className="col-span-4 relative">
                    <ProgramVisual
                      theme={prog.accentTheme}
                      label={prog.categoryName}
                      image={prog.image}
                      alt={prog.title}
                      hideLabel
                      fill
                    />
                  </div>
                  <div className="col-span-8 p-5 flex flex-col justify-between">
                    <div>
                      <span
                        className={`inline-block rounded-full px-2.5 py-0.5 text-[11px] font-bold ${
                          idx === 0
                            ? 'bg-[#6BD38B] text-[#0F273B]'
                            : 'bg-[#F4F8FA] text-[#04798C]'
                        }`}
                      >
                        {idx === 0 ? 'Closest match' : 'Alternative'}
                      </span>
                      <Link to={`/programs/${prog.slug}`}>
                        <h3 className="mt-2 font-display text-[16.5px] font-extrabold text-[#0F273B] hover:text-[#04798C] leading-snug line-clamp-2">
                          {prog.title}
                        </h3>
                      </Link>
                      <ul className="mt-2.5 space-y-1 text-xs text-[#202020]">
                        {matchedReasons.map((reason) => (
                          <li key={reason} className="flex items-center gap-1.5">
                            <Check className="w-3.5 h-3.5 text-[#04798C] shrink-0" aria-hidden="true" />
                            <span>{reason}</span>
                          </li>
                        ))}
                      </ul>
                    </div>

                    <div className="mt-4 pt-3 border-t border-[#EDF2F5] flex items-center justify-between gap-2">
                      <button
                        type="button"
                        onClick={() => openQuickView(prog)}
                        className="text-xs font-semibold text-[#526270] hover:text-[#04798C] cursor-pointer"
                      >
                        Syllabus
                      </button>
                      <Link
                        to={`/programs/${prog.slug}`}
                        className="inline-flex items-center gap-1 text-xs font-bold text-[#04798C] hover:underline"
                      >
                        View Program
                        <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
                      </Link>
                    </div>
                  </div>
                </div>
              </div>
            ))}

            <Button to="/programs" variant="secondary" size="md" className="w-full">
              Browse all {allPrograms.length} programs
              <ArrowRight className="w-4 h-4" aria-hidden="true" />
            </Button>
          </div>
        </div>
      </div>
    </section>
  );
}
