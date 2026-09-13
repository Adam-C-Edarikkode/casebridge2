import { initializeApp, getApps, getApp } from 'firebase/app';
import { 
  getAuth, 
  signInWithEmailAndPassword, 
  createUserWithEmailAndPassword, 
  signOut, 
  GoogleAuthProvider, 
  signInWithPopup 
} from 'firebase/auth';
import { 
  getFirestore, 
  collection, 
  onSnapshot, 
  addDoc, 
  setDoc,
  deleteDoc, 
  doc, 
  getDoc,
  getDocs,
  updateDoc, 
  serverTimestamp,
  query,
  where,
  orderBy 
} from 'firebase/firestore';

const defaultFirebaseConfig = {
  apiKey: import.meta.env.VITE_FIREBASE_API_KEY || "AIzaSyBEE8KQe_ci0_65V1NPEfo7RmGYYVLS6X8",
  authDomain: import.meta.env.VITE_FIREBASE_AUTH_DOMAIN || "casebridge-54caf.firebaseapp.com",
  projectId: import.meta.env.VITE_FIREBASE_PROJECT_ID || "casebridge-54caf",
  storageBucket: import.meta.env.VITE_FIREBASE_STORAGE_BUCKET || "casebridge-54caf.firebasestorage.app",
  messagingSenderId: import.meta.env.VITE_FIREBASE_MESSAGING_SENDER_ID || "826317731315",
  appId: import.meta.env.VITE_FIREBASE_APP_ID || "1:826317731315:web:25ee67b84c188ee687ce86"
};

export const getSavedConfig = () => {
  const saved = localStorage.getItem('firebase_config');
  if (saved) {
    try {
      return JSON.parse(saved);
    } catch (e) {
      console.error("Failed to parse saved Firebase config", e);
    }
  }
  return defaultFirebaseConfig;
};

export const isConfigValid = (config) => {
  return Boolean(config && config.apiKey && config.projectId);
};

let app;
let auth;
let db;

const currentConfig = getSavedConfig();

if (isConfigValid(currentConfig)) {
  try {
    app = getApps().length > 0 ? getApp() : initializeApp(currentConfig);
    auth = getAuth(app);
    db = getFirestore(app);
  } catch (err) {
    console.warn("Firebase initialization error:", err);
  }
}

// Universal timestamp parser handling Firestore Timestamps ({seconds}, .toDate()), ISO strings, and numbers
export const parseTimestamp = (val) => {
  if (!val) return 0;
  if (typeof val === 'number') return val;
  if (typeof val === 'string') {
    const p = new Date(val).getTime();
    return isNaN(p) ? 0 : p;
  }
  if (typeof val === 'object') {
    if (typeof val.toDate === 'function') {
      return val.toDate().getTime();
    }
    if (typeof val.seconds === 'number') {
      return val.seconds * 1000;
    }
    if (typeof val._seconds === 'number') {
      return val._seconds * 1000;
    }
  }
  return 0;
};

// Convert Doctor ID (e.g. DOC-101) to auth email
export const doctorIdToEmail = (doctorId) => {
  const cleanId = doctorId.trim().toLowerCase().replace(/[^a-z0-9_-]/g, '');
  return `${cleanId}@casebridge.hospital`;
};

