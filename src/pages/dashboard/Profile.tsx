import { useState, type FormEvent } from 'react';
import { BusyButton, Card, Notice, TextField } from '../../components/platform/ui';
import { useAuth } from '../../context/AuthContext';
import { api } from '../../lib/api';
import { useAction } from '../../lib/hooks';
import type { PublicUser } from '../../types/platform';

export function PasswordForm() {
  const { user, setUser } = useAuth();
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [saved, setSaved] = useState(false);
  const action = useAction();

  const submit = async (event: FormEvent) => {
    event.preventDefault();
    setSaved(false);
    const ok = await action.run(async () => {
      const result = await api.put<{ user: PublicUser }>('/auth/password', { currentPassword, newPassword });
      setUser(result.user);
    });
    if (ok) {
      setSaved(true);
      setCurrentPassword('');
      setNewPassword('');
    }
  };

  return (
    <form onSubmit={submit} className="space-y-4">
      {user?.hasPassword && (
        <TextField
          label="Current password"
          type="password"
          autoComplete="current-password"
          required
          value={currentPassword}
          onChange={setCurrentPassword}
          error={action.fieldErrors.currentPassword}
        />
      )}
      <TextField
        label="New password"
        type="password"
        autoComplete="new-password"
        required
        minLength={8}
        hint="At least 8 characters"
        value={newPassword}
        onChange={setNewPassword}
        error={action.fieldErrors.newPassword}
      />
      {action.error && Object.keys(action.fieldErrors).length === 0 && <Notice tone="error">{action.error}</Notice>}
      {saved && <Notice tone="success">Your password is changed. Other devices are logged out.</Notice>}
      <BusyButton busy={action.busy} type="submit" size="sm" variant="outline">
        {user?.hasPassword ? 'Change password' : 'Set a password'}
      </BusyButton>
    </form>
  );
}

/** Name and phone. Used by students and faculty. */
export function ContactForm() {
  const { user, setUser } = useAuth();
  const [fullName, setFullName] = useState(user?.fullName ?? '');
  const [phone, setPhone] = useState(user?.phone ?? '');
  const [saved, setSaved] = useState(false);
  const action = useAction();

  const submit = async (event: FormEvent) => {
    event.preventDefault();
    setSaved(false);
    const ok = await action.run(async () => {
      const result = await api.put<{ user: PublicUser }>('/auth/profile', { fullName, phone });
      setUser(result.user);
    });
    setSaved(ok);
  };

  return (
    <form onSubmit={submit} className="space-y-4" noValidate>
      <TextField
        label="Full name"
        autoComplete="name"
        value={fullName}
        onChange={setFullName}
        error={action.fieldErrors.fullName}
      />
      <TextField
        label="Phone number"
        type="tel"
        autoComplete="tel"
        value={phone}
        onChange={setPhone}
        error={action.fieldErrors.phone}
      />
      <TextField label="Email" value={user?.email ?? ''} onChange={() => undefined} disabled hint="To change your email, contact the SSR Technologies team." />
      {action.error && Object.keys(action.fieldErrors).length === 0 && <Notice tone="error">{action.error}</Notice>}
      {saved && <Notice tone="success">Your details are saved.</Notice>}
      <BusyButton busy={action.busy} type="submit" size="sm">
        Save details
      </BusyButton>
    </form>
  );
}

export function Profile() {
  return (
    <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 items-start">
      <Card className="p-6">
        <h2 className="font-display text-lg font-extrabold text-[#0F273B] mb-5">Your details</h2>
        <ContactForm />
      </Card>
      <Card className="p-6">
        <h2 className="font-display text-lg font-extrabold text-[#0F273B] mb-5">Password</h2>
        <PasswordForm />
      </Card>
    </div>
  );
}
