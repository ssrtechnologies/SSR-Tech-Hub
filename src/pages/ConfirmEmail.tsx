import { useEffect, useRef, useState } from 'react';
import { Button } from '../components/common/Button';
import { EmptyState, PageLoader } from '../components/platform/ui';
import { useAuth } from '../context/AuthContext';
import { usePageMeta } from '../hooks/usePageMeta';
import { api, errorText } from '../lib/api';
import type { PublicUser } from '../types/platform';

export function ConfirmEmail() {
  usePageMeta({ title: 'Confirm Email | SSR Tech Hub', description: 'Confirm your email address.' });
  const { setUser } = useAuth();
  const [problem, setProblem] = useState<string | null>(null);
  const [done, setDone] = useState(false);
  const started = useRef(false);

  useEffect(() => {
    // The link works once, so it must be used only once even if the page draws twice.
    if (started.current) return;
    started.current = true;
    const token = window.location.hash.slice(1);
    window.history.replaceState(null, '', window.location.pathname);
    api
      .post('/auth/confirm-email', { token })
      .then(() => api.get<{ user: PublicUser | null }>('/auth/me'))
      .then(({ user }) => {
        setUser(user);
        setDone(true);
      })
      .catch((reason) => setProblem(errorText(reason)));
  }, [setUser]);

  return (
    <div className="max-w-[560px] mx-auto px-5 py-16 sm:py-24">
      {!done && problem === null && <PageLoader label="Confirming your email" />}
      {done && (
        <EmptyState title="Your email is confirmed" action={<Button to="/dashboard">Open my dashboard</Button>}>
          Password links, receipts and certificates can now reach you.
        </EmptyState>
      )}
      {problem !== null && (
        <EmptyState title="This link did not work" action={<Button to="/dashboard">Open my dashboard</Button>}>
          {problem} You can ask for a new link in your dashboard.
        </EmptyState>
      )}
    </div>
  );
}
