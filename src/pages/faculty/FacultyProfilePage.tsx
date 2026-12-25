import { useState, type FormEvent } from 'react';
import { ImageField } from '../../components/platform/ImageField';
import { BusyButton, Card, LoadError, Notice, PageLoader, TextArea, TextField } from '../../components/platform/ui';
import { PageTitle } from '../../components/platform/Workspace';
import { api } from '../../lib/api';
import { useAction, useLoad } from '../../lib/hooks';
import type { FacultyProfile } from '../../types/platform';
import { ContactForm, PasswordForm } from '../dashboard/Profile';

export function FacultyProfilePage() {
  const { data, error, loading, reload } = useLoad(() => api.get<{ profile: FacultyProfile }>('/faculty/profile'), []);
  if (loading) return <PageLoader />;
  if (error || !data) return <LoadError error={error!} onRetry={reload} />;
  return (
    <>
      <PageTitle title="My profile" />
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 items-start">
        <Card className="p-6">
          <h2 className="font-display text-lg font-extrabold text-[#0F273B] mb-5">Teaching profile</h2>
          <TeachingForm profile={data.profile} />
        </Card>
        <div className="space-y-6">
          <Card className="p-6">
            <h2 className="font-display text-lg font-extrabold text-[#0F273B] mb-5">Contact</h2>
            <ContactForm />
          </Card>
          <Card className="p-6">
            <h2 className="font-display text-lg font-extrabold text-[#0F273B] mb-5">Password</h2>
            <PasswordForm />
          </Card>
        </div>
      </div>
    </>
  );
}

function TeachingForm({ profile }: { profile: FacultyProfile }) {
  const [form, setForm] = useState({
    specialization: profile.specialization,
    qualification: profile.qualification,
    bio: profile.bio,
    photo: profile.photo,
  });
  const [saved, setSaved] = useState(false);
  const action = useAction();
  const set = (key: keyof typeof form) => (value: string) => {
    setSaved(false);
    setForm((prev) => ({ ...prev, [key]: value }));
  };
  const submit = async (event: FormEvent) => {
    event.preventDefault();
    setSaved(await action.run(() => api.put('/faculty/profile', form)));
  };
  return (
    <form onSubmit={submit} className="space-y-5" noValidate>
      <ImageField label="Photo" value={form.photo} onChange={set('photo')} uploadTo="/faculty/images" shape="round" />
      <TextField label="Specialization" placeholder="Python and data analysis" value={form.specialization} onChange={set('specialization')} error={action.fieldErrors.specialization} />
      <TextField label="Qualification and experience" value={form.qualification} onChange={set('qualification')} error={action.fieldErrors.qualification} />
      <TextArea label="About me" rows={5} value={form.bio} onChange={set('bio')} error={action.fieldErrors.bio} />
      <p className="text-sm text-[#526270]">
        {profile.showOnWebsite ? 'The admin shows this profile on the website.' : 'This profile is private. The admin can show it on the website.'}
      </p>
      {action.error && Object.keys(action.fieldErrors).length === 0 && <Notice tone="error">{action.error}</Notice>}
      {saved && <Notice tone="success">Your profile is saved.</Notice>}
      <BusyButton busy={action.busy} type="submit" size="sm">Save profile</BusyButton>
    </form>
  );
}
