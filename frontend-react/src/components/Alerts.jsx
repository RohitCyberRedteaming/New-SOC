import React, { useState, useEffect } from 'react';
import { alertsAPI } from '../api';

const SEV_ORDER = { critical: 0, high: 1, medium: 2, low: 3, info: 4 };

export default function Alerts() {
  const [alerts, setAlerts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [selected, setSelected] = useState(null);
  const [filter, setFilter] = useState({ severity: '', status: '' });
  const [investigating, setInvestigating] = useState(null);
  const [investigation, setInvestigation] = useState(null);

  useEffect(() => {
    loadAlerts();
  }, [filter]);

  const loadAlerts = async () => {
    setLoading(true);
    try {
      const res = await alertsAPI.list({ severity: filter.severity, status: filter.status, limit: 50 });
      setAlerts(res.data);
    } catch (e) { console.error(e); }
    finally { setLoading(false); }
  };

  const investigate = async (alert) => {
    setInvestigating(alert.id);
    setSelected(alert);
    setInvestigation(null);
    try {
      const res = await alertsAPI.investigate(alert.id);
      setInvestigation(res.data);
    } catch (e) { console.error(e); }
    finally { setInvestigating(null); }
  };

  const updateStatus = async (id, status) => {
    await alertsAPI.updateStatus(id, status);
    loadAlerts();
  };

  return (
    <div>
      <div className="section-header">
        <div className="section-title">🚨 Security Alerts</div>
        <div style={{ display: 'flex', gap: 10 }}>
          <select className="input" style={{ width: 140 }} value={filter.severity} onChange={e => setFilter(f => ({ ...f, severity: e.target.value }))}>
            <option value="">All Severities</option>
            <option value="critical">Critical</option>
            <option value="high">High</option>
            <option value="medium">Medium</option>
            <option value="low">Low</option>
          </select>
          <select className="input" style={{ width: 140 }} value={filter.status} onChange={e => setFilter(f => ({ ...f, status: e.target.value }))}>
            <option value="">All Statuses</option>
            <option value="new">New</option>
            <option value="acknowledged">Acknowledged</option>
            <option value="investigating">Investigating</option>
            <option value="resolved">Resolved</option>
          </select>
          <button className="btn btn-primary btn-sm" onClick={loadAlerts}>🔄 Refresh</button>
        </div>
      </div>

      {/* Stats bar */}
      <div style={{ display: 'flex', gap: 12, marginBottom: 20 }}>
        {['critical', 'high', 'medium', 'low'].map(sev => {
          const count = alerts.filter(a => a.severity === sev).length;
          return (
            <div key={sev} style={{ cursor: 'pointer' }} onClick={() => setFilter(f => ({ ...f, severity: f.severity === sev ? '' : sev }))}>
              <span className={`badge badge-${sev}`}>{count} {sev}</span>
            </div>
          );
        })}
        <span style={{ fontSize: 12, color: 'var(--text-muted)', marginLeft: 'auto', alignSelf: 'center' }}>{alerts.length} total alerts</span>
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: selected ? '1fr 420px' : '1fr', gap: 20 }}>
        {/* Alerts table */}
        <div className="card" style={{ padding: 0, overflow: 'hidden' }}>
          {loading ? (
            <div style={{ padding: 40, textAlign: 'center' }}><span className="spinner" /></div>
          ) : (
            <table className="data-table">
              <thead>
                <tr>
                  <th>Severity</th>
                  <th>Alert</th>
                  <th>Source</th>
                  <th>Asset / User</th>
                  <th>MITRE</th>
                  <th>Risk</th>
                  <th>Status</th>
                  <th>Time</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {alerts.map(a => (
                  <tr key={a.id} onClick={() => setSelected(a)} style={{ cursor: 'pointer', background: selected?.id === a.id ? 'var(--bg-hover)' : '' }}>
                    <td><span className={`badge badge-${a.severity}`}>{a.severity}</span></td>
                    <td>
                      <div style={{ fontWeight: 500, fontSize: 13, maxWidth: 260 }}>{a.title}</div>
                      {a.source_ip && <div style={{ fontSize: 11, color: 'var(--text-muted)' }}>{a.source_ip}</div>}
                    </td>
                    <td style={{ fontSize: 12, color: 'var(--text-secondary)' }}>{a.source || '—'}</td>
                    <td style={{ fontSize: 12 }}>
                      {a.asset_involved && <div>{a.asset_involved}</div>}
                      {a.user_involved && <div style={{ color: 'var(--text-muted)' }}>{a.user_involved}</div>}
                    </td>
                    <td>
                      {a.mitre_technique_id && (
                        <span style={{ fontSize: 11, fontFamily: 'Share Tech Mono, monospace', color: 'var(--accent-cyan)' }}>{a.mitre_technique_id}</span>
                      )}
                    </td>
                    <td>
                      <div style={{ fontWeight: 700, fontSize: 13, color: a.risk_score > 70 ? 'var(--critical)' : a.risk_score > 40 ? 'var(--medium)' : 'var(--low)' }}>
                        {a.risk_score?.toFixed(0)}
                      </div>
                      <div className="risk-bar" style={{ width: 60 }}>
                        <div className={`risk-fill ${a.severity}`} style={{ width: `${a.risk_score}%` }} />
                      </div>
                    </td>
                    <td><span className={`badge badge-${a.status}`}>{a.status}</span></td>
                    <td style={{ fontSize: 11, color: 'var(--text-muted)', whiteSpace: 'nowrap' }}>
                      {a.created_at ? new Date(a.created_at).toLocaleString() : '—'}
                    </td>
                    <td onClick={e => e.stopPropagation()}>
                      <div style={{ display: 'flex', gap: 4 }}>
                        <button className="btn btn-cyan btn-sm" onClick={() => investigate(a)} disabled={investigating === a.id}>
                          {investigating === a.id ? <span className="spinner" style={{ width: 12, height: 12 }} /> : '🔍'}
                        </button>
                        <button className="btn btn-ghost btn-sm" onClick={() => updateStatus(a.id, 'acknowledged')}>✓</button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>

        {/* Detail panel */}
        {selected && (
          <div className="card" style={{ position: 'sticky', top: 0, maxHeight: 'calc(100vh - 120px)', overflowY: 'auto' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 }}>
              <span style={{ fontWeight: 600 }}>Alert Detail</span>
              <button className="btn btn-ghost btn-sm" onClick={() => setSelected(null)}>✕</button>
            </div>

            <span className={`badge badge-${selected.severity}`} style={{ marginBottom: 12 }}>{selected.severity}</span>
            <h3 style={{ fontSize: 14, fontWeight: 600, marginBottom: 12, lineHeight: 1.4 }}>{selected.title}</h3>

            {[
              ['Alert ID', selected.alert_id],
              ['Source IP', selected.source_ip],
              ['Destination IP', selected.destination_ip],
              ['User', selected.user_involved],
              ['Asset', selected.asset_involved],
              ['Source', selected.source],
              ['MITRE Tactic', selected.mitre_tactic],
              ['MITRE Technique', selected.mitre_technique_id],
              ['Risk Score', selected.risk_score?.toFixed(1)],
              ['Status', selected.status],
            ].filter(([_, v]) => v).map(([k, v]) => (
              <div key={k} style={{ display: 'flex', justifyContent: 'space-between', padding: '6px 0', borderBottom: '1px solid var(--border)', fontSize: 12 }}>
                <span style={{ color: 'var(--text-muted)' }}>{k}</span>
                <span style={{ color: 'var(--text-primary)', fontFamily: k.includes('IP') || k.includes('ID') ? 'Share Tech Mono, monospace' : 'inherit' }}>{v}</span>
              </div>
            ))}

            {selected.tags?.length > 0 && (
              <div style={{ marginTop: 12 }}>
                {selected.tags.map(t => <span key={t} className="tag">{t}</span>)}
              </div>
            )}

            <div style={{ display: 'flex', gap: 8, marginTop: 16 }}>
              <button className="btn btn-cyan" style={{ flex: 1 }} onClick={() => investigate(selected)} disabled={investigating === selected.id}>
                {investigating === selected.id ? <><span className="spinner" style={{ width: 14, height: 14 }} /> Investigating...</> : '🤖 AI Investigate'}
              </button>
            </div>

            {investigation && (
              <div style={{ marginTop: 16 }}>
                <div style={{ fontSize: 12, fontWeight: 600, color: 'var(--accent-cyan)', marginBottom: 8 }}>🤖 AI Analysis</div>
                <div style={{ background: 'var(--bg-secondary)', borderRadius: 8, padding: 12, fontSize: 12, lineHeight: 1.6, color: 'var(--text-secondary)', whiteSpace: 'pre-wrap', maxHeight: 300, overflowY: 'auto' }}>
                  {investigation.ai_analysis || 'Analysis complete.'}
                </div>

                {investigation.mitre_mapping?.techniques?.length > 0 && (
                  <div style={{ marginTop: 12 }}>
                    <div style={{ fontSize: 12, fontWeight: 600, color: 'var(--text-muted)', marginBottom: 6 }}>MITRE Techniques</div>
                    <div style={{ display: 'flex', flexWrap: 'wrap', gap: 4 }}>
                      {investigation.mitre_mapping.techniques.map(t => (
                        <span key={t.id} style={{ fontFamily: 'Share Tech Mono, monospace', fontSize: 11, padding: '2px 8px', background: 'rgba(0,212,255,0.1)', borderRadius: 4, color: 'var(--accent-cyan)' }}>{t.id}</span>
                      ))}
                    </div>
                  </div>
                )}

                {investigation.recommended_actions?.length > 0 && (
                  <div style={{ marginTop: 12 }}>
                    <div style={{ fontSize: 12, fontWeight: 600, color: 'var(--text-muted)', marginBottom: 6 }}>Recommendations</div>
                    {investigation.recommended_actions.map((r, i) => (
                      <div key={i} style={{ fontSize: 12, padding: '4px 0', color: 'var(--text-secondary)', display: 'flex', gap: 6 }}>
                        <span style={{ color: 'var(--accent-cyan)' }}>{i + 1}.</span> {r}
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
