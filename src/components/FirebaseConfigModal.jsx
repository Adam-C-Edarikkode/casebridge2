import React, { useState } from 'react';
import { getSavedConfig, isConfigValid } from '../firebase';
import { Key, Save, X, Info, CheckCircle } from 'lucide-react';

export default function FirebaseConfigModal({ isOpen, onClose, onSaveSuccess }) {
  const current = getSavedConfig();
  const [config, setConfig] = useState({
    apiKey: current.apiKey || '',
    authDomain: current.authDomain || '',
    projectId: current.projectId || '',
    storageBucket: current.storageBucket || '',
    messagingSenderId: current.messagingSenderId || '',
    appId: current.appId || '',
  });

  const [savedStatus, setSavedStatus] = useState(false);

  if (!isOpen) return null;

  const handleChange = (e) => {
    setConfig({ ...config, [e.target.name]: e.target.value });
  };

  const handleSave = (e) => {
    e.preventDefault();
    localStorage.setItem('firebase_config', JSON.stringify(config));
    setSavedStatus(true);
    setTimeout(() => {
      setSavedStatus(false);
      if (onSaveSuccess) onSaveSuccess();
      onClose();
      window.location.reload(); // Reload to re-initialize Firebase SDK with new credentials
    }, 1000);
  };

  const handleReset = () => {
    localStorage.removeItem('firebase_config');
    window.location.reload();
  };

  return (
    <div className="modal-overlay">
      <div className="modal-card">
        <div className="modal-header">
          <div className="title-with-icon">
            <Key className="icon-brand" size={22} />
            <h3>Firebase Configuration Settings</h3>
          </div>
          <button className="btn-icon" onClick={onClose} aria-label="Close">
            <X size={20} />
          </button>
        </div>

        <p className="modal-desc">
          Enter your Firebase project details below to connect to your live Firestore database (collection: <code>list</code>) and Authentication.
        </p>

        <form onSubmit={handleSave} className="config-form">
          <div className="form-group">
            <label>API Key *</label>
            <input 
              type="text" 
              name="apiKey" 
              value={config.apiKey} 
              onChange={handleChange}
              placeholder="AIzaSy..."
              required
            />
          </div>

          <div className="form-group">
            <label>Project ID *</label>
            <input 
              type="text" 
              name="projectId" 
              value={config.projectId} 
              onChange={handleChange}
              placeholder="my-grocery-app"
              required
            />
          </div>

          <div className="form-group">
            <label>Auth Domain</label>
            <input 
              type="text" 
              name="authDomain" 
              value={config.authDomain} 
              onChange={handleChange}
              placeholder="my-grocery-app.firebaseapp.com"
            />
          </div>

          <div className="form-group">
            <label>Storage Bucket</label>
            <input 
              type="text" 
              name="storageBucket" 
              value={config.storageBucket} 
              onChange={handleChange}
              placeholder="my-grocery-app.appspot.com"
            />
          </div>

          <div className="form-row">
            <div className="form-group flex-1">
              <label>Messaging Sender ID</label>
              <input 
                type="text" 
                name="messagingSenderId" 
                value={config.messagingSenderId} 
                onChange={handleChange}
                placeholder="1234567890"
              />
            </div>
            <div className="form-group flex-1">
              <label>App ID</label>
              <input 
                type="text" 
                name="appId" 
                value={config.appId} 
                onChange={handleChange}
                placeholder="1:1234567890:web:abc123"
              />
            </div>
          </div>

          <div className="modal-actions">
            <button type="button" className="btn-secondary" onClick={handleReset}>
              Clear & Reset
            </button>
            <button type="submit" className="btn-primary">
              {savedStatus ? (
                <>
                  <CheckCircle size={18} /> Saved! Reloading...
                </>
              ) : (
                <>
                  <Save size={18} /> Save & Reload
                </>
              )}
            </button>
          </div>
        </form>

        <div className="config-help-box">
          <Info size={16} />
          <span>
            Credentials are saved locally in your browser storage (`localStorage`) and never uploaded elsewhere.
          </span>
        </div>
      </div>
    </div>
  );
}
