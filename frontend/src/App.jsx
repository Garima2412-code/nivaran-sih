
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

import StaffDashboard from './pages/staff/StaffDashboard';
import StaffGrievancesPage from './pages/staff/StaffGrievancesPage';
import StaffDepartmentsPage from './pages/staff/StaffDepartmentsPage';
import AdminDepartmentHeadsPage from './pages/staff/AdminDepartmentHeadsPage';

import DepartmentDashboard from './pages/department/DepartmentDashboard';
import DepartmentComplaintsPage from './pages/department/DepartmentComplaintsPage';
import DepartmentAnalyticsPage from './pages/department/DepartmentAnalyticsPage';
import DepartmentMapPage from './pages/department/DepartmentMapPage';
import DepartmentUpdatesPage from './pages/department/DepartmentUpdatesPage';
import DepartmentNotificationsPage from './pages/department/DepartmentNotificationsPage';
import DepartmentProfilePage from './pages/department/DepartmentProfilePage';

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
        </Route>

        {/* Admin Workspace */}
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
          <Route path="department-heads" element={<AdminDepartmentHeadsPage />} />
        </Route>

        {/* Department Head Workspace */}
        <Route
          path="/department"
          element={
            <ProtectedRoute allowedRoles={['department_head']}>
              <WorkspaceLayout />
            </ProtectedRoute>
          }
        >
          <Route index element={<DepartmentDashboard />} />
          <Route path="complaints" element={<DepartmentComplaintsPage mode="all" />} />
          <Route path="pending" element={<DepartmentComplaintsPage mode="pending" />} />
          <Route path="high-priority" element={<DepartmentComplaintsPage mode="high-priority" />} />
          <Route path="resolved" element={<DepartmentComplaintsPage mode="resolved" />} />
          <Route path="grievances/:id" element={<GrievanceDetailPage />} />
          <Route path="analytics" element={<DepartmentAnalyticsPage />} />
          <Route path="map" element={<DepartmentMapPage />} />
          <Route path="updates" element={<DepartmentUpdatesPage />} />
          <Route path="notifications" element={<DepartmentNotificationsPage />} />
          <Route path="profile" element={<DepartmentProfilePage />} />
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
