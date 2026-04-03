import React, { useState, useEffect } from 'react';
import { mitreAPI } from '../api';

const TACTIC_COLORS = {
  TA0001:'#e74c3c', TA0002:'#e67e22', TA0003:'#f39c12', TA0004:'#d35400',
  TA0005:'#8e44ad', TA0006:'#2980b9', TA0007:'#27ae60', TA0008:'#16a085',
  TA0009:'#1abc9c', TA0010:'#2ecc71', TA0011:'#3498db', TA0040:'#c0392b',
  TA0042:'#7f8c8d', TA0043:'#95a5a6',
};

export default function MITRE() {
  const [tactics, setTactics] = useState([]);
  const [techniques, setTechniques] = useState([]);
  const [selected, setSelected] = useState(null);
  const [filter, setFilter] = useState('');

  useEffect(() => {
    Promise.all([mitreAPI.tactics(), mitreAPI.techniques()])
      .then(([t, tech]) => { setTactics(t.data); setTechniques(tech.data); })
      .catch(console.error);
  }, []);

  const byTactic = (tacticId) => techniques.filter(t => t.tactic === tacticId && (
    !filter || t.name.toLowerCase().includes(filter.toLowerCase()) || t.id.toLowerCase().includes(filter.toLowerCase())
  ));

  return (
    <div>
      <div className="section-header">
        <div className="section-title">🎯 MITRE ATT&CK Framework</div>
        <input className="input" placeholder="Search techniques..." value={filter} onChange={e => setFilter(e.target.value)} style={{ width: 240 }} />
      </div>

      <div style={{ display: 'flex', gap: 20, overflowX: 'auto', paddingBottom: 16 }}>
        {tactics.map(tactic => (
          <div key={tactic.id} style={{ minWidth: 150, background: 'var(--bg-card)', border: '1px solid var(--border)', borderRadius: 10, overflow: 'hidden', flexShrink: 0 }}>
            <div style={{ background: TACTIC_COLORS[tactic.id] || '#3b82f6', padding: '10px 12px', fontSize: 11, fontWeight: 700, textTransform: 'uppercase', letterSpacing: 0.5, color: 'white' }}>
              <div>{tactic.name}</div>
              <div style={{ opacity: 0.7, fontWeight: 400, marginTop: 2 }}>{tactic.id}</div>
            </div>
            <div style={{ maxHeight: 300, overflowY: 'auto' }}>
              {byTactic(tactic.id).map(t => (
                <div key={t.id} onClick={() => setSelected(t)} style={{ padding: '7px 10px', borderTop: '1px solid var(--border)', fontSize: 11, color: selected?.id === t.id ? 'var(--accent-cyan)' : 'var(--text-secondary)', cursor: 'pointer', background: selected?.id === t.id ? 'rgba(0,212,255,0.08)' : '', transition: 'background 0.15s' }}>
                  <div style={{ color: 'inherit', fontFamily: 'Share Tech Mono, monospace', fontSize: 10, marginBottom: 2 }}>{t.id}</div>
                  <div>{t.name}</div>
                </div>
              ))}
              {byTactic(tactic.id).length === 0 && <div style={{ padding: 10, fontSize: 11, color: 'var(--text-muted)', fontStyle: 'italic' }}>No match</div>}
            </div>
          </div>
        ))}
      </div>

      {selected && (
        <div className="card" style={{ marginTop: 20 }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 16 }}>
            <div>
              <span style={{ fontFamily: 'Share Tech Mono, monospace', color: 'var(--accent-cyan)', fontSize: 16, fontWeight: 700 }}>{selected.id}</span>
              <h2 style={{ fontSize: 18, fontWeight: 600, marginTop: 4 }}>{selected.name}</h2>
            </div>
            <button className="btn btn-ghost btn-sm" onClick={() => setSelected(null)}>✕</button>
          </div>
          <div style={{ display: 'flex', gap: 20 }}>
            <div>
              <div style={{ fontSize: 12, color: 'var(--text-muted)', marginBottom: 6 }}>TACTIC</div>
              <span className="badge badge-info">{selected.tactic_name || selected.tactic}</span>
            </div>
            {selected.sub?.length > 0 && (
              <div>
                <div style={{ fontSize: 12, color: 'var(--text-muted)', marginBottom: 6 }}>SUB-TECHNIQUES</div>
                {selected.sub.map(s => <span key={s} className="tag" style={{ marginRight: 4 }}>{s}</span>)}
              </div>
            )}
          </div>
          <a href={`https://attack.mitre.org/techniques/${selected.id.replace('.', '/')}/`} target="_blank" rel="noreferrer" style={{ display: 'inline-flex', alignItems: 'center', gap: 6, marginTop: 14, color: 'var(--accent-cyan)', fontSize: 13, textDecoration: 'none' }}>
            🔗 View on MITRE ATT&CK
          </a>
        </div>
      )}
    </div>
  );
}
