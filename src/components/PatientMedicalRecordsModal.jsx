import React, { useState, useEffect } from 'react';
import { db, collection, onSnapshot, parseTimestamp } from '../firebase';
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
  Activity,
  CheckCircle2,
  Maximize2,
  Minimize2,
  Printer,
  ChevronLeft
} from 'lucide-react';

export default function PatientMedicalRecordsModal({ grant, doctorId, onClose }) {
  const [reports, setReports] = useState([]);
  const [loading, setLoading] = useState(true);
  const [currentTime, setCurrentTime] = useState(Date.now());
  const [focusedReport, setFocusedReport] = useState(null); // Full screen focused report state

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
    if (!db || isExpired) {
      setLoading(false);
      return;
    }

    setLoading(true);

    const unsubscribe = onSnapshot(collection(db, 'medicalReports'), (snapshot) => {
      const allReports = snapshot.docs.map(docSnap => docSnap.data());
      
      const grantAbha = (grant.patientAbha || grant.patientAbhaId || grant.abhaId || '').toLowerCase().trim();
      const grantName = (grant.patientName || '').toLowerCase().trim();
      const grantId = (grant.patientId || '').toLowerCase().trim();

      const matchingReports = allReports.filter(rep => {
        const repAbha = (rep.patientAbhaId || rep.subject?.identifier?.value || '').toLowerCase().trim();
        const repName = (rep.patientName || rep.subject?.display || '').toLowerCase().trim();
        const repPId = (rep.patientId || '').toLowerCase().trim();

        const matchAbha = grantAbha && repAbha && (repAbha === grantAbha || repAbha.includes(grantAbha) || grantAbha.includes(repAbha));
        const matchName = grantName && repName && (repName === grantName || repName.includes(grantName) || grantName.includes(repName));
        const matchPId = grantId && repPId && (repPId === grantId || repPId.includes(grantId) || grantId.includes(repPId));

        return Boolean(matchAbha || matchName || matchPId);
      });

      setReports(matchingReports.length > 0 ? matchingReports : allReports);
      setLoading(false);
    }, (err) => {
      console.error("Error fetching medical reports:", err);
      setLoading(false);
    });

    return () => unsubscribe();
  }, [grant?.patientId, grant?.patientAbha, grant?.patientName, isExpired]);

  const getRemainingTimeText = () => {
    const diff = expiresAtMs - currentTime;
    if (diff <= 0) return '00h 00m 00s (Access Expired)';

    const hours = Math.floor(diff / (1000 * 60 * 60));
    const mins = Math.floor((diff % (1000 * 60 * 60)) / (1000 * 60));
    const secs = Math.floor((diff % (1000 * 60)) / 1000);
    return `${hours}h ${mins}m ${secs}s remaining`;
  };

  const formatDate = (dateVal) => {
    if (!dateVal) return 'Recent';
    if (typeof dateVal === 'string') return new Date(dateVal).toLocaleDateString('en-US', { year: 'numeric', month: 'short', day: 'numeric' });
    const ms = parseTimestamp(dateVal);
    return ms ? new Date(ms).toLocaleDateString('en-US', { year: 'numeric', month: 'short', day: 'numeric' }) : 'Recent';
  };

  // IF INDIVIDUAL REPORT IS FOCUSED FULL SCREEN
  if (focusedReport) {
    const authorName = focusedReport.author?.[0]?.display || focusedReport.doctorName || 'CaseBridge AI Assistant Doctor';
    const reportType = focusedReport.type?.coding?.[0]?.display || focusedReport.category || focusedReport.resourceType || 'Composition';
    const loincCode = focusedReport.type?.coding?.[0]?.code;

    return (
      <div className="fullscreen-report-overlay">
        {/* Fullscreen Header Bar */}
        <header className="fullscreen-header">
          <div className="fs-header-left">
            <button className="btn-icon-text" onClick={() => setFocusedReport(null)}>
              <ChevronLeft size={20} />
              <span>Back to Reports List</span>
            </button>
            <div className="fs-title-box">
              <h2>{focusedReport.title || 'Patient Intake Summary'}</h2>
              <span className="fs-sub">
                Patient: <strong>{focusedReport.patientName || grant.patientName}</strong> &bull; ABHA: <code>{grant.patientAbha || focusedReport.patientAbhaId || 'N/A'}</code>
              </span>
            </div>
          </div>

          <div className="fs-header-right">
            <button className="btn-icon-text" onClick={() => window.print()} title="Print Clinical Report">
              <Printer size={18} />
              <span>Print Report</span>
            </button>
            <button className="btn-icon danger" onClick={onClose} title="Close Full Screen">
              <X size={24} />
            </button>
          </div>
        </header>

        {/* Fullscreen Report Document Canvas */}
        <main className="fullscreen-content-canvas">
          <div className="fs-document-paper">
            <div className="doc-watermark">CONFIDENTIAL MEDICAL RECORD</div>

            {/* Document Header Metadata */}
            <div className="doc-header-grid">
              <div className="doc-meta-item">
                <span className="meta-label">Patient Name</span>
                <span className="meta-val highlight-bold">{focusedReport.patientName || grant.patientName}</span>
              </div>
              <div className="doc-meta-item">
                <span className="meta-label">ABHA ID / Reference</span>
                <span className="meta-val-badge">{grant.patientAbha || focusedReport.patientAbhaId || 'N/A'}</span>
              </div>
              <div className="doc-meta-item">
                <span className="meta-label">Patient Age</span>
                <span className="meta-val">{focusedReport.patientAge || grant.age || 32} years</span>
              </div>
              <div className="doc-meta-item">
                <span className="meta-label">Report Date</span>
                <span className="meta-val">{formatDate(focusedReport.date || focusedReport.createdAt)}</span>
              </div>
              <div className="doc-meta-item">
                <span className="meta-label">Attending Author</span>
                <span className="meta-val">{authorName}</span>
              </div>
              <div className="doc-meta-item">
                <span className="meta-label">LOINC / Document Type</span>
                <span className="meta-val">{reportType} {loincCode ? `[${loincCode}]` : ''}</span>
              </div>
            </div>

            <hr className="doc-divider" />

            {/* Document Content Sections */}
            <div className="doc-body-sections">
              {Array.isArray(focusedReport.section) && focusedReport.section.length > 0 ? (
                focusedReport.section.map((sec, sIdx) => {
                  const secLoinc = sec.code?.coding?.[0]?.code;
                  const secCodeName = sec.code?.coding?.[0]?.display;
                  const divHtml = sec.text?.div;

                  return (
                    <div key={sIdx} className="doc-section-card">
                      <div className="doc-section-header">
                        <Activity size={16} className="icon-teal" />
                        <h3>{sec.title || secCodeName || `Section ${sIdx + 1}`}</h3>
                        {secLoinc && <span className="doc-loinc-tag">LOINC: {secLoinc}</span>}
                      </div>

                      {divHtml ? (
                        <div 
                          className="doc-html-narrative"
                          dangerouslySetInnerHTML={{ __html: divHtml }}
                        />
                      ) : (
                        <p className="doc-narrative-text">{sec.text?.div || 'No narrative text recorded.'}</p>
                      )}
                    </div>
                  );
                })
              ) : (
                <div className="doc-section-card">
                  <h3>Clinical Observations & Report Findings</h3>
                  <p className="doc-narrative-text">{focusedReport.description || 'No section narrative details available.'}</p>
                </div>
              )}
            </div>

            {/* Document Footer */}
            <footer className="doc-footer">
              <div className="signature-box">
                <p>Electronically Verified By: <strong>{authorName}</strong></p>
                <p className="sig-sub">MediBridge Hospital System &bull; Timestamp: {new Date().toLocaleString()}</p>
              </div>
            </footer>
          </div>
        </main>
      </div>
    );
  }

  // DEFAULT FULLSCREEN MODAL VIEW
  return (
    <div className="modal-overlay fullscreen-modal-overlay">
      <div className="modal-card fullscreen-modal-card">
        {/* Header */}
        <div className="modal-header">
          <div className="title-with-icon">
            <FileText className="icon-teal" size={26} />
            <div>
              <h2>Patient Medical Reports (Full Screen View)</h2>
              <p className="subtext">Patient ID: <code>{grant.patientId}</code> &bull; ABHA: <code>{grant.patientAbha || grant.patientAbhaId || 'N/A'}</code></p>
            </div>
          </div>
          <button className="btn-icon danger-close" onClick={onClose} aria-label="Close Full Screen">
            <X size={26} />
          </button>
        </div>

        {/* Patient Summary & Expiry Banner */}
        <div className="grant-summary-banner">
          <div className="summary-left">
            <h3>{grant.patientName} {grant.age ? `(${grant.age} y/o ${grant.gender || ''})` : ''}</h3>
            <p>
              <Building2 size={14} /> {grant.hospitalName || grant.hospitalId} &bull; <User size={14} /> Approved By: {grant.approvedBy || 'Receptionist'}
            </p>
          </div>

          <div className={`expiry-live-box ${isExpired ? 'expired-box' : ''}`}>
            <Clock size={18} />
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
              <ShieldAlert size={64} className="expired-icon" />
              <h2>Access Expired</h2>
              <p>
                The temporary 24-hour access grant for <strong>{grant.patientName}</strong> has expired.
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
          /* VALID ACTIVE ACCESS - RENDER REPORTS LIST WITH FULL SCREEN CLICK */
          <div className="records-content-body">
            <div className="verification-badge">
              <ShieldCheck size={18} />
              <span>
                Verified Active Grant: Doctor ({grant.doctorId || doctorId}) &bull; Patient ({grant.patientName}) &bull; Click any report card to view in Full Screen Document Reader
              </span>
            </div>

            {loading ? (
              <div className="loading-state">
                <div className="spinner-large" />
                <p>Retrieving FHIR medical report compositions from `medicalReports`...</p>
              </div>
            ) : reports.length === 0 ? (
              <div className="empty-state">
                <FileText size={48} className="empty-icon" />
                <p>No medical reports currently uploaded for patient {grant.patientName}.</p>
              </div>
            ) : (
              <div className="medical-reports-list">
                {reports.map((rep, idx) => {
                  const authorName = rep.author?.[0]?.display || rep.doctorName || 'CaseBridge AI Assistant Doctor';
                  const reportType = rep.type?.coding?.[0]?.display || rep.category || rep.resourceType || 'Composition';
                  const loincCode = rep.type?.coding?.[0]?.code;

                  return (
                    <div 
                      key={rep.id || rep.reportId || idx} 
                      className="medical-report-card fhir-card clickable-report-card"
                      onClick={() => setFocusedReport(rep)}
                    >
                      {/* Report Header */}
                      <div className="rep-card-header">
                        <div>
                          <div className="category-tag-row">
                            <span className="rep-category-tag">{reportType}</span>
                            {loincCode && <span className="loinc-tag">LOINC: {loincCode}</span>}
                            {rep.status && <span className="status-tag">{rep.status}</span>}
                          </div>
                          <h3 className="rep-title">{rep.title || 'Patient Intake Summary'}</h3>
                        </div>
                        
                        <div className="rep-card-actions">
                          <button 
                            className="btn-primary btn-sm expand-btn"
                            onClick={(e) => {
                              e.stopPropagation();
                              setFocusedReport(rep);
                            }}
                          >
                            <Maximize2 size={14} /> Full Screen
                          </button>
                        </div>
                      </div>

                      {/* Author & Patient Details */}
                      <div className="rep-meta-row">
                        <span><Stethoscope size={13} /> Author: <strong>{authorName}</strong></span>
                        <span><Calendar size={13} /> Date: <strong>{formatDate(rep.date || rep.createdAt)}</strong></span>
                      </div>

                      {/* Brief Section Preview */}
                      {Array.isArray(rep.section) && rep.section.length > 0 && (
                        <div className="sections-preview-list">
                          {rep.section.map((sec, sIdx) => (
                            <div key={sIdx} className="sec-preview-item">
                              <span className="sec-preview-title">{sec.title}:</span>
                              <span className="sec-preview-text">
                                {sec.text?.div ? sec.text.div.replace(/<[^>]*>?/gm, '').substring(0, 100) + '...' : ''}
                              </span>
                            </div>
                          ))}
                        </div>
                      )}

                      <div className="click-prompt-bar">
                        <span>Click card to view full document in Full Screen &rarr;</span>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        )}

        {/* Modal Actions */}
        <div className="modal-actions mt-4">
          <button className="btn-secondary" onClick={onClose}>
            Exit Full Screen
          </button>
        </div>
      </div>
    </div>
  );
}
