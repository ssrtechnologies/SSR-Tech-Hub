import { useMemo, useState } from 'react';
import { Search, SlidersHorizontal, X } from 'lucide-react';
import { useSearchParams } from 'react-router-dom';
import { Breadcrumb } from '../components/common/Breadcrumb';
import { Button } from '../components/common/Button';
import { ProgramCard } from '../components/programs/ProgramCard';
import { useEnquiry } from '../context/EnquiryContext';
import { getCategories } from '../data/categories';
import { getPublishedPrograms } from '../data/programs';
import { usePageMeta } from '../hooks/usePageMeta';

export function Programs() {
  usePageMeta({
    title: 'Explore Programs | SSR Tech Hub',
    description:
      'Search and filter SSR Tech Hub technology training programs by category, skill level, learning mode, and technologies.',
  });

  const { openEnquiry } = useEnquiry();
  const [searchParams, setSearchParams] = useSearchParams();
  const allPrograms = getPublishedPrograms();

  const [query, setQuery] = useState(searchParams.get('q') || '');
  const [selectedCategory, setSelectedCategory] = useState(searchParams.get('category') || '');
  const [selectedLevel, setSelectedLevel] = useState(searchParams.get('level') || '');
  const [selectedMode, setSelectedMode] = useState(searchParams.get('mode') || '');
  const [mobileFiltersOpen, setMobileFiltersOpen] = useState(false);

  const levels = useMemo(
    () => Array.from(new Set(allPrograms.map((p) => p.level).filter(Boolean))) as string[],
    [allPrograms]
  );
  const modes = useMemo(
    () => Array.from(new Set(allPrograms.map((p) => p.learningMode).filter(Boolean))) as string[],
    [allPrograms]
  );

  const syncParams = (next: { q?: string; category?: string; level?: string; mode?: string }) => {
    const params = new URLSearchParams();
    if (next.q) params.set('q', next.q);
    if (next.category) params.set('category', next.category);
    if (next.level) params.set('level', next.level);
    if (next.mode) params.set('mode', next.mode);
    setSearchParams(params, { replace: true });
  };

  const filteredPrograms = useMemo(() => {
    const needle = query.trim().toLowerCase();
    return allPrograms.filter((prog) => {
      if (selectedCategory && prog.categorySlug !== selectedCategory) return false;
      if (selectedLevel && prog.level !== selectedLevel) return false;
      if (selectedMode && prog.learningMode !== selectedMode) return false;
      if (needle) {
        const haystack = [
          prog.title,
          prog.categoryName,
          prog.shortDescription,
          ...prog.technologies,
        ]
          .join(' ')
          .toLowerCase();
        return haystack.includes(needle);
      }
      return true;
    });
  }, [allPrograms, query, selectedCategory, selectedLevel, selectedMode]);

  const activeFilterCount =
    (selectedCategory ? 1 : 0) + (selectedLevel ? 1 : 0) + (selectedMode ? 1 : 0);

  const clearAll = () => {
    setQuery('');
    setSelectedCategory('');
    setSelectedLevel('');
    setSelectedMode('');
    setSearchParams({}, { replace: true });
  };

  const filterControls = (
    <div className="space-y-6">
      <div>
        <p className="text-sm font-semibold text-[#0F273B] mb-2.5">Learning category</p>
        <div className="space-y-1">
          <button
            type="button"
            onClick={() => {
              setSelectedCategory('');
              syncParams({ q: query, category: '', level: selectedLevel, mode: selectedMode });
            }}
            className={`w-full text-left px-3 py-2 rounded-lg text-sm transition-colors cursor-pointer ${
              selectedCategory === ''
                ? 'bg-[#EAF4F6] text-[#04798C] font-semibold'
                : 'text-[#243647] hover:bg-[#F4F8FA]'
            }`}
          >
            All categories
          </button>
          {getCategories().map((cat) => (
            <button
              key={cat.id}
              type="button"
              onClick={() => {
                setSelectedCategory(cat.slug);
                syncParams({
                  q: query,
                  category: cat.slug,
                  level: selectedLevel,
                  mode: selectedMode,
                });
              }}
              className={`w-full text-left px-3 py-2 rounded-lg text-sm transition-colors cursor-pointer ${
                selectedCategory === cat.slug
                  ? 'bg-[#EAF4F6] text-[#04798C] font-semibold'
                  : 'text-[#243647] hover:bg-[#F4F8FA]'
              }`}
            >
              {cat.name}
            </button>
          ))}
        </div>
      </div>

      <div className="pt-5 border-t border-[#DCE6EC]">
        <p className="text-sm font-semibold text-[#0F273B] mb-2.5">Skill level</p>
        <div className="space-y-1">
          <button
            type="button"
            onClick={() => {
              setSelectedLevel('');
              syncParams({ q: query, category: selectedCategory, level: '', mode: selectedMode });
            }}
            className={`w-full text-left px-3 py-2 rounded-lg text-sm transition-colors cursor-pointer ${
              selectedLevel === ''
                ? 'bg-[#EAF4F6] text-[#04798C] font-semibold'
                : 'text-[#243647] hover:bg-[#F4F8FA]'
            }`}
          >
            Any level
          </button>
          {levels.map((level) => (
            <button
              key={level}
              type="button"
              onClick={() => {
                setSelectedLevel(level);
                syncParams({
                  q: query,
                  category: selectedCategory,
                  level,
                  mode: selectedMode,
                });
              }}
              className={`w-full text-left px-3 py-2 rounded-lg text-sm transition-colors cursor-pointer ${
                selectedLevel === level
                  ? 'bg-[#EAF4F6] text-[#04798C] font-semibold'
                  : 'text-[#243647] hover:bg-[#F4F8FA]'
              }`}
            >
              {level}
            </button>
          ))}
        </div>
      </div>

      <div className="pt-5 border-t border-[#DCE6EC]">
        <p className="text-sm font-semibold text-[#0F273B] mb-2.5">Delivery format</p>
        <div className="space-y-1">
          <button
            type="button"
            onClick={() => {
              setSelectedMode('');
              syncParams({ q: query, category: selectedCategory, level: selectedLevel, mode: '' });
            }}
            className={`w-full text-left px-3 py-2 rounded-lg text-sm transition-colors cursor-pointer ${
              selectedMode === ''
                ? 'bg-[#EAF4F6] text-[#04798C] font-semibold'
                : 'text-[#243647] hover:bg-[#F4F8FA]'
            }`}
          >
            Any format
          </button>
          {modes.map((mode) => (
            <button
              key={mode}
              type="button"
              onClick={() => {
                setSelectedMode(mode);
                syncParams({
                  q: query,
                  category: selectedCategory,
                  level: selectedLevel,
                  mode,
                });
              }}
              className={`w-full text-left px-3 py-2 rounded-lg text-sm transition-colors cursor-pointer ${
                selectedMode === mode
                  ? 'bg-[#EAF4F6] text-[#04798C] font-semibold'
                  : 'text-[#243647] hover:bg-[#F4F8FA]'
              }`}
            >
              {mode}
            </button>
          ))}
        </div>
      </div>

      {(activeFilterCount > 0 || query) && (
        <button
          type="button"
          onClick={clearAll}
          className="text-sm font-semibold text-[#04798C] hover:underline cursor-pointer"
        >
          Clear all filters
        </button>
      )}
    </div>
  );

  return (
    <div className="bg-white">
      {/* Page Header */}
      <section className="bg-[#F4F8FA] border-b border-[#DDE6EC] py-12 sm:py-14">
        <div className="max-w-[1280px] mx-auto px-5 sm:px-8 lg:px-10">
          <Breadcrumb items={[{ label: 'Home', to: '/' }, { label: 'Courses' }]} />
          <h1 className="mt-4 font-display text-3xl sm:text-4xl font-extrabold tracking-tight text-[#0F273B]">
            Explore our <span className="text-[#04798C]">courses</span>
          </h1>
          <p className="mt-3 text-base text-[#526270] max-w-2xl leading-relaxed">
            Browse structured technology training tracks across development, data, cloud, and core
            programming. Filter by category, skill level, or technology keyword.
          </p>
        </div>
      </section>

      {/* Catalog Layout */}
      <section className="py-10 sm:py-14">
        <div className="max-w-[1280px] mx-auto px-5 sm:px-8 lg:px-10">
          {/* Search + Mobile Filter Trigger */}
          <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3 mb-8">
            <div className="relative flex-1 max-w-xl">
              <Search
                className="w-4 h-4 text-[#56687A] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
                aria-hidden="true"
              />
              <input
                type="search"
                value={query}
                onChange={(e) => {
                  const val = e.target.value;
                  setQuery(val);
                  syncParams({
                    q: val,
                    category: selectedCategory,
                    level: selectedLevel,
                    mode: selectedMode,
                  });
                }}
                placeholder="Search by program name, Python, React, SQL, Docker..."
                aria-label="Search programs"
                className="w-full min-h-[48px] pl-10 pr-4 rounded-full border border-[#CBD8E0] bg-white text-[15px] text-[#0F273B] placeholder:text-[#667887] focus:outline-none focus:ring-2 focus:ring-[#04798C]/25 focus:border-[#04798C]"
              />
            </div>

            <button
              type="button"
              onClick={() => setMobileFiltersOpen(true)}
              className="lg:hidden inline-flex items-center justify-center gap-2 min-h-[46px] px-4 rounded-lg border border-[#CBD8E0] bg-white text-sm font-semibold text-[#0F273B] hover:bg-[#F4F8FA] cursor-pointer"
            >
              <SlidersHorizontal className="w-4 h-4" aria-hidden="true" />
              Filters{activeFilterCount > 0 ? ` (${activeFilterCount})` : ''}
            </button>

            <p className="text-sm text-[#56687A] sm:ml-auto font-medium tabular-nums">
              Showing {filteredPrograms.length} of {allPrograms.length} programs
            </p>
          </div>

          {(selectedCategory || selectedLevel || selectedMode || query.trim()) && (
            <div className="flex flex-wrap items-center gap-2 mb-6 -mt-3">
              {query.trim() && (
                <button
                  type="button"
                  onClick={() => {
                    setQuery('');
                    syncParams({
                      q: '',
                      category: selectedCategory,
                      level: selectedLevel,
                      mode: selectedMode,
                    });
                  }}
                  className="inline-flex items-center gap-1.5 min-h-[34px] px-3 rounded-lg bg-[#EAF4F6] text-[#04798C] text-xs font-semibold hover:bg-[#DCEEEF] cursor-pointer"
                >
                  Search: {query.trim()}
                  <X className="w-3.5 h-3.5" aria-hidden="true" />
                </button>
              )}
              {selectedCategory && (
                <button
                  type="button"
                  onClick={() => {
                    setSelectedCategory('');
                    syncParams({
                      q: query,
                      category: '',
                      level: selectedLevel,
                      mode: selectedMode,
                    });
                  }}
                  className="inline-flex items-center gap-1.5 min-h-[34px] px-3 rounded-lg bg-[#EAF4F6] text-[#04798C] text-xs font-semibold hover:bg-[#DCEEEF] cursor-pointer"
                >
                  {getCategories().find((c) => c.slug === selectedCategory)?.shortName ||
                    selectedCategory}
                  <X className="w-3.5 h-3.5" aria-hidden="true" />
                </button>
              )}
              {selectedLevel && (
                <button
                  type="button"
                  onClick={() => {
                    setSelectedLevel('');
                    syncParams({
                      q: query,
                      category: selectedCategory,
                      level: '',
                      mode: selectedMode,
                    });
                  }}
                  className="inline-flex items-center gap-1.5 min-h-[34px] px-3 rounded-lg bg-[#EAF4F6] text-[#04798C] text-xs font-semibold hover:bg-[#DCEEEF] cursor-pointer"
                >
                  {selectedLevel}
                  <X className="w-3.5 h-3.5" aria-hidden="true" />
                </button>
              )}
              {selectedMode && (
                <button
                  type="button"
                  onClick={() => {
                    setSelectedMode('');
                    syncParams({
                      q: query,
                      category: selectedCategory,
                      level: selectedLevel,
                      mode: '',
                    });
                  }}
                  className="inline-flex items-center gap-1.5 min-h-[34px] px-3 rounded-lg bg-[#EAF4F6] text-[#04798C] text-xs font-semibold hover:bg-[#DCEEEF] cursor-pointer"
                >
                  {selectedMode}
                  <X className="w-3.5 h-3.5" aria-hidden="true" />
                </button>
              )}
              <button
                type="button"
                onClick={clearAll}
                className="text-xs font-semibold text-[#56687A] hover:text-[#0F273B] px-2 py-1 cursor-pointer"
              >
                Clear all
              </button>
            </div>
          )}

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-10">
            {/* Desktop Sidebar Filters */}
            <aside className="hidden lg:block lg:col-span-3">
              <div className="sticky top-28 rounded-[24px] border border-[#DDE6EC] bg-white p-6 shadow-sm">
                {filterControls}
              </div>
            </aside>

            {/* Results Grid */}
            <div className="lg:col-span-9">
              {filteredPrograms.length === 0 ? (
                <div className="rounded-xl border border-[#DCE6EC] bg-[#F9FCFD] p-10 text-center">
                  <h2 className="font-display text-xl font-bold text-[#0F273B]">
                    No matching programs found
                  </h2>
                  <p className="mt-2 text-sm text-[#56687A] max-w-md mx-auto">
                    Try adjusting your search keywords or clearing active filters to view the full
                    catalog.
                  </p>
                  <div className="mt-6">
                    <Button variant="outline" onClick={clearAll}>
                      Reset filters
                    </Button>
                  </div>
                </div>
              ) : (
                <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-5">
                  {filteredPrograms.map((program) => (
                    <ProgramCard key={program.id} program={program} />
                  ))}
                </div>
              )}

              {/* Discovery CTA */}
              <div className="mt-12 rounded-xl border border-[#DCE6EC] bg-[#F4F8FA] p-6 sm:p-8 flex flex-col sm:flex-row sm:items-center justify-between gap-5">
                <div>
                  <h2 className="font-display text-xl font-bold text-[#0F273B]">
                    Need help choosing a program?
                  </h2>
                  <p className="mt-1.5 text-sm text-[#56687A]">
                    Tell us about your current background and learning goals, and our team will
                    share relevant track details.
                  </p>
                </div>
                <Button
                  variant="primary"
                  onClick={() => openEnquiry({ source: 'Programs Catalog CTA' })}
                >
                  Talk to Our Team
                </Button>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Mobile Filter Drawer */}
      {mobileFiltersOpen && (
        <div
          className="fixed inset-0 z-50 lg:hidden flex justify-end"
          role="dialog"
          aria-modal="true"
          aria-label="Filter programs"
        >
          <div
            className="fixed inset-0 bg-[#0F273B]/45"
            onClick={() => setMobileFiltersOpen(false)}
            aria-hidden="true"
          />
          <div className="relative z-10 w-full max-w-xs bg-white h-full overflow-y-auto p-5 flex flex-col">
            <div className="flex items-center justify-between pb-4 mb-5 border-b border-[#DCE6EC]">
              <h2 className="font-display text-lg font-bold text-[#0F273B]">Filter programs</h2>
              <button
                type="button"
                onClick={() => setMobileFiltersOpen(false)}
                aria-label="Close filters"
                className="w-10 h-10 flex items-center justify-center rounded-lg hover:bg-[#F4F8FA] cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="flex-1">{filterControls}</div>
            <div className="pt-5 mt-5 border-t border-[#DCE6EC]">
              <Button
                variant="primary"
                className="w-full"
                onClick={() => setMobileFiltersOpen(false)}
              >
                Show {filteredPrograms.length} programs
              </Button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
