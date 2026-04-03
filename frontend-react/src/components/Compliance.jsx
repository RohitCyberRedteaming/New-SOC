import React, { useState, useEffect } from 'react';
import { complianceAPI } from '../api';

export default function Compliance() {
  const [frameworks, setFrameworks] = useState([]);
  const [selected, setSelected] = useState(null);
  const [detail, setDetail] = useState(null);
  const [loading, setLoading] = useState(false);

  useEffect(() => { complianceAPI.frameworks().then(r => setFrameworks(r.data)).catch(console.error); }, []);

  const assess = async (fwId) => {
    setSelected(fwId); setLoading(true); setDetail(null);
    try { const r = await complianceAPI.assess(fwId); setDetail(r.data); }
    catch (e) { console.error(e); }
    finally { setLoading(false); }
  };

  const scoreColor = (score) => score >= 80 ? 'var(--accent-green)' : score >= 60 ? 'var(--medium)' : 'var(--critical)';

  return (
    <div>
      <div className="section-header"><div className="section-title">✅ Compliance Management</div></div>

      <div className="grid-3" style={{ marginBottom: 24 }}>
        {frameworks.map(fw => (
          <div key={fw.framework_id} className={`stat-card ${fw.status === 'compliant' ? 'good' : fw.status === 'at_risk' ? 'medium' : 'critical'}`} style={{ cursor: 'pointer', border: selected === fw.framework_id ? '1px solid var(--accent-cyan)' : '' }} onClick={() => assess(fw.framework_id)}>
            <div className="stat-label">{fw.framework_name}</div>
            <div className="stat-value" style={{ color: scoreColor(fw.overall_score), fontSize: 28 }}>{fw.overall_score?.toFixed(0)}%</div>
            <div style={{ marginTop: 8 }}>
              <div className="compliance-bar">
                <div className="compliance-fill" style={{ width: `${fw.overall_score}%`, background: scoreColor(fw.overall_score) }} />
              </div>
            </div>
            <div style={{ fontSize: 12, marginTop: 8, color: 'var(--text-secondary)' }}>
              {fw.controls_compliant}/{fw.controls_total} controls compliant
            </div>
            <span className={`badge badge-${fw.status === 'compliant' ? 'low' : fw.status === 'at_risk' ? 'medium' : 'critical'}`} style={{ marginTop: 8 }}>{fw.status}</span>
          </div>
        ))}
      </div>

      {loading && <div style={{ textAlign: 'center', padding: 40 }}><span className="spinner" style={{ width: 32, height: 32 }} /></div>}

      {detail && !loading && (
        <div className="card">
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 20 }}>
            <div>
              <h2 style={{ fontSize: 18, fontWeight: 700 }}>{detail.framework_name}</h2>
              <div style={{ fontSize: 12, color: 'var(--text-muted)', marginTop: 4 }}>Version {detail.version} • Assessment: {detail.assessment_date ? new Date(detail.assessment_date).toLocaleDateString() : ''}</div>
            </div>
            <div style={{ textAlign: 'right' }}>
              <div style={{ fontSize: 36, fontWeight: 700, fontFamily: 'Share Tech Mono, monospace', color: scoreColor(detail.overall_score) }}>{detail.overall_score?.toFixed(0)}%</div>
              <span className={`badge badge-${detail.status === 'compliant' ? 'low' : 'critical'}`}>{detail.status}</span>
            </div>
          </div>

          <div className="grid-3" style={{ marginBottom: 24 }}>
            {[
              ['✅ Compliant', detail.controls_compliant, 'var(--accent-green)'],
              ['⚠️ Partial', detail.controls_partial, 'var(--medium)'],
              ['❌ Non-Compliant', detail.controls_non_compliant, 'var(--critical)'],
            ].map(([label, count, color]) => (
              <div key={label} style={{ background: 'var(--bg-secondary)', padding: 16, borderRadius: 10, textAlign: 'center' }}>
                <div style={{ fontSize: 28, fontWeight: 700, color }}>{count}</div>
                <div style={{ fontSize: 12, color: 'var(--text-muted)', marginTop: 4 }}>{label}</div>
              </div>
            ))}
          </div>

          <table className="data-table">
            <thead><tr><th>Control ID</th><th>Name</th><th>Category</th><th>Score</th><th>Status</th><th>Next Review</th></tr></thead>
            <tbody>
              {detail.controls?.map(c => (
                <tr key={c.id}>
                  <td style={{ fontFamily: 'Share Tech Mono, monospace', fontSize: 12, color: 'var(--accent-cyan)' }}>{c.id}</td>
                  <td style={{ fontSize: 13 }}>{c.name}</td>
                  <td style={{ fontSize: 12, color: 'var(--text-secondary)' }}>{detail.categories?.[c.category] || c.category}</td>
                  <td>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                      <span style={{ fontWeight: 700, color: scoreColor(c.score) }}>{c.score?.toFixed(0)}%</span>
                      <div className="risk-bar" style={{ width: 50 }}><div className="risk-fill" style={{ width: `${c.score}%`, background: scoreColor(c.score) }} /></div>
                    </div>
                  </td>
                  <td><span className={`badge badge-${c.status === 'compliant' ? 'low' : c.status === 'partial' ? 'medium' : 'critical'}`}>{c.status}</span></td>
                  <td style={{ fontSize: 11, color: 'var(--text-muted)' }}>{c.next_review ? new Date(c.next_review).toLocaleDateString() : '—'}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
