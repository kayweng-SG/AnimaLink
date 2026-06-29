import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import AuthGuard from '@/components/auth/AuthGuard';
import AppShell from '@/layouts/AppShell';
import AssessmentPage from '@/pages/AssessmentPage';
import DashboardPage from '@/pages/DashboardPage';
import LoginPage from '@/pages/LoginPage';
import ProfilePage from '@/pages/ProfilePage';
import TrackHubPage from '@/pages/TrackHubPage';
import MoodTrackerPage from '@/pages/track/MoodTrackerPage';
import PlayTrackerPage from '@/pages/track/PlayTrackerPage';
import PoopTrackerPage from '@/pages/track/PoopTrackerPage';
import WakeTrackerPage from '@/pages/track/WakeTrackerPage';
import WalkTrackerPage from '@/pages/track/WalkTrackerPage';

export default function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/login" element={<LoginPage />} />

        <Route element={<AppShell />}>
          <Route element={<AuthGuard />}>
            <Route path="/" element={<DashboardPage />} />
            <Route path="/track" element={<TrackHubPage />} />
            <Route path="/track/poop" element={<PoopTrackerPage />} />
            <Route path="/track/walk" element={<WalkTrackerPage />} />
            <Route path="/track/play" element={<PlayTrackerPage />} />
            <Route path="/track/wake" element={<WakeTrackerPage />} />
            <Route path="/track/mood" element={<MoodTrackerPage />} />
            <Route path="/assessment" element={<AssessmentPage />} />
            <Route path="/profile" element={<ProfilePage />} />
          </Route>
        </Route>

        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </BrowserRouter>
  );
}
