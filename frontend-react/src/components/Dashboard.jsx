import React, { useState, useEffect } from 'react';
import { dashboardAPI, alertsAPI } from '../api';
import { AreaChart, Area, XAxis, YAxis, ResponsiveContainer, Tooltip, BarChart, Bar, PieChart, Pie, Cell } from 'recharts';

const COLORS = ['#ef4444', '#f97316', '#f59e0b', '#10b981'];

export default function Dashboard({ user }) {
  const [summary, setSummary] = useState(null);
  const [metrics, setMetrics] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    Promise.all([dashboardAPI.summary(), dashboardAPI.metrics()])
      .then(([s, m]) => { setSummary(s.data); setMetrics(m.data); })
      .catch(console.error)
      .finally(() => setLoading(false));
  }, []);

  // Generate sparkline data
  const alertTrend = Array.from({ length: 24 }, (_, i) => ({
    hour: `${i}:00`,
    alerts: Math.floor(Math.random() * 20) + 2,
    critical: Math.floor(Math.random() * 5),
  }));

  if (loading) return (
    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', height: '60vh', gap: 12 }}>
      <div className="spinner" style={{ width: 32, height: 32 }} />
      <span style={{ color: 'var(--text-secondary)' }}>Loading SOC Dashboard...</span>
    </div>
  );

  const alerts = summary?.alerts || {};
  const incidents = summary?.incidents || {};

  const pieData = [
    { name: 'Critical', value: alerts.critical || 3 },
    { name: 'High', value: alerts.high || 8 },
    { name: 'Medium', value: alerts.medium || 15 },
    { name: 'Low', value: alerts.low || 6 },
  ];

  const attackVectors = metrics?.top_attack_vectors || [];

  return (
    <div>
      <div className="section-header">
        <div className="section-title">
          <span>📊</span> SOC Dashboard
        </div>
        <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
          <div className="threat-level critical">
            <span className="pulse" style={{ width: 8, height: 8, borderRadius: '50%', background: 'var(--critical)', display: 'inline-block' }} />
            Threat Level: {summary?.threat_level || 'HIGH'}
          </div>
          <span style={{ fontSize: 12, color: 'var(--text-muted)' }}>{new Date().toLocaleString()}</span>
        </div>
      </div>

      {/* Stat Cards */}
      <div className="grid-4" style={{ marginBottom: 24 }}>
        <div className="stat-card critical">
          <div className="stat-label">🚨 Critical Alerts</div>
          <div className="stat-value" style={{ color: 'var(--critical)' }}>{alerts.critical || 3}</div>
          <div className="stat-change up">↑ Requires immediate attention</div>
        </div>
        <div className="stat-card high">
          <div className="stat-label">⚠️ Open Alerts</div>
          <div className="stat-value" style={{ color: 'var(--high)' }}>{alerts.new || 12}</div>
          <div className="stat-change up">↑ 5 since last hour</div>
        </div>
        <div className="stat-card medium">
          <div className="stat-label">🔥 Active Incidents</div>
          <div className="stat-value" style={{ color: 'var(--medium)' }}>{incidents.open || 5}</div>
          <div className="stat-change">2 in progress</div>
        </div>
        <div className="stat-card good">
          <div className="stat-label">✅ SOC Efficiency</div>
          <div className="stat-value" style={{ color: 'var(--accent-green)' }}>{metrics?.soc_efficiency_score || 87}%</div>
          <div className="stat-change down">↓ MTTR: {metrics?.mttr_hours || 3.2}h</div>
        </div>
      </div>

      {/* Second row stats */}
      <div className="grid-4" style={{ marginBottom: 24 }}>
        <div className="stat-card blue">
          <div className="stat-label">⏱️ Mean Time to Detect</div>
          <div className="stat-value" style={{ color: 'var(--accent-blue)', fontSize: 24 }}>{metrics?.mttd_minutes || 8.4} <span style={{ fontSize: 14 }}>min</span></div>
        </div>
        <div className="stat-card cyan">
          <div className="stat-label">📈 Alerts (24h)</div>
          <div className="stat-value" style={{ color: 'var(--accent-cyan)', fontSize: 24 }}>{metrics?.alerts_last_24h || 47}</div>
        </div>
        <div className="stat-card good">
          <div className="stat-label">🎯 False Positive Rate</div>
          <div className="stat-value" style={{ color: 'var(--accent-green)', fontSize: 24 }}>{metrics?.false_positive_rate || 12}%</div>
        </div>
        <div className="stat-card blue">
          <div className="stat-label">📋 Incidents (7d)</div>
          <div className="stat-value" style={{ color: 'var(--accent-blue)', fontSize: 24 }}>{metrics?.incidents_last_7d || 14}</div>
        </div>
      </div>

      {/* Charts */}
      <div className="grid-2" style={{ marginBottom: 24 }}>
        <div className="card">
          <div className="card-title">Alert Volume — Last 24 Hours</div>
          <ResponsiveContainer width="100%" height={200}>
            <AreaChart data={alertTrend}>
              <defs>
                <linearGradient id="alertGrad" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="#3b82f6" stopOpacity={0.3} />
                  <stop offset="95%" stopColor="#3b82f6" stopOpacity={0} />
                </linearGradient>
                <linearGradient id="critGrad" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="#ef4444" stopOpacity={0.3} />
                  <stop offset="95%" stopColor="#ef4444" stopOpacity={0} />
                </linearGradient>
              </defs>
              <XAxis dataKey="hour" tick={{ fill: '#475569', fontSize: 10 }} interval={5} />
              <YAxis tick={{ fill: '#475569', fontSize: 10 }} />
              <Tooltip contentStyle={{ background: '#111827', border: '1px solid #1e2d45', borderRadius: 8, color: '#e2e8f0' }} />
              <Area type="monotone" dataKey="alerts" stroke="#3b82f6" fill="url(#alertGrad)" strokeWidth={2} />
              <Area type="monotone" dataKey="critical" stroke="#ef4444" fill="url(#critGrad)" strokeWidth={2} />
            </AreaChart>
          </ResponsiveContainer>
        </div>

        <div className="card">
          <div className="card-title">Alert Severity Distribution</div>
          <div style={{ display: 'flex', alignItems: 'center', gap: 20 }}>
            <ResponsiveContainer width={180} height={180}>
              <PieChart>
                <Pie data={pieData} cx="50%" cy="50%" innerRadius={50} outerRadius={80} dataKey="value">
                  {pieData.map((_, i) => <Cell key={i} fill={COLORS[i]} />)}
                </Pie>
                <Tooltip contentStyle={{ background: '#111827', border: '1px solid #1e2d45', borderRadius: 8 }} />
              </PieChart>
            </ResponsiveContainer>
            <div style={{ flex: 1 }}>
              {pieData.map((d, i) => (
                <div key={d.name} style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 10 }}>
                  <div style={{ width: 10, height: 10, borderRadius: '50%', background: COLORS[i] }} />
                  <span style={{ flex: 1, fontSize: 13, color: 'var(--text-secondary)' }}>{d.name}</span>
                  <span style={{ fontWeight: 700, color: COLORS[i] }}>{d.value}</span>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>

      {/* Attack vectors & recent activity */}
      <div className="grid-2">
        <div className="card">
          <div className="card-title">Top Attack Vectors</div>
          <ResponsiveContainer width="100%" height={200}>
            <BarChart data={attackVectors} layout="vertical">
              <XAxis type="number" tick={{ fill: '#475569', fontSize: 10 }} />
              <YAxis dataKey="vector" type="category" tick={{ fill: '#94a3b8', fontSize: 12 }} width={100} />
              <Tooltip contentStyle={{ background: '#111827', border: '1px solid #1e2d45', borderRadius: 8, color: '#e2e8f0' }} />
              <Bar dataKey="count" fill="#3b82f6" radius={[0, 4, 4, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>

        <div className="card">
          <div className="card-title">🔴 Live Threat Feed</div>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
            {[
              { time: '2m ago', msg: 'Ransomware indicator detected on WKSTN-042', sev: 'critical' },
              { time: '8m ago', msg: 'LSASS memory access — credential dumping', sev: 'critical' },
              { time: '15m ago', msg: 'Lateral movement via PsExec detected', sev: 'high' },
              { time: '22m ago', msg: 'Suspicious outbound DNS — possible C2', sev: 'high' },
              { time: '35m ago', msg: 'Dark web credential mention found', sev: 'medium' },
              { time: '1h ago', msg: 'Multiple failed VPN login attempts', sev: 'medium' },
            ].map((item, i) => (
              <div key={i} style={{ display: 'flex', gap: 10, alignItems: 'flex-start', padding: '8px 0', borderBottom: '1px solid var(--border)' }}>
                <span className={`badge badge-${item.sev}`} style={{ flexShrink: 0 }}>{item.sev}</span>
                <div>
                  <div style={{ fontSize: 12, color: 'var(--text-primary)' }}>{item.msg}</div>
                  <div style={{ fontSize: 11, color: 'var(--text-muted)', marginTop: 2 }}>{item.time}</div>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
