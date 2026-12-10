
import React from 'react';
import {
  BrowserRouter,
  Navigate,
  Route,
  Routes,
  useLocation
} from 'react-router-dom';

import { AnimatePresence, MotionConfig } from 'framer-motion';

import { AuthProvider } from './context/AuthContext';
import { LanguageProvider } from './context/LanguageContext';
import { NotificationProvider } from './context/NotificationContext';

import ProtectedRoute from './components/common/ProtectedRoute';

import PublicLayout from './layouts/PublicLayout';
import WorkspaceLayout from './layouts/WorkspaceLayout';

import LandingPage from './pages/public/LandingPage';
import TrackLookupPage from './pages/public/TrackLookupPage';

import LoginPage from './pages/auth/LoginPage';
import SignupPage from './pages/auth/SignupPage';

import CitizenDashboard from './pages/citizen/CitizenDashboard';
import LodgeGrievancePage from './pages/citizen/LodgeGrievancePage';
import MyGrievancesPage from './pages/citizen/MyGrievancesPage';
import GrievanceDetailPage from './pages/citizen/GrievanceDetailPage';
import NotificationsPage from './pages/citizen/NotificationsPage';
import ProfilePage from './pages/citizen/ProfilePage';

import StaffDashboard from './pages/staff/StaffDashboard';
import StaffGrievancesPage from './pages/staff/StaffGrievancesPage';
import StaffDepartmentsPage from './pages/staff/StaffDepartmentsPage';

function AnimatedRoutes() {
  const location = useLocation();

  return (
    <AnimatePresence mode="wait">
      <Routes location={location} key={location.pathname}>

        {/* Public Routes */}
        <Route element={<PublicLayout />}>
          <Route path="/" element={<LandingPage />} />
          <Route path="/track" element={<TrackLookupPage />} />
        </Route>

        {/* Auth Routes */}
        <Route path="/login" element={<LoginPage />} />
        <Route path="/signup" element={<SignupPage />} />

        {/* Citizen Workspace */}
        <Route
          path="/citizen"
          element={
            <ProtectedRoute allowedRoles={['citizen']}>
              <WorkspaceLayout />
            </ProtectedRoute>
          }
        >
          <Route index element={<CitizenDashboard />} />
          <Route path="lodge" element={<LodgeGrievancePage />} />
          <Route path="grievances" element={<MyGrievancesPage />} />
          <Route path="grievances/:id" element={<GrievanceDetailPage />} />
          <Route path="notifications" element={<NotificationsPage />} />
          <Route path="profile" element={<ProfilePage />} />
        </Route>

        {/* Officer & Admin Workspace */}
        <Route
          path="/staff"
          element={
            <ProtectedRoute allowedRoles={['officer', 'admin']}>
              <WorkspaceLayout />
            </ProtectedRoute>
          }
        >
          <Route index element={<StaffDashboard />} />
          <Route path="grievances" element={<StaffGrievancesPage />} />
          <Route path="grievances/:id" element={<GrievanceDetailPage />} />
          <Route path="departments" element={<StaffDepartmentsPage />} />
        </Route>

        {/* Fallback */}
        <Route path="*" element={<Navigate to="/" replace />} />

      </Routes>
    </AnimatePresence>
  );
}

export default function App() {
  return (
    <MotionConfig reducedMotion="user">
      <LanguageProvider>
        <AuthProvider>
          <NotificationProvider>
            <BrowserRouter>
              <AnimatedRoutes />
            </BrowserRouter>
          </NotificationProvider>
        </AuthProvider>
      </LanguageProvider>
    </MotionConfig>
  );
}
