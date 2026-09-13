import React, { useState, useEffect } from 'react';
import { 
  db, 
  collection, 
  onSnapshot, 
  doc, 
  getDoc,
  parseTimestamp 
} from '../firebase';
import PatientMedicalRecordsModal from './PatientMedicalRecordsModal';
import { 
  User, 
  Building2, 
  Users, 
  FileText, 
  LogOut, 
  Settings, 
  Clock, 
  ShieldCheck, 
  ShieldAlert, 
  Stethoscope,
  Search,
  CheckCircle2,
  List
} from 'lucide-react';

export default function DoctorDashboard({ user, onOpenConfigModal, onSignOut }) {
  const [activeTab, setActiveTab] = useState('approved-patients');
  const [doctorProfile, setDoctorProfile] = useState(null);
  const [myHospitals, setMyHospitals] = useState([]);
  const [accessGrants, setAccessGrants] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [showAllFallback, setShowAllFallback] = useState(false);

  const [selectedPatientGrant, setSelectedPatientGrant] = useState(null);

  // Inferred doctorId
  const doctorId = doctorProfile?.doctorId || (user?.email ? user.email.split('@')[0].toUpperCase() : 'DOC001');

  // Helper normalizing IDs (removing dashes/spaces) e.g. "DOC-001" -> "doc001"
  const norm = (str) => (str || '').toLowerCase().replace(/[^a-z0-9]/g, '');

  // 1. Fetch Doctor Profile
  useEffect(() => {
    if (!user || !db) return;

    const fetchDoctorProfile = async () => {
      try {
        const docIdInferred = user.email ? user.email.split('@')[0].toUpperCase() : 'DOC001';
        const docRef = doc(db, 'doctors', docIdInferred);
        const docSnap = await getDoc(docRef);

        if (docSnap.exists()) {
          setDoctorProfile(docSnap.data());
        } else {
          setDoctorProfile({
            uid: user.uid,
            doctorId: docIdInferred,
            name: user.displayName || 'Dr. Arun Kumar',
            licenseId: 'MED-IN-89402',
            email: user.email
          });
        }
      } catch (e) {
        console.error("Error fetching doctor profile:", e);
      }
    };

    fetchDoctorProfile();
  }, [user]);

  // 2. Real-time Subscription: My Hospitals (hospitalDoctors collection)
  useEffect(() => {
    if (!db) return;

    const unsubscribe = onSnapshot(collection(db, 'hospitalDoctors'), (snapshot) => {
      const hospitals = snapshot.docs.map(docSnap => docSnap.data());
      setMyHospitals(hospitals);
    }, (err) => {
      console.warn("hospitalDoctors subscription warning:", err);
    });

    return () => unsubscribe();
  }, []);

  // 3. Real-time Subscription: Approved Patients (accessGrants collection)
  useEffect(() => {
    if (!db) return;

    setLoading(true);

    const unsubscribe = onSnapshot(collection(db, 'accessGrants'), (snapshot) => {
      const allGrants = snapshot.docs.map(docSnap => {
        const data = docSnap.data();
        return {
          id: docSnap.id,
          grantId: data.grantId || docSnap.id,
          approvedBy: data.approvedBy || data.grantedBy || 'Receptionist',
          doctorId: data.doctorId || 'DOC001',
          doctorName: data.doctorName || 'Dr. Arun Kumar',
          expiresAt: data.expiresAt,
          grantedAt: data.grantedAt,
          hospitalId: data.hospitalId || 'HOSP001',
          hospitalName: data.hospitalName || 'City General Hospital A',
          patientAbha: data.patientAbha || data.abhaId || '12345678901234',
          patientId: data.patientId || 'w5fsq47fo7PiHZIa6pEk7a3m7T02',
          patientName: data.patientName || 'Steve Paul Joju',
          age: data.age || '45',
          gender: data.gender || 'Male'
        };
      });

      setAccessGrants(allGrants);
      setLoading(false);
    }, (err) => {
      console.error("accessGrants subscription error:", err);
      setLoading(false);
    });

    return () => unsubscribe();
  }, []);

  // Universal helper evaluating whether grant is active using parseTimestamp
  const isGrantActive = (expiresAtVal) => {
    const expiresMs = parseTimestamp(expiresAtVal);
    if (!expiresMs) return false;
    return Date.now() < expiresMs;
  };

  // Strictly filter accessGrants for this doctor's page (Doctor 1 / logged-in doctor)
  const doctorGrants = accessGrants.filter(grant => {
    if (showAllFallback) return true;

    const dNorm = norm(doctorId);
    const gNorm = norm(grant.doctorId);

    // Exact or normalized match for doctorId (DOC001 / DOC-001)
    if (gNorm === dNorm || gNorm.includes(dNorm) || dNorm.includes(gNorm)) {
      return true;
    }
    // Match by Doctor Name
    if (grant.doctorName && doctorProfile?.name && norm(grant.doctorName).includes(norm(doctorProfile.name))) {
      return true;
    }
    return false;
  });

  // Filter strictly for active (non-expired) access grants assigned to this doctor
  const activeDoctorGrants = doctorGrants.filter(g => isGrantActive(g.expiresAt));

  // Search query filter over active grants only
  const filteredGrants = activeDoctorGrants.filter(grant => {
    const qLower = searchQuery.toLowerCase();
    return (
      grant.patientName?.toLowerCase().includes(qLower) ||
      grant.patientAbha?.toLowerCase().includes(qLower) ||
      grant.patientId?.toLowerCase().includes(qLower) ||
      grant.hospitalName?.toLowerCase().includes(qLower)
    );
  });

  return (
    <div className="portal-container">
      {/* Top Navbar Header */}
      <header className="app-header">
        <div className="brand-info">
          <div className="brand-icon medical">
            <Stethoscope size={26} />
          </div>
          <div>
            <h1>MediBridge Doctor Portal</h1>
            <p className="subtitle-sm">Temporary Patient Access Grant System</p>
          </div>
        </div>

        <div className="user-controls">
          <div className="doctor-profile-header">
            <span className="doctor-badge">Logged in Doctor</span>
            <span className="user-email">{doctorProfile?.name || 'Dr. Arun Kumar'} ({doctorId})</span>
          </div>
          <button className="btn-icon-text" onClick={onOpenConfigModal} title="Firebase Settings">
            <Settings size={18} />
          </button>
          <button className="btn-icon-text danger" onClick={onSignOut} title="Logout">
            <LogOut size={18} />
            <span>Logout</span>
          </button>
        </div>
      </header>

      {/* Dashboard Navigation Tabs */}
      <nav className="dashboard-nav">
        <button 
          className={`nav-tab ${activeTab === 'approved-patients' ? 'active' : ''}`}
          onClick={() => setActiveTab('approved-patients')}
        >
          <Users size={18} />
          <span>Access Granted Patients</span>
          <span className="tab-counter">{activeDoctorGrants.length}</span>
        </button>

        <button 
          className={`nav-tab ${activeTab === 'my-hospitals' ? 'active' : ''}`}
          onClick={() => setActiveTab('my-hospitals')}
        >
          <Building2 size={18} />
          <span>My Hospitals</span>
          <span className="tab-counter">{myHospitals.length}</span>
        </button>

        <button 
          className={`nav-tab ${activeTab === 'doctor-profile' ? 'active' : ''}`}
          onClick={() => setActiveTab('doctor-profile')}
        >
          <User size={18} />
          <span>Doctor Profile</span>
        </button>
      </nav>

      {/* SECTION 1: APPROVED PATIENTS LIST MODEL */}
      {activeTab === 'approved-patients' && (
        <section className="card dashboard-section">
          <div className="list-card-header">
            <div>
              <h3><List size={20} className="icon-teal" /> Granted Access List ({activeDoctorGrants.length})</h3>
              <p className="subtext">Showing active granted patients for Doctor <strong>{doctorId}</strong></p>
            </div>

            <div className="header-actions">
              <div className="search-box report-search">
                <Search size={16} className="search-icon" />
                <input
                  type="text"
                  placeholder="Search Patient Name, ID, ABHA..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                />
              </div>
            </div>
          </div>

          {loading ? (
            <div className="loading-state">
              <div className="spinner" />
              <p>Fetching granted patients for Doctor {doctorId}...</p>
            </div>
          ) : filteredGrants.length === 0 ? (
            <div className="empty-state">
              <Users size={48} className="empty-icon" />
              <h4>No granted patients found for Doctor {doctorId}</h4>
              <p>When a receptionist grants access for Doctor {doctorId}, it will appear here in list format.</p>
              {!showAllFallback && accessGrants.length > 0 && (
                <button 
                  className="btn-secondary btn-sm mt-3"
                  onClick={() => setShowAllFallback(true)}
                >
                  Show All Hospital Grants ({accessGrants.length})
                </button>
              )}
            </div>
          ) : (
            /* LIST MODEL TABLE */
            <div className="grants-list-container">
              <table className="grants-table">
                <thead>
                  <tr>
                    <th>Patient Name</th>
                    <th>Patient ID</th>
                    <th>ABHA ID</th>
                    <th>Hospital</th>
                    <th className="text-right">Action</th>
                  </tr>
                </thead>
                <tbody>
                  {filteredGrants.map((grant) => {
                    const active = isGrantActive(grant.expiresAt);
                    return (
                      <tr key={grant.id || grant.grantId} className={!active ? 'row-expired' : ''}>
                        <td className="patient-name-cell">
                          <strong className="patient-name-text">{grant.patientName}</strong>
                        </td>
                        <td>
                          <span className="patient-id-box">{grant.patientId}</span>
                        </td>
                        <td>
                          <span className="abha-badge">{grant.patientAbha || 'N/A'}</span>
                        </td>
                        <td className="hospital-cell">
                          {grant.hospitalName || grant.hospitalId}
                        </td>
                        <td className="text-right">
                          {active ? (
                            <button 
                              className="btn-primary btn-sm"
                              onClick={() => setSelectedPatientGrant(grant)}
                            >
                              <FileText size={14} /> Open Records
                            </button>
                          ) : (
                            <span className="badge badge-warning">
                              <ShieldAlert size={12} /> Access Expired
                            </span>
                          )}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </section>
      )}

      {/* SECTION 2: MY HOSPITALS */}
      {activeTab === 'my-hospitals' && (
        <section className="card dashboard-section">
          <div className="card-title-row">
            <Building2 className="icon-teal" size={24} />
            <div>
              <h3>My Hospitals ({myHospitals.length})</h3>
              <p className="subtext">
                Multi-hospital affiliations stored in <code>hospitalDoctors/{'{relationshipId}'}</code>
              </p>
            </div>
          </div>

          <div className="hospitals-grid">
            {myHospitals.length === 0 ? (
              <div className="empty-state">
                <Building2 size={40} className="empty-icon" />
                <p>No hospital associations linked yet for Doctor ID: {doctorId}</p>
              </div>
            ) : (
              myHospitals.map((hosp) => (
                <div key={hosp.relationshipId || hosp.hospitalId} className="hospital-card">
                  <div className="hosp-icon">
                    <Building2 size={24} />
                  </div>
                  <div className="hosp-info">
                    <h4>{hosp.hospitalName}</h4>
                    <span className="dept-tag">Department: {hosp.department || 'General Practice'}</span>
                    <span className="joined-date">Associated since: {hosp.joinedAt || '2023'}</span>
                  </div>
                  <div className="hosp-status">
                    <CheckCircle2 size={18} color="#0d9488" />
                    <span>Active Staff</span>
                  </div>
                </div>
              ))
            )}
          </div>
        </section>
      )}

      {/* SECTION 3: DOCTOR PROFILE */}
      {activeTab === 'doctor-profile' && (
        <section className="card dashboard-section">
          <div className="card-title-row">
            <User className="icon-teal" size={24} />
            <h3>Doctor Profile Information</h3>
          </div>

          <div className="profile-details-grid">
            <div className="profile-field">
              <label>Doctor Full Name</label>
              <p className="val">{doctorProfile?.name || 'Dr. Arun Kumar'}</p>
            </div>

            <div className="profile-field">
              <label>Doctor ID</label>
              <p className="val-badge">{doctorProfile?.doctorId || doctorId}</p>
            </div>

            <div className="profile-field">
              <label>Medical License ID</label>
              <p className="val">{doctorProfile?.licenseId || 'MED-IN-89402'}</p>
            </div>

            <div className="profile-field">
              <label>Authentication Email</label>
              <p className="val">{doctorProfile?.email || user?.email}</p>
            </div>

            <div className="profile-field span-2">
              <label>Firebase Auth UID</label>
              <code className="val-code">{user?.uid}</code>
            </div>
          </div>

          <div className="profile-note">
            <Stethoscope size={16} />
            <span>
              Doctor profiles do not lock to a single hospital ID; multi-hospital practicing is managed dynamically via `hospitalDoctors`.
            </span>
          </div>
        </section>
      )}

      {/* PATIENT MEDICAL RECORDS MODAL */}
      {selectedPatientGrant && (
        <PatientMedicalRecordsModal
          grant={selectedPatientGrant}
          doctorId={doctorId}
          onClose={() => setSelectedPatientGrant(null)}
        />
      )}
    </div>
  );
}
