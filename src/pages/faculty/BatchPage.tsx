import { useEffect, useState, type FormEvent } from 'react';
import { ArrowLeft, Trash2 } from 'lucide-react';
import { Link, useParams } from 'react-router-dom';
import { Badge, BusyButton, Card, Dialog, EmptyState, LoadError, Notice, PageLoader, SelectField, tableClass, TextField } from '../../components/platform/ui';
import { PageTitle } from '../../components/platform/Workspace';
import { api } from '../../lib/api';
import { clockTime, countdown, plural, shortDate, toLocalInput } from '../../lib/format';
import { useAction, useLoad } from '../../lib/hooks';
import type { Batch, ClassSession, ExamOpening, ExamState } from '../../types/platform';
import { batchBadge } from './FacultyHome';

interface StudentRow {
  id: string;
  name: string;
  phone: string;
  percent: number;
  completed: boolean;
  exams: { key: string; state: ExamState; best: number | null; running: boolean }[];
}
interface BatchDetails {
  batch: Batch;
  programTitle: string;
  exams: { key: string; title: string }[];
  openings: ExamOpening[];
  sessions: ClassSession[];
  students: StudentRow[];
}

/** One batch: run its exams, see results and plan classes. Used by faculty and admins. */
export function BatchPage({ back }: { back: string }) {
  const { id = '' } = useParams();
  const url = `/faculty/batches/${id}`;
  const { data, setData, error, loading, reload } = useLoad(() => api.get<BatchDetails>(url), [id]);
  const examLive = (data?.openings.length ?? 0) > 0 || Boolean(data?.students.some((student) => student.exams.some((exam) => exam.running)));

  // During an exam the results arrive by themselves.
  useEffect(() => {
    if (!examLive) return;
    const timer = window.setInterval(() => void reload(), 10_000);
    return () => window.clearInterval(timer);
  }, [examLive, reload]);

  if (loading) return <PageLoader />;
  if (error || !data) return <LoadError error={error!} onRetry={reload} />;
  const { batch } = data;

  return (
    <>
      <Link to={back} className="mb-4 inline-flex items-center gap-1.5 text-sm font-semibold text-[#04798C] hover:underline">
        <ArrowLeft className="w-4 h-4" aria-hidden="true" /> All batches
      </Link>
      <PageTitle title={batch.name} action={<Badge tone={batchBadge[batch.status].tone}>{batchBadge[batch.status].label}</Badge>} />
      <p className="-mt-4 mb-6 text-sm text-[#526270]">
        {[data.programTitle, `Starts ${shortDate(batch.startDate)}`, batch.timing, batch.place].filter(Boolean).join(' · ')}
      </p>
      <div className="space-y-6">
        <ExamControl url={url} data={data} onChange={setData} />
        <Students url={url} data={data} onChange={setData} />
        <Timetable url={url} data={data} onChange={setData} />
      </div>
    </>
  );
}

interface PartProps {
  url: string;
  data: BatchDetails;
  onChange: (data: BatchDetails) => void;
}

function TimeLeft({ until }: { until: string }) {
  const [now, setNow] = useState(Date.now());
  useEffect(() => {
    const timer = window.setInterval(() => setNow(Date.now()), 1000);
    return () => window.clearInterval(timer);
  }, []);
  return <span className="tabular-nums">{countdown(Date.parse(until) - now)}</span>;
}

