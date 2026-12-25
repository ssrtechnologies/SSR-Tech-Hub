import type { ReactNode } from 'react';
import { Navigate, useLocation } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { useModal } from '../../context/ModalContext';
import type { UserRole } from '../../types/platform';
import { Button } from '../common/Button';
import { EmptyState, PageLoader } from './ui';

/** The first page of each kind of account. */
export function homeFor(role: UserRole): string {
  if (role === 'student') return '/dashboard';
  return role === 'faculty' ? '/faculty' : '/admin';
}

/** Hides a page until the person logs in. The server checks again for every request. */
export function RequireAuth({ children, roles }: { children: ReactNode; roles?: UserRole[] }) {
  const { user, loading } = useAuth();
  const { openAuthModal } = useModal();
  const { pathname } = useLocation();

  if (loading) return <PageLoader />;
  if (!user) {
    return (
      <div className="max-w-[720px] mx-auto px-5 py-16 sm:py-24">
        <EmptyState
          title="Please log in to open this page"
          action={
            <div className="flex flex-wrap justify-center gap-3">
              <Button onClick={() => openAuthModal('login', pathname)}>Login</Button>
              <Button variant="outline" onClick={() => openAuthModal('register', pathname)}>
                Register Now
              </Button>
            </div>
          }
        >
          Your courses, exams and purchases are kept in your account.
        </EmptyState>
      </div>
    );
  }
  if (roles && !roles.includes(user.role)) return <Navigate to={homeFor(user.role)} replace />;
  return <>{children}</>;
}
