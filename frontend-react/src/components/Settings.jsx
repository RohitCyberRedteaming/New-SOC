import React, { useState } from 'react';

export default function Settings({ user }) {
  const [saved, setSaved] = useState(false);
  const [config, setConfig] = useState({
    openai_key: '',
    alert_email: user?.email || '',
    threat_level_notify: 'high',
    auto_investigate: true,
    auto_block_ips: false,
    darkweb_keywords: 'breach, leak, credential, ransomware',
  });

  const save = () => { setSaved(true); setTimeout(() => setSaved(false), 3000); };

  return (
    <div>
      <div className="section-header"><div className="section-title">⚙️ Settings</div></div>
      <div className="grid-2">
        <div className="card">
          <div className="card-title">🤖 AI Configuration</div>
          <div className="form-group">
            <label className="form-label">OpenAI API Key</label>
            <input className="input" type="password" placeholder="sk-..." value={config.openai_key} onChange={e => setConfig(c => ({ ...c, openai_key: e.target.value }))} />
            <div style={{ fontSize: 11, color: 'var(--text-muted)', marginTop: 4 }}>Required for GPT-4 powered analysis. Set in .env file as OPENAI_API_KEY</div>
          </div>
          <div className="form-group">
            <label className="form-label">Auto-Investigate Alerts</label>
            <label style={{ display: 'flex', alignItems: 'center', gap: 8, cursor: 'pointer' }}>
              <input type="checkbox" checked={config.auto_investigate} onChange={e => setConfig(c => ({ ...c, auto_investigate: e.target.checked }))} />
              <span style={{ fontSize: 13 }}>Automatically investigate new alerts with AI</span>
            </label>
          </div>
        </div>

        <div className="card">
          <div className="card-title">🔔 Notifications</div>
          <div className="form-group">
            <label className="form-label">Alert Email</label>
            <input className="input" value={config.alert_email} onChange={e => setConfig(c => ({ ...c, alert_email: e.target.value }))} />
          </div>
          <div className="form-group">
            <label className="form-label">Notify on Threat Level ≥</label>
            <select className="input" value={config.threat_level_notify} onChange={e => setConfig(c => ({ ...c, threat_level_notify: e.target.value }))}>
              <option value="critical">Critical Only</option>
              <option value="high">High & Critical</option>
              <option value="medium">Medium & Above</option>
            </select>
          </div>
        </div>

        <div className="card">
          <div className="card-title">🛡️ Auto-Response</div>
          <div className="form-group">
            <label style={{ display: 'flex', alignItems: 'center', gap: 8, cursor: 'pointer' }}>
              <input type="checkbox" checked={config.auto_block_ips} onChange={e => setConfig(c => ({ ...c, auto_block_ips: e.target.checked }))} />
              <span style={{ fontSize: 13 }}>Auto-block malicious IPs at firewall</span>
            </label>
            {config.auto_block_ips && <div style={{ fontSize: 11, color: 'var(--medium)', marginTop: 6 }}>⚠️ Use with caution in production</div>}
          </div>
        </div>

        <div className="card">
          <div className="card-title">🌑 Dark Web</div>
          <div className="form-group">
            <label className="form-label">Monitor Keywords (comma-separated)</label>
            <textarea className="input" value={config.darkweb_keywords} onChange={e => setConfig(c => ({ ...c, darkweb_keywords: e.target.value }))} style={{ height: 80 }} />
          </div>
        </div>
      </div>

      <div style={{ marginTop: 20, display: 'flex', gap: 10 }}>
        <button className="btn btn-primary" onClick={save}>{saved ? '✅ Saved!' : '💾 Save Settings'}</button>
      </div>

      <div className="card" style={{ marginTop: 24 }}>
        <div className="card-title">👤 Current User</div>
        {[['Username', user?.username], ['Email', user?.email], ['Role', user?.role], ['Tenant ID', user?.tenant_id]].map(([k, v]) => (
          <div key={k} style={{ display: 'flex', justifyContent: 'space-between', padding: '8px 0', borderBottom: '1px solid var(--border)', fontSize: 13 }}>
            <span style={{ color: 'var(--text-muted)' }}>{k}</span>
            <span style={{ fontWeight: 500 }}>{v}</span>
          </div>
        ))}
      </div>
    </div>
  );
}
