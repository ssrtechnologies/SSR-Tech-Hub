import { useEffect, useState, type FormEvent } from 'react';
import { ArrowDown, ArrowLeft, ArrowUp, Plus, Trash2 } from 'lucide-react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { Button } from '../../../components/common/Button';
import { BusyButton, Card, CheckField, LoadError, Notice, PageLoader, SelectField, TextArea, TextField } from '../../../components/platform/ui';
import { api } from '../../../lib/api';
import { plural } from '../../../lib/format';
import { useAction, useLoad } from '../../../lib/hooks';
import { PageTitle } from '../AdminLayout';
import type { CourseContent, ModuleContent } from './CourseBuilder';
import { AssessmentEditor, fromAssessmentDraft, fromDrafts, newKey, QuestionEditor, toAssessmentDraft, toDrafts } from './QuestionEditor';
import { readLength, showLength, VideoField } from './VideoField';

export function ModuleEditor() {
  const { slug = '', moduleId = '' } = useParams();
  const { data, error, loading, reload } = useLoad(() => api.get<CourseContent>(`/admin/courses/${slug}/content`), [slug]);
  if (loading) return <PageLoader label="Opening the module" />;
  if (error || !data) return <LoadError error={error!} onRetry={reload} />;
  const index = data.modules.findIndex((item) => item.id === moduleId);
  return (
    <Editor
      key={moduleId}
      slug={slug}
      module={index >= 0 ? data.modules[index] : null}
      number={index >= 0 ? index + 1 : data.modules.length + 1}
    />
  );
}

const tabs = [
  { id: 'chapters', label: 'Videos' },
  { id: 'notes', label: 'Notes' },
  { id: 'activities', label: 'Activities' },
  { id: 'quiz', label: 'Quiz' },
  { id: 'exam', label: 'Module exam' },
] as const;
type Tab = (typeof tabs)[number]['id'];

interface ChapterDraft {
  key: number;
  id?: string;
  title: string;
  summary: string;
  freePreview: boolean;
  video: string;
  length: string;
}
const blankChapter = (): ChapterDraft => ({ key: newKey(), title: '', summary: '', freePreview: false, video: '', length: '' });
interface ActivityDraft {
  key: number;
  id?: string;
  title: string;
  instructions: string;
  answerType: 'text' | 'link';
}
const blankActivity = (): ActivityDraft => ({ key: newKey(), title: '', instructions: '', answerType: 'text' });

const startExam = { questionCount: 0, durationMinutes: 15, passPercent: 50, maxAttempts: 3, negativeMarks: 0, showAnswers: true, questions: [] };

