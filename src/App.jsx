import React, { useState, useEffect } from 'react';
import { auth, isConfigValid, getSavedConfig, signOut } from './firebase';
import { onAuthStateChanged } from 'firebase/auth';
import Auth from './components/Auth';
import DoctorDashboard from './components/DoctorDashboard';
import FirebaseConfigModal from './components/FirebaseConfigModal';

export default function App() {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);
  const [isConfigModalOpen, setIsConfigModalOpen] = useState(false);

  const currentConfig = getSavedConfig();
  const isConfigured = isConfigValid(currentConfig);

  useEffect(() => {
    if (!isConfigured || !auth) {
      setLoading(false);
      return;
    }

    const unsubscribe = onAuthStateChanged(auth, (currentUser) => {
      setUser(currentUser);
      setLoading(false);
    });

    return () => unsubscribe();
  }, [isConfigured]);

  const handleSignOut = async () => {
    if (auth) {
      try {
        await signOut(auth);
        setUser(null);
      } catch (err) {
        console.error("Doctor sign out error:", err);
      }
    }
  };

  if (loading) {
    return (
      <div className="full-screen-loader">
        <div className="spinner-large" />
        <p>Loading Doctor Portal Session...</p>
      </div>
    );
  }

  return (
    <div className="app-root">
      {user ? (
        <DoctorDashboard
          user={user}
          onOpenConfigModal={() => setIsConfigModalOpen(true)}
          onSignOut={handleSignOut}
        />
      ) : (
        <Auth
          isConfigured={isConfigured}
          onOpenConfigModal={() => setIsConfigModalOpen(true)}
        />
      )}

      <FirebaseConfigModal
        isOpen={isConfigModalOpen}
        onClose={() => setIsConfigModalOpen(false)}
        onSaveSuccess={() => setIsConfigModalOpen(false)}
      />
    </div>
  );
}
