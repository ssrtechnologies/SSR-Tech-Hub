import { useState } from 'react';
import { Check, Clapperboard, School } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { rupees, shortDate, videoLength } from '../../lib/format';
import { api } from '../../lib/api';
import { useLoad } from '../../lib/hooks';
import type { LessonPlayback, PublicCourseOffer } from '../../types/platform';
import { Accordion } from '../common/Accordion';
import { Button } from '../common/Button';
import { BuyButton } from './BuyButton';
import { TrackedPlayer } from './TrackedPlayer';
import { Card, Dialog, LoadError, PageLoader, SelectField } from './ui';

function Points({ items }: { items: string[] }) {
  return (
    <ul className="mt-4 mb-6 space-y-2 text-[15px] text-[#243647]">
      {items.map((item) => (
        <li key={item} className="flex items-start gap-2.5">
          <Check className="w-4 h-4 shrink-0 mt-1 text-[#04798C]" aria-hidden="true" />
          {item}
        </li>
      ))}
    </ul>
  );
}

/** The two ways to join: online with videos, or in the classroom with an instructor. */
export function JoinCourse({ offer, title }: { offer: PublicCourseOffer; title: string }) {
  const navigate = useNavigate();
  const [batchId, setBatchId] = useState(offer.classroom?.batches[0]?.id ?? '');
  const open = () => navigate(`/learn/${offer.slug}`);
  const { online, classroom } = offer;

  if (offer.enrolledMode) {
    return (
      <Card className="p-6 sm:p-8 flex flex-wrap items-center justify-between gap-5">
        <div>
          <h2 className="font-display text-xl font-extrabold text-[#0F273B]">You have joined this course</h2>
          <p className="mt-1 text-[15px] text-[#526270]">Continue from where you stopped.</p>
        </div>
        <Button size="lg" onClick={open}>Continue learning</Button>
      </Card>
    );
  }

  const batch = classroom?.batches.find((item) => item.id === batchId);
  return (
    <div>
      <h2 className="font-display text-2xl sm:text-[28px] font-extrabold text-[#0F273B]">
        Choose how you want <span className="text-[#04798C]">to learn</span>
      </h2>
      <div className={`mt-6 grid grid-cols-1 gap-6 ${online && classroom ? 'lg:grid-cols-2' : 'max-w-[600px]'}`}>
        {online && (
          <Card className="p-6 sm:p-7 flex flex-col">
            <div className="flex items-start justify-between gap-4">
              <h3 className="font-display text-xl font-extrabold text-[#0F273B] flex items-center gap-2.5">
                <Clapperboard className="w-6 h-6 text-[#04798C]" aria-hidden="true" /> Online
              </h3>
              <p className="font-display text-2xl font-extrabold text-[#0F273B] tabular-nums">{rupees(online.pricePaise)}</p>
            </div>
            <Points
              items={[
                'Recorded video lessons, on phone or laptop',
                'Notes, quizzes and small activities in every module',
                'A small exam after each module and a final exam',
                'Certificate when you finish everything',
              ]}
            />
            <div className="mt-auto">
              <BuyButton getPurchase={() => ({ kind: 'course', itemId: offer.slug, studyMode: 'online' })} itemTitle={`${title} (Online)`} label="Join online" onPaid={open} />
            </div>
          </Card>
        )}
        {classroom && (
          <Card className="p-6 sm:p-7 flex flex-col">
            <div className="flex items-start justify-between gap-4">
              <h3 className="font-display text-xl font-extrabold text-[#0F273B] flex items-center gap-2.5">
                <School className="w-6 h-6 text-[#04798C]" aria-hidden="true" /> Classroom
              </h3>
              <p className="font-display text-2xl font-extrabold text-[#0F273B] tabular-nums">{rupees(classroom.pricePaise)}</p>
            </div>
            <Points
              items={[
                'Learn with an instructor at our office',
                'Exams are taken in the classroom with your batch',
                'Notes and practice quizzes in your account',
                'Certificate when you pass every exam',
              ]}
            />
            <div className="mt-auto space-y-4">
              {classroom.batches.length > 0 && (
                <SelectField
                  label="Batch"
                  value={batchId}
                  onChange={setBatchId}
                  hint={batch ? [`Starts ${shortDate(batch.startDate)}`, batch.timing, batch.place, batch.facultyName && `with ${batch.facultyName}`].filter(Boolean).join(' · ') : undefined}
                  options={classroom.batches.map((item) => ({ value: item.id, label: item.name }))}
                />
              )}
              {classroom.batches.length === 0 && <p className="text-sm text-[#526270]">We will place you in the next batch and call you with the timing.</p>}
              <BuyButton
                getPurchase={() => ({ kind: 'course', itemId: offer.slug, studyMode: 'classroom', batchId: batchId || undefined })}
                itemTitle={`${title} (Classroom)`}
                label="Join the classroom"
                onPaid={open}
              />
            </div>
          </Card>
        )}
      </div>
    </div>
  );
}

/** What is inside the course, with free lessons that anyone can watch. */
export function CourseContents({ offer }: { offer: PublicCourseOffer }) {
  const [preview, setPreview] = useState<{ id: string; title: string } | null>(null);
  return (
    <>
      <Accordion
        allowMultiple
        defaultOpenIds={[offer.modules[0].id]}
        items={offer.modules.map((module, index) => {
          const extras = [
            module.hasNotes && 'Notes with definitions',
            module.quizQuestions > 0 && 'Quiz',
            module.activities > 0 && (module.activities === 1 ? '1 activity' : `${module.activities} activities`),
            module.hasExam && 'Module exam',
          ].filter(Boolean);
          return {
            id: module.id,
            title: `${String(index + 1).padStart(2, '0')}. ${module.title}`,
            content: (
              <div className="space-y-3">
                {module.summary && <p className="text-[#56687A]">{module.summary}</p>}
                {module.chapters.length > 0 && (
                  <ul className="divide-y divide-[#EDF2F5]">
                    {module.chapters.map((chapter) => (
                      <li key={chapter.id} className="py-2.5 flex items-center justify-between gap-4 text-[15px] text-[#0F273B]">
                        <span className="min-w-0">{chapter.title}</span>
                        <span className="shrink-0 flex items-center gap-3 text-sm text-[#526270]">
                          {chapter.freePreview && (
                            <button type="button" onClick={() => setPreview(chapter)} className="min-h-[32px] font-semibold text-[#04798C] hover:underline cursor-pointer">
                              Watch free<span className="sr-only">: {chapter.title}</span>
                            </button>
                          )}
                          {videoLength(chapter.seconds)}
                        </span>
                      </li>
                    ))}
                  </ul>
                )}
                {extras.length > 0 && <p className="text-sm text-[#04798C] font-medium">{extras.join(' · ')}</p>}
              </div>
            ),
          };
        })}
      />
      {preview && (
        <Dialog wide title={preview.title} onClose={() => setPreview(null)}>
          <Preview slug={offer.slug} chapterId={preview.id} title={preview.title} />
        </Dialog>
      )}
    </>
  );
}

function Preview({ slug, chapterId, title }: { slug: string; chapterId: string; title: string }) {
  const { data, error, loading, reload } = useLoad(() => api.get<{ playback: LessonPlayback }>(`/courses/${slug}/chapters/${chapterId}/play`), [slug, chapterId]);
  if (loading) return <PageLoader label="Opening the lesson" />;
  if (error || !data) return <LoadError error={error!} onRetry={reload} />;
  return <TrackedPlayer playback={data.playback} title={title} />;
}