function ExamControl({ url, data, onChange }: PartProps) {
  const [examKey, setExamKey] = useState(data.exams[0]?.key ?? '');
  const [minutes, setMinutes] = useState('15');
  const action = useAction();
  const title = (key: string) => data.exams.find((exam) => exam.key === key)?.title ?? 'Exam';
  const send = (path: string, body: unknown) => action.run(async () => onChange(await api.post<BatchDetails>(`${url}/${path}`, body)));

  return (
    <Card className="p-5 sm:p-6">
      <h2 className="font-display text-lg font-extrabold text-[#0F273B]">Conduct an exam</h2>
      {data.exams.length === 0 ? (
        <p className="mt-2 text-sm text-[#526270]">This course has no exam questions yet. The admin can add them in the course builder.</p>
      ) : (
        <>
          <p className="mt-1 text-sm text-[#526270]">
            Open the exam and show the code in the room. Students log in, choose the exam and type the code.
          </p>
          {data.openings.map((opening) => (
            <div key={opening.examKey} className="mt-5 bg-navy-circuit rounded-[20px] p-5 sm:p-6 text-white flex flex-wrap items-center justify-between gap-5">
              <div>
                <p className="text-sm text-slate-200">{title(opening.examKey)}</p>
                <p className="mt-1 font-display text-[44px] sm:text-6xl font-extrabold tracking-[0.12em] tabular-nums leading-none">{opening.code}</p>
                <p className="mt-3 text-sm text-slate-200">
                  Students can start for <strong className="text-white"><TimeLeft until={opening.closesAt} /></strong> more. Everyone who starts gets the full exam time.
                </p>
              </div>
              <BusyButton busy={action.busy} variant="outlineDark" onClick={() => void send('close-exam', { examKey: opening.examKey })}>
                Stop new starts
              </BusyButton>
            </div>
          ))}
          <form
            onSubmit={(event) => {
              event.preventDefault();
              void send('open-exam', { examKey, minutes: Number(minutes) });
            }}
            className="mt-5 grid grid-cols-1 sm:grid-cols-[minmax(0,1fr)_200px_auto] gap-4 sm:items-end"
          >
            <SelectField label="Exam" value={examKey} onChange={setExamKey} options={data.exams.map((exam) => ({ value: exam.key, label: exam.title }))} />
            <SelectField
              label="Students can start for"
              value={minutes}
              onChange={setMinutes}
              options={['10', '15', '30', '60', '120'].map((value) => ({ value, label: `${value} minutes` }))}
            />
            <BusyButton busy={action.busy} type="submit">Open exam</BusyButton>
          </form>
        </>
      )}
      {action.error && <Notice tone="error" className="mt-4">{action.error}</Notice>}
    </Card>
  );
}

