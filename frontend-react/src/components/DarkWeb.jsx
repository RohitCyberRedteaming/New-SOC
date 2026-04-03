import React, { useState, useEffect } from 'react';
import { darkwebAPI } from '../api';

export default function DarkWeb() {
  const [findings, setFindings] = useState([]);
  const [loading, setLoading] = useState(true);
  const [checkEmail, setCheckEmail] = useState('');
  const [emailResult, setEmailResult] = useState(null);
  const [checkDomain, setCheckDomain] = useState('');
  const [domainResult, setDomainResult] = useState(null);
  const [scanning, setScanning] = useState(false);

  useEffect(() => { load(); }, []);

  const load = async () => {
    setLoading(true);
    try { const r = await darkwebAPI.findings(); setFindings(r.data); }
    catch (e) { console.error(e); }
    finally { setLoading(false); }
  };

  const scan = async () => {
    setScanning(true);
    try { const r = await darkwebAPI.scan([]); setFindings(r.data); }
    catch (e) { console.error(e); }
    finally { setScanning(false); }
  };

  const doCheckEmail = async () => {
    if (!checkEmail) return;
    try { const r = await darkwebAPI.checkEmail(checkEmail); setEmailResult(r.data); }
    catch (e) { console.error(e); }
  };

  const doCheckDomain = async () => {
    if (!checkDomain) return;
    try { const r = await darkwebAPI.checkDomain(checkDomain); setDomainResult(r.data); }
    catch (e) { console.error(e); }
  };

  return (
    <div>
      <div className="section-header">
        <div className="section-title">🌑 Dark Web Monitoring</div>
        <button className="btn btn-danger btn-sm" onClick={scan} disabled={scanning}>
          {scanning ? <><span className="spinner" style={{ width: 14, height: 14 }} /> Scanning...</> : '🔍 Run Scan'}
        </button>
      </div>

      <div className="grid-2" style={{ marginBottom: 24 }}>
        <div className="card">
          <div className="card-title">🔍 Email Breach Check</div>
          <div style={{ display: 'flex', gap: 10, marginBottom: 14 }}>
            <input className="input" placeholder="user@company.com" value={checkEmail} onChange={e => setCheckEmail(e.target.value)} onKeyDown={e => e.key === 'Enter' && doCheckEmail()} />
            <button className="btn btn-danger btn-sm" onClick={doCheckEmail}>Check</button>
          </div>
          {emailResult && (
            <div style={{ background: 'var(--bg-secondary)', borderRadius: 8, padding: 14 }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 10 }}>
                <span style={{ fontWeight: 600 }}>{emailResult.email}</span>
                <span className={`badge badge-${emailResult.found_in_breaches ? 'critical' : 'low'}`}>
                  {emailResult.found_in_breaches ? `⚠️ ${emailResult.breach_count} BREACHES` : '✅ CLEAN'}
                </span>
              </div>
              {emailResult.breaches?.map((b, i) => (
                <div key={i} style={{ padding: '8px 0', borderTop: '1px solid var(--border)', fontSize: 12 }}>
                  <div style={{ fontWeight: 600 }}>{b.breach_name}</div>
                  <div style={{ color: 'var(--text-muted)', marginTop: 2 }}>{b.breach_date} — {b.data_exposed?.join(', ')}</div>
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="card">
          <div className="card-title">🌐 Domain Exposure Check</div>
          <div style={{ display: 'flex', gap: 10, marginBottom: 14 }}>
            <input className="input" placeholder="company.com" value={checkDomain} onChange={e => setCheckDomain(e.target.value)} onKeyDown={e => e.key === 'Enter' && doCheckDomain()} />
            <button className="btn btn-danger btn-sm" onClick={doCheckDomain}>Check</button>
          </div>
          {domainResult && (
            <div style={{ background: 'var(--bg-secondary)', borderRadius: 8, padding: 14 }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 10 }}>
                <span style={{ fontWeight: 600 }}>{domainResult.domain}</span>
                <span className={`badge badge-${domainResult.risk_level}`}>{domainResult.risk_level?.toUpperCase()}</span>
              </div>
              {[
                ['Exposed Credentials', domainResult.exposed_credentials],
                ['Paste Mentions', domainResult.paste_mentions],
                ['Forum Mentions', domainResult.forum_mentions],
                ['Threat Actors', domainResult.threat_actors_mentioned],
              ].map(([k, v]) => (
                <div key={k} style={{ display: 'flex', justifyContent: 'space-between', padding: '6px 0', borderTop: '1px solid var(--border)', fontSize: 12 }}>
                  <span style={{ color: 'var(--text-muted)' }}>{k}</span>
                  <span style={{ fontWeight: 700, color: v > 0 ? 'var(--critical)' : 'var(--accent-green)' }}>{v}</span>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      <div className="card">
        <div className="card-title">🚨 Recent Dark Web Findings</div>
        {loading ? <div style={{ padding: 40, textAlign: 'center' }}><span className="spinner" /></div> : (
          findings.length === 0 ? <div className="empty-state"><div className="empty-state-icon">🌑</div>No findings detected</div> :
          findings.map((f, i) => (
            <div key={i} className={`finding-card ${f.severity}`}>
              <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 8 }}>
                <span style={{ fontWeight: 600, fontSize: 13 }}>{f.title}</span>
                <div style={{ display: 'flex', gap: 8 }}>
                  <span className={`badge badge-${f.severity}`}>{f.severity}</span>
                  <span style={{ fontSize: 11, color: 'var(--text-muted)' }}>{f.created_at ? new Date(f.created_at).toLocaleString() : ''}</span>
                </div>
              </div>
              <p style={{ fontSize: 12, color: 'var(--text-secondary)', lineHeight: 1.5 }}>{f.description}</p>
              {f.data_found && (
                <div style={{ marginTop: 8, fontSize: 11, color: 'var(--text-muted)' }}>
                  Records: <strong style={{ color: 'var(--text-primary)' }}>{f.data_found.sample_count?.toLocaleString()}</strong> |
                  Types: {f.data_found.data_types?.join(', ')}
                </div>
              )}
              <div style={{ marginTop: 8, fontSize: 11, color: 'var(--text-muted)', fontFamily: 'Share Tech Mono, monospace', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                {f.source_url}
              </div>
            </div>
          ))
        )}
      </div>
    </div>
  );
}
