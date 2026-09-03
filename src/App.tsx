import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import AnalyticsBinder from '@/components/analytics/AnalyticsBinder';
import AuthGuard from '@/components/auth/AuthGuard';
import AppShell from '@/layouts/AppShell';
import AlertsPage from '@/pages/AlertsPage';
import AssessmentPage from '@/pages/AssessmentPage';
import AssessmentDetailPage from '@/pages/AssessmentDetailPage';
import AssessmentHistoryPage from '@/pages/AssessmentHistoryPage';
import ChatPage from '@/pages/ChatPage';
import HealthReportPage from '@/pages/HealthReportPage';
import DashboardPage from '@/pages/DashboardPage';
import ResetPasswordPage from '@/pages/ResetPasswordPage';
import LoginPage from '@/pages/LoginPage';
import InviteCaregiverPage from '@/pages/InviteCaregiverPage';
import ClosedPetRecordsPage from '@/pages/ClosedPetRecordsPage';
import PetsPage from '@/pages/PetsPage';
import PetsPreviewPage from '@/pages/PetsPreviewPage';
import PetsPreviewBrowserPage from '@/pages/PetsPreviewBrowserPage';
import ProfilePage from '@/pages/ProfilePage';
import ShareViewPage from '@/pages/ShareViewPage';
import BenchmarkPage from '@/pages/BenchmarkPage';
import TrendsPage from '@/pages/TrendsPage';
import StreakGuidePage from '@/pages/StreakGuidePage';
import TrackHubPage from '@/pages/TrackHubPage';
import MoodTrackerPage from '@/pages/track/MoodTrackerPage';
import PlayTrackerPage from '@/pages/track/PlayTrackerPage';
import PoopTrackerPage from '@/pages/track/PoopTrackerPage';
import WakeTrackerPage from '@/pages/track/WakeTrackerPage';
import WalkTrackerPage from '@/pages/track/WalkTrackerPage';

export default function App() {
  return (
    <BrowserRouter>
      <AnalyticsBinder />
      <Routes>
        <Route path="/login" element={<LoginPage />} />
        <Route path="/reset-password" element={<ResetPasswordPage />} />
        <Route path="/invite/:token" element={<InviteCaregiverPage />} />
        <Route path="/preview/pets/browser" element={<PetsPreviewBrowserPage />} />

        <Route element={<AppShell />}>
          <Route path="/preview/pets" element={<PetsPreviewPage />} />
          <Route path="/share/:token" element={<ShareViewPage />} />
          <Route element={<AuthGuard />}>
            <Route path="/" element={<DashboardPage />} />
            <Route path="/alerts" element={<AlertsPage />} />
            <Route path="/trends" element={<TrendsPage />} />
            <Route path="/benchmark" element={<BenchmarkPage />} />
            <Route path="/guide" element={<StreakGuidePage />} />
            <Route path="/track" element={<TrackHubPage />} />
            <Route path="/track/poop" element={<PoopTrackerPage />} />
            <Route path="/track/walk" element={<WalkTrackerPage />} />
            <Route path="/track/play" element={<PlayTrackerPage />} />
            <Route path="/track/wake" element={<WakeTrackerPage />} />
            <Route path="/track/mood" element={<MoodTrackerPage />} />
            <Route path="/assessment" element={<AssessmentPage />} />
            <Route path="/assessments" element={<AssessmentHistoryPage />} />
            <Route path="/assessments/:assessmentId" element={<AssessmentDetailPage />} />
            <Route path="/reports" element={<HealthReportPage />} />
            <Route path="/chat" element={<ChatPage />} />
            <Route path="/pets" element={<PetsPage />} />
            <Route path="/pets/:petId/records" element={<ClosedPetRecordsPage />} />
            <Route path="/profile" element={<ProfilePage />} />
          </Route>
        </Route>

        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </BrowserRouter>
  );
}
