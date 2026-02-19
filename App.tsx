
import React, { useState, useEffect } from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { Onboarding } from './src/pages/Onboarding';
import { Dashboard } from './src/pages/Dashboard';
import { farmingApi } from './services/api';
import { LoadingSpinner } from './components/LoadingSpinner';

import { seedFirestore } from './src/lib/seedFirestore';
import { Toaster } from 'sonner';


// Simple Profile Guard
const ProfileGuard: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [hasProfile, setHasProfile] = useState<boolean | null>(null);

  useEffect(() => {
    // Small delay to ensure DB write is consistent if coming from onboarding
    setTimeout(() => {
      farmingApi.checkUserProfileExists("default_user")
        .then(exists => setHasProfile(exists))
        .catch(() => setHasProfile(false));
    }, 500);
  }, []);

  if (hasProfile === null) {
    return <div className="min-h-screen flex items-center justify-center bg-stone-50 dark:bg-slate-900"><LoadingSpinner /></div>;
  }

  return hasProfile ? <>{children}</> : <Navigate to="/onboarding" replace />;
};

const App: React.FC = () => {
  useEffect(() => {
    seedFirestore();
  }, []);

  return (
    <BrowserRouter>
      <Toaster position="top-center" richColors />
      <Routes>
        <Route path="/onboarding" element={<Onboarding />} />
        <Route
          path="/"
          element={
            <ProfileGuard>
              <Dashboard />
            </ProfileGuard>
          }
        />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </BrowserRouter>
  );
};

export default App;
