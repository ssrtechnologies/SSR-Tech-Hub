import {
  Award,
  BookOpen,
  CreditCard,
  IdCard,
  LayoutDashboard,
  Mail,
  MessageSquare,
  Monitor,
  PenLine,
  Presentation,
  Users,
} from 'lucide-react';
import { Navigate, useLocation } from 'react-router-dom';
import { EnquiryDrawer } from '../../components/common/EnquiryDrawer';
import { AuthModal } from '../../components/modals/AuthModal';
import { RequireAuth } from '../../components/platform/RequireAuth';
import { Workspace, type WorkspaceLink } from '../../components/platform/Workspace';
import { useAuth } from '../../context/AuthContext';
import { usePageMeta } from '../../hooks/usePageMeta';

export { PageTitle } from '../../components/platform/Workspace';

const desk: WorkspaceLink = { to: '/admin/pass', label: 'SSR Pass desk', Icon: IdCard };
const links: WorkspaceLink[] = [
  { to: '/admin', label: 'Overview', Icon: LayoutDashboard },
  { to: '/admin/courses', label: 'Courses', Icon: BookOpen },
  { to: '/admin/batches', label: 'Classes', Icon: Presentation },
  { to: '/admin/students', label: 'People', Icon: Users },
  { to: '/admin/work', label: 'Student work', Icon: PenLine },
  { to: '/admin/certificates', label: 'Certificates', Icon: Award },
  { to: '/admin/enquiries', label: 'Enquiries', Icon: MessageSquare },
  { to: '/admin/payments', label: 'Payments', Icon: CreditCard },
  desk,
  { to: '/admin/lab', label: 'Hour plans and PCs', Icon: Monitor },
  { to: '/admin/emails', label: 'Emails', Icon: Mail },
];

function Frame() {
  const { user } = useAuth();
  const { pathname } = useLocation();
  // The team only runs the pass desk. The server refuses everything else too.
  if (user?.role === 'staff' && pathname !== desk.to) return <Navigate to={desk.to} replace />;
  return <Workspace label="Admin" links={user?.role === 'staff' ? [desk] : links} />;
}

export function AdminLayout() {
  usePageMeta({ title: 'Admin | SSR Tech Hub', description: 'SSR Technologies team area.' });
  return (
    <>
      <RequireAuth roles={['admin', 'staff']}>
        <Frame />
      </RequireAuth>
      <AuthModal />
      <EnquiryDrawer />
    </>
  );
}
