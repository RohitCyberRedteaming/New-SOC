import React, { useState, useEffect } from 'react';
import { uebaAPI } from '../api';
import { RadarChart, PolarGrid, PolarAngleAxis, Radar, ResponsiveContainer } from 'recharts';

export default function UEBA() {
  const [profiles, setProfiles] = useState([]);
  const [anomalies, setAnomalies] = useState([]);
  const [loading, setLoading] = useState(true);
  const [selected, setSelected] = useState(null);

  useEffect(() => {
    Promise.all([uebaAPI.profiles(20), uebaAPI.anomalies(20)])
      .then(([p, a]) => { setProfiles(p.data); setAnomalies(a.data); })
      .catch(console.error)
      .finally(() => setLoading(false));
  }, []);

  const riskColor = (score) => score >= 80 ? 'var(--critical)' : score >= 60 ? 'var(--high)' : score >= 40 ? 'var(--medium)' : 'var(--accent-green)';

  const radarData = selected ? [
    { subject: 'Login Freq', value: Math.random() * 100 },
    { subject: 'Data Access', value: Math.random() * 100 },
    { subject: 'Net Traffic', value: Math.random() * 100 },
    { subject: 'Priv Usage', value: Math.random() * 100 },
    { subject: 'Off Hours', value: Math.random() * 100 },
    { subject: 'Geo Anomaly', value: Math.random() * 100 },
  ] : [];

  if (loading) return <div style={{ textAlign: 'center', padding: 60 }}><span className="spinner" style={{ width: 32, height: 32 }} /></div>;

  return (
    <div>
      <div className="section-header"><div className="section-title">👤 UEBA — User & Entity Behavior Analytics</div></div>

      <div className="grid-2" style={{ marginBottom: 24 }}>
        {/* High risk users */}
        <div className="card">
          <div className="card-title">🔴 High Risk Entities</div>
          {profiles.filter(p => p.risk_score >= 60).slice(0, 8).map(p => (
            <div key={p.entity_id} onClick={() => setSelected(p)} style={{ display: 'flex', alignItems: 'center', gap: 12, padding: '10px 0', borderBottom: '1px solid var(--border)', cursor: 'pointer', background: selected?.entity_id === p.entity_id ? 'var(--bg-hover)' : '', borderRadius: 4, paddingLeft: selected?.entity_id === p.entity_id ? 8 : 0 }}>
              <div style={{ width: 36, height: 36, borderRadius: '50%', background: `rgba(${p.risk_score > 70 ? '239,68,68' : '249,115,22'},0.15)`, border: `2px solid ${riskColor(p.risk_score)}`, display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 16, flexShrink: 0 }}>
                {p.entity_type === 'user' ? '👤' : '🖥️'}
              </div>
              <div style={{ flex: 1 }}>
                <div style={{ fontWeight: 600, fontSize: 13 }}>{p.entity_name}</div>
                <div style={{ fontSize: 11, color: 'var(--text-muted)' }}>{p.peer_group} • {p.anomaly_count} anomalies</div>
              </div>
              <div style={{ textAlign: 'right' }}>
                <div style={{ fontWeight: 700, color: riskColor(p.risk_score), fontFamily: 'Share Tech Mono, monospace', fontSize: 18 }}>{p.risk_score.toFixed(0)}</div>
                <div style={{ fontSize: 10, color: 'var(--text-muted)' }}>RISK</div>
              </div>
            </div>
          ))}
        </div>

        {/* Radar or anomalies */}
        {selected ? (
          <div className="card">
            <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 16 }}>
              <div className="card-title">Behavior Profile: {selected.entity_name}</div>
              <button className="btn btn-ghost btn-sm" onClick={() => setSelected(null)}>✕</button>
            </div>
            <ResponsiveContainer width="100%" height={220}>
              <RadarChart data={radarData}>
                <PolarGrid stroke="var(--border)" />
                <PolarAngleAxis dataKey="subject" tick={{ fill: 'var(--text-muted)', fontSize: 11 }} />
                <Radar dataKey="value" stroke="var(--accent-cyan)" fill="var(--accent-cyan)" fillOpacity={0.15} />
              </RadarChart>
            </ResponsiveContainer>
            <div style={{ marginTop: 12 }}>
              <div style={{ fontSize: 12, color: 'var(--text-muted)', marginBottom: 8 }}>Behavioral Flags</div>
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
                {selected.behavioral_flags?.length > 0
                  ? selected.behavioral_flags.map(f => <span key={f} className="badge badge-high">{f.replace(/_/g, ' ')}</span>)
                  : <span style={{ fontSize: 12, color: 'var(--accent-green)' }}>No flags detected</span>}
              </div>
            </div>
            <div style={{ marginTop: 12, display: 'flex', gap: 12 }}>
              {[['Last Activity', selected.last_activity ? new Date(selected.last_activity).toLocaleString() : '—'],
                ['Is Privileged', selected.is_privileged ? '✅ Yes' : '❌ No'],
                ['Peer Group', selected.peer_group]
              ].map(([k, v]) => (
                <div key={k} style={{ flex: 1, background: 'var(--bg-secondary)', padding: 10, borderRadius: 8, fontSize: 12 }}>
                  <div style={{ color: 'var(--text-muted)', marginBottom: 4 }}>{k}</div>
                  <div style={{ fontWeight: 500 }}>{v}</div>
                </div>
              ))}
            </div>
          </div>
        ) : (
          <div className="card">
            <div className="card-title">⚡ Recent Anomalies</div>
            <div style={{ maxHeight: 380, overflowY: 'auto' }}>
              {anomalies.slice(0, 12).map(a => (
                <div key={a.id} style={{ padding: '10px 0', borderBottom: '1px solid var(--border)' }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 4 }}>
                    <span style={{ fontSize: 13, fontWeight: 500 }}>{a.anomaly_type?.replace(/_/g, ' ')}</span>
                    <span className={`badge badge-${a.severity}`}>{a.severity}</span>
                  </div>
                  <div style={{ fontSize: 12, color: 'var(--text-muted)' }}>{a.entity} • Score: <strong style={{ color: riskColor(a.score) }}>{a.score}</strong> • {a.deviation_pct?.toFixed(0)}% deviation</div>
                  {a.mitre_technique && <span style={{ fontSize: 11, fontFamily: 'Share Tech Mono, monospace', color: 'var(--accent-cyan)' }}>{a.mitre_technique}</span>}
                </div>
              ))}
            </div>
          </div>
        )}
      </div>

      {/* All users table */}
      <div className="card" style={{ padding: 0, overflow: 'hidden' }}>
        <div style={{ padding: '16px 20px', borderBottom: '1px solid var(--border)', fontWeight: 600, fontSize: 14 }}>All Entity Profiles</div>
        <table className="data-table">
          <thead><tr><th>Entity</th><th>Type</th><th>Group</th><th>Risk Score</th><th>Risk Level</th><th>Anomalies</th><th>Privileged</th><th>Last Activity</th></tr></thead>
          <tbody>
            {profiles.map(p => (
              <tr key={p.entity_id} onClick={() => setSelected(p)}>
                <td style={{ fontWeight: 500 }}>{p.entity_name}</td>
                <td><span className="badge badge-info">{p.entity_type}</span></td>
                <td style={{ fontSize: 12, color: 'var(--text-secondary)' }}>{p.peer_group}</td>
                <td>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                    <span style={{ fontWeight: 700, color: riskColor(p.risk_score), fontFamily: 'Share Tech Mono, monospace' }}>{p.risk_score.toFixed(0)}</span>
                    <div className="risk-bar" style={{ width: 60 }}>
                      <div className="risk-fill" style={{ width: `${p.risk_score}%`, background: riskColor(p.risk_score) }} />
                    </div>
                  </div>
                </td>
                <td><span className={`badge badge-${p.risk_level === 'CRITICAL' ? 'critical' : p.risk_level === 'HIGH' ? 'high' : p.risk_level === 'MEDIUM' ? 'medium' : 'low'}`}>{p.risk_level}</span></td>
                <td style={{ textAlign: 'center' }}>{p.anomaly_count}</td>
                <td>{p.is_privileged ? '⚡' : '—'}</td>
                <td style={{ fontSize: 11, color: 'var(--text-muted)' }}>{p.last_activity ? new Date(p.last_activity).toLocaleString() : '—'}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
