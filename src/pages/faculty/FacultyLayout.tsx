import { PenLine, Presentation, UserRound } from 'lucide-react';
import { EnquiryDrawer } from '../../components/common/EnquiryDrawer';
import { AuthModal } from '../../components/modals/AuthModal';
import { RequireAuth } from '../../components/platform/RequireAuth';
import { Workspace } from '../../components/platform/Workspace';
import { usePageMeta } from '../../hooks/usePageMeta';

const links = [
  { to: '/faculty', label: 'My classes', Icon: Presentation },
  { to: '/faculty/work', label: 'Student work', Icon: PenLine },
  { to: '/faculty/profile', label: 'My profile', Icon: UserRound },
];

export function FacultyLayout() {
  usePageMeta({ title: 'Faculty | SSR Tech Hub', description: 'Classes, students and exams.' });
  return (
    <>
      <RequireAuth roles={['faculty']}>
        <Workspace label="Faculty" links={links} />
      </RequireAuth>
      <AuthModal />
      <EnquiryDrawer />
    </>
  );
}
