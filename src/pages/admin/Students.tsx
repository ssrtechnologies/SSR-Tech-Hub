import { useMemo, useState, type FormEvent } from 'react';
import { ArrowLeft, Copy, Plus } from 'lucide-react';
import { useNavigate, useParams, Link } from 'react-router-dom';
import { Button } from '../../components/common/Button';
import { ImageField } from '../../components/platform/ImageField';
import {
  Badge,
  BusyButton,
  Card,
  CheckField,
  Dialog,
  EmptyState,
  LoadError,
  Notice,
  PageLoader,
  SelectField,
  TextArea,
  TextField,
  inputClass,
  tableClass,
  TableCard,
} from '../../components/platform/ui';
import { useAuth } from '../../context/AuthContext';
import { api } from '../../lib/api';
import { dateTime, hoursAndMinutes, rupees, shortDate, toPaise } from '../../lib/format';
import { useAction, useLoad } from '../../lib/hooks';
import type { Program } from '../../types';
import type { AttemptSummary, FacultyProfile, LearningPath, OrderSummary, PassPlan, PassView, PublicUser, StudyMode, UserRole } from '../../types/platform';
import type { BatchRow } from '../faculty/FacultyHome';
import { PageTitle } from './AdminLayout';

interface AdminUser extends PublicUser {
  disabled: boolean;
  lastLoginAt: string;
}

const roleLabel: Record<UserRole, string> = {
  student: 'Student',
  faculty: 'Faculty',
  staff: 'Team (pass desk only)',
  admin: 'Admin (everything)',
};
const shortRole: Record<UserRole, string> = { student: 'Student', faculty: 'Faculty', staff: 'Team', admin: 'Admin' };
const asOptions = (labels: Record<UserRole, string>) => (Object.keys(labels) as UserRole[]).map((value) => ({ value, label: labels[value] }));

export function Students() {
  const { id } = useParams();
  return id ? <StudentDetails key={id} id={id} /> : <StudentList />;
}