function Students({ url, data, onChange }: PartProps) {
  const [again, setAgain] = useState<{ student: StudentRow; examKey: string } | null>(null);
  const action = useAction();
  const { cell, head, headCell, row, table, wrap } = tableClass;
  return (
    <Card className="overflow-hidden">
      <div className="p-5 sm:p-6 pb-3 sm:pb-3">
        <h2 className="font-display text-lg font-extrabold text-[#0F273B]">Students and results</h2>
        {data.students.length > 0 && data.exams.length > 0 && (
          <p className="mt-1 text-sm text-[#526270]">Best score in each exam. Press a red score to give one more attempt.</p>
        )}
      </div>
      {data.students.length === 0 ? (
        <p className="px-5 sm:px-6 pb-6 text-sm text-[#526270]">No student has joined this batch yet.</p>
      ) : (
        <div className={wrap} tabIndex={0} role="region" aria-label="Students and results">
          <table className={table}>
            <thead className={head}>
              <tr>
                <th className={`${headCell} sticky left-0 bg-white`}>Student</th>
                <th className={headCell}>Progress</th>
                {data.exams.map((exam, index) => (
                  <th key={exam.key} className={headCell} title={exam.title}>{exam.key === 'final' ? 'Final' : `Exam ${index + 1}`}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {data.students.map((student) => (
                <tr key={student.id} className={row}>
                  <td className={`${cell} sticky left-0 bg-white min-w-[150px]`}>
                    <span className="font-semibold text-[#0F273B]">{student.name}</span>
                    <span className="block text-xs text-[#526270]">{student.phone}</span>
                  </td>
                  <td className={`${cell} tabular-nums`}>{student.completed ? <Badge tone="green">Completed</Badge> : `${student.percent}%`}</td>
                  {data.exams.map((exam) => {
                    const mine = student.exams.find((item) => item.key === exam.key);
                    return (
                      <td key={exam.key} className={`${cell} whitespace-nowrap`}>
                        {mine?.running ? (
                          <Badge tone="amber">Writing now</Badge>
                        ) : mine?.state === 'passed' ? (
                          <Badge tone="green">{mine.best}%</Badge>
                        ) : mine?.state === 'used_up' ? (
                          <button type="button" onClick={() => setAgain({ student, examKey: exam.key })} aria-label={`${student.name}, ${exam.title}: ${mine.best ?? 0}%. Give one more attempt`} className="cursor-pointer">
                            <Badge tone="red">{mine.best ?? 0}%</Badge>
                          </button>
                        ) : mine?.best != null ? (
                          <Badge tone="grey">{mine.best}%</Badge>
                        ) : (
                          <span className="text-[#7C909E]" aria-label="Not taken">–</span>
                        )}
                      </td>
                    );
                  })}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
      {again && (
        <Dialog title="Give one more attempt" onClose={() => setAgain(null)}>
          <p className="text-[15px] text-[#243647]">
            {again.student.name} can take “{data.exams.find((exam) => exam.key === again.examKey)?.title}” once more.
          </p>
          {action.error && <Notice tone="error" className="mt-4">{action.error}</Notice>}
          <BusyButton
            busy={action.busy}
            className="mt-5"
            onClick={async () => {
              const ok = await action.run(async () =>
                onChange(await api.post<BatchDetails>(`${url}/students/${again.student.id}/extra-attempt`, { examKey: again.examKey }))
              );
              if (ok) setAgain(null);
            }}
          >
            Allow one more attempt
          </BusyButton>
        </Dialog>
      )}
    </Card>
  );
}

function Timetable({ url, data, onChange }: PartProps) {
  const tomorrow = () => {
    const day = new Date(Date.now() + 24 * 60 * 60 * 1000);
    day.setHours(10, 0, 0, 0);
    return day;
  };
  const [topic, setTopic] = useState('');
  const [place, setPlace] = useState(data.batch.place);
  const [startsAt, setStartsAt] = useState(() => toLocalInput(tomorrow()));
  const [length, setLength] = useState('60');
  const action = useAction();
  const now = Date.now();
  const coming = data.sessions.filter((item) => Date.parse(item.endsAt) > now);
  const past = data.sessions.filter((item) => Date.parse(item.endsAt) <= now).reverse();

  const add = async (event: FormEvent) => {
    event.preventDefault();
    const start = new Date(startsAt);
    if (Number.isNaN(start.getTime())) return action.setError('Choose a date and time.');
    const ok = await action.run(async () =>
      onChange(
        await api.post<BatchDetails>(`${url}/classes`, {
          topic,
          place,
          startsAt: start.toISOString(),
          endsAt: new Date(start.getTime() + Number(length) * 60000).toISOString(),
        })
      )
    );
    if (ok) setTopic('');
  };

  return (
    <Card className="p-5 sm:p-6">
      <h2 className="font-display text-lg font-extrabold text-[#0F273B]">Classes</h2>
      <p className="mt-1 text-sm text-[#526270]">Students of this batch see these in their dashboard.</p>
      <ul className="mt-3 divide-y divide-[#EDF2F5]">
        {coming.map((item) => (
          <li key={item.id} className="py-3 flex items-center justify-between gap-3 text-sm">
            <div>
              <p className="font-semibold text-[#0F273B]">{item.topic}</p>
              <p className="text-[#526270]">
                {shortDate(item.startsAt)}, {clockTime(item.startsAt)} to {clockTime(item.endsAt)}{item.place && ` · ${item.place}`}
              </p>
            </div>
            <button
              type="button"
              aria-label={`Cancel class: ${item.topic}`}
              disabled={action.busy}
              onClick={() => void action.run(async () => onChange(await api.del<BatchDetails>(`${url}/classes/${item.id}`)))}
              className="w-10 h-10 shrink-0 rounded-full text-[#B42318] hover:bg-[#FEF4F4] flex items-center justify-center cursor-pointer"
            >
              <Trash2 className="w-4.5 h-4.5" aria-hidden="true" />
            </button>
          </li>
        ))}
        {coming.length === 0 && <li className="py-3 text-sm text-[#526270]">No class is planned.</li>}
      </ul>
      <form onSubmit={add} className="mt-4 rounded-2xl bg-[#F4F8FA] p-4 sm:p-5 grid grid-cols-1 sm:grid-cols-2 gap-4" noValidate>
        <TextField label="Topic" value={topic} onChange={setTopic} error={action.fieldErrors.topic} />
        <TextField label="Place" value={place} onChange={setPlace} />
        <TextField label="Starts at" type="datetime-local" value={startsAt} onChange={setStartsAt} error={action.fieldErrors.startsAt} />
        <SelectField
          label="Length"
          value={length}
          onChange={setLength}
          options={[
            { value: '45', label: '45 minutes' },
            { value: '60', label: '1 hour' },
            { value: '90', label: '1 hour 30 minutes' },
            { value: '120', label: '2 hours' },
            { value: '180', label: '3 hours' },
          ]}
        />
        {action.error && Object.keys(action.fieldErrors).length === 0 && <Notice tone="error" className="sm:col-span-2">{action.error}</Notice>}
        <div>
          <BusyButton busy={action.busy} type="submit" size="sm">Add class</BusyButton>
        </div>
      </form>
      {past.length > 0 && (
        <details className="mt-5 text-sm">
          <summary className="cursor-pointer font-semibold text-[#04798C] min-h-[32px]">{plural(past.length, 'past class', 'past classes')}</summary>
          <ul className="mt-2 space-y-1.5 text-[#526270]">
            {past.map((item) => (
              <li key={item.id}>{shortDate(item.startsAt)}: {item.topic}</li>
            ))}
          </ul>
        </details>
      )}
    </Card>
  );
}
