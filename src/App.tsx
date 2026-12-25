/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { lazy, Suspense } from 'react';
import { MotionConfig } from 'framer-motion';
import { BrowserRouter, Route, Routes } from 'react-router-dom';
import { MainLayout } from './components/layout/MainLayout';
import { AuthProvider } from './context/AuthContext';
import { CatalogProvider, useCatalog } from './context/CatalogContext';
import { CompareProvider } from './context/CompareContext';
import { EnquiryProvider } from './context/EnquiryContext';
import { ModalProvider } from './context/ModalContext';
import { Home } from './pages/Home';

const Programs = lazy(() => import('./pages/Programs').then((m) => ({ default: m.Programs })));
const ProgramDetails = lazy(() =>
  import('./pages/ProgramDetails').then((m) => ({ default: m.ProgramDetails }))
);
const ProgramCategory = lazy(() =>
  import('./pages/ProgramCategory').then((m) => ({ default: m.ProgramCategory }))
);
const About = lazy(() => import('./pages/About').then((m) => ({ default: m.About })));
const LearningExperience = lazy(() =>
  import('./pages/LearningExperience').then((m) => ({ default: m.LearningExperience }))
);
const Contact = lazy(() => import('./pages/Contact').then((m) => ({ default: m.Contact })));
const EnquirySuccess = lazy(() =>
  import('./pages/EnquirySuccess').then((m) => ({ default: m.EnquirySuccess }))
);
const PrivacyPolicy = lazy(() =>
  import('./pages/PrivacyPolicy').then((m) => ({ default: m.PrivacyPolicy }))
);
const TermsAndConditions = lazy(() =>
  import('./pages/TermsAndConditions').then((m) => ({ default: m.TermsAndConditions }))
);
const SsrPass = lazy(() => import('./pages/SsrPass').then((m) => ({ default: m.SsrPass })));
const Dashboard = lazy(() => import('./pages/dashboard/Dashboard').then((m) => ({ default: m.Dashboard })));
const ExamRoom = lazy(() => import('./pages/ExamRoom').then((m) => ({ default: m.ExamRoom })));
const ExamResult = lazy(() => import('./pages/ExamResult').then((m) => ({ default: m.ExamResult })));
const ResetPassword = lazy(() =>
  import('./pages/ResetPassword').then((m) => ({ default: m.ResetPassword }))
);
const AdminLayout = lazy(() => import('./pages/admin/AdminLayout').then((m) => ({ default: m.AdminLayout })));
const Overview = lazy(() => import('./pages/admin/Overview').then((m) => ({ default: m.Overview })));
const Enquiries = lazy(() => import('./pages/admin/Enquiries').then((m) => ({ default: m.Enquiries })));
const Students = lazy(() => import('./pages/admin/Students').then((m) => ({ default: m.Students })));
const AdminCourses = lazy(() => import('./pages/admin/Courses').then((m) => ({ default: m.Courses })));
const Payments = lazy(() => import('./pages/admin/Payments').then((m) => ({ default: m.Payments })));
const PassDesk = lazy(() => import('./pages/admin/PassDesk').then((m) => ({ default: m.PassDesk })));
const Batches = lazy(() => import('./pages/admin/Batches').then((m) => ({ default: m.Batches })));
const Certificates = lazy(() => import('./pages/admin/Certificates').then((m) => ({ default: m.Certificates })));
const LabSetup = lazy(() => import('./pages/admin/LabSetup').then((m) => ({ default: m.LabSetup })));
const Emails = lazy(() => import('./pages/admin/Emails').then((m) => ({ default: m.Emails })));
const CourseBuilder = lazy(() => import('./pages/admin/course/CourseBuilder').then((m) => ({ default: m.CourseBuilder })));
const ModuleEditor = lazy(() => import('./pages/admin/course/ModuleEditor').then((m) => ({ default: m.ModuleEditor })));
const FacultyLayout = lazy(() => import('./pages/faculty/FacultyLayout').then((m) => ({ default: m.FacultyLayout })));
const FacultyHome = lazy(() => import('./pages/faculty/FacultyHome').then((m) => ({ default: m.FacultyHome })));
const FacultyProfilePage = lazy(() =>
  import('./pages/faculty/FacultyProfilePage').then((m) => ({ default: m.FacultyProfilePage }))
);
const BatchPage = lazy(() => import('./pages/faculty/BatchPage').then((m) => ({ default: m.BatchPage })));
const WorkPage = lazy(() => import('./pages/faculty/WorkPage').then((m) => ({ default: m.WorkPage })));
const CoursePath = lazy(() => import('./pages/learn/CoursePath').then((m) => ({ default: m.CoursePath })));
const ChapterPage = lazy(() => import('./pages/learn/ChapterPage').then((m) => ({ default: m.ChapterPage })));
const NotesPage = lazy(() => import('./pages/learn/NotesPage').then((m) => ({ default: m.NotesPage })));
const QuizPage = lazy(() => import('./pages/learn/QuizPage').then((m) => ({ default: m.QuizPage })));
const ExamIntro = lazy(() => import('./pages/learn/ExamIntro').then((m) => ({ default: m.ExamIntro })));
const ConfirmEmail = lazy(() => import('./pages/ConfirmEmail').then((m) => ({ default: m.ConfirmEmail })));
const CertificatePage = lazy(() => import('./pages/CertificatePage').then((m) => ({ default: m.CertificatePage })));
const LabScreen = lazy(() => import('./pages/lab/LabScreen').then((m) => ({ default: m.LabScreen })));
const NotFound = lazy(() => import('./pages/NotFound').then((m) => ({ default: m.NotFound })));

