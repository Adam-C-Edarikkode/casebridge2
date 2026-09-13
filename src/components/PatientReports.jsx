import React, { useState, useEffect } from 'react';
import { 
  db, 
  collection, 
  onSnapshot, 
  addDoc, 
  deleteDoc, 
  doc, 
  serverTimestamp,
  query,
  orderBy
} from '../firebase';
import { 
  FileText, 
  Plus, 
  Trash2, 
  Search, 
  User, 
  CreditCard, 
  Stethoscope, 
  Calendar, 
  Database, 
  CloudOff, 
  LogOut, 
  Settings,
  Eye,
  X,
  AlertCircle,
  ClipboardList
} from 'lucide-react';

export default function PatientReports({ user, isDemo, isConfigured, onOpenConfigModal, onSignOut }) {
  const [reports, setReports] = useState([]);
  const [patientName, setPatientName] = useState('');
  const [patientId, setPatientId] = useState('');
  const [reportTitle, setReportTitle] = useState('');
  const [detailedReport, setDetailedReport] = useState('');
  
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedReport, setSelectedReport] = useState(null); // For viewing detailed report modal
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [dbConnected, setDbConnected] = useState(false);

  // Firestore subscription targeting collection named "list"
  useEffect(() => {
    if (isDemo || !isConfigured || !db) {
      const savedLocal = localStorage.getItem('demo_patient_reports');
      if (savedLocal) {
        try {
          setReports(JSON.parse(savedLocal));
        } catch (e) {
          setReports(getDefaultDemoReports());
        }
      } else {
        const defaults = getDefaultDemoReports();
        setReports(defaults);
        localStorage.setItem('demo_patient_reports', JSON.stringify(defaults));
      }
      setLoading(false);
      setDbConnected(false);
      return;
    }

    setLoading(true);
    setError(null);

    // Target collection "list"
    const listRef = collection(db, 'list');
    const q = query(listRef, orderBy('createdAt', 'desc'));

    const unsubscribe = onSnapshot(
      q,
      (snapshot) => {
        const fetched = snapshot.docs.map((docSnap) => {
          const data = docSnap.data();
          return {
            id: docSnap.id,
            name: data.name || data.patientName || 'Unknown Patient',
            patientId: data.patientId || data.id || 'N/A',
            title: data.title || data.reportTitle || 'General Report',
            detailedReport: data.detailedReport || data.report || 'No detailed clinical report provided.',
            doctorName: data.doctorName || 'Dr. Smith',
            createdAt: data.createdAt ? data.createdAt.toDate().toLocaleDateString('en-US', {
              year: 'numeric', month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit'
            }) : new Date().toLocaleDateString(),
          };
        });
        setReports(fetched);
        setLoading(false);
        setDbConnected(true);
      },
      (err) => {
        console.error("Firestore error reading 'list':", err);
        setError("Could not load reports from Firestore collection 'list'. Verify Firebase rules.");
        setLoading(false);
        setDbConnected(false);
      }
    );

    return () => unsubscribe();
  }, [isDemo, isConfigured]);

  const getDefaultDemoReports = () => [
    {
      id: 'demo-101',
      name: 'Sarah Jenkins',
      patientId: 'PT-8402',
      title: 'Annual Cardiovascular Assessment',
      detailedReport: 'Patient presented for annual cardiovascular checkup. BP: 122/78 mmHg, Resting Heart Rate: 68 bpm. ECG showed normal sinus rhythm. Lipid panel within healthy range. Recommended continuing daily low-sodium diet and 30-min moderate aerobic activity.',
      doctorName: user?.email || 'Dr. Alex Carter',
      createdAt: 'Sep 10, 2026, 10:30 AM'
    },
    {
      id: 'demo-102',
      name: 'Robert Vance',
      patientId: 'PT-3911',
      title: 'Post-Operative Orthopedic Recovery',
      detailedReport: 'Follow-up evaluation 4 weeks post right knee arthroscopy. Surgical incisions fully healed with no signs of infection or swelling. Flexion reached 115 degrees without pain. Approved for physical therapy Phase 2 weight-bearing exercises.',
      doctorName: user?.email || 'Dr. Alex Carter',
      createdAt: 'Sep 08, 2026, 02:15 PM'
    },
    {
      id: 'demo-103',
      name: 'Emily Zhang',
      patientId: 'PT-6190',
      title: 'Comprehensive Metabolic & Blood Panel',
      detailedReport: 'Fasting blood glucose level: 92 mg/dL. HbA1c: 5.4% (Normal). Thyroid stimulating hormone (TSH) within standard reference parameters (2.1 mIU/L). Vitamin D levels slightly low (22 ng/mL); prescribed 2,000 IU daily supplement.',
      doctorName: user?.email || 'Dr. Alex Carter',
      createdAt: 'Sep 05, 2026, 11:00 AM'
    }
  ];

  const handleAddReport = async (e) => {
    e.preventDefault();
    if (!patientName.trim() || !patientId.trim() || !reportTitle.trim() || !detailedReport.trim()) return;

    const newReportData = {
      name: patientName.trim(),
      patientId: patientId.trim(),
      title: reportTitle.trim(),
      detailedReport: detailedReport.trim(),
      doctorName: user?.email ? `Dr. ${user.email.split('@')[0]}` : 'Doctor',
    };

    if (isDemo || !isConfigured || !dbConnected) {
      const demoItem = {
        ...newReportData,
        id: 'demo-' + Date.now(),
        createdAt: new Date().toLocaleDateString('en-US', {
          year: 'numeric', month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit'
        })
      };
      const updated = [demoItem, ...reports];
      setReports(updated);
      localStorage.setItem('demo_patient_reports', JSON.stringify(updated));
      resetForm();
      return;
    }

    try {
      // Save directly to collection "list" as requested
      await addDoc(collection(db, 'list'), {
        ...newReportData,
        createdAt: serverTimestamp(),
      });
      resetForm();
    } catch (err) {
      console.error("Error adding document to 'list':", err);
      setError("Failed to add report to Firestore collection 'list': " + err.message);
    }
  };

  const resetForm = () => {
    setPatientName('');
    setPatientId('');
    setReportTitle('');
    setDetailedReport('');
  };

  const handleDeleteReport = async (id) => {
    if (!window.confirm("Are you sure you want to delete this patient report?")) return;

    if (isDemo || !isConfigured || !dbConnected) {
      const updated = reports.filter(r => r.id !== id);
      setReports(updated);
      localStorage.setItem('demo_patient_reports', JSON.stringify(updated));
      return;
    }

    try {
      await deleteDoc(doc(db, 'list', id));
    } catch (err) {
      console.error("Error deleting document from 'list':", err);
      setError("Failed to delete report: " + err.message);
    }
  };

  const filteredReports = reports.filter(r => {
    const queryLower = searchQuery.toLowerCase();
    return (
      r.name.toLowerCase().includes(queryLower) ||
      r.patientId.toLowerCase().includes(queryLower) ||
      r.title.toLowerCase().includes(queryLower)
    );
  });

  return (
    <div className="portal-container">
      {/* Top Navigation Bar */}
      <header className="app-header">
        <div className="brand-info">
          <div className="brand-icon medical">
            <Stethoscope size={26} />
          </div>
          <div>
            <h1>MediBridge</h1>
            <p className="subtitle-sm">Doctor Clinical Portal & Patient Reports</p>
          </div>
        </div>

        <div className="db-status-bar">
          {dbConnected ? (
            <span className="badge badge-success">
              <Database size={13} /> Firestore Live (`list` collection)
            </span>
          ) : (
            <span className="badge badge-warning">
              <CloudOff size={13} /> {isDemo ? 'Doctor Demo Session' : 'Offline Mode'}
            </span>
          )}
        </div>

        <div className="user-controls">
          <div className="user-profile doctor-profile">
            <span className="doctor-badge">Logged in Doctor:</span>
            <span className="user-email">{user?.email || 'Dr. Medical Staff'}</span>
          </div>
          <button className="btn-icon-text" onClick={onOpenConfigModal} title="Firebase API Config">
            <Settings size={18} />
          </button>
          <button className="btn-icon-text danger" onClick={onSignOut} title="Sign Out">
            <LogOut size={18} />
            <span>Sign Out</span>
          </button>
        </div>
      </header>

      {/* Main Clinical Dashboard */}
      <main className="portal-main">
        {error && (
          <div className="notice-banner error mb-4">
            <AlertCircle size={18} />
            <span>{error}</span>
          </div>
        )}

        {/* Create Patient Report Form */}
        {/* <section className="card add-report-card">
          <div className="card-title-row">
            <ClipboardList className="icon-teal" size={22} />
            <h3>Create New Patient Medical Report</h3>
          </div>

          <form onSubmit={handleAddReport} className="report-form">
            <div className="form-grid-2col">
              <div className="form-group">
                <label><User size={14} /> Patient Full Name *</label>
                <input
                  type="text"
                  placeholder="e.g. Eleanor Vance"
                  value={patientName}
                  onChange={(e) => setPatientName(e.target.value)}
                  required
                />
              </div>

              <div className="form-group">
                <label><CreditCard size={14} /> Patient ID / Medical Record No. *</label>
                <input
                  type="text"
                  placeholder="e.g. PT-9204"
                  value={patientId}
                  onChange={(e) => setPatientId(e.target.value)}
                  required
                />
              </div>
            </div>

            <div className="form-group mt-3">
              <label><FileText size={14} /> Report Title / Diagnosis *</label>
              <input
                type="text"
                placeholder="e.g. Post-Op Knee MRI Analysis, Blood Pressure Monitoring..."
                value={reportTitle}
                onChange={(e) => setReportTitle(e.target.value)}
                required
              />
            </div>

            <div className="form-group mt-3">
              <label><Stethoscope size={14} /> Detailed Clinical Report & Observations *</label>
              <textarea
                rows={4}
                placeholder="Write clinical findings, symptoms, diagnostic lab values, prescriptions, and recommended patient care steps..."
                value={detailedReport}
                onChange={(e) => setDetailedReport(e.target.value)}
                required
              />
            </div>

            <button type="submit" className="btn-primary mt-4">
              <Plus size={18} /> File Patient Report (Save to Firestore `list`)
            </button>
          </form>
        </section> */}

        {/* Reports Search & List Section */}
        <section className="card list-card">
          <div className="list-card-header">
            <div>
              <h3>Patient Medical Records ({reports.length})</h3>
              <p className="subtext">Collection: <code>list</code></p>
            </div>

            <div className="search-box report-search">
              <Search size={16} className="search-icon" />
              <input
                type="text"
                placeholder="Search by Patient Name, ID, or Title..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
              />
            </div>
          </div>

          {loading ? (
            <div className="loading-state">
              <div className="spinner" />
              <p>Fetching patient reports from Firestore collection "list"...</p>
            </div>
          ) : filteredReports.length === 0 ? (
            <div className="empty-state">
              <FileText size={48} className="empty-icon" />
              <h4>No patient reports found</h4>
              <p>
                {searchQuery 
                  ? 'No patient records match your search criteria.' 
                  : 'No medical reports filed yet. Use the form above to add a patient report.'}
              </p>
            </div>
          ) : (
            <div className="reports-grid">
              {filteredReports.map((report) => (
                <div key={report.id} className="report-item-card">
                  <div className="report-card-top">
                    <div className="patient-identity">
                      <span className="patient-name">{report.name}</span>
                      <span className="patient-id-badge">ID: {report.patientId}</span>
                    </div>
                    <button 
                      className="btn-delete" 
                      onClick={() => handleDeleteReport(report.id)}
                      title="Delete Report"
                    >
                      <Trash2 size={16} />
                    </button>
                  </div>

                  <h4 className="report-card-title">{report.title}</h4>

                  <p className="report-snippet">
                    {report.detailedReport.length > 130 
                      ? report.detailedReport.substring(0, 130) + '...' 
                      : report.detailedReport}
                  </p>

                  <div className="report-card-footer">
                    <span className="meta-item">
                      <Calendar size={13} /> {report.createdAt}
                    </span>
                    <button 
                      className="btn-secondary btn-sm"
                      onClick={() => setSelectedReport(report)}
                    >
                      <Eye size={14} /> View Full Report
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>
      </main>

      {/* Detailed Report View Modal */}
      {selectedReport && (
        <div className="modal-overlay" onClick={() => setSelectedReport(null)}>
          <div className="modal-card detailed-report-modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <div className="title-with-icon">
                <FileText className="icon-teal" size={24} />
                <h3>Detailed Medical Report</h3>
              </div>
              <button className="btn-icon" onClick={() => setSelectedReport(null)}>
                <X size={20} />
              </button>
            </div>

            <div className="modal-report-body">
              <div className="report-meta-box">
                <div className="meta-col">
                  <label>Patient Name</label>
                  <p className="val-highlight">{selectedReport.name}</p>
                </div>
                <div className="meta-col">
                  <label>Patient ID</label>
                  <p className="val-badge">{selectedReport.patientId}</p>
                </div>
                <div className="meta-col">
                  <label>Date Filed</label>
                  <p>{selectedReport.createdAt}</p>
                </div>
                <div className="meta-col">
                  <label>Attending Doctor</label>
                  <p>{selectedReport.doctorName}</p>
                </div>
              </div>

              <div className="report-section">
                <h4>Diagnosis / Report Title</h4>
                <p className="report-title-full">{selectedReport.title}</p>
              </div>

              <div className="report-section">
                <h4>Detailed Clinical Observations & Findings</h4>
                <div className="detailed-text-box">
                  {selectedReport.detailedReport}
                </div>
              </div>
            </div>

            <div className="modal-actions">
              <button className="btn-secondary" onClick={() => setSelectedReport(null)}>
                Close Report
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
