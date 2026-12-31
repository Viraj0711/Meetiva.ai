import { Suspense, lazy } from 'react';
import { Navigate, Outlet, Route, Routes } from 'react-router-dom';
import { isAuthenticated } from '@/lib/auth';

const Landing = lazy(() => import('@/pages/Landing'));
const Login = lazy(() => import('@/pages/Login'));
const Register = lazy(() => import('@/pages/Register'));
const MainLayout = lazy(() => import('@/components/layout/MainLayout'));
const Dashboard = lazy(() => import('@/pages/Dashboard'));
const Meetings = lazy(() => import('@/pages/Meetings'));
const MeetingDetail = lazy(() => import('@/pages/MeetingDetail'));
const Tasks = lazy(() => import('@/pages/Tasks'));
const Workspace = lazy(() => import('@/pages/Workspace'));
const Settings = lazy(() => import('@/pages/Settings'));

function ProtectedRoute() {
  if (!isAuthenticated()) {
    return <Navigate to="/login" replace />;
  }
  return <Outlet />;
}

export const routes = (
  <Routes>
    <Route path="/" element={<Suspense fallback={null}><Landing /></Suspense>} />
    <Route path="/login" element={<Suspense fallback={null}><Login /></Suspense>} />
    <Route path="/register" element={<Suspense fallback={null}><Register /></Suspense>} />
    <Route element={<ProtectedRoute />}>
      <Route element={<MainLayout />}>
        <Route path="/dashboard" element={<Suspense fallback={null}><Dashboard /></Suspense>} />
        <Route path="/meetings" element={<Suspense fallback={null}><Meetings /></Suspense>} />
        <Route path="/meetings/:id" element={<Suspense fallback={null}><MeetingDetail /></Suspense>} />
        <Route path="/tasks" element={<Suspense fallback={null}><Tasks /></Suspense>} />
        <Route path="/workspace" element={<Suspense fallback={null}><Workspace /></Suspense>} />
        <Route path="/settings" element={<Suspense fallback={null}><Settings /></Suspense>} />
      </Route>
    </Route>
  </Routes>
);
