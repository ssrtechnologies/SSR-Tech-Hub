import { useState, type FormEvent } from 'react';
import { Plus } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { Button } from '../../components/common/Button';
import { ImageField } from '../../components/platform/ImageField';
import { Badge, BusyButton, Card, CheckField, Dialog, LoadError, Notice, PageLoader, SelectField, TextArea, TextField } from '../../components/platform/ui';
import { useCatalog } from '../../context/CatalogContext';
import { api } from '../../lib/api';
import { plural } from '../../lib/format';
import { useAction, useLoad } from '../../lib/hooks';
import type { Program, ProgramCategory } from '../../types';
import { PageTitle } from './AdminLayout';
import { CourseForm, toSlug } from './CourseForm';

export function Courses() {
  const navigate = useNavigate();
  const { data, setData, error, loading, reload } = useLoad(
    () =>
      Promise.all([api.get<{ programs: Program[] }>('/admin/programs'), api.get<{ categories: ProgramCategory[] }>('/admin/categories')]).then(
        ([a, b]) => ({ programs: a.programs, categories: b.categories })
      ),
    []
  );
  const [adding, setAdding] = useState(false);
  const [category, setCategory] = useState<ProgramCategory | 'new' | null>(null);
  const { reloadCatalog } = useCatalog();
  if (loading) return <PageLoader />;
  if (error || !data) return <LoadError error={error!} onRetry={reload} />;

  return (
    <>
      <PageTitle
        title="Courses"
        action={
          <div className="flex flex-wrap gap-3">
            <Button size="sm" variant="outline" onClick={() => setCategory('new')}>
              <Plus className="w-4 h-4" aria-hidden="true" /> Add category
            </Button>
            <Button size="sm" onClick={() => setAdding(true)}>
              <Plus className="w-4 h-4" aria-hidden="true" /> Add course
            </Button>
          </div>
        }
      />
      <div className="space-y-9">
        {data.categories.map((item) => {
          const programs = data.programs.filter((program) => program.categorySlug === item.slug);
          return (
            <section key={item.slug} aria-label={item.name}>
              <div className="flex flex-wrap items-center gap-3 mb-3">
                <h2 className="font-display text-lg font-extrabold text-[#0F273B]">{item.name}</h2>
                {!item.published && <Badge>Hidden</Badge>}
                <button type="button" onClick={() => setCategory(item)} className="text-sm font-semibold text-[#04798C] hover:underline cursor-pointer min-h-[32px]">
                  Edit category
                </button>
              </div>
              {programs.length === 0 && <p className="text-sm text-[#526270]">No course in this category yet.</p>}
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                {programs.map((program) => (
                  <Card key={program.slug} className="overflow-hidden flex flex-col">
                    {program.image && <img src={program.image} alt="" loading="lazy" className="w-full aspect-[16/8] object-cover" />}
                    <div className="p-5 flex-1 flex flex-col">
                      <h3 className="font-display text-base font-bold text-[#0F273B] leading-snug">{program.title}</h3>
                      <div className="mt-auto pt-4 flex items-center justify-between gap-3">
                        <Badge tone={program.published ? 'green' : 'grey'}>{program.published ? 'On website' : 'Hidden'}</Badge>
                        <Button variant="outline" size="sm" to={`/admin/courses/${program.slug}`}>
                          Open<span className="sr-only"> {program.title}</span>
                        </Button>
                      </div>
                    </div>
                  </Card>
                ))}
              </div>
            </section>
          );
        })}
      </div>
      {adding && (
        <CourseForm
          program={null}
          categories={data.categories}
          onClose={() => setAdding(false)}
          onSaved={(_programs, slug) => {
            void reloadCatalog();
            navigate(`/admin/courses/${slug}`);
          }}
        />
      )}
      {category && (
        <CategoryForm
          category={category === 'new' ? null : category}
          courses={category === 'new' ? 0 : data.programs.filter((item) => item.categorySlug === category.slug).length}
          onClose={() => setCategory(null)}
          onSaved={(categories) => {
            setData({ ...data, categories });
            setCategory(null);
            void reload();
            void reloadCatalog();
          }}
        />
      )}
    </>
  );
}

const icons = [
  { value: 'Code2', label: 'Code' },
  { value: 'Database', label: 'Data' },
  { value: 'Cloud', label: 'Cloud' },
  { value: 'Terminal', label: 'Terminal' },
  { value: 'Layers', label: 'Layers' },
  { value: 'Palette', label: 'Design' },
];

interface CategoryFormProps {
  category: ProgramCategory | null;
  courses: number;
  onClose: () => void;
  onSaved: (categories: ProgramCategory[]) => void;
}

function CategoryForm({ category, courses, onClose, onSaved }: CategoryFormProps) {
  const [form, setForm] = useState({
    name: category?.name ?? '',
    shortName: category?.shortName ?? '',
    description: category?.description ?? '',
    image: category?.image ?? '',
    iconName: category?.iconName ?? 'Code2',
    highlights: category?.highlights?.join('\n') ?? '',
    published: category?.published ?? true,
  });
  const action = useAction();
  const errors = action.fieldErrors;
  const set = <K extends keyof typeof form>(key: K) => (value: (typeof form)[K]) => setForm((prev) => ({ ...prev, [key]: value }));
  const submit = async (event: FormEvent) => {
    event.preventDefault();
    const slug = category?.slug ?? toSlug(form.name);
    if (!slug) return action.setError('Please enter a category name in English letters.');
    await action.run(async () => {
      const { categories } = await api.put<{ categories: ProgramCategory[] }>(`/admin/categories/${slug}${category ? '' : '?create=1'}`, {
        ...form,
        shortName: form.shortName || form.name.slice(0, 30),
        highlights: form.highlights.split('\n').map((line) => line.trim()).filter(Boolean).slice(0, 6),
      });
      onSaved(categories);
    });
  };
  return (
    <Dialog title={category ? 'Edit category' : 'Add category'} onClose={onClose}>
      <form onSubmit={submit} className="space-y-5" noValidate>
        <TextField label="Category name" placeholder="Cyber Security" value={form.name} onChange={set('name')} error={errors.name} />
        <TextField label="Short name for the menu" placeholder="Security" value={form.shortName} onChange={set('shortName')} error={errors.shortName} />
        <TextArea label="Description" rows={3} value={form.description} onChange={set('description')} error={errors.description} />
        <ImageField label="Picture" value={form.image} onChange={set('image')} uploadTo="/admin/images" />
        <SelectField label="Icon" value={form.iconName} onChange={(value) => set('iconName')(value as typeof form.iconName)} options={icons} />
        <TextArea label="Highlights" hint="Up to 6, one on each line" rows={3} value={form.highlights} onChange={set('highlights')} />
        <CheckField label="Show on the website" hint={courses > 0 ? `${plural(courses, 'course is', 'courses are')} in this category` : undefined} checked={form.published} onChange={set('published')} />
        {action.error && <Notice tone="error">{action.error}</Notice>}
        <BusyButton busy={action.busy} type="submit">Save category</BusyButton>
      </form>
    </Dialog>
  );
}
