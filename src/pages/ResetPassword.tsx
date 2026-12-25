import { useState, type FormEvent } from 'react';
import { Button } from '../components/common/Button';
import { BusyButton, Card, EmptyState, Notice, TextField } from '../components/platform/ui';
import { useAuth } from '../context/AuthContext';
import { useModal } from '../context/ModalContext';
import { usePageMeta } from '../hooks/usePageMeta';
import { api } from '../lib/api';
import { useAction } from '../lib/hooks';

export function ResetPassword() {
  usePageMeta({ title: 'Set a New Password | SSR Tech Hub', description: 'Set a new password for your account.' });
  const { setUser } = useAuth();
  const { openAuthModal } = useModal();
  const [token] = useState(() => window.location.hash.slice(1));
  const [password, setPassword] = useState('');
  const [done, setDone] = useState(false);
  const action = useAction();

  const submit = async (event: FormEvent) => {
    event.preventDefault();
    const ok = await action.run(() => api.post('/auth/reset-password', { token, password }));
    if (ok) {
      setUser(null);
      setDone(true);
      window.history.replaceState(null, '', window.location.pathname);
    }
  };

  return (
    <div className="max-w-[520px] mx-auto px-5 py-14 sm:py-20">
      {!token ? (
        <EmptyState
          title="This link is not complete"
          action={<Button onClick={() => openAuthModal('login', '/dashboard')}>Login</Button>}
        >
          Please open the full link from your email. To get a new one, press “Forgot password?” on the login window.
        </EmptyState>
      ) : done ? (
        <EmptyState title="Your new password is ready" action={<Button onClick={() => openAuthModal('login')}>Login</Button>}>
          Other devices are logged out. Use the new password from now on.
        </EmptyState>
      ) : (
        <Card className="p-6 sm:p-8">
          <h1 className="font-display text-2xl font-extrabold text-[#0F273B]">Set a new password</h1>
          <form onSubmit={submit} className="mt-6 space-y-4">
            <TextField
              label="New password"
              type="password"
              autoComplete="new-password"
              required
              minLength={8}
              hint="At least 8 characters"
              value={password}
              onChange={setPassword}
              error={action.fieldErrors.password}
            />
            {action.error && !action.fieldErrors.password && <Notice tone="error">{action.error}</Notice>}
            <BusyButton busy={action.busy} type="submit" className="w-full">
              Save password
            </BusyButton>
          </form>
        </Card>
      )}
    </div>
  );
}
