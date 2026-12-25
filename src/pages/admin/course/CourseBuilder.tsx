import { useState, type FormEvent } from 'react';
import { ArrowDown, ArrowLeft, ArrowUp, CheckCircle2, CircleAlert, ExternalLink, Plus, Trash2 } from 'lucide-react';
import { Link, useParams } from 'react-router-dom';
import { Button } from '../../../components/common/Button';
import { Badge, BusyButton, Card, CheckField, Dialog, LoadError, Notice, PageLoader, TextField } from '../../../components/platform/ui';
import { useCatalog } from '../../../context/CatalogContext';
import { api } from '../../../lib/api';
import { plural, toPaise, videoLength } from '../../../lib/format';
import { useAction, useLoad } from '../../../lib/hooks';
import type { Program, ProgramCategory } from '../../../types';
import type { Chapter, CourseModule, CourseSetup } from '../../../types/platform';
import { PageTitle } from '../AdminLayout';
import { CourseForm } from '../CourseForm';
import { AssessmentEditor, fromAssessmentDraft, toAssessmentDraft } from './QuestionEditor';

export type ModuleContent = Omit<CourseModule, 'chapters'> & { chapters: (Omit<Chapter, 'source'> & { video: string })[] };
export interface CourseContent {
  setup: CourseSetup;
  modules: ModuleContent[];
  gaps: { online: string[]; classroom: string[] };
}

