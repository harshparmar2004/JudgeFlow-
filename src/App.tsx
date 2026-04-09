/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useEffect, Suspense, lazy } from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { useStore } from './store/useStore';
import Layout from './components/Layout';
import { ErrorBoundary } from './components/ErrorBoundary';
import { PublicRegistration } from './pages/PublicRegistration';

// Lazy load pages
const Login = lazy(() => import('./pages/Login'));
const AdminOverview = lazy(() => import('./pages/admin/Overview'));
const AdminTeams = lazy(() => import('./pages/admin/Teams'));
const AdminConfig = lazy(() => import('./pages/admin/Config'));
const AdminUsers = lazy(() => import('./pages/admin/Users'));
const JudgeScoring = lazy(() => import('./pages/JudgeScoring'));
const Leaderboard = lazy(() => import('./pages/Leaderboard'));
const TeamResults = lazy(() => import('./pages/TeamResults'));
const Timer = lazy(() => import('./pages/Timer'));

function LoadingFallback() {
  return (
    <div className="flex-1 flex items-center justify-center h-full min-h-[50vh]">
      <div className="w-8 h-8 border-4 border-neutral-200 dark:border-neutral-800 border-t-neutral-900 dark:border-t-white rounded-full animate-spin" />
    </div>
  );
}

function ProtectedRoute({ children, allowedRole }: { children: React.ReactNode, allowedRole?: 'admin' | 'judge' }) {
  const currentUser = useStore((state) => state.currentUser);
  const isAuthReady = useStore((state) => state.isAuthReady);
  
  if (!isAuthReady) {
    return (
      <div className="min-h-screen bg-neutral-50 dark:bg-neutral-950 flex items-center justify-center">
        <div className="w-8 h-8 border-4 border-neutral-200 dark:border-neutral-800 border-t-neutral-900 dark:border-t-white rounded-full animate-spin" />
      </div>
    );
  }

  if (!currentUser) return <Navigate to="/login" replace />;
  
  if (currentUser.role === 'pending' || currentUser.role === 'rejected') {
    return <Navigate to="/login" replace />;
  }

  if (allowedRole && currentUser.role !== allowedRole) {
    return <Navigate to={currentUser.role === 'admin' ? '/admin' : '/judge'} replace />;
  }
  
  return <>{children}</>;
}

export default function App() {
  const isDarkMode = useStore((state) => state.isDarkMode);

  useEffect(() => {
    if (isDarkMode) {
      document.documentElement.classList.add('dark');
    } else {
      document.documentElement.classList.remove('dark');
    }
  }, [isDarkMode]);

  return (
    <ErrorBoundary>
      <BrowserRouter>
        <Suspense fallback={<LoadingFallback />}>
          <Routes>
            <Route path="/login" element={<Login />} />
            <Route path="/register/:eventId" element={<PublicRegistration />} />
            
            <Route path="/" element={<Layout />}>
              <Route index element={<Navigate to="/login" replace />} />
              
              <Route path="admin" element={
                <ProtectedRoute allowedRole="admin">
                  <AdminOverview />
                </ProtectedRoute>
              } />
              <Route path="admin/teams" element={
                <ProtectedRoute allowedRole="admin">
                  <AdminTeams />
                </ProtectedRoute>
              } />
              <Route path="admin/users" element={
                <ProtectedRoute allowedRole="admin">
                  <AdminUsers />
                </ProtectedRoute>
              } />
              <Route path="admin/config" element={
                <ProtectedRoute allowedRole="admin">
                  <AdminConfig />
                </ProtectedRoute>
              } />
              
              <Route path="judge" element={
                <ProtectedRoute allowedRole="judge">
                  <JudgeScoring />
                </ProtectedRoute>
              } />
              
              <Route path="leaderboard" element={<Leaderboard />} />
              <Route path="results" element={<TeamResults />} />
              <Route path="timer" element={<Timer />} />
            </Route>
          </Routes>
        </Suspense>
      </BrowserRouter>
    </ErrorBoundary>
  );
}
