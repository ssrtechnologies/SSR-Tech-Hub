import { ArrowRight, Check } from 'lucide-react';
import { Link, useParams } from 'react-router-dom';
import { Breadcrumb } from '../components/common/Breadcrumb';
import { Button } from '../components/common/Button';
import { ProgramVisual } from '../components/common/ProgramVisual';
import { SectionHeading } from '../components/common/SectionHeading';
import { ProgramCard } from '../components/programs/ProgramCard';
import { useEnquiry } from '../context/EnquiryContext';
import { getCategories, getCategoryBySlug } from '../data/categories';
import { getProgramsByCategory } from '../data/programs';
import { usePageMeta } from '../hooks/usePageMeta';
import { NotFound } from './NotFound';

export function ProgramCategory() {
  const { slug = '' } = useParams();
  const { openEnquiry } = useEnquiry();
  const category = getCategoryBySlug(slug);

  usePageMeta({
    title: category ? `${category.name} Programs | SSR Tech Hub` : 'Category Not Found | SSR Tech Hub',
    description: category?.description || 'Explore technology training categories at SSR Tech Hub.',
  });

  if (!category) {
    return <NotFound />;
  }

  const categoryPrograms = getProgramsByCategory(category.slug);
  const relatedCategories = getCategories().filter((c) => c.slug !== category.slug).slice(0, 3);

  return (
    <div className="bg-white">
      <section className="bg-[#F4F8FA] border-b border-[#DCE6EC] py-12 sm:py-16">
        <div className="max-w-[1280px] mx-auto px-5 sm:px-8 lg:px-10">
          <Breadcrumb
            items={[
              { label: 'Home', to: '/' },
              { label: 'Programs', to: '/programs' },
              { label: category.shortName },
            ]}
          />

          <div className="mt-6 grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-center">
            <div className="lg:col-span-7">
              <h1 className="font-display text-3xl sm:text-4xl font-bold tracking-tight text-[#0F273B]">
                {category.name}
              </h1>
              <p className="mt-3.5 text-base leading-relaxed text-[#56687A] max-w-2xl">
                {category.longDescription}
              </p>

              <ul className="mt-5 flex flex-wrap gap-x-6 gap-y-2 text-sm text-[#243647]">
                {category.highlights.map((item) => (
                  <li key={item} className="inline-flex items-center gap-2">
                    <Check className="w-4 h-4 text-[#04798C] shrink-0" aria-hidden="true" />
                    {item}
                  </li>
                ))}
              </ul>

              <div className="mt-7 flex flex-wrap items-center gap-3">
                <Button
                  variant="primary"
                  onClick={() => openEnquiry({ source: `Category: ${category.name}` })}
                >
                  Enquire About This Track
                </Button>
                <Button to="/programs" variant="outline">
                  Browse All Programs
                </Button>
              </div>
            </div>

            <div className="lg:col-span-5">
              <div className="rounded-xl overflow-hidden shadow-md">
                <ProgramVisual
                  theme={category.accentTheme}
                  label={category.name}
                  image={category.image}
                  alt={category.name}
                  compact
                />
              </div>
            </div>
          </div>
        </div>
      </section>

      <section className="py-14 sm:py-18">
        <div className="max-w-[1280px] mx-auto px-5 sm:px-8 lg:px-10">
          <SectionHeading
            title={`Available programs (${categoryPrograms.length})`}
            description={`Structured learning tracks currently listed under ${category.name}.`}
            className="mb-8"
          />

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
            {categoryPrograms.map((prog) => (
              <ProgramCard key={prog.id} program={prog} />
            ))}
          </div>
        </div>
      </section>

      <section className="py-14 sm:py-16 bg-[#F4F8FA] border-t border-[#DCE6EC]">
        <div className="max-w-[1280px] mx-auto px-5 sm:px-8 lg:px-10">
          <SectionHeading
            title="Related learning categories"
            className="mb-8"
          />
          <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
            {relatedCategories.map((cat) => (
              <Link
                key={cat.id}
                to={`/categories/${cat.slug}`}
                className="group rounded-[24px] border border-[#DDE6EC] bg-white p-6 hover:border-[#04798C]/50 hover:-translate-y-1 transition-all shadow-sm"
              >
                <h3 className="font-display text-[17px] font-bold text-[#0F273B] group-hover:text-[#04798C]">
                  {cat.name}
                </h3>
                <p className="mt-2 text-sm text-[#56687A] line-clamp-2">{cat.description}</p>
                <span className="mt-4 inline-flex items-center gap-1.5 text-sm font-semibold text-[#04798C]">
                  View category
                  <ArrowRight className="w-4 h-4" aria-hidden="true" />
                </span>
              </Link>
            ))}
          </div>
        </div>
      </section>
    </div>
  );
}
