import React from 'react';
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { AuthProvider, useAuth } from './contexts/AuthContext';
import { LanguageProvider } from './contexts/LanguageContext';
import { PublicLayout } from './layouts/PublicLayout';

import { PublicHomePage } from './pages/public/PublicHomePage';
import { AboutPage } from './pages/public/AboutPage';
import { CoursesPage } from './pages/public/CoursesPage';
import { ResourcesPage } from './pages/public/ResourcesPage';
import { ContactPage } from './pages/public/ContactPage';
import {
  AppInstallPage,
  PublicTypingPracticePage,
  StudentLoginPage,
  VerifyCertificatePage,
} from './pages/public/PublicUtilityPages';

import {
  StudentClassPage,
  StudentDailyTestPage,
  StudentDashboardPage,
  StudentTypingPracticePage,
} from './pages/student/StudentCorePages';
import {
  StudentAttendancePage,
  StudentDiaryPage,
  StudentFeesPage,
  StudentLearningPage,
  StudentPerformancePage,
  StudentPortfolioPage,
  StudentTypingCoursePage,
} from './pages/student/StudentSecondaryPages';

import { AdminDashboardPage, AdminLoginPage } from './pages/admin/AdminAuthAndDashPages';
import { AdminAiAssistantPage } from './pages/admin/AdminAiAssistantPage';
import {
  AdminAttendancePage,
  AdminCoursesPage,
  AdminStudentsPage,
} from './pages/admin/AdminManagementPages';
import {
  AdminAssessmentsPage,
  AdminContentPage,
  AdminFeesPage,
  AdminReportsPage,
} from './pages/admin/AdminOperationsPages';

const RequireStudent: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { user, loadingBootstrap } = useAuth();
  if (loadingBootstrap) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center p-gutter-lg text-navy">
        Verifying session...
      </div>
    );
  }
  if (!user || user.role !== 'student') {
    return <Navigate to="/student/login" replace />;
  }
  return <>{children}</>;
};

const RequireAdmin: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { user, loadingBootstrap } = useAuth();
  if (loadingBootstrap) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center p-gutter-lg text-navy">
        Verifying admin session...
      </div>
    );
  }
  if (!user || (user.role !== 'super_admin' && user.role !== 'batch_admin')) {
    return <Navigate to="/admin/login" replace />;
  }
  return <>{children}</>;
};

export default function App() {
  return (
    <BrowserRouter>
      <LanguageProvider>
        <AuthProvider>
          <Routes>
            {/* Public Routes (Screens 01-08 & 20) */}
            <Route path="/" element={<PublicLayout><PublicHomePage /></PublicLayout>} />
            <Route path="/about" element={<PublicLayout><AboutPage /></PublicLayout>} />
            <Route path="/courses" element={<PublicLayout><CoursesPage /></PublicLayout>} />
            <Route path="/resources" element={<PublicLayout><ResourcesPage /></PublicLayout>} />
            <Route path="/contact" element={<PublicLayout><ContactPage /></PublicLayout>} />
            <Route path="/student/login" element={<PublicLayout><StudentLoginPage /></PublicLayout>} />
            <Route path="/verify" element={<PublicLayout><VerifyCertificatePage /></PublicLayout>} />
            <Route path="/verify/:verificationCode" element={<PublicLayout><VerifyCertificatePage /></PublicLayout>} />
            <Route path="/typing-practice" element={<PublicLayout><PublicTypingPracticePage /></PublicLayout>} />
            <Route path="/app-install" element={<PublicLayout><AppInstallPage /></PublicLayout>} />
            <Route path="/offline" element={<PublicLayout><AppInstallPage /></PublicLayout>} />

            {/* Student Portal Routes (Screens 09-19) */}
            <Route path="/student" element={<RequireStudent><StudentDashboardPage /></RequireStudent>} />
            <Route path="/student/class" element={<RequireStudent><StudentClassPage /></RequireStudent>} />
            <Route path="/student/typing-practice" element={<RequireStudent><StudentTypingPracticePage /></RequireStudent>} />
            <Route path="/student/daily-test" element={<RequireStudent><StudentDailyTestPage /></RequireStudent>} />
            <Route path="/student/typing-course" element={<RequireStudent><StudentTypingCoursePage /></RequireStudent>} />
            <Route path="/student/learning" element={<RequireStudent><StudentLearningPage /></RequireStudent>} />
            <Route path="/student/diary" element={<RequireStudent><StudentDiaryPage /></RequireStudent>} />
            <Route path="/student/performance" element={<RequireStudent><StudentPerformancePage /></RequireStudent>} />
            <Route path="/student/portfolio" element={<RequireStudent><StudentPortfolioPage /></RequireStudent>} />
            <Route path="/student/fees" element={<RequireStudent><StudentFeesPage /></RequireStudent>} />
            <Route path="/student/attendance" element={<RequireStudent><StudentAttendancePage /></RequireStudent>} />

            {/* Admin Panel Routes (Screens 21-30) */}
            <Route path="/admin/login" element={<AdminLoginPage />} />
            <Route path="/admin" element={<RequireAdmin><AdminDashboardPage /></RequireAdmin>} />
            <Route path="/admin/ai" element={<RequireAdmin><AdminAiAssistantPage /></RequireAdmin>} />
            <Route path="/admin/students" element={<RequireAdmin><AdminStudentsPage /></RequireAdmin>} />
            <Route path="/admin/attendance" element={<RequireAdmin><AdminAttendancePage /></RequireAdmin>} />
            <Route path="/admin/courses" element={<RequireAdmin><AdminCoursesPage /></RequireAdmin>} />
            <Route path="/admin/assessments" element={<RequireAdmin><AdminAssessmentsPage /></RequireAdmin>} />
            <Route path="/admin/fees" element={<RequireAdmin><AdminFeesPage /></RequireAdmin>} />
            <Route path="/admin/reports" element={<RequireAdmin><AdminReportsPage /></RequireAdmin>} />
            <Route path="/admin/content" element={<RequireAdmin><AdminContentPage /></RequireAdmin>} />

            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
        </AuthProvider>
      </LanguageProvider>
    </BrowserRouter>
  );
}