export function CourseBuilder() {
  const { slug = '' } = useParams();
  const { reloadCatalog } = useCatalog();
  const content = useLoad(() => api.get<CourseContent>(`/admin/courses/${slug}/content`), [slug]);
  const lists = useLoad(
    () =>
      Promise.all([api.get<{ programs: Program[] }>('/admin/programs'), api.get<{ categories: ProgramCategory[] }>('/admin/categories')]).then(
        ([a, b]) => ({ programs: a.programs, categories: b.categories })
      ),
    [slug]
  );
  const [editing, setEditing] = useState<'card' | 'final' | null>(null);
  const [deleting, setDeleting] = useState<ModuleContent | null>(null);
  const action = useAction();
  if (content.error) return <LoadError error={content.error} onRetry={content.reload} />;
  if (lists.error) return <LoadError error={lists.error} onRetry={lists.reload} />;
  if (!content.data || !lists.data) return <PageLoader label="Opening the course" />;
  const { setup, modules } = content.data;
  const program = lists.data.programs.find((item) => item.slug === slug);
  if (!program) return <Notice tone="error">Course not found.</Notice>;

  const move = (index: number, step: number) => {
    const ids = modules.map((item) => item.id);
    [ids[index], ids[index + step]] = [ids[index + step], ids[index]];
    void action.run(async () => content.setData(await api.put<CourseContent>(`/admin/courses/${slug}/module-order`, { ids })));
  };

  return (
    <>
      <Link to="/admin/courses" className="mb-4 inline-flex items-center gap-1.5 text-sm font-semibold text-[#04798C] hover:underline">
        <ArrowLeft className="w-4 h-4" aria-hidden="true" /> All courses
      </Link>
      <PageTitle title={program.title} action={<Badge tone={program.published ? 'green' : 'grey'}>{program.published ? 'On website' : 'Hidden'}</Badge>} />
      {action.error && <Notice tone="error" className="mb-5">{action.error}</Notice>}

      <div className="space-y-6">
        <Card className="p-5 sm:p-6 flex flex-col sm:flex-row gap-5">
          {program.image && <img src={program.image} alt="" className="w-full sm:w-52 aspect-[16/10] object-cover rounded-2xl" />}
          <div className="min-w-0 flex-1">
            <h2 className="font-display text-lg font-extrabold text-[#0F273B]">1. Course card and details</h2>
            <p className="mt-1.5 text-sm text-[#526270]">{program.categoryName}</p>
            <p className="mt-1 text-[15px] text-[#243647]">{program.shortDescription}</p>
            <div className="mt-4 flex flex-wrap items-center gap-3">
              <Button variant="outline" size="sm" onClick={() => setEditing('card')}>Edit card and details</Button>
              {program.published && (
                <Link to={`/programs/${slug}`} target="_blank" className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#04798C] hover:underline min-h-[36px]">
                  <ExternalLink className="w-4 h-4" aria-hidden="true" /> See on website
                </Link>
              )}
            </div>
          </div>
        </Card>

        <Card className="p-5 sm:p-6">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h2 className="font-display text-lg font-extrabold text-[#0F273B]">2. Modules</h2>
            <Button size="sm" to={`/admin/courses/${slug}/modules/new`}>
              <Plus className="w-4 h-4" aria-hidden="true" /> Add module
            </Button>
          </div>
          {modules.length === 0 && (
            <p className="mt-3 text-sm text-[#526270]">Each module has short videos, notes, activities, a quiz and a small exam. Start with one.</p>
          )}
          <ol className="mt-3 divide-y divide-[#EDF2F5]">
            {modules.map((module, index) => {
              const seconds = module.chapters.reduce((total, chapter) => total + chapter.seconds, 0);
              return (
                <li key={module.id} className="py-4 flex flex-wrap items-center gap-x-4 gap-y-3">
                  <div className="flex">
                    <button type="button" aria-label={`Move module ${index + 1} up`} disabled={index === 0 || action.busy} onClick={() => move(index, -1)} className="w-9 h-10 rounded-full flex items-center justify-center text-[#526270] hover:bg-[#F4F8FA] disabled:opacity-30 cursor-pointer disabled:cursor-default"><ArrowUp className="w-4 h-4" aria-hidden="true" /></button>
                    <button type="button" aria-label={`Move module ${index + 1} down`} disabled={index === modules.length - 1 || action.busy} onClick={() => move(index, 1)} className="w-9 h-10 rounded-full flex items-center justify-center text-[#526270] hover:bg-[#F4F8FA] disabled:opacity-30 cursor-pointer disabled:cursor-default"><ArrowDown className="w-4 h-4" aria-hidden="true" /></button>
                  </div>
                  <div className="min-w-0 flex-1 basis-56">
                    <p className="font-semibold text-[#0F273B]">{index + 1}. {module.title}</p>
                    <p className="mt-0.5 text-sm text-[#526270]">
                      {[
                        `${plural(module.chapters.length, 'video')}${seconds ? ` (${videoLength(seconds)})` : ''}`,
                        plural(module.notes.definitions.length, 'definition'),
                        plural(module.activities.length, 'activity', 'activities'),
                        `quiz ${module.quiz.questions.length}`,
                        `exam ${module.exam.questions.length}`,
                      ].join(' · ')}
                    </p>
                  </div>
                  <div className="flex items-center gap-2">
                    <Button variant="outline" size="sm" to={`/admin/courses/${slug}/modules/${module.id}`}>Edit</Button>
                    <button type="button" aria-label={`Delete module ${index + 1}`} onClick={() => setDeleting(module)} className="w-10 h-10 rounded-full text-[#B42318] hover:bg-[#FEF4F4] flex items-center justify-center cursor-pointer">
                      <Trash2 className="w-4.5 h-4.5" aria-hidden="true" />
                    </button>
                  </div>
                </li>
              );
            })}
          </ol>
        </Card>

        <Card className="p-5 sm:p-6 flex flex-wrap items-center justify-between gap-4">
          <div>
            <h2 className="font-display text-lg font-extrabold text-[#0F273B]">3. Final exam</h2>
            <p className="mt-1 text-sm text-[#526270]">
              {setup.finalExam.questions.length === 0
                ? 'No questions yet. The certificate is made when a student passes this exam.'
                : `${plural(setup.finalExam.questions.length, 'question')} · ${plural(setup.finalExam.durationMinutes, 'minute')} · ${setup.finalExam.passPercent}% to pass`}
            </p>
          </div>
          <Button variant="outline" size="sm" onClick={() => setEditing('final')}>{setup.finalExam.questions.length === 0 ? 'Add questions' : 'Edit final exam'}</Button>
        </Card>

        <Release key={setup.updatedAt} content={content.data} program={program} onChange={content.setData} />
      </div>

      {editing === 'card' && (
        <CourseForm
          program={program}
          categories={lists.data.categories}
          onClose={() => setEditing(null)}
          onSaved={() => {
            setEditing(null);
            void lists.reload();
            void reloadCatalog();
          }}
        />
      )}
      {editing === 'final' && (
        <FinalExam
          setup={setup}
          onClose={() => setEditing(null)}
          onSaved={(next) => {
            content.setData(next);
            setEditing(null);
          }}
        />
      )}
      {deleting && (
        <Dialog title="Delete this module?" onClose={() => setDeleting(null)}>
          <p className="text-[15px] text-[#243647]">“{deleting.title}” and its videos list, notes and questions will be removed. This cannot be undone.</p>
          {action.error && <Notice tone="error" className="mt-4">{action.error}</Notice>}
          <div className="mt-5 flex flex-wrap gap-3">
            <BusyButton
              busy={action.busy}
              className="!bg-[#B42318]"
              onClick={async () => {
                if (await action.run(async () => content.setData(await api.del<CourseContent>(`/admin/courses/${slug}/modules/${deleting.id}`)))) setDeleting(null);
              }}
            >
              Delete module
            </BusyButton>
            <Button variant="outline" onClick={() => setDeleting(null)}>Keep it</Button>
          </div>
        </Dialog>
      )}
    </>
  );
}

