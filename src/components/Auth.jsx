import React, { useState } from 'react';
import { 
  auth, 
  db,
  signInWithEmailAndPassword, 
  createUserWithEmailAndPassword,
  doctorIdToEmail,
  seedSampleDoctorData,
  doc,
  getDoc,
  setDoc
} from '../firebase';
import { LogIn, UserPlus, ShieldAlert, Sparkles, Key, Stethoscope, Building2, Lock, User } from 'lucide-react';

export default function Auth({ isConfigured, onOpenConfigModal }) {
  const [isSignUp, setIsSignUp] = useState(false);
  const [doctorId, setDoctorId] = useState('DOC-101');
  const [doctorName, setDoctorName] = useState('Dr. Arun Kumar');
  const [licenseId, setLicenseId] = useState('MED-IN-89402');
  const [password, setPassword] = useState('doctor123');
  
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const [seedSuccess, setSeedSuccess] = useState('');

  const handleLogin = async (e) => {
    e.preventDefault();
    setError('');
    setSeedSuccess('');

    if (!doctorId.trim() || !password.trim()) {
      setError('Please provide both Doctor ID and Password.');
      return;
    }

    const cleanDoctorId = doctorId.trim().toUpperCase();
    const email = doctorIdToEmail(cleanDoctorId);

    setLoading(true);

    try {
      if (isSignUp) {
        // Register new Doctor
        const userCredential = await createUserWithEmailAndPassword(auth, email, password);
        const uid = userCredential.user.uid;

        // Save Doctor profile in doctors/{doctorId}
        await setDoc(doc(db, 'doctors', cleanDoctorId), {
          uid: uid,
          doctorId: cleanDoctorId,
          name: doctorName.trim() || 'Dr. Medical Officer',
          licenseId: licenseId.trim() || 'MED-00000',
          email: email,
          createdAt: new Date().toISOString()
        });

        // Seed initial hospital associations & sample grants for instant testing
        await seedSampleDoctorData(uid, cleanDoctorId, doctorName.trim());
      } else {
        // Doctor Sign In
        let userCredential;
        try {
          userCredential = await signInWithEmailAndPassword(auth, email, password);
        } catch (signInErr) {
          // If user doesn't exist yet, try creating account automatically for demo ease
          if (signInErr.code === 'auth/user-not-found' || signInErr.code === 'auth/invalid-credential') {
            try {
              userCredential = await createUserWithEmailAndPassword(auth, email, password);
            } catch (createErr) {
              throw signInErr;
            }
          } else {
            throw signInErr;
          }
        }

        const uid = userCredential.user.uid;

        // Check if doctor profile exists, if not seed it
        const docRef = doc(db, 'doctors', cleanDoctorId);
        const docSnap = await getDoc(docRef);
        if (!docSnap.exists()) {
          await seedSampleDoctorData(uid, cleanDoctorId, doctorName);
        }
      }
    } catch (err) {
      console.error("Doctor Auth error:", err);
      let msg = err.message || 'Authentication failed.';
      if (err.code === 'auth/wrong-password' || err.code === 'auth/invalid-credential') {
        msg = 'Invalid password for Doctor ID: ' + cleanDoctorId;
      } else if (err.code === 'auth/email-already-in-use') {
        msg = 'Doctor ID ' + cleanDoctorId + ' is already registered. Please sign in.';
      }
      setError(msg);
    } finally {
      setLoading(false);
    }
  };

  const handleQuickSeedAndLogin = async () => {
    setDoctorId('DOC-101');
    setPassword('doctor123');
    setDoctorName('Dr. Arun Kumar');
    setLicenseId('MED-IN-89402');
    
    // Trigger submit directly
    setTimeout(() => {
      const formElement = document.getElementById('doctorAuthForm');
      if (formElement) formElement.dispatchEvent(new Event('submit', { cancelable: true, bubbles: true }));
    }, 100);
  };

  return (
    <div className="auth-card doctor-auth-card">
      <div className="auth-header">
        <div className="logo-badge medical">
          <Stethoscope size={36} color="#0d9488" />
        </div>
        <h2>Doctor Portal Authentication</h2>
        <p className="subtitle">
          {isSignUp 
            ? 'Create new Doctor Account profile in Firestore (`doctors/{doctorId}`)' 
            : 'Enter your Doctor ID & Password to access temporary patient grants'}
        </p>
      </div>

      {!isConfigured && (
        <div className="notice-banner warning">
          <ShieldAlert size={18} />
          <div className="notice-content">
            <strong>Firebase Project Setup Needed</strong>
            <p>Connect your Firebase project credentials to log in.</p>
          </div>
          <button className="btn-small-primary" onClick={onOpenConfigModal}>
            <Key size={14} /> Config
          </button>
        </div>
      )}

      {error && (
        <div className="notice-banner error">
          <ShieldAlert size={18} />
          <span>{error}</span>
        </div>
      )}

      {seedSuccess && (
        <div className="notice-banner success">
          <Sparkles size={18} />
          <span>{seedSuccess}</span>
        </div>
      )}

      <form id="doctorAuthForm" onSubmit={handleLogin} className="auth-form">
        <div className="form-group">
          <label htmlFor="doctorId"><User size={14} /> Doctor ID *</label>
          <input
            id="doctorId"
            type="text"
            placeholder="e.g. DOC-101"
            value={doctorId}
            onChange={(e) => setDoctorId(e.target.value.toUpperCase())}
            required
          />
        </div>

        {isSignUp && (
          <>
            <div className="form-group">
              <label htmlFor="doctorName"><Stethoscope size={14} /> Doctor Name *</label>
              <input
                id="doctorName"
                type="text"
                placeholder="e.g. Dr. Arun Kumar"
                value={doctorName}
                onChange={(e) => setDoctorName(e.target.value)}
                required
              />
            </div>

            <div className="form-group">
              <label htmlFor="licenseId"><Building2 size={14} /> Medical License ID *</label>
              <input
                id="licenseId"
                type="text"
                placeholder="e.g. MED-IN-89402"
                value={licenseId}
                onChange={(e) => setLicenseId(e.target.value)}
                required
              />
            </div>
          </>
        )}

        <div className="form-group">
          <label htmlFor="password"><Lock size={14} /> Password *</label>
          <input
            id="password"
            type="password"
            placeholder="••••••••"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            required
          />
        </div>

        <button type="submit" className="btn-primary btn-full" disabled={loading}>
          {loading ? (
            <div className="spinner-small" />
          ) : isSignUp ? (
            <>
              <UserPlus size={18} /> Register Doctor Profile
            </>
          ) : (
            <>
              <LogIn size={18} /> Doctor Sign In
            </>
          )}
        </button>
      </form>

      <div className="auth-footer">
        <p>
          {isSignUp ? 'Already registered?' : 'New Doctor Registration?'}{' '}
          <button 
            type="button" 
            className="btn-link" 
            onClick={() => {
              setIsSignUp(!isSignUp);
              setError('');
            }}
          >
            {isSignUp ? 'Sign In Here' : 'Create Profile'}
          </button>
        </p>
      </div>

      <div className="demo-section">
        <button type="button" className="btn-demo-mode" onClick={handleQuickSeedAndLogin} disabled={loading}>
          <Sparkles size={16} /> Auto-Login Demo Doctor (DOC-101) & Seed Data
        </button>
      </div>
    </div>
  );
}