function StudentList() {
  const navigate = useNavigate();
  const { data, error, loading, reload } = useLoad(() => api.get<{ students: AdminUser[] }>('/admin/students'), []);
  const [query, setQuery] = useState('');
  const [role, setRole] = useState<'all' | UserRole>('all');
  const [adding, setAdding] = useState(false);
  const shown = useMemo(() => {
    const words = query.trim().toLowerCase();
    return (data?.students ?? []).filter(
      (item) => (role === 'all' || item.role === role) && `${item.fullName} ${item.email} ${item.phone}`.toLowerCase().includes(words)
    );
  }, [data, query, role]);
  if (loading) return <PageLoader />;
  if (error || !data) return <LoadError error={error!} onRetry={reload} />;
  const { cell, head, headCell, row, table } = tableClass;

  return (
    <>
      <PageTitle
        title="People"
        action={
          <Button size="sm" onClick={() => setAdding(true)}>
            <Plus className="w-4 h-4" aria-hidden="true" /> Add person
          </Button>
        }
      />
      <div className="flex flex-wrap gap-3 mb-4">
      <input
        type="search"
        aria-label="Search by name, email or phone"
        placeholder="Search by name, email or phone"
        value={query}
        onChange={(e) => setQuery(e.target.value)}
        className={`${inputClass} max-w-md flex-1 basis-60`}
      />
      <select aria-label="Show" value={role} onChange={(e) => setRole(e.target.value as typeof role)} className={`${inputClass} !w-auto`}>
        <option value="all">Everyone</option>
        {asOptions(shortRole).map((item) => <option key={item.value} value={item.value}>{item.label}</option>)}
      </select>
      </div>
      {shown.length === 0 ? (
        <EmptyState title="No one found" />
      ) : (
        <TableCard label="People">
          <table className={table}>
            <thead className={head}>
              <tr>
                {['Name', 'Phone', 'Joined', 'Access', ''].map((label, index) => (
                  <th key={index} className={headCell}>{label}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {shown.slice(0, 200).map((item) => (
                <tr key={item.id} className={row}>
                  <td className={cell}>
                    <span className="font-semibold text-[#0F273B]">{item.fullName}</span>
                    <span className="block text-xs text-[#526270]">{item.email}</span>
                  </td>
                  <td className={`${cell} whitespace-nowrap`}>{item.phone || '–'}</td>
                  <td className={`${cell} whitespace-nowrap`}>{shortDate(item.createdAt)}</td>
                  <td className={cell}>
                    {item.disabled ? <Badge tone="red">Paused</Badge> : item.role === 'student' ? 'Student' : <Badge tone="teal">{shortRole[item.role]}</Badge>}
                  </td>
                  <td className={`${cell} text-right`}>
                    <Button variant="outline" size="sm" onClick={() => navigate(`/admin/students/${item.id}`)}>
                      Open
                    </Button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </TableCard>
      )}
      {shown.length > 200 && <p className="mt-3 text-sm text-[#526270]">Showing the first 200. Search to find others.</p>}
      {adding && <AddPerson onClose={() => { setAdding(false); void reload(); }} />}
    </>
  );
}

/** A private link that the admin can copy and send. */
function CopyLink({ path, children }: { path: string; children: React.ReactNode }) {
  const [state, setState] = useState<'idle' | 'copied' | 'failed'>('idle');
  const link = window.location.origin + path;
  return (
    <Notice className="mt-4">
      <p>{children}</p>
      <p className="mt-2 font-mono text-xs break-all">{link}</p>
      <Button
        variant="outline"
        size="sm"
        className="mt-3"
        onClick={() => navigator.clipboard.writeText(link).then(() => setState('copied')).catch(() => setState('failed'))}
      >
        <Copy className="w-4 h-4" aria-hidden="true" /> {state === 'copied' ? 'Copied' : 'Copy link'}
      </Button>
      {state === 'failed' && <p className="mt-2">Could not copy. Please select the link and copy it.</p>}
    </Notice>
  );
}

function AddPerson({ onClose }: { onClose: () => void }) {
  const [form, setForm] = useState({ role: 'student' as UserRole, fullName: '', email: '', phone: '' });
  const [done, setDone] = useState<{ id: string; emailed: boolean; path: string } | null>(null);
  const action = useAction();
  const errors = action.fieldErrors;
  const set = (key: keyof typeof form) => (value: string) => setForm((prev) => ({ ...prev, [key]: value }));
  const submit = (event: FormEvent) => {
    event.preventDefault();
    void action.run(async () => setDone(await api.post<{ id: string; emailed: boolean; path: string }>('/admin/people', form)));
  };
  if (done) {
    return (
      <Dialog key="done" title={`${form.fullName} is added`} onClose={onClose}>
        {done.emailed ? (
          <Notice tone="success">We emailed {form.email} a link to choose a password.</Notice>
        ) : (
          <CopyLink path={done.path}>Send this link only to {form.fullName}, so they can choose a password. It works once, for 7 days.</CopyLink>
        )}
        <Button to={`/admin/students/${done.id}`} className="mt-5">Open their page</Button>
      </Dialog>
    );
  }
  return (
    <Dialog title="Add person" onClose={onClose}>
      <form onSubmit={submit} className="space-y-5" noValidate>
        <SelectField label="Login type" value={form.role} onChange={set('role')} options={asOptions(roleLabel)} />
        <TextField label="Full name" value={form.fullName} onChange={set('fullName')} error={errors.fullName} />
        <TextField label="Email" type="email" value={form.email} onChange={set('email')} error={errors.email} />
        <TextField label="Mobile number" type="tel" value={form.phone} onChange={set('phone')} error={errors.phone} />
        <p className="text-sm text-[#526270]">They choose their own password from a private link.</p>
        {action.error && Object.keys(errors).length === 0 && <Notice tone="error">{action.error}</Notice>}
        <BusyButton busy={action.busy} type="submit">Add person</BusyButton>
      </form>
    </Dialog>
  );
}

interface Details {
  student: AdminUser;
  courses: { batchId: string; path: LearningPath }[];
  orders: OrderSummary[];
  attempts: AttemptSummary[];
  pass: PassView | null;
  profile: FacultyProfile | null;
}
interface Lists {
  programs: Program[];
  batches: BatchRow[];
  plans: PassPlan[];
}
type Change = (work: () => Promise<Details>, done: string) => Promise<boolean>;

const modeOptions = [
  { value: 'online', label: 'Online' },
  { value: 'classroom', label: 'Classroom' },
];

function StudentDetails({ id }: { id: string }) {
  const { data, setData, error, loading, reload } = useLoad(() => api.get<Details>(`/admin/students/${id}`), [id]);
  const lists = useLoad<Lists>(
    () =>
      Promise.all([
        api.get<{ programs: Program[] }>('/admin/programs'),
        api.get<{ batches: BatchRow[] }>('/admin/batches'),
        api.get<{ plans: PassPlan[] }>('/admin/pass-plans'),
      ]).then(([a, b, c]) => ({ programs: a.programs, batches: b.batches, plans: c.plans })),
    []
  );
  const action = useAction();
  const [message, setMessage] = useState('');

  if (loading || lists.loading) return <PageLoader />;
  if (error || !data) return <LoadError error={error!} onRetry={reload} />;
  if (lists.error || !lists.data) return <LoadError error={lists.error!} onRetry={lists.reload} />;
  const { student, profile } = data;

  const change: Change = async (work, done) => {
    setMessage('');
    const ok = await action.run(async () => {
      setData(await work());
      setMessage(done);
    });
    window.scrollTo({ top: 0, behavior: 'smooth' });
    return ok;
  };
  const parts = { id, data, lists: lists.data, change, action };

  return (
    <>
      <Link to="/admin/students" className="mb-4 inline-flex items-center gap-1.5 text-sm font-semibold text-[#04798C] hover:underline">
        <ArrowLeft className="w-4 h-4" aria-hidden="true" /> All people
      </Link>
      <PageTitle title={student.fullName} action={<Badge tone={student.disabled ? 'red' : 'teal'}>{student.disabled ? 'Account paused' : shortRole[student.role]}</Badge>} />
      <p className="-mt-4 mb-6 text-sm text-[#526270]">
        {student.email} · {student.phone || 'No phone'} · Joined {shortDate(student.createdAt)}
      </p>
      <div className="space-y-3 mb-5 empty:hidden">
        {action.error && <Notice tone="error">{action.error}</Notice>}
        {message && <Notice tone="success">{message}</Notice>}
      </div>
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 items-start">
        {student.role === 'student' && (
          <>
            <CoursesCard {...parts} />
            <PaymentForm key={data.orders.length} {...parts} />
            <ResultsCard attempts={data.attempts} />
            <PaymentsCard data={data} />
          </>
        )}
        {profile && <FacultyForm {...parts} profile={profile} />}
        <AccountCard {...parts} />
      </div>
    </>
  );
}

interface PartProps {
  id: string;
  data: Details;
  lists: Lists;
  change: Change;
  action: ReturnType<typeof useAction>;
}

function CoursesCard({ id, data, lists, change, action }: PartProps) {
  const [programSlug, setProgramSlug] = useState('');
  const [mode, setMode] = useState<StudyMode>('classroom');
  const [batchId, setBatchId] = useState('');
  const joined = new Set(data.courses.map((item) => item.path.slug));
  const batchesOf = (slug: string) => [
    { value: '', label: 'No batch yet' },
    ...lists.batches.filter((batch) => batch.programSlug === slug && batch.status !== 'finished').map((batch) => ({ value: batch.id, label: batch.name })),
  ];
  const save = (slug: string, nextMode: StudyMode, nextBatch: string, done: string) =>
    change(() => api.post<Details>(`/admin/students/${id}/enrolments`, { programSlug: slug, mode: nextMode, batchId: nextMode === 'classroom' ? nextBatch : '' }), done);

  return (
    <Card className="p-5 sm:p-6">
      <h2 className="font-display text-lg font-extrabold text-[#0F273B]">Courses</h2>
      <ul className="mt-3 divide-y divide-[#EDF2F5]">
        {data.courses.map(({ path, batchId: current }) => {
          const stuck = [...path.modules.map((module) => module.exam), path.finalExam].filter((exam) => exam?.state === 'used_up');
          return (
            <li key={path.slug} className="py-4 text-sm space-y-3">
              <div className="flex items-start justify-between gap-3">
                <p className="font-semibold text-[15px] text-[#0F273B]">{path.title}</p>
                {path.completed ? <Badge tone="green">Completed</Badge> : <span className="font-bold tabular-nums">{path.percent}%</span>}
              </div>
              <div className="grid grid-cols-2 gap-3">
                <SelectField label="Study mode" value={path.mode} onChange={(value) => void save(path.slug, value as StudyMode, '', 'Study mode changed.')} options={modeOptions} />
                {path.mode === 'classroom' && (
                  <SelectField label="Batch" value={current} onChange={(value) => void save(path.slug, 'classroom', value, 'Batch changed.')} options={batchesOf(path.slug)} />
                )}
              </div>
              {stuck.map((exam) => (
                <p key={exam!.key} className="flex flex-wrap items-center justify-between gap-2 rounded-xl bg-[#FEF4F4] px-3.5 py-2.5">
                  <span>{exam!.title}: no attempts left</span>
                  <button type="button" disabled={action.busy} onClick={() => void change(() => api.post<Details>(`/admin/students/${id}/courses/${path.slug}/extra-attempt`, { examKey: exam!.key }), 'One more attempt is allowed.')} className="font-semibold text-[#04798C] hover:underline cursor-pointer">
                    Allow one more
                  </button>
                </p>
              ))}
              <div className="flex flex-wrap gap-x-5 gap-y-1 font-semibold">
                {path.certificateNo ? (
                  <>
                    <Link to={`/verify/${path.certificateNo}`} target="_blank" className="text-[#04798C] hover:underline min-h-[32px]">Certificate {path.certificateNo}</Link>
                    <button type="button" disabled={action.busy} onClick={() => void change(() => api.post<Details>(`/admin/students/${id}/courses/${path.slug}/certificate`), 'The certificate now uses the current name.')} className="text-[#04798C] hover:underline cursor-pointer min-h-[32px]">
                      Update name on it
                    </button>
                  </>
                ) : (
                  <button
                    type="button"
                    disabled={action.busy}
                    onClick={() => window.confirm(`Remove ${data.student.fullName} from ${path.title}?`) && void change(() => api.del<Details>(`/admin/students/${id}/enrolments/${path.slug}`), 'Removed from the course.')}
                    className="text-[#B42318] hover:underline cursor-pointer min-h-[32px]"
                  >
                    Remove from course
                  </button>
                )}
              </div>
            </li>
          );
        })}
        {data.courses.length === 0 && <li className="py-3 text-sm text-[#526270]">No courses yet.</li>}
      </ul>
      <div className="mt-3 rounded-2xl bg-[#F4F8FA] p-4 space-y-4">
        <SelectField
          label="Add without payment"
          hint="To record a payment too, use the form beside this"
          value={programSlug}
          onChange={(value) => {
            setProgramSlug(value);
            setBatchId('');
          }}
          options={[{ value: '', label: 'Choose a course' }, ...lists.programs.filter((item) => !joined.has(item.slug)).map((item) => ({ value: item.slug, label: item.title }))]}
        />
        {programSlug && (
          <div className="grid grid-cols-2 gap-3">
            <SelectField label="Study mode" value={mode} onChange={(value) => setMode(value as StudyMode)} options={modeOptions} />
            {mode === 'classroom' && <SelectField label="Batch" value={batchId} onChange={setBatchId} options={batchesOf(programSlug)} />}
          </div>
        )}
        <BusyButton
          busy={action.busy}
          disabled={!programSlug}
          size="sm"
          onClick={async () => {
            if (await save(programSlug, mode, batchId, 'Added to the course.')) setProgramSlug('');
          }}
        >
          Add to course
        </BusyButton>
      </div>
    </Card>
  );
}

function PaymentForm({ id, data, lists, change, action }: PartProps) {
  const [item, setItem] = useState('');
  const [mode, setMode] = useState<StudyMode>('classroom');
  const [batchId, setBatchId] = useState('');
  const [amount, setAmount] = useState('');
  const [note, setNote] = useState('');
  const [occupation, setOccupation] = useState(data.pass?.details.occupation ?? '');
  const [purpose, setPurpose] = useState(data.pass?.details.purpose ?? '');
  const [kind, itemId] = item.split(':');
  const joined = new Set(data.courses.map((course) => course.path.slug));

  const submit = (event: FormEvent) => {
    event.preventDefault();
    const amountPaise = toPaise(amount);
    if (!item) return action.setError('Choose what the student paid for.');
    if (amountPaise === null) return action.setError('Enter the amount in rupees, for example 1500.');
    const body =
      kind === 'pass'
        ? { kind, itemId, details: { occupation, purpose }, amountPaise, note }
        : { kind, itemId, studyMode: mode, batchId: mode === 'classroom' && batchId ? batchId : undefined, amountPaise, note };
    void change(() => api.post<Details>(`/admin/students/${id}/payments`, body), 'Payment saved. The student has access now.');
  };

  return (
    <Card className="p-5 sm:p-6">
      <h2 className="font-display text-lg font-extrabold text-[#0F273B]">Record a payment</h2>
      <p className="mt-1 text-sm text-[#526270]">For cash, UPI or bank payments made to you directly.</p>
      <form onSubmit={submit} className="mt-4 space-y-4" noValidate>
        <SelectField
          label="Paid for"
          value={item}
          onChange={(value) => {
            setItem(value);
            setBatchId('');
            const plan = lists.plans.find((entry) => value === `pass:${entry.id}`);
            setAmount(plan?.pricePaise ? String(plan.pricePaise / 100) : '');
          }}
          options={[
            { value: '', label: 'Choose an item' },
            ...lists.plans.map((plan) => ({ value: `pass:${plan.id}`, label: `SSR Pass: ${plan.name}` })),
            ...lists.programs.filter((program) => !joined.has(program.slug)).map((program) => ({ value: `course:${program.slug}`, label: program.title })),
          ]}
        />
        {kind === 'course' && (
          <div className="grid grid-cols-2 gap-3">
            <SelectField label="Study mode" value={mode} onChange={(value) => setMode(value as StudyMode)} options={modeOptions} />
            {mode === 'classroom' && (
              <SelectField
                label="Batch"
                value={batchId}
                onChange={setBatchId}
                options={[{ value: '', label: 'No batch yet' }, ...lists.batches.filter((batch) => batch.programSlug === itemId && batch.status !== 'finished').map((batch) => ({ value: batch.id, label: batch.name }))]}
              />
            )}
          </div>
        )}
        {kind === 'pass' && (
          <>
            <TextField label="Who are they?" placeholder="Freelancer, student…" value={occupation} onChange={setOccupation} error={action.fieldErrors['details.occupation']} />
            <TextField label="Purpose" value={purpose} onChange={setPurpose} error={action.fieldErrors['details.purpose']} />
          </>
        )}
        <TextField label="Amount (₹)" inputMode="decimal" value={amount} onChange={setAmount} error={action.fieldErrors.amountPaise} />
        <TextField label="Note" placeholder="Cash, receipt no. 12" value={note} onChange={setNote} error={action.fieldErrors.note} />
        <BusyButton busy={action.busy} type="submit" size="sm">Save payment</BusyButton>
      </form>
    </Card>
  );
}

function ResultsCard({ attempts }: { attempts: AttemptSummary[] }) {
  return (
    <Card className="p-5 sm:p-6">
      <h2 className="font-display text-lg font-extrabold text-[#0F273B]">Exam results</h2>
      <ul className="mt-3 divide-y divide-[#EDF2F5]">
        {attempts.map((attempt) => (
          <li key={attempt.id} className="py-2.5 flex items-center justify-between gap-3 text-sm">
            <span>
              {attempt.examTitle}
              <span className="block text-xs text-[#526270]">{dateTime(attempt.startedAt)}</span>
            </span>
            {attempt.status === 'submitted' ? <Badge tone={attempt.passed ? 'green' : 'red'}>{attempt.percent}%</Badge> : <Badge tone="amber">In progress</Badge>}
          </li>
        ))}
        {attempts.length === 0 && <li className="py-2.5 text-sm text-[#526270]">No exams taken yet.</li>}
      </ul>
    </Card>
  );
}

function PaymentsCard({ data }: { data: Details }) {
  return (
    <Card className="p-5 sm:p-6">
      <h2 className="font-display text-lg font-extrabold text-[#0F273B]">Payments and pass</h2>
      <ul className="mt-3 divide-y divide-[#EDF2F5]">
        {data.orders.map((order) => (
          <li key={order.id} className="py-2.5 flex items-center justify-between gap-3 text-sm">
            <span>
              {order.itemTitle}
              <span className="block text-xs text-[#526270]">{dateTime(order.paidAt || order.createdAt)}</span>
            </span>
            <span className="text-right">
              <span className="font-semibold tabular-nums">{rupees(order.amountPaise)}</span>
              <span className="block text-xs text-[#526270]">{order.refunded ? 'Refunded' : order.status === 'paid' ? 'Paid' : 'Not completed'}</span>
            </span>
          </li>
        ))}
        {data.orders.length === 0 && <li className="py-2.5 text-sm text-[#526270]">No payments yet.</li>}
      </ul>
      {data.pass && (
        <p className="mt-3 text-sm">
          SSR Pass <span className="font-mono">{data.pass.cardNo}</span>: {hoursAndMinutes(data.pass.balanceMinutes)} left, valid until {shortDate(data.pass.expiresAt)}.
        </p>
      )}
    </Card>
  );
}

function FacultyForm({ id, lists, change, action, profile }: PartProps & { profile: FacultyProfile }) {
  const [form, setForm] = useState(profile);
  const set = (part: Partial<FacultyProfile>) => setForm((prev) => ({ ...prev, ...part }));
  const submit = (event: FormEvent) => {
    event.preventDefault();
    const { id: _id, ...body } = form;
    void change(() => api.put<Details>(`/admin/faculty/${id}`, body), 'Faculty profile saved.');
  };
  return (
    <Card className="p-5 sm:p-6">
      <h2 className="font-display text-lg font-extrabold text-[#0F273B] mb-5">Faculty profile</h2>
      <form onSubmit={submit} className="space-y-5" noValidate>
        <ImageField label="Photo" value={form.photo} onChange={(photo) => set({ photo })} uploadTo="/admin/images" shape="round" />
        <TextField label="Specialization" placeholder="Python and data analysis" value={form.specialization} onChange={(specialization) => set({ specialization })} error={action.fieldErrors.specialization} />
        <TextField label="Qualification and experience" value={form.qualification} onChange={(qualification) => set({ qualification })} />
        <TextArea label="About" rows={4} value={form.bio} onChange={(bio) => set({ bio })} />
        <fieldset>
          <legend className="text-sm font-semibold text-[#0F273B] mb-2">Courses they teach</legend>
          <div className="space-y-2.5 max-h-56 overflow-y-auto rounded-2xl bg-[#F4F8FA] p-4">
            {lists.programs.map((program) => (
              <CheckField
                key={program.slug}
                label={program.title}
                checked={form.programSlugs.includes(program.slug)}
                onChange={(on) => set({ programSlugs: on ? [...form.programSlugs, program.slug] : form.programSlugs.filter((slug) => slug !== program.slug) })}
              />
            ))}
          </div>
        </fieldset>
        <CheckField label="Show on the website" hint="In the faculty section of the home page. Ask the person first." checked={form.showOnWebsite} onChange={(showOnWebsite) => set({ showOnWebsite })} />
        <BusyButton busy={action.busy} type="submit" size="sm">Save profile</BusyButton>
      </form>
    </Card>
  );
}

function AccountCard({ id, data, change, action }: PartProps) {
  const { user: me, features } = useAuth();
  const { student } = data;
  const isMe = me?.id === student.id;
  const [resetPath, setResetPath] = useState('');
  return (
    <Card className={`p-5 sm:p-6 ${student.role === 'student' ? 'lg:col-span-2' : ''}`}>
      <h2 className="font-display text-lg font-extrabold text-[#0F273B]">Account</h2>
      {isMe ? (
        <p className="mt-3 text-sm text-[#526270]">This is your own account. Another admin must change its access.</p>
      ) : (
        <div className="mt-4 flex flex-wrap items-end gap-4">
          <SelectField
            className="w-full sm:w-64"
            label="Login type"
            value={student.role}
            onChange={(role) => {
              if (role === student.role) return;
              if (role !== 'student' && !window.confirm(`Give ${student.fullName} this access: ${roleLabel[role as UserRole]}?`)) return;
              void change(() => api.patch<Details>(`/admin/students/${id}`, { role }), 'Login type changed. They need to log in again.');
            }}
            options={asOptions(roleLabel)}
          />
          <Button
            variant="outline"
            size="sm"
            disabled={action.busy}
            onClick={() =>
              void change(
                () => api.patch<Details>(`/admin/students/${id}`, { disabled: !student.disabled }),
                student.disabled ? 'The account is open again.' : 'The account is paused and logged out everywhere.'
              )
            }
          >
            {student.disabled ? 'Open account again' : 'Pause account'}
          </Button>
          {features.emailEnabled && (
            <Button
              variant="outline"
              size="sm"
              disabled={action.busy}
              onClick={() =>
                void change(async () => {
                  await api.post(`/admin/students/${id}/email-reset`);
                  return data;
                }, `Password link sent to ${student.email}.`)
              }
            >
              Email password link
            </Button>
          )}
          <Button
            variant="outline"
            size="sm"
            disabled={action.busy}
            onClick={() => void action.run(async () => setResetPath((await api.post<{ path: string }>(`/admin/students/${id}/reset-link`)).path))}
          >
            Create password link
          </Button>
        </div>
      )}
      {resetPath && <CopyLink path={resetPath}>Send this link only to {student.fullName}. It works once, for one hour.</CopyLink>}
    </Card>
  );
}