function FinalExam({ setup, onClose, onSaved }: { setup: CourseSetup; onClose: () => void; onSaved: (content: CourseContent) => void }) {
  const [draft, setDraft] = useState(() => toAssessmentDraft(setup.finalExam));
  const action = useAction();
  const submit = (event: FormEvent) => {
    event.preventDefault();
    void action.run(async () => {
      const { onlineOpen, onlinePricePaise, classroomOpen, classroomPricePaise } = setup;
      onSaved(
        await api.put<CourseContent>(`/admin/courses/${setup.id}/setup`, {
          onlineOpen,
          onlinePricePaise,
          classroomOpen,
          classroomPricePaise,
          finalExam: fromAssessmentDraft(draft),
        })
      );
    });
  };
  return (
    <Dialog wide title="Final exam" onClose={onClose}>
      <form onSubmit={submit} noValidate>
        <AssessmentEditor draft={draft} onChange={setDraft} errors={action.fieldErrors} path="finalExam" />
        {action.error && <Notice tone="error" className="mt-5">{action.error}</Notice>}
        <BusyButton busy={action.busy} type="submit" className="mt-5">Save final exam</BusyButton>
      </form>
    </Dialog>
  );
}

function Release({ content, program, onChange }: { content: CourseContent; program: Program; onChange: (content: CourseContent) => void }) {
  const { setup, gaps } = content;
  const rupeesText = (paise: number) => (paise ? String(paise / 100) : '');
  const [online, setOnline] = useState({ open: setup.onlineOpen, price: rupeesText(setup.onlinePricePaise) });
  const [classroom, setClassroom] = useState({ open: setup.classroomOpen, price: rupeesText(setup.classroomPricePaise) });
  const [saved, setSaved] = useState(false);
  const action = useAction();

  const submit = async (event: FormEvent) => {
    event.preventDefault();
    setSaved(false);
    const [onlinePricePaise, classroomPricePaise] = [toPaise(online.price || '0'), toPaise(classroom.price || '0')];
    if (onlinePricePaise === null || classroomPricePaise === null) return action.setError('Enter the price in rupees, for example 4999.');
    const ok = await action.run(async () => {
      const next = await api.put<CourseContent>(`/admin/courses/${setup.id}/setup`, {
        onlineOpen: online.open,
        onlinePricePaise,
        classroomOpen: classroom.open,
        classroomPricePaise,
        finalExam: setup.finalExam,
      });
      // Keeps this form on the page, so the "saved" message stays visible.
      onChange({ ...next, setup: { ...next.setup, updatedAt: setup.updatedAt } });
    });
    setSaved(ok);
  };

  const sides = [
    { name: 'Online students', hint: 'Watch the videos, then take exams anywhere', state: online, set: setOnline, gaps: gaps.online },
    { name: 'Classroom students', hint: 'No videos. Exams open only with the instructor', state: classroom, set: setClassroom, gaps: gaps.classroom },
  ];
  return (
    <Card className="p-5 sm:p-6">
      <h2 className="font-display text-lg font-extrabold text-[#0F273B]">4. Prices and release</h2>
      {!program.published && (
        <Notice tone="warning" className="mt-4">The course card is hidden. Turn on “Show on the website” in step 1, so students can find it.</Notice>
      )}
      <form onSubmit={submit} className="mt-5" noValidate>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          {sides.map((side) => (
            <fieldset key={side.name} className="rounded-2xl border border-[#D3E0E8] p-5">
              <legend className="px-1.5 font-display text-base font-bold text-[#0F273B]">{side.name}</legend>
              <p className="text-sm text-[#526270]">{side.hint}</p>
              {side.gaps.length === 0 ? (
                <p className="mt-3 flex items-center gap-2 text-sm font-semibold text-[#13753F]"><CheckCircle2 className="w-4.5 h-4.5" aria-hidden="true" /> Ready to release</p>
              ) : (
                <ul className="mt-3 space-y-1.5 text-sm text-[#5C3D00]">
                  {side.gaps.map((gap) => (
                    <li key={gap} className="flex items-start gap-2"><CircleAlert className="w-4 h-4 mt-0.5 shrink-0 text-[#8A5A00]" aria-hidden="true" /> {gap}</li>
                  ))}
                </ul>
              )}
              <TextField className="mt-4" label="Price (₹)" inputMode="decimal" placeholder="4999" value={side.state.price} onChange={(price) => side.set((prev) => ({ ...prev, price }))} />
              <div className="mt-4">
                <CheckField label="Students can join and pay" checked={side.state.open} onChange={(open) => side.set((prev) => ({ ...prev, open }))} />
              </div>
            </fieldset>
          ))}
        </div>
        {action.error && <Notice tone="error" className="mt-5">{action.error}</Notice>}
        {saved && <Notice tone="success" className="mt-5">Saved. The course page is up to date.</Notice>}
        <BusyButton busy={action.busy} type="submit" className="mt-5">Save prices and release</BusyButton>
      </form>
    </Card>
  );
}
