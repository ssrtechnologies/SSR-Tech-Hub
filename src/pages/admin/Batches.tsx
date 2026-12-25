import { useState, type FormEvent } from 'react';
import { Plus } from 'lucide-react';
import { Button } from '../../components/common/Button';
import { Badge, BusyButton, Card, Dialog, EmptyState, LoadError, Notice, PageLoader, SelectField, TextField } from '../../components/platform/ui';
import { api } from '../../lib/api';
import { plural, shortDate } from '../../lib/format';
import { useAction, useLoad } from '../../lib/hooks';
import type { Program } from '../../types';
import type { Batch, PublicUser } from '../../types/platform';
import { batchBadge, type BatchRow } from '../faculty/FacultyHome';
import { PageTitle } from './AdminLayout';

export function Batches() {
  const { data, setData, error, loading, reload } = useLoad(
    () =>
      Promise.all([
        api.get<{ batches: BatchRow[] }>('/admin/batches'),
        api.get<{ programs: Program[] }>('/admin/programs'),
        api.get<{ students: PublicUser[] }>('/admin/students'),
      ]).then(([a, b, c]) => ({ batches: a.batches, programs: b.programs, faculty: c.students.filter((item) => item.role === 'faculty') })),
    []
  );
  const [editing, setEditing] = useState<Batch | 'new' | null>(null);
  if (loading) return <PageLoader />;
  if (error || !data) return <LoadError error={error!} onRetry={reload} />;
  const teacher = (id: string) => data.faculty.find((item) => item.id === id)?.fullName;

  return (
    <>
      <PageTitle
        title="Classes"
        action={
          <Button size="sm" onClick={() => setEditing('new')}>
            <Plus className="w-4 h-4" aria-hidden="true" /> Add batch
          </Button>
        }
      />
      {data.batches.length === 0 ? (
        <EmptyState title="No batches yet">A batch is a group of classroom students with one instructor. Students choose it when they join.</EmptyState>
      ) : (
        <div className="space-y-3">
          {data.batches.map((batch) => (
            <Card key={batch.id} className="p-5 flex flex-wrap items-center justify-between gap-4">
              <div className="min-w-0 flex-1 basis-64">
                <h2 className="font-display text-base font-bold text-[#0F273B]">{batch.name}</h2>
                <p className="mt-0.5 text-sm text-[#526270]">{batch.programTitle}</p>
                <p className="mt-0.5 text-sm text-[#526270]">
                  {[
                    `Starts ${shortDate(batch.startDate)}`,
                    batch.timing,
                    `${plural(batch.students, 'student')}${batch.seats ? ` of ${batch.seats}` : ''}`,
                    teacher(batch.facultyId) ?? 'No faculty yet',
                  ].filter(Boolean).join(' · ')}
                </p>
              </div>
              <div className="flex items-center gap-2.5">
                <Badge tone={batchBadge[batch.status].tone}>{batchBadge[batch.status].label}</Badge>
                <Button variant="outline" size="sm" onClick={() => setEditing(batch)}>Edit</Button>
                <Button variant="outline" size="sm" to={`/admin/batches/${batch.id}`}>Open</Button>
              </div>
            </Card>
          ))}
        </div>
      )}
      {editing && (
        <BatchForm
          batch={editing === 'new' ? null : editing}
          programs={data.programs}
          faculty={data.faculty}
          onClose={() => setEditing(null)}
          onSaved={(batches) => {
            setData({ ...data, batches });
            setEditing(null);
          }}
        />
      )}
    </>
  );
}

interface BatchFormProps {
  batch: Batch | null;
  programs: Program[];
  faculty: PublicUser[];
  onClose: () => void;
  onSaved: (batches: BatchRow[]) => void;
}

function BatchForm({ batch, programs, faculty, onClose, onSaved }: BatchFormProps) {
  const [form, setForm] = useState({
    name: batch?.name ?? '',
    programSlug: batch?.programSlug ?? programs[0].slug,
    facultyId: batch?.facultyId ?? '',
    timing: batch?.timing ?? '',
    place: batch?.place ?? '',
    startDate: batch?.startDate ?? '',
    seats: batch?.seats ? String(batch.seats) : '',
    status: batch?.status ?? 'joining',
  });
  const action = useAction();
  const errors = action.fieldErrors;
  const set = (key: keyof typeof form) => (value: string) => setForm((prev) => ({ ...prev, [key]: value }));
  const submit = (event: FormEvent) => {
    event.preventDefault();
    void action.run(async () => {
      const body = { ...form, seats: Number(form.seats || 0) };
      const { batches } = batch
        ? await api.put<{ batches: BatchRow[] }>(`/admin/batches/${batch.id}`, body)
        : await api.post<{ batches: BatchRow[] }>('/admin/batches', body);
      onSaved(batches);
    });
  };
  return (
    <Dialog title={batch ? 'Edit batch' : 'Add batch'} onClose={onClose}>
      <form onSubmit={submit} className="space-y-5" noValidate>
        <TextField label="Batch name" placeholder="January morning batch" value={form.name} onChange={set('name')} error={errors.name} />
        <SelectField label="Course" value={form.programSlug} onChange={set('programSlug')} options={programs.map((item) => ({ value: item.slug, label: item.title }))} />
        <SelectField
          label="Faculty"
          hint={faculty.length === 0 ? 'Add faculty in the People page first' : 'They run the exams of this batch'}
          value={form.facultyId}
          onChange={set('facultyId')}
          options={[{ value: '', label: 'Not decided' }, ...faculty.map((item) => ({ value: item.id, label: item.fullName }))]}
        />
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
          <TextField label="Start date" type="date" value={form.startDate} onChange={set('startDate')} error={errors.startDate} />
          <TextField label="Seats" inputMode="numeric" hint="Empty means no limit" value={form.seats} onChange={set('seats')} error={errors.seats} />
          <TextField label="Timing" placeholder="Mon to Fri, 10 to 11 am" value={form.timing} onChange={set('timing')} />
          <TextField label="Place" placeholder="Lab 1" value={form.place} onChange={set('place')} />
        </div>
        <SelectField
          label="Status"
          value={form.status}
          onChange={set('status')}
          options={[
            { value: 'joining', label: 'Open for joining' },
            { value: 'running', label: 'Running, closed for new students' },
            { value: 'finished', label: 'Finished' },
          ]}
        />
        {action.error && <Notice tone="error">{action.error}</Notice>}
        <BusyButton busy={action.busy} type="submit">Save batch</BusyButton>
      </form>
    </Dialog>
  );
}
