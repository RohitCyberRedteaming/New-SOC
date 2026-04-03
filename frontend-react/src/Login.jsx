import React, { useState } from 'react';
import { authAPI } from './api';

export default function Login({ onLogin }) {
  const [username, setUsername] = useState('admin');
  const [password, setPassword] = useState('Admin@ThirdEye2024!');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    setError('');
    try {
      const res = await authAPI.login(username, password);
      localStorage.setItem('access_token', res.data.access_token);
      onLogin(res.data.user);
    } catch (err) {
      setError(err.response?.data?.detail || 'Login failed. Check credentials.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="login-page">
      <div className="login-card">
        <div className="login-logo">
          <div style={{ fontSize: 40, marginBottom: 8 }}>👁️</div>
          <h1>THIRD-EYE-AI-SOC</h1>
          <p>ENTERPRISE SECURITY OPERATIONS CENTER</p>
        </div>

        <form onSubmit={handleSubmit}>
          {error && <div className="login-error">{error}</div>}
          <div className="form-group">
            <label className="form-label">Username</label>
            <input className="input" value={username} onChange={e => setUsername(e.target.value)} autoFocus />
          </div>
          <div className="form-group">
            <label className="form-label">Password</label>
            <input className="input" type="password" value={password} onChange={e => setPassword(e.target.value)} />
          </div>
          <button className="btn btn-primary" style={{ width: '100%', justifyContent: 'center', padding: '12px' }} disabled={loading}>
            {loading ? <><span className="spinner" style={{ width: 16, height: 16 }} /> Authenticating...</> : '🔐 Sign In'}
          </button>
        </form>

        <div style={{ marginTop: 20, padding: 14, background: 'rgba(0,212,255,0.05)', borderRadius: 8, border: '1px solid rgba(0,212,255,0.15)', fontSize: 12, color: 'var(--text-muted)' }}>
          <strong style={{ color: 'var(--accent-cyan)' }}>Default Credentials</strong><br />
          Username: <code style={{ color: 'var(--text-primary)' }}>admin</code><br />
          Password: <code style={{ color: 'var(--text-primary)' }}>Admin@ThirdEye2024!</code>
        </div>
      </div>
    </div>
  );
}