function RouteFallback() {
  return (
    <div className="max-w-[1280px] mx-auto px-5 sm:px-8 lg:px-10 py-20" aria-busy="true">
      <div className="h-8 w-56 rounded-full bg-[#EBF1F5] animate-pulse" />
      <div className="mt-4 h-4 w-96 max-w-full rounded-full bg-[#F1F5F8] animate-pulse" />
      <div className="mt-10 grid grid-cols-1 sm:grid-cols-3 gap-6">
        <div className="h-64 rounded-[24px] bg-[#F4F8FA] animate-pulse" />
        <div className="h-64 rounded-[24px] bg-[#F4F8FA] animate-pulse" />
        <div className="h-64 rounded-[24px] bg-[#F4F8FA] animate-pulse" />
      </div>
    </div>
  );
}

function AppRoutes() {
  // Reading the catalogue here redraws every page when course edits arrive.
  useCatalog();
  return (
    <BrowserRouter>
      <Suspense fallback={<RouteFallback />}>
        <Routes>
          <Route element={<MainLayout />}>
            <Route path="/" element={<Home />} />
            <Route path="/programs" element={<Programs />} />
            <Route path="/programs/:slug" element={<ProgramDetails />} />
            <Route path="/categories/:slug" element={<ProgramCategory />} />
            <Route path="/ssr-pass" element={<SsrPass />} />
            <Route path="/dashboard/:tab?" element={<Dashboard />} />
            <Route path="/learn/:slug" element={<CoursePath />} />
            <Route path="/learn/:slug/chapter/:chapterId" element={<ChapterPage />} />
            <Route path="/learn/:slug/notes/:moduleId" element={<NotesPage />} />
            <Route path="/learn/:slug/quiz/:moduleId" element={<QuizPage />} />
            <Route path="/learn/:slug/exam/:examKey" element={<ExamIntro />} />
            <Route path="/certificates/:id" element={<CertificatePage />} />
            <Route path="/verify/:id?" element={<CertificatePage />} />
            <Route path="/exams/result/:id" element={<ExamResult />} />
            <Route path="/reset-password" element={<ResetPassword />} />
            <Route path="/confirm-email" element={<ConfirmEmail />} />
            <Route path="/about" element={<About />} />
            <Route path="/learning-experience" element={<LearningExperience />} />
            <Route path="/contact" element={<Contact />} />
            <Route path="/enquiry-success" element={<EnquirySuccess />} />
            <Route path="/privacy-policy" element={<PrivacyPolicy />} />
            <Route path="/terms-and-conditions" element={<TermsAndConditions />} />
            <Route path="*" element={<NotFound />} />
          </Route>
          <Route path="/exams/attempt/:id" element={<ExamRoom />} />
          <Route path="/admin" element={<AdminLayout />}>
            <Route index element={<Overview />} />
            <Route path="enquiries" element={<Enquiries />} />
            <Route path="students/:id?" element={<Students />} />
            <Route path="courses" element={<AdminCourses />} />
            <Route path="courses/:slug" element={<CourseBuilder />} />
            <Route path="courses/:slug/modules/:moduleId" element={<ModuleEditor />} />
            <Route path="batches" element={<Batches />} />
            <Route path="batches/:id" element={<BatchPage back="/admin/batches" />} />
            <Route path="work" element={<WorkPage />} />
            <Route path="certificates" element={<Certificates />} />
            <Route path="lab" element={<LabSetup />} />
            <Route path="emails" element={<Emails />} />
            <Route path="payments" element={<Payments />} />
            <Route path="pass" element={<PassDesk />} />
          </Route>
          <Route path="/faculty" element={<FacultyLayout />}>
            <Route index element={<FacultyHome />} />
            <Route path="batches/:id" element={<BatchPage back="/faculty" />} />
            <Route path="work" element={<WorkPage />} />
            <Route path="profile" element={<FacultyProfilePage />} />
          </Route>
          <Route path="/lab" element={<LabScreen />} />
        </Routes>
      </Suspense>
    </BrowserRouter>
  );
}

export default function App() {
  return (
    <MotionConfig reducedMotion="user">
      <AuthProvider>
        <CatalogProvider>
          <ModalProvider>
            <EnquiryProvider>
              <CompareProvider>
                <AppRoutes />
              </CompareProvider>
            </EnquiryProvider>
          </ModalProvider>
        </CatalogProvider>
      </AuthProvider>
    </MotionConfig>
  );
}
