// ThreatIntel.jsx
import React, { useState, useEffect } from 'react';
import { threatIntelAPI } from '../api';

export default function ThreatIntel() {
  const [feeds, setFeeds] = useState([]);
  const [ioc, setIoc] = useState('');
  const [result, setResult] = useState(null);
  const [loading, setLoading] = useState(false);

  useEffect(() => { threatIntelAPI.feeds().then(r => setFeeds(r.data)).catch(console.error); }, []);

  const enrich = async () => {
    if (!ioc.trim()) return;
    setLoading(true); setResult(null);
    try { const r = await threatIntelAPI.enrich(ioc.trim()); setResult(r.data); }
    catch (e) { console.error(e); }
    finally { setLoading(false); }
  };

  const scoreColor = (score) => score > 70 ? 'var(--critical)' : score > 40 ? 'var(--medium)' : 'var(--accent-green)';

  return (
    <div>
      <div className="section-header"><div className="section-title">🔍 Threat Intelligence</div></div>
      <div className="grid-2" style={{ marginBottom: 24 }}>
        <div className="card">
          <div className="card-title">IOC Enrichment</div>
          <div style={{ display: 'flex', gap: 10, marginBottom: 16 }}>
            <input className="input" placeholder="Enter IP, domain, hash, or URL..." value={ioc} onChange={e => setIoc(e.target.value)} onKeyDown={e => e.key === 'Enter' && enrich()} />
            <button className="btn btn-cyan" onClick={enrich} disabled={loading}>{loading ? <span className="spinner" style={{ width: 16, height: 16 }} /> : '🔍 Enrich'}</button>
          </div>
          {result && (
            <div style={{ background: 'var(--bg-secondary)', borderRadius: 10, padding: 16 }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 12 }}>
                <div>
                  <div style={{ fontFamily: 'Share Tech Mono, monospace', fontSize: 14, color: 'var(--text-primary)' }}>{result.ioc_value}</div>
                  <div style={{ fontSize: 12, color: 'var(--text-muted)', marginTop: 2 }}>Type: {result.ioc_type}</div>
                </div>
                <div style={{ textAlign: 'right' }}>
                  <div style={{ fontSize: 28, fontWeight: 700, fontFamily: 'Share Tech Mono, monospace', color: scoreColor(result.threat_score) }}>{result.threat_score?.toFixed(0)}</div>
                  <div style={{ fontSize: 11, color: 'var(--text-muted)' }}>Threat Score</div>
                </div>
              </div>
              {result.is_malicious && <span className="badge badge-critical" style={{ marginBottom: 12 }}>⚠️ MALICIOUS</span>}
              {result.country && <div style={{ fontSize: 12, marginTop: 8 }}><span style={{ color: 'var(--text-muted)' }}>Country: </span>{result.country}</div>}
              {result.threat_categories?.length > 0 && <div style={{ fontSize: 12, marginTop: 6 }}><span style={{ color: 'var(--text-muted)' }}>Categories: </span>{result.threat_categories.join(', ')}</div>}
              {result.mitre_techniques?.length > 0 && (
                <div style={{ marginTop: 10 }}>
                  {result.mitre_techniques.map(t => <span key={t} style={{ fontFamily: 'Share Tech Mono, monospace', fontSize: 11, marginRight: 6, padding: '2px 8px', background: 'rgba(0,212,255,0.1)', borderRadius: 4, color: 'var(--accent-cyan)' }}>{t}</span>)}
                </div>
              )}
              <div style={{ fontSize: 11, color: 'var(--text-muted)', marginTop: 8 }}>Sources: {result.enrichment_sources?.join(', ')}</div>
            </div>
          )}
        </div>
        <div className="card">
          <div className="card-title">Threat Intel Feeds</div>
          {feeds.map((f, i) => (
            <div key={i} style={{ display: 'flex', justifyContent: 'space-between', padding: '12px 0', borderBottom: '1px solid var(--border)' }}>
              <div>
                <div style={{ fontWeight: 500, fontSize: 13 }}>{f.title}</div>
                <div style={{ fontSize: 11, color: 'var(--text-muted)', marginTop: 2 }}>{f.source}</div>
              </div>
              <div style={{ textAlign: 'right' }}>
                <div style={{ fontWeight: 700, color: 'var(--accent-cyan)' }}>{f.count?.toLocaleString()}</div>
                <span className={`badge badge-${f.severity}`}>{f.severity}</span>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