function Editor({ slug, module, number }: { slug: string; module: ModuleContent | null; number: number }) {
  const navigate = useNavigate();
  const [tab, setTab] = useState<Tab>('chapters');
  const [title, setTitle] = useState(module?.title ?? '');
  const [summary, setSummary] = useState(module?.summary ?? '');
  const [chapters, setChapters] = useState<ChapterDraft[]>(() => module?.chapters.map(({ seconds, ...item }) => ({ ...item, key: newKey(), length: showLength(seconds) })) ?? [blankChapter()]);
  const [definitions, setDefinitions] = useState(() => (module?.notes.definitions ?? []).map((item) => ({ ...item, key: newKey() })));
  const [body, setBody] = useState(module?.notes.body ?? '');
  const [links, setLinks] = useState(() => (module?.notes.links ?? []).map((item) => ({ ...item, key: newKey() })));
  const [activities, setActivities] = useState<ActivityDraft[]>(() => (module?.activities ?? []).map((item) => ({ ...item, key: newKey() })));
  const [quizPass, setQuizPass] = useState(String(module?.quiz.passPercent ?? 60));
  const [quiz, setQuiz] = useState(() => toDrafts(module?.quiz.questions ?? []));
  const [exam, setExam] = useState(() => toAssessmentDraft(module?.exam ?? startExam));
  const [saved, setSaved] = useState(true);
  const action = useAction();
  const errors = action.fieldErrors;

  // Everything typed in this page is lost if the tab closes, so the browser asks first.
  useEffect(() => {
    if (saved) return;
    const warn = (event: BeforeUnloadEvent) => event.preventDefault();
    window.addEventListener('beforeunload', warn);
    return () => window.removeEventListener('beforeunload', warn);
  }, [saved]);
  useEffect(() => {
    const wrong = tabs.find((item) => Object.keys(errors).some((key) => key.startsWith(item.id)));
    if (wrong) setTab(wrong.id);
  }, [errors]);

  const counts: Record<Tab, number> = {
    chapters: chapters.length,
    notes: definitions.length + links.length + (body.trim() ? 1 : 0),
    activities: activities.length,
    quiz: quiz.length,
    exam: exam.questions.length,
  };

  const submit = async (event: FormEvent) => {
    event.preventDefault();
    // One empty chapter is shown to help typing. It is not saved.
    const filled = chapters.filter((item) => item.title.trim() || item.video);
    const ok = await action.run(async () => {
      const payload = {
        title,
        summary,
        chapters: filled.map(({ key: _key, length, ...item }) => ({ ...item, seconds: readLength(length) })),
        notes: {
          definitions: definitions.map(({ term, meaning }) => ({ term, meaning })),
          body,
          links: links.map(({ label, url }) => ({ label, url })),
        },
        activities: activities.map(({ key: _key, ...item }) => item),
        quiz: { passPercent: Number(quizPass), questions: fromDrafts(quiz) },
        exam: fromAssessmentDraft(exam),
      };
      if (module) await api.put(`/admin/courses/${slug}/modules/${module.id}`, payload);
      else await api.post(`/admin/courses/${slug}/modules`, payload);
    });
    if (ok) {
      setSaved(true);
      navigate(`/admin/courses/${slug}`);
    } else {
      setChapters(filled.length > 0 ? filled : [blankChapter()]);
    }
  };

  const leave = (event: React.MouseEvent) => {
    if (!saved && !window.confirm('Leave without saving this module?')) event.preventDefault();
  };
  const moveChapter = (index: number, step: number) =>
    setChapters((prev) => {
      const next = [...prev];
      [next[index], next[index + step]] = [next[index + step], next[index]];
      return next;
    });
  const change = <T extends { key: number }>(set: React.Dispatch<React.SetStateAction<T[]>>) => (key: number, part: Partial<T>) =>
    set((prev) => prev.map((item) => (item.key === key ? { ...item, ...part } : item)));
  const setChapter = change(setChapters);
  const setDefinition = change(setDefinitions);
  const setLink = change(setLinks);
  const setActivity = change(setActivities);
  const iconButton = 'w-10 h-10 shrink-0 rounded-full flex items-center justify-center text-[#526270] hover:bg-white disabled:opacity-30 cursor-pointer disabled:cursor-default';

  return (
    <>
      <Link to={`/admin/courses/${slug}`} onClick={leave} className="mb-4 inline-flex items-center gap-1.5 text-sm font-semibold text-[#04798C] hover:underline">
        <ArrowLeft className="w-4 h-4" aria-hidden="true" /> Back to the course
      </Link>
      <PageTitle title={`Module ${number}`} />
      <form onSubmit={submit} onInput={() => setSaved(false)} noValidate>
        <Card className="p-5 sm:p-6 space-y-5">
          <TextField label="Module title" placeholder="HTML basics" value={title} onChange={setTitle} error={errors.title} />
          <TextArea label="About this module" rows={2} value={summary} onChange={setSummary} error={errors.summary} />
        </Card>

        <div role="tablist" aria-label="Module parts" className="mt-6 flex gap-1.5 overflow-x-auto no-scrollbar rounded-full bg-white border border-[#E2EBEF] p-1.5">
          {tabs.map((item) => (
            <button
              key={item.id}
              type="button"
              role="tab"
              id={`tab-${item.id}`}
              aria-selected={tab === item.id}
              aria-controls="module-part"
              onClick={() => setTab(item.id)}
              className={`shrink-0 rounded-full px-4 py-2.5 text-sm font-semibold cursor-pointer transition-colors ${tab === item.id ? 'bg-[#04798C] text-white' : 'text-[#0F273B] hover:bg-[#F4F8FA]'}`}
            >
              {item.label}
              <span className={`ml-1.5 tabular-nums ${tab === item.id ? 'text-white' : 'text-[#526270]'}`}>{counts[item.id]}</span>
            </button>
          ))}
        </div>

        <Card className="mt-4 p-5 sm:p-6">
          <div role="tabpanel" id="module-part" aria-labelledby={`tab-${tab}`}>
            {tab === 'chapters' && (
              <>
                <p className="mb-4 text-sm text-[#526270]">Short chapters of 5 to 15 minutes keep students going. Online students watch them in this order.</p>
                <div className="space-y-4">
                  {chapters.map((chapter, index) => (
                    <div key={chapter.key} className="rounded-2xl bg-[#F4F8FA] p-4 space-y-3">
                      <div className="flex items-center justify-between gap-2">
                        <p className="text-sm font-bold text-[#0F273B]">Chapter {index + 1}</p>
                        <div className="flex">
                          <button type="button" aria-label={`Move chapter ${index + 1} up`} disabled={index === 0} onClick={() => moveChapter(index, -1)} className={iconButton}><ArrowUp className="w-4 h-4" aria-hidden="true" /></button>
                          <button type="button" aria-label={`Move chapter ${index + 1} down`} disabled={index === chapters.length - 1} onClick={() => moveChapter(index, 1)} className={iconButton}><ArrowDown className="w-4 h-4" aria-hidden="true" /></button>
                          <button type="button" aria-label={`Remove chapter ${index + 1}`} onClick={() => setChapters((prev) => prev.filter((item) => item.key !== chapter.key))} className={iconButton}><Trash2 className="w-4 h-4 text-[#B42318]" aria-hidden="true" /></button>
                        </div>
                      </div>
                      <TextField label="Chapter title" value={chapter.title} onChange={(value) => setChapter(chapter.key, { title: value })} error={errors[`chapters.${index}.title`]} />
                      <VideoField
                        video={chapter.video}
                        length={chapter.length}
                        onChange={(part) => {
                          setSaved(false);
                          setChapter(chapter.key, part);
                        }}
                        videoError={errors[`chapters.${index}.video`]}
                        lengthError={errors[`chapters.${index}.seconds`]}
                      />
                      <TextArea label="Text under the video" rows={2} value={chapter.summary} onChange={(value) => setChapter(chapter.key, { summary: value })} />
                      <CheckField label="Free preview" hint="Anyone can watch this chapter on the course page" checked={chapter.freePreview} onChange={(freePreview) => setChapter(chapter.key, { freePreview })} />
                    </div>
                  ))}
                </div>
                <Button variant="outline" size="sm" className="mt-4" onClick={() => setChapters((prev) => [...prev, blankChapter()])}>
                  <Plus className="w-4 h-4" aria-hidden="true" /> Add chapter
                </Button>
              </>
            )}

            {tab === 'notes' && (
              <div className="space-y-7">
                <section>
                  <h2 className="font-display text-base font-bold text-[#0F273B]">Standard definitions</h2>
                  <p className="mt-1 mb-3 text-sm text-[#526270]">Shown first and in large text in the student's notes.</p>
                  <div className="space-y-3">
                    {definitions.map((item, index) => (
                      <div key={item.key} className="rounded-2xl bg-[#F4F8FA] p-4 grid grid-cols-1 sm:grid-cols-[200px_minmax(0,1fr)_auto] gap-3 items-start">
                        <TextField label="Term" value={item.term} onChange={(term) => setDefinition(item.key, { term })} error={errors[`notes.definitions.${index}.term`]} />
                        <TextArea label="Meaning" rows={2} value={item.meaning} onChange={(meaning) => setDefinition(item.key, { meaning })} error={errors[`notes.definitions.${index}.meaning`]} />
                        <button type="button" aria-label={`Remove definition ${index + 1}`} onClick={() => setDefinitions((prev) => prev.filter((entry) => entry.key !== item.key))} className={`${iconButton} sm:mt-7`}><Trash2 className="w-4 h-4 text-[#B42318]" aria-hidden="true" /></button>
                      </div>
                    ))}
                  </div>
                  <Button variant="outline" size="sm" className="mt-3" onClick={() => setDefinitions((prev) => [...prev, { key: newKey(), term: '', meaning: '' }])}>
                    <Plus className="w-4 h-4" aria-hidden="true" /> Add definition
                  </Button>
                </section>
                <TextArea label="Explanation" hint="Leave an empty line between paragraphs" rows={12} value={body} onChange={setBody} error={errors['notes.body']} />
                <section>
                  <h2 className="font-display text-base font-bold text-[#0F273B]">Material links</h2>
                  <p className="mt-1 mb-3 text-sm text-[#526270]">For PDFs and slides, share them from Google Drive with “Anyone with the link” and paste the link.</p>
                  <div className="space-y-3">
                    {links.map((item, index) => (
                      <div key={item.key} className="rounded-2xl bg-[#F4F8FA] p-4 grid grid-cols-1 sm:grid-cols-[200px_minmax(0,1fr)_auto] gap-3 items-start">
                        <TextField label="Name" placeholder="Module slides (PDF)" value={item.label} onChange={(label) => setLink(item.key, { label })} error={errors[`notes.links.${index}.label`]} />
                        <TextField label="Link" placeholder="https://" value={item.url} onChange={(url) => setLink(item.key, { url })} error={errors[`notes.links.${index}.url`]} />
                        <button type="button" aria-label={`Remove link ${index + 1}`} onClick={() => setLinks((prev) => prev.filter((entry) => entry.key !== item.key))} className={`${iconButton} sm:mt-7`}><Trash2 className="w-4 h-4 text-[#B42318]" aria-hidden="true" /></button>
                      </div>
                    ))}
                  </div>
                  <Button variant="outline" size="sm" className="mt-3" onClick={() => setLinks((prev) => [...prev, { key: newKey(), label: '', url: '' }])}>
                    <Plus className="w-4 h-4" aria-hidden="true" /> Add link
                  </Button>
                </section>
              </div>
            )}

            {tab === 'activities' && (
              <>
                <p className="mb-4 text-sm text-[#526270]">Small practical tasks like those at work. Faculty check them and write feedback.</p>
                <div className="space-y-4">
                  {activities.map((item, index) => (
                    <div key={item.key} className="rounded-2xl bg-[#F4F8FA] p-4 space-y-3">
                      <div className="flex items-end gap-3">
                        <TextField className="flex-1" label={`Activity ${index + 1}`} placeholder="Build your first web page" value={item.title} onChange={(value) => setActivity(item.key, { title: value })} error={errors[`activities.${index}.title`]} />
                        <button type="button" aria-label={`Remove activity ${index + 1}`} onClick={() => setActivities((prev) => prev.filter((entry) => entry.key !== item.key))} className={iconButton}><Trash2 className="w-4 h-4 text-[#B42318]" aria-hidden="true" /></button>
                      </div>
                      <TextArea label="What to do" rows={4} value={item.instructions} onChange={(instructions) => setActivity(item.key, { instructions })} error={errors[`activities.${index}.instructions`]} />
                      <SelectField
                        label="The student sends"
                        value={item.answerType}
                        onChange={(value) => setActivity(item.key, { answerType: value as 'text' | 'link' })}
                        options={[
                          { value: 'text', label: 'Text or code' },
                          { value: 'link', label: 'A link (GitHub, Google Drive, live page)' },
                        ]}
                      />
                    </div>
                  ))}
                </div>
                <Button variant="outline" size="sm" className="mt-4" onClick={() => setActivities((prev) => [...prev, blankActivity()])}>
                  <Plus className="w-4 h-4" aria-hidden="true" /> Add activity
                </Button>
              </>
            )}

            {tab === 'quiz' && (
              <>
                <p className="mb-4 text-sm text-[#526270]">A quick check with no timer. Students see the explanation at once and can try again.</p>
                <TextField className="max-w-[160px] mb-5" label="Pass %" inputMode="decimal" value={quizPass} onChange={setQuizPass} error={errors['quiz.passPercent']} />
                <QuestionEditor questions={quiz} onChange={setQuiz} errors={errors} path="quiz.questions" />
              </>
            )}

            {tab === 'exam' && <AssessmentEditor draft={exam} onChange={setExam} errors={errors} path="exam" />}
          </div>
        </Card>

        <div className="sticky bottom-0 z-10 mt-5 -mx-4 sm:mx-0 px-4 sm:px-6 py-4 bg-white/95 backdrop-blur border-t sm:border border-[#E2EBEF] sm:rounded-[24px] sm:mb-4 shadow-[0_-10px_28px_-22px_rgba(15,39,59,0.5)]">
          {action.error && (
            <Notice tone="error" className="mb-3">
              {Object.keys(errors).length > 0 ? `${plural(Object.keys(errors).length, 'field needs', 'fields need')} a correction. ${Object.values(errors)[0]}` : action.error}
            </Notice>
          )}
          <div className="flex items-center gap-3">
            <BusyButton busy={action.busy} type="submit">Save module</BusyButton>
            <Link to={`/admin/courses/${slug}`} onClick={leave} className="text-sm font-semibold text-[#526270] hover:underline px-3 py-2">Cancel</Link>
          </div>
        </div>
      </form>
    </>
  );
}
