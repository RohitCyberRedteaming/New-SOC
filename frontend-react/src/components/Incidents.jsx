import React, { useState, useEffect } from 'react';
import { incidentsAPI } from '../api';

export default function Incidents() {
  const [incidents, setIncidents] = useState([]);
  const [loading, setLoading] = useState(true);
  const [selected, setSelected] = useState(null);
  const [analyzing, setAnalyzing] = useState(false);
  const [creating, setCreating] = useState(false);
  const [newInc, setNewInc] = useState({ title: '', description: '', severity: 'medium' });

  useEffect(() => { loadIncidents(); }, []);

  const loadIncidents = async () => {
    setLoading(true);
    try { const r = await incidentsAPI.list({}); setIncidents(r.data); }
    catch (e) { console.error(e); }
    finally { setLoading(false); }
  };

  const analyze = async (id) => {
    setAnalyzing(true);
    try {
      const r = await incidentsAPI.analyze(id);
      setSelected(prev => prev ? { ...prev, ai_summary: r.data.ai_summary } : prev);
    } catch (e) { console.error(e); }
    finally { setAnalyzing(false); }
  };

  const createTicket = async (id) => {
    try { const r = await incidentsAPI.createTicket(id, 'jira'); alert(`Ticket created: ${r.data.ticket_id}`); }
    catch (e) { console.error(e); }
  };

  const createIncident = async () => {
    try {
      await incidentsAPI.create(newInc);
      setCreating(false);
      setNewInc({ title: '', description: '', severity: 'medium' });
      loadIncidents();
    } catch (e) { console.error(e); }
  };

  const slaColor = (sla) => {
    if (!sla) return 'var(--text-muted)';
    const diff = new Date(sla) - new Date();
    if (diff < 0) return 'var(--critical)';
    if (diff < 3600000) return 'var(--high)';
    if (diff < 14400000) return 'var(--medium)';
    return 'var(--accent-green)';
  };

  return (
    <div>
      <div className="section-header">
        <div className="section-title">🔥 Incident Management</div>
        <button className="btn btn-primary btn-sm" onClick={() => setCreating(true)}>+ New Incident</button>
      </div>

      {creating && (
        <div className="modal-overlay" onClick={() => setCreating(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-title">Create Incident <button className="btn btn-ghost btn-sm" onClick={() => setCreating(false)}>✕</button></div>
            <div className="form-group">
              <label className="form-label">Title</label>
              <input className="input" value={newInc.title} onChange={e => setNewInc(n => ({ ...n, title: e.target.value }))} />
            </div>
            <div className="form-group">
              <label className="form-label">Description</label>
              <textarea className="input" value={newInc.description} onChange={e => setNewInc(n => ({ ...n, description: e.target.value }))} />
            </div>
            <div className="form-group">
              <label className="form-label">Severity</label>
              <select className="input" value={newInc.severity} onChange={e => setNewInc(n => ({ ...n, severity: e.target.value }))}>
                {['critical', 'high', 'medium', 'low'].map(s => <option key={s} value={s}>{s}</option>)}
              </select>
            </div>
            <div style={{ display: 'flex', gap: 10 }}>
              <button className="btn btn-primary" onClick={createIncident}>Create</button>
              <button className="btn btn-ghost" onClick={() => setCreating(false)}>Cancel</button>
            </div>
          </div>
        </div>
      )}

      <div style={{ display: 'grid', gridTemplateColumns: selected ? '1fr 440px' : '1fr', gap: 20 }}>
        <div className="card" style={{ padding: 0, overflow: 'hidden' }}>
          {loading ? <div style={{ padding: 40, textAlign: 'center' }}><span className="spinner" /></div> : (
            <table className="data-table">
              <thead>
                <tr>
                  <th>ID</th>
                  <th>Title</th>
                  <th>Severity</th>
                  <th>Status</th>
                  <th>Priority</th>
                  <th>SLA Due</th>
                  <th>Created</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {incidents.map(inc => (
                  <tr key={inc.id} onClick={() => setSelected(inc)} style={{ background: selected?.id === inc.id ? 'var(--bg-hover)' : '' }}>
                    <td style={{ fontFamily: 'Share Tech Mono, monospace', fontSize: 11, color: 'var(--accent-cyan)' }}>{inc.incident_id}</td>
                    <td style={{ fontWeight: 500, maxWidth: 280 }}>{inc.title}</td>
                    <td><span className={`badge badge-${inc.severity}`}>{inc.severity}</span></td>
                    <td><span className={`badge badge-${inc.status}`}>{inc.status}</span></td>
                    <td style={{ textAlign: 'center' }}>
                      <span style={{ fontWeight: 700, color: inc.priority === 1 ? 'var(--critical)' : 'var(--medium)' }}>P{inc.priority}</span>
                    </td>
                    <td style={{ fontSize: 11, color: slaColor(inc.sla_due) }}>
                      {inc.sla_due ? new Date(inc.sla_due).toLocaleString() : '—'}
                    </td>
                    <td style={{ fontSize: 11, color: 'var(--text-muted)' }}>
                      {inc.created_at ? new Date(inc.created_at).toLocaleString() : '—'}
                    </td>
                    <td onClick={e => e.stopPropagation()}>
                      <div style={{ display: 'flex', gap: 4 }}>
                        <button className="btn btn-cyan btn-sm" onClick={() => { setSelected(inc); analyze(inc.id); }}>🤖</button>
                        <button className="btn btn-ghost btn-sm" onClick={() => createTicket(inc.id)}>🎫</button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>

        {selected && (
          <div className="card" style={{ maxHeight: 'calc(100vh - 120px)', overflowY: 'auto' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 16 }}>
              <span style={{ fontWeight: 600 }}>Incident Detail</span>
              <button className="btn btn-ghost btn-sm" onClick={() => setSelected(null)}>✕</button>
            </div>

            <div style={{ fontFamily: 'Share Tech Mono, monospace', fontSize: 12, color: 'var(--accent-cyan)', marginBottom: 8 }}>{selected.incident_id}</div>
            <span className={`badge badge-${selected.severity}`}>{selected.severity}</span>
            <span className={`badge badge-${selected.status}`} style={{ marginLeft: 8 }}>{selected.status}</span>

            <h3 style={{ fontSize: 14, fontWeight: 600, margin: '12px 0', lineHeight: 1.4 }}>{selected.title}</h3>
            <p style={{ fontSize: 12, color: 'var(--text-secondary)', lineHeight: 1.6, marginBottom: 16 }}>{selected.description}</p>

            {selected.affected_assets?.length > 0 && (
              <div style={{ marginBottom: 12 }}>
                <div style={{ fontSize: 11, color: 'var(--text-muted)', marginBottom: 6 }}>AFFECTED ASSETS</div>
                {selected.affected_assets.map(a => <span key={a} className="tag">{a}</span>)}
              </div>
            )}

            {selected.mitre_attack_chain?.length > 0 && (
              <div style={{ marginBottom: 12 }}>
                <div style={{ fontSize: 11, color: 'var(--text-muted)', marginBottom: 6 }}>MITRE ATTACK CHAIN</div>
                <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
                  {selected.mitre_attack_chain.map(t => (
                    <span key={t} style={{ fontFamily: 'Share Tech Mono, monospace', fontSize: 11, padding: '2px 8px', background: 'rgba(0,212,255,0.1)', borderRadius: 4, color: 'var(--accent-cyan)' }}>{t}</span>
                  ))}
                </div>
              </div>
            )}

            <div style={{ display: 'flex', gap: 8, marginTop: 16 }}>
              <button className="btn btn-cyan" style={{ flex: 1 }} onClick={() => analyze(selected.id)} disabled={analyzing}>
                {analyzing ? <><span className="spinner" style={{ width: 14, height: 14 }} /> Analyzing...</> : '🤖 AI Analyze'}
              </button>
              <button className="btn btn-ghost" onClick={() => createTicket(selected.id)}>🎫 Ticket</button>
            </div>

            {selected.ai_summary && (
              <div style={{ marginTop: 16, background: 'var(--bg-secondary)', borderRadius: 8, padding: 14, fontSize: 12, lineHeight: 1.7, color: 'var(--text-secondary)', whiteSpace: 'pre-wrap' }}>
                <div style={{ color: 'var(--accent-cyan)', fontWeight: 600, marginBottom: 8 }}>🤖 AI Summary</div>
                {selected.ai_summary}
              </div>
            )}

            {selected.sla_due && (
              <div style={{ marginTop: 12, padding: 10, background: 'rgba(239,68,68,0.05)', borderRadius: 8, border: '1px solid rgba(239,68,68,0.2)', fontSize: 12 }}>
                <span style={{ color: 'var(--text-muted)' }}>SLA Due: </span>
                <span style={{ color: slaColor(selected.sla_due), fontWeight: 600 }}>{new Date(selected.sla_due).toLocaleString()}</span>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
