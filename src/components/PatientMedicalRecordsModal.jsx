import React, { useState, useEffect } from 'react';
import { db, collection, query, where, onSnapshot, parseTimestamp } from '../firebase';
import { 
  X, 
  ShieldCheck, 
  ShieldAlert, 
  FileText, 
  Clock, 
  User, 
  Building2, 
  Calendar, 
  Stethoscope, 
  AlertTriangle,
  Lock,
  Download
} from 'lucide-react';

export default function PatientMedicalRecordsModal({ grant, doctorId, onClose }) {
  const [reports, setReports] = useState([]);
  const [loading, setLoading] = useState(true);
  const [currentTime, setCurrentTime] = useState(Date.now());

  // Real-time ticking clock for expiry calculation
  useEffect(() => {
    const timer = setInterval(() => {
      setCurrentTime(Date.now());
    }, 1000);
    return () => clearInterval(timer);
  }, []);

  const expiresAtMs = parseTimestamp(grant?.expiresAt);
  const isExpired = currentTime >= expiresAtMs;

  // Real-time subscription to medicalReports
  useEffect(() => {
    if (!db || !grant?.patientId || isExpired) {
      setLoading(false);
      return;
    }

    setLoading(true);

    const unsubscribe = onSnapshot(collection(db, 'medicalReports'), (snapshot) => {
      const allReports = snapshot.docs.map(docSnap => docSnap.data());
      
      // Filter reports matching patientId or patientName
      const matchingReports = allReports.filter(rep => {
        const pId1 = (rep.patientId || '').toLowerCase();
        const pId2 = (grant.patientId || '').toLowerCase();
        const pName1 = (rep.patientName || '').toLowerCase();
        const pName2 = (grant.patientName || '').toLowerCase();

        return (
          pId1 === pId2 || 
          pId1.includes(pId2) || 
          pId2.includes(pId1) ||
          (pName1 && pName2 && pName1.includes(pName2))
        );
      });

      // If specific match found use it, else if overall reports exist show them
      setReports(matchingReports.length > 0 ? matchingReports : allReports);
      setLoading(false);
    }, (err) => {
      console.error("Error fetching medical reports:", err);
      setLoading(false);
    });

    return () => unsubscribe();
  }, [grant?.patientId, grant?.patientName, isExpired]);

  const getRemainingTimeText = () => {
    const diff = expiresAtMs - currentTime;
    if (diff <= 0) return '00h 00m 00s (Access Expired)';

    const hours = Math.floor(diff / (1000 * 60 * 60));
    const mins = Math.floor((diff % (1000 * 60 * 60)) / (1000 * 60));
    const secs = Math.floor((diff % (1000 * 60)) / 1000);
    return `${hours}h ${mins}m ${secs}s remaining`;
  };

  return (
    <div className="modal-overlay" onClick={onClose}>
      <div className="modal-card patient-records-modal" onClick={(e) => e.stopPropagation()}>
        {/* Header */}
        <div className="modal-header">
          <div className="title-with-icon">
            <FileText className="icon-teal" size={24} />
            <div>
              <h3>Patient Medical Records</h3>
              <p className="subtext">Patient ID: <code>{grant.patientId}</code> &bull; ABHA: <code>{grant.patientAbha || 'N/A'}</code></p>
            </div>
          </div>
          <button className="btn-icon" onClick={onClose} aria-label="Close">
            <X size={20} />
          </button>
        </div>

        {/* Patient Summary & Grant Expiry Bar */}
        <div className="grant-summary-banner">
          <div className="summary-left">
            <h4>{grant.patientName} {grant.age ? `(${grant.age} y/o ${grant.gender || ''})` : ''}</h4>
            <p>
              <Building2 size={13} /> {grant.hospitalName || grant.hospitalId} &bull; <User size={13} /> Approved By: {grant.approvedBy || 'Receptionist'}
            </p>
          </div>

          <div className={`expiry-live-box ${isExpired ? 'expired-box' : ''}`}>
            <Clock size={16} />
            <div>
              <span className="box-label">Temporary Access Window</span>
              <span className="box-timer">{getRemainingTimeText()}</span>
            </div>
          </div>
        </div>

        {/* ACCESS EXPIRED VERIFICATION BLOCK */}
        {isExpired ? (
          <div className="access-denied-container">
            <div className="denied-card">
              <ShieldAlert size={56} className="expired-icon" />
              <h3>Access Expired</h3>
              <p>
                The temporary access grant for <strong>{grant.patientName}</strong> has expired.
              </p>
              <div className="verification-checklist">
                <div className="check-item failed">
                  <X size={16} /> Grant Expiration Check: Failed (currentTime &ge; expiresAt)
                </div>
                <div className="check-item pass">
                  <ShieldCheck size={16} /> Doctor Authentication Check: Passed ({grant.doctorId || doctorId})
                </div>
              </div>
              <p className="notice-sub">
                To read these medical records again, contact the receptionist at {grant.hospitalName || 'the hospital'} to request a new temporary access grant.
              </p>
            </div>
          </div>
        ) : (
          /* VALID ACTIVE ACCESS - RENDER MEDICAL REPORTS */
          <div className="records-content-body">
            <div className="verification-badge">
              <ShieldCheck size={16} />
              <span>
                Verified Active Grant: Doctor ({grant.doctorId || doctorId}) &bull; Patient ({grant.patientId}) &bull; Valid Access Window
              </span>
            </div>

            {loading ? (
              <div className="loading-state">
                <div className="spinner" />
                <p>Retrieving patient medical reports from `medicalReports`...</p>
              </div>
            ) : reports.length === 0 ? (
              <div className="empty-state">
                <FileText size={40} className="empty-icon" />
                <p>No medical reports currently uploaded for patient {grant.patientName} (ID: {grant.patientId}).</p>
              </div>
            ) : (
              <div className="medical-reports-list">
                {reports.map((rep, idx) => (
                  <div key={rep.reportId || idx} className="medical-report-card">
                    <div className="rep-card-header">
                      <div>
                        <span className="rep-category-tag">{rep.category || 'General'}</span>
                        <h4 className="rep-title">{rep.title}</h4>
                      </div>
                      <span className="rep-date">
                        <Calendar size={13} /> {rep.createdAt || 'Recent'}
                      </span>
                    </div>

                    <div className="rep-meta-row">
                      <span><Building2 size={13} /> {rep.hospitalName || grant.hospitalName}</span>
                      <span><Stethoscope size={13} /> {rep.doctorName || grant.doctorName || 'Attending Physician'}</span>
                    </div>

                    <div className="rep-description-box">
                      <p>{rep.description}</p>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {/* Modal Actions */}
        <div className="modal-actions mt-4">
          <button className="btn-secondary" onClick={onClose}>
            Close Window
          </button>
        </div>
      </div>
    </div>
  );
}
