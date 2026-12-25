import { useState, type FormEvent } from 'react';
import { Plus, Trash2 } from 'lucide-react';
import { Button } from '../../components/common/Button';
import { ImageField } from '../../components/platform/ImageField';
import { BusyButton, CheckField, Dialog, Notice, SelectField, TextArea, TextField } from '../../components/platform/ui';
import { api } from '../../lib/api';
import { useAction } from '../../lib/hooks';
import type { Program, ProgramCategory } from '../../types';

const levels = ['Beginner', 'Beginner to Intermediate', 'Intermediate'] as const;
const modes = ['Instructor-Led', 'Guided Hybrid', 'Practical Workshop'] as const;
const asOptions = (values: readonly string[]) => values.map((value) => ({ value, label: value }));
const toLines = (text: string) => text.split('\n').map((line) => line.trim()).filter(Boolean);
const toItems = (text: string) => text.split(',').map((item) => item.trim()).filter(Boolean);
/** "Python & Data" becomes "python-and-data", for the web address. */
export const toSlug = (title: string) =>
  title.toLowerCase().replaceAll('&', ' and ').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 90).replace(/-$/, '');

interface ModuleDraft {
  key: number;
  title: string;
  description: string;
  topics: string;
}

let nextKey = 0;
const newKey = () => (nextKey += 1);

interface CourseFormProps {
  program: Program | null;
  categories: ProgramCategory[];
  onClose: () => void;
  onSaved: (programs: Program[], slug: string) => void;
}

export function CourseForm({ program, categories, onClose, onSaved }: CourseFormProps) {
  const [form, setForm] = useState({
    title: program?.title ?? '',
    categorySlug: program?.categorySlug ?? categories[0].slug,
    shortDescription: program?.shortDescription ?? '',
    fullDescription: program?.fullDescription ?? '',
    level: program?.level ?? 'Beginner',
    learningMode: program?.learningMode ?? 'Instructor-Led',
    duration: program?.duration ?? '',
    fee: program?.fee ?? '',
    technologies: program?.technologies.join(', ') ?? '',
    outcomes: program?.outcomes.join('\n') ?? '',
    eligibility: program?.eligibility?.join('\n') ?? '',
    published: program?.published ?? false,
    featured: program?.featured ?? false,
    image: program?.image ?? '',
  });
  const [modules, setModules] = useState<ModuleDraft[]>(
    () => program?.curriculum.map((item) => ({ key: newKey(), title: item.title, description: item.description, topics: item.topics.join(', ') })) ?? []
  );
  const action = useAction();
  const errors = action.fieldErrors;
  const set = <K extends keyof typeof form>(key: K) => (value: (typeof form)[K]) => setForm((prev) => ({ ...prev, [key]: value }));
  const setModule = (key: number, change: Partial<ModuleDraft>) =>
    setModules((prev) => prev.map((item) => (item.key === key ? { ...item, ...change } : item)));

  const submit = async (event: FormEvent) => {
    event.preventDefault();
    const slug = program?.slug ?? toSlug(form.title);
    if (!slug) return action.setError('Please enter a course title in English letters.');
    await action.run(async () => {
      const { programs } = await api.put<{ programs: Program[] }>(`/admin/programs/${slug}${program ? '' : '?create=1'}`, {
        ...form,
        technologies: toItems(form.technologies),
        outcomes: toLines(form.outcomes),
        eligibility: toLines(form.eligibility),
        curriculum: modules.map(({ title, description, topics }) => ({ title, description, topics: toItems(topics) })),
      });
      onSaved(programs, slug);
    });
  };

  return (
    <Dialog wide title={program ? 'Edit course' : 'Add course'} onClose={onClose}>
      <form onSubmit={submit} className="space-y-5" noValidate>
        <TextField label="Course title" value={form.title} onChange={set('title')} error={errors.title} />
        <ImageField label="Card picture" hint="Shown on the course card. A wide picture looks best." value={form.image} onChange={set('image')} uploadTo="/admin/images" />
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
          <TextField label="Duration" placeholder="3 months" hint="Empty shows “Ask for details”" value={form.duration} onChange={set('duration')} error={errors.duration} />
          <TextField label="Fee" placeholder="₹15,000" hint="Empty shows “Ask for details”" value={form.fee} onChange={set('fee')} error={errors.fee} />
          <SelectField label="Category" value={form.categorySlug} onChange={set('categorySlug')} options={categories.map((item) => ({ value: item.slug, label: item.name }))} />
          <SelectField label="Level" value={form.level} onChange={(value) => set('level')(value as (typeof levels)[number])} options={asOptions(levels)} />
          <SelectField label="Format" value={form.learningMode} onChange={(value) => set('learningMode')(value as (typeof modes)[number])} options={asOptions(modes)} />
          <TextField label="Technologies" hint="Separate with commas" value={form.technologies} onChange={set('technologies')} error={errors.technologies} />
        </div>
        <TextArea label="Short description" hint="Shown under the title" rows={2} value={form.shortDescription} onChange={set('shortDescription')} error={errors.shortDescription} />
        <TextArea label="Full description" rows={4} value={form.fullDescription} onChange={set('fullDescription')} error={errors.fullDescription} />
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
          <TextArea label="What students will learn" hint="One point on each line" rows={5} value={form.outcomes} onChange={set('outcomes')} />
          <TextArea label="Who can join" hint="One point on each line" rows={5} value={form.eligibility} onChange={set('eligibility')} />
        </div>
        <div>
          <h3 className="font-display text-base font-bold text-[#0F273B]">Planned syllabus</h3>
          <p className="mt-1 mb-3 text-sm text-[#526270]">Shown on the course page only until you add the real modules.</p>
          <div className="space-y-4">
            {modules.map((item, index) => (
              <div key={item.key} className="rounded-2xl bg-[#F4F8FA] p-4 space-y-3">
                <div className="flex items-end gap-3">
                  <TextField className="flex-1" label={`Module ${index + 1}`} value={item.title} onChange={(title) => setModule(item.key, { title })} error={errors[`curriculum.${index}.title`]} />
                  <button
                    type="button"
                    aria-label={`Remove module ${index + 1}`}
                    onClick={() => setModules((prev) => prev.filter((entry) => entry.key !== item.key))}
                    className="w-11 h-11 shrink-0 rounded-full text-[#B42318] hover:bg-white flex items-center justify-center cursor-pointer"
                  >
                    <Trash2 className="w-4.5 h-4.5" aria-hidden="true" />
                  </button>
                </div>
                <TextArea label="About this module" rows={2} value={item.description} onChange={(description) => setModule(item.key, { description })} />
                <TextField label="Topics" hint="Separate with commas" value={item.topics} onChange={(topics) => setModule(item.key, { topics })} />
              </div>
            ))}
          </div>
          <Button variant="outline" size="sm" className="mt-3" onClick={() => setModules((prev) => [...prev, { key: newKey(), title: '', description: '', topics: '' }])}>
            <Plus className="w-4 h-4" aria-hidden="true" /> Add module
          </Button>
        </div>
        <div className="space-y-3">
          <CheckField label="Show on the website" checked={form.published} onChange={set('published')} />
          <CheckField label="Featured" hint="Listed first in Trending Courses" checked={form.featured} onChange={set('featured')} />
        </div>
        {action.error && <Notice tone="error">{action.error}</Notice>}
        <BusyButton busy={action.busy} type="submit">Save course</BusyButton>
      </form>
    </Dialog>
  );
}