// Seed sample records with exact schema provided by user
export const seedSampleDoctorData = async (uid, doctorId = 'DOC-101', doctorName = 'Dr. Arun Kumar') => {
  if (!db) return;

  const now = new Date();
  const valid24h = new Date(now.getTime() + 24 * 60 * 60 * 1000);
  const expired1hAgo = new Date(now.getTime() - 60 * 60 * 1000);

  // 1. Doctor Document
  await setDoc(doc(db, 'doctors', doctorId), {
    uid: uid,
    doctorId: doctorId,
    name: doctorName,
    licenseId: 'MED-IN-89402',
    email: doctorIdToEmail(doctorId),
    updatedAt: serverTimestamp()
  }, { merge: true });

  // 2. Hospital Doctors (Multi-hospital associations)
  const rel1 = `rel_${doctorId}_hosp1`;
  const rel2 = `rel_${doctorId}_hosp2`;
  const rel3 = `rel_${doctorId}_hosp3`;

  await setDoc(doc(db, 'hospitalDoctors', rel1), {
    relationshipId: rel1,
    doctorId: doctorId,
    hospitalId: 'HOSP001',
    hospitalName: 'City General Hospital A',
    department: 'Cardiology',
    joinedAt: '2023-01-15'
  });

  await setDoc(doc(db, 'hospitalDoctors', rel2), {
    relationshipId: rel2,
    doctorId: doctorId,
    hospitalId: 'HOSP002',
    hospitalName: 'ABC Hospital',
    department: 'General Medicine',
    joinedAt: '2023-06-10'
  });

  await setDoc(doc(db, 'hospitalDoctors', rel3), {
    relationshipId: rel3,
    doctorId: doctorId,
    hospitalId: 'HOSP003',
    hospitalName: 'Metro Health Center',
    department: 'Emergency & Trauma',
    joinedAt: '2024-02-01'
  });

  // 3. Patients
  const patient1Id = 'PAT-501';
  const patient2Id = 'PAT-502';
  const patient3Id = 'PAT-503';

  await setDoc(doc(db, 'patients', patient1Id), {
    patientId: patient1Id,
    name: 'Rajesh Sharma',
    age: 45,
    gender: 'Male',
    patientAbha: 'ABHA-9821-4401-2091',
    contact: '+91 98765 43210'
  });

  await setDoc(doc(db, 'patients', patient2Id), {
    patientId: patient2Id,
    name: 'Priya Patel',
    age: 32,
    gender: 'Female',
    patientAbha: 'ABHA-1204-8832-9012',
    contact: '+91 98123 45678'
  });

  await setDoc(doc(db, 'patients', patient3Id), {
    patientId: patient3Id,
    name: 'Suresh Verma',
    age: 58,
    gender: 'Male',
    patientAbha: 'ABHA-5541-9920-1188',
    contact: '+91 97654 32109'
  });

  // 4. Access Grants issued by Receptionist (Matching user's exact schema)
  // Grant 1: Active 24h grant
  const grant1Id = `grant_${doctorId}_${patient1Id}`;
  await setDoc(doc(db, 'accessGrants', grant1Id), {
    approvedBy: 'Receptionist - Anita M.',
    doctorId: doctorId,
    doctorName: doctorName,
    expiresAt: valid24h.toISOString(),
    grantedAt: now.toISOString(),
    hospitalId: 'HOSP001',
    hospitalName: 'City General Hospital A',
    patientAbha: 'ABHA-9821-4401-2091',
    patientId: patient1Id,
    patientName: 'Rajesh Sharma',
    age: 45,
    gender: 'Male'
  });

  // Grant 2: Active 24h grant
  const grant2Id = `grant_${doctorId}_${patient2Id}`;
  await setDoc(doc(db, 'accessGrants', grant2Id), {
    approvedBy: 'Receptionist - Vikram S.',
    doctorId: doctorId,
    doctorName: doctorName,
    expiresAt: valid24h.toISOString(),
    grantedAt: now.toISOString(),
    hospitalId: 'HOSP002',
    hospitalName: 'ABC Hospital',
    patientAbha: 'ABHA-1204-8832-9012',
    patientId: patient2Id,
    patientName: 'Priya Patel',
    age: 32,
    gender: 'Female'
  });

  // Grant 3: Expired grant
  const grant3Id = `grant_${doctorId}_${patient3Id}`;
  await setDoc(doc(db, 'accessGrants', grant3Id), {
    approvedBy: 'Receptionist - Anita M.',
    doctorId: doctorId,
    doctorName: doctorName,
    expiresAt: expired1hAgo.toISOString(),
    grantedAt: new Date(now.getTime() - 25 * 60 * 60 * 1000).toISOString(),
    hospitalId: 'HOSP001',
    hospitalName: 'City General Hospital A',
    patientAbha: 'ABHA-5541-9920-1188',
    patientId: patient3Id,
    patientName: 'Suresh Verma',
    age: 58,
    gender: 'Male'
  });

  // 5. Medical Reports
  await setDoc(doc(db, 'medicalReports', `rep_${patient1Id}_1`), {
    reportId: `rep_${patient1Id}_1`,
    patientId: patient1Id,
    title: 'Coronary Angiogram & Lipid Profile',
    category: 'Cardiology',
    hospitalName: 'City General Hospital A',
    doctorName: doctorName,
    description: 'Patient evaluated for chest tightness. BP: 130/85 mmHg. Total Cholesterol: 215 mg/dL, Triglycerides: 160 mg/dL. ECG indicates mild ischemia during treadmill test. Recommended Statin therapy and 3-week follow up.',
    createdAt: new Date().toLocaleDateString()
  });

  await setDoc(doc(db, 'medicalReports', `rep_${patient3Id}_1`), {
    reportId: `rep_${patient3Id}_1`,
    patientId: patient3Id,
    title: 'Lumbar Spine X-Ray & MRI Findings',
    category: 'Orthopedics',
    hospitalName: 'City General Hospital A',
    doctorName: doctorName,
    description: 'MRI reveals mild disc protrusion at L4-L5 level with neural foraminal narrowing. Patient advised physical therapy and postural posture modification.',
    createdAt: new Date().toLocaleDateString()
  });
};

export { app, auth, db };
export { 
  signInWithEmailAndPassword, 
  createUserWithEmailAndPassword, 
  signOut, 
  GoogleAuthProvider, 
  signInWithPopup,
  collection, 
  onSnapshot, 
  addDoc, 
  setDoc,
  deleteDoc, 
  doc, 
  getDoc,
  getDocs,
  updateDoc, 
  serverTimestamp,
  query,
  where,
  orderBy 
};
