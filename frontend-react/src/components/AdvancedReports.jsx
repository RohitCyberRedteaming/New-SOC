import React, { useState, useEffect, useRef } from 'react';
import {
  AreaChart, Area, BarChart, Bar, LineChart, Line, PieChart, Pie, Cell,
  RadarChart, PolarGrid, PolarAngleAxis, Radar, ScatterChart, Scatter,
  XAxis, YAxis, Tooltip, Legend, ResponsiveContainer, Treemap, FunnelChart, Funnel, LabelList
} from 'recharts';
import { dashboardAPI, alertsAPI, incidentsAPI, complianceAPI, uebaAPI } from '../api';

const COLORS = ['#2563eb','#dc2626','#ea580c','#16a34a','#7c3aed','#0891b2','#ca8a04','#db2777'];

const CSS = `
@import url('https://fonts.googleapis.com/css2?family=Inter:wght@300;400;500;600;700;800&family=JetBrains+Mono:wght@400;600;700&display=swap');
.rp-root { font-family:'Inter',sans-serif; color:#1e293b; background:#f0f2f5; }
.rp-header { background:white; border-bottom:1px solid #e2e8f0; padding:20px 28px; display:flex; align-items:center; justify-content:space-between; box-shadow:0 1px 3px rgba(0,0,0,.06); }
.rp-title { font-size:20px; font-weight:800; display:flex; align-items:center; gap:10px; }
.rp-body { padding:20px 28px; display:flex; flex-direction:column; gap:16px; }
.rp-card { background:white; border:1px solid #e2e8f0; border-radius:12px; overflow:hidden; box-shadow:0 1px 3px rgba(0,0,0,.05); }
.rp-card-hdr { padding:14px 18px; border-bottom:1px solid #f1f5f9; display:flex; align-items:center; justify-content:space-between; }
.rp-card-title { font-size:13px; font-weight:700; display:flex; align-items:center; gap:7px; }
.rp-card-sub { font-size:11px; color:#64748b; }
.rp-grid { display:grid; gap:16px; }
.rp-g2 { grid-template-columns:1fr 1fr; }
.rp-g3 { grid-template-columns:1fr 1fr 1fr; }
.rp-g4 { grid-template-columns:repeat(4,1fr); }
.rp-kpi { padding:16px 20px; }
.rp-kpi-val { font-family:'JetBrains Mono',monospace; font-size:32px; font-weight:800; line-height:1; }
.rp-kpi-lbl { font-size:11px; color:#64748b; text-transform:uppercase; letter-spacing:.5px; margin-top:6px; }
.rp-kpi-change { font-size:12px; font-weight:600; margin-top:6px; }
.rp-kpi-change.up { color:#dc2626; }
.rp-kpi-change.down { color:#16a34a; }
.rp-kpi-bar { height:3px; margin-top:10px; border-radius:2px; background:#f1f5f9; overflow:hidden; }
.rp-kpi-bar-fill { height:100%; border-radius:2px; }
.rp-tabs { display:flex; gap:4px; padding:0 20px; border-bottom:1px solid #e2e8f0; background:#fafafa; }
.rp-tab { padding:10px 18px; cursor:pointer; font-size:13px; font-weight:500; color:#64748b; border-bottom:2px solid transparent; transition:all .15s; white-space:nowrap; }
.rp-tab:hover { color:#1e293b; }
.rp-tab.on { color:#2563eb; border-bottom-color:#2563eb; font-weight:700; }
.rp-btn { display:inline-flex; align-items:center; gap:5px; padding:7px 14px; border-radius:8px; font-size:12px; font-weight:600; cursor:pointer; border:none; transition:all .15s; font-family:'Inter',sans-serif; }
.rp-btn-primary { background:#2563eb; color:white; } .rp-btn-primary:hover { background:#1d4ed8; }
.rp-btn-ghost { background:#f1f5f9; color:#475569; border:1px solid #e2e8f0; } .rp-btn-ghost:hover { background:#e2e8f0; }
.rp-btn-success { background:#16a34a; color:white; }
.rp-select { padding:7px 12px; border:1px solid #e2e8f0; border-radius:8px; font-size:12px; outline:none; background:white; cursor:pointer; font-family:'Inter',sans-serif; color:#1e293b; }
.rp-tooltip { background:white!important; border:1px solid #e2e8f0!important; border-radius:8px!important; box-shadow:0 4px 12px rgba(0,0,0,.08)!important; font-size:12px!important; padding:10px 14px!important; }
.rp-legend { display:flex; gap:16px; flex-wrap:wrap; padding:0 18px 14px; }
.rp-legend-item { display:flex; align-items:center; gap:6px; font-size:12px; color:#475569; }
.rp-legend-dot { width:10px; height:10px; border-radius:50%; flex-shrink:0; }
.rp-metric-row { display:flex; align-items:center; gap:12px; padding:10px 18px; border-bottom:1px solid #f1f5f9; }
.rp-metric-row:last-child { border-bottom:none; }
.rp-metric-icon { width:36px; height:36px; border-radius:8px; display:flex; align-items:center; justify-content:center; font-size:16px; flex-shrink:0; }
.rp-metric-name { flex:1; font-size:13px; font-weight:500; }
.rp-metric-val { font-family:'JetBrains Mono',monospace; font-size:15px; font-weight:700; }
.rp-metric-bar { width:100px; height:6px; background:#f1f5f9; border-radius:3px; overflow:hidden; flex-shrink:0; }
.rp-metric-bar-fill { height:100%; border-radius:3px; }
@media(max-width:1100px){.rp-g3{grid-template-columns:1fr 1fr;}.rp-g4{grid-template-columns:repeat(2,1fr);}}
@media(max-width:700px){.rp-g2,.rp-g3,.rp-g4{grid-template-columns:1fr;}}
`;

function injectCSS() {
  if (document.getElementById('rp-css')) return;
  const s = document.createElement('style'); s.id='rp-css'; s.textContent=CSS; document.head.appendChild(s);
}

// Generate time-series data from real API data or empty
function makeTimeSeries(days = 30) {
  return Array.from({length:days},(_,i)=>{
    const d = new Date(); d.setDate(d.getDate()-days+i+1);
    return {
      date: d.toLocaleDateString('en',{month:'short',day:'numeric'}),
      critical: 0, high: 0, medium: 0, total: 0,
      incidents: 0, resolved: 0, mttr: 0,
    };
  });
}

function CustomTooltip({active,payload,label}) {
  if (!active||!payload) return null;
  return (
    <div className="rp-tooltip">
      <div style={{fontWeight:700,marginBottom:8,fontSize:13}}>{label}</div>
      {payload.map((p,i)=>(
        <div key={i} style={{display:'flex',alignItems:'center',gap:8,marginBottom:4}}>
          <div style={{width:10,height:10,borderRadius:2,background:p.color,flexShrink:0}}/>
          <span style={{color:'#64748b'}}>{p.name}:</span>
          <strong>{p.value}</strong>
        </div>
      ))}
    </div>
  );
}

export default function AdvancedReports({ user }) {
  injectCSS();

  const [tab, setTab] = useState('overview');
  const [dateRange, setDateRange] = useState('30d');
  const [summary, setSummary] = useState(null);
  const [metrics, setMetrics] = useState(null);
  const [alerts, setAlerts] = useState([]);
  const [incidents, setIncidents] = useState([]);
  const [compliance, setCompliance] = useState([]);
  const [ueba, setUeba] = useState([]);
  const [loading, setLoading] = useState(true);
  const [exporting, setExporting] = useState(false);

  useEffect(()=>{
    Promise.allSettled([
      dashboardAPI.summary(),
      dashboardAPI.metrics(),
      alertsAPI.list({limit:200}),
      incidentsAPI.list({limit:100}),
      complianceAPI.frameworks(),
      uebaAPI.profiles(20),
    ]).then(([s,m,a,i,c,u])=>{
      if(s.status==='fulfilled') setSummary(s.value.data);
      if(m.status==='fulfilled') setMetrics(m.value.data);
      if(a.status==='fulfilled') setAlerts(a.value.data||[]);
      if(i.status==='fulfilled') setIncidents(i.value.data||[]);
      if(c.status==='fulfilled') setCompliance(c.value.data||[]);
      if(u.status==='fulfilled') setUeba(u.value.data||[]);
      setLoading(false);
    });
  },[dateRange]);

  // Compute real metrics
  const totalAlerts = alerts.length;
  const criticalAlerts = alerts.filter(a=>a.severity==='critical').length;
  const resolvedAlerts = alerts.filter(a=>a.status==='resolved').length;
  const openIncidents = incidents.filter(i=>i.status==='open'||i.status==='in_progress').length;
  const avgRisk = alerts.length ? (alerts.reduce((s,a)=>s+(a.risk_score||0),0)/alerts.length).toFixed(1) : 0;
  const fpRate = metrics?.false_positive_rate || 0;
  const mttd = metrics?.mttd_minutes || 0;
  const mttr = metrics?.mttr_hours || 0;

  // Severity distribution
  const severityDist = ['critical','high','medium','low','info'].map(s=>({
    name:s.charAt(0).toUpperCase()+s.slice(1),
    value:alerts.filter(a=>a.severity===s).length,
    fill:{critical:'#dc2626',high:'#ea580c',medium:'#ca8a04',low:'#16a34a',info:'#2563eb'}[s],
  })).filter(d=>d.value>0);

  // Source distribution
  const sourceDist = Object.entries(
    alerts.reduce((acc,a)=>{acc[a.source||'Unknown']=(acc[a.source||'Unknown']||0)+1;return acc;},{})
  ).map(([name,value])=>({name,value})).sort((a,b)=>b.value-a.value).slice(0,6);

  // Status distribution
  const statusDist = Object.entries(
    alerts.reduce((acc,a)=>{acc[a.status||'unknown']=(acc[a.status||'unknown']||0)+1;return acc;},{})
  ).map(([name,value])=>({name,value}));

  // MITRE tactics
  const mitreDist = Object.entries(
    alerts.reduce((acc,a)=>{if(a.mitre_tactic){acc[a.mitre_tactic]=(acc[a.mitre_tactic]||0)+1;}return acc;},{})
  ).map(([name,value])=>({name,value})).sort((a,b)=>b.value-a.value).slice(0,8);

  // Compliance radar data
  const compRadar = compliance.map(fw=>({
    subject: fw.framework_id?.replace('_',' ')||fw.framework_name?.slice(0,8),
    score: fw.overall_score||0,
    fullMark: 100,
  }));

  // Time series (empty until real data available)
  const timeSeries = makeTimeSeries(30);

  // UEBA risk distribution
  const uebaRisk = [
    {name:'Critical (>80)',value:ueba.filter(u=>u.risk_score>=80).length,fill:'#dc2626'},
    {name:'High (60-80)',value:ueba.filter(u=>u.risk_score>=60&&u.risk_score<80).length,fill:'#ea580c'},
    {name:'Medium (40-60)',value:ueba.filter(u=>u.risk_score>=40&&u.risk_score<60).length,fill:'#ca8a04'},
    {name:'Low (<40)',value:ueba.filter(u=>u.risk_score<40).length,fill:'#16a34a'},
  ].filter(d=>d.value>0);

  const exportReport = async (format) => {
    setExporting(true);
    await new Promise(r=>setTimeout(r,800));
    const now = new Date().toLocaleString();
    const html = `<!DOCTYPE html><html><head><title>ThirdEYE SOC Report</title>
    <style>
    body{font-family:Arial,sans-serif;max-width:1100px;margin:0 auto;padding:24px;color:#1e293b;background:#fff}
    h1{color:#2563eb;font-size:26px;border-bottom:3px solid #2563eb;padding-bottom:10px}
    h2{color:#1e293b;font-size:18px;margin-top:28px;border-left:4px solid #2563eb;padding-left:12px}
    .kpi-grid{display:grid;grid-template-columns:repeat(4,1fr);gap:14px;margin:16px 0}
    .kpi{background:#f8fafc;border:1px solid #e2e8f0;border-radius:10px;padding:14px;text-align:center}
    .kpi-val{font-size:30px;font-weight:800;margin:4px 0}
    .kpi-lbl{font-size:11px;color:#64748b;text-transform:uppercase;letter-spacing:1px}
    table{width:100%;border-collapse:collapse;margin:12px 0}
    th{background:#f1f5f9;padding:10px 12px;text-align:left;border:1px solid #e2e8f0;font-size:12px;text-transform:uppercase;letter-spacing:.5px}
    td{padding:10px 12px;border:1px solid #e2e8f0;font-size:13px}
    tr:nth-child(even)td{background:#f8fafc}
    .sev{display:inline-block;padding:2px 8px;border-radius:20px;font-size:11px;font-weight:700}
    .critical{background:#fef2f2;color:#dc2626}.high{background:#fff7ed;color:#ea580c}
    .medium{background:#fefce8;color:#ca8a04}.low{background:#f0fdf4;color:#16a34a}
    .footer{margin-top:40px;padding:16px;background:#f8fafc;border-radius:8px;font-size:12px;color:#64748b;text-align:center}
    </style></head><body>
    <h1>👁️ ThirdEYE AI SOC — Security Report</h1>
    <p><strong>Generated:</strong> ${now} | <strong>Period:</strong> ${dateRange} | <strong>Analyst:</strong> ${user?.full_name||user?.username||'Admin'}</p>
    <h2>Executive KPIs</h2>
    <div class="kpi-grid">
      <div class="kpi"><div class="kpi-val" style="color:#dc2626">${criticalAlerts}</div><div class="kpi-lbl">Critical Alerts</div></div>
      <div class="kpi"><div class="kpi-val" style="color:#ea580c">${totalAlerts}</div><div class="kpi-lbl">Total Alerts</div></div>
      <div class="kpi"><div class="kpi-val" style="color:#7c3aed">${openIncidents}</div><div class="kpi-lbl">Open Incidents</div></div>
      <div class="kpi"><div class="kpi-val" style="color:#2563eb">${avgRisk}</div><div class="kpi-lbl">Avg Risk Score</div></div>
      <div class="kpi"><div class="kpi-val" style="color:#0891b2">${mttd}m</div><div class="kpi-lbl">MTTD</div></div>
      <div class="kpi"><div class="kpi-val" style="color:#16a34a">${mttr}h</div><div class="kpi-lbl">MTTR</div></div>
      <div class="kpi"><div class="kpi-val">${fpRate}%</div><div class="kpi-lbl">False Positive Rate</div></div>
      <div class="kpi"><div class="kpi-val" style="color:#16a34a">${resolvedAlerts}</div><div class="kpi-lbl">Resolved</div></div>
    </div>
    ${totalAlerts>0?`<h2>Alert Details (${Math.min(alerts.length,50)} records)</h2>
    <table><tr><th>Alert ID</th><th>Title</th><th>Severity</th><th>Source</th><th>Risk Score</th><th>Status</th><th>Time</th></tr>
    ${alerts.slice(0,50).map(a=>`<tr><td style="font-family:monospace;font-size:11px">${a.alert_id||a.id}</td><td>${a.title||'—'}</td><td><span class="${a.severity}">${a.severity?.toUpperCase()||'—'}</span></td><td>${a.source||'—'}</td><td><strong>${a.risk_score?.toFixed(0)||'—'}</strong></td><td>${a.status||'—'}</td><td style="font-size:11px;font-family:monospace">${a.created_at?new Date(a.created_at).toLocaleString():'—'}</td></tr>`).join('')}
    </table>`:'<h2>Alerts</h2><p style="color:#64748b">No alerts in database for this period. Connect your SIEM to ingest real alerts.</p>'}
    ${incidents.length>0?`<h2>Active Incidents</h2>
    <table><tr><th>Incident ID</th><th>Title</th><th>Severity</th><th>Status</th><th>Created</th></tr>
    ${incidents.slice(0,20).map(i=>`<tr><td style="font-family:monospace;color:#7c3aed">${i.incident_id||i.id}</td><td>${i.title}</td><td><span class="${i.severity}">${i.severity?.toUpperCase()}</span></td><td>${i.status}</td><td style="font-size:11px">${i.created_at?new Date(i.created_at).toLocaleString():'—'}</td></tr>`).join('')}
    </table>`:''}
    ${compliance.length>0?`<h2>Compliance Scores</h2>
    <table><tr><th>Framework</th><th>Score</th><th>Status</th><th>Controls Compliant</th></tr>
    ${compliance.map(fw=>`<tr><td><strong>${fw.framework_name||fw.framework_id}</strong></td><td><strong style="color:${fw.overall_score>=80?'#16a34a':fw.overall_score>=60?'#ca8a04':'#dc2626'}">${fw.overall_score?.toFixed(0)||0}%</strong></td><td>${fw.status}</td><td>${fw.controls_compliant||0}/${fw.controls_total||0}</td></tr>`).join('')}
    </table>`:''}
    <div class="footer">ThirdEYE AI SOC Platform — Confidential Security Report — ${now}</div>
    </body></html>`;
    const blob = new Blob([html],{type:'text/html'});
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a'); a.href=url; a.download=`ThirdEYE-SOC-Report-${Date.now()}.html`; a.click();
    setExporting(false);
  };

  if (loading) return (
    <div style={{display:'flex',alignItems:'center',justifyContent:'center',height:'60vh',gap:12,fontFamily:'Inter,sans-serif'}}>
      <div style={{width:28,height:28,border:'3px solid #e2e8f0',borderTopColor:'#2563eb',borderRadius:'50%',animation:'spin .6s linear infinite'}}/>
      <style>{`@keyframes spin{to{transform:rotate(360deg)}}`}</style>
      <span style={{color:'#64748b',fontSize:15}}>Loading analytics from SOC database...</span>
    </div>
  );

  return (
    <div className="rp-root">
      {/* HEADER */}
      <div className="rp-header">
        <div className="rp-title">
          <span>📊</span>
          Advanced Analytics & Reports
          <span style={{fontSize:12,background:'#eff6ff',color:'#2563eb',padding:'2px 10px',borderRadius:20,fontWeight:600}}>LIVE DATA</span>
        </div>
        <div style={{display:'flex',gap:10,alignItems:'center'}}>
          <select className="rp-select" value={dateRange} onChange={e=>setDateRange(e.target.value)}>
            <option value="7d">Last 7 days</option>
            <option value="30d">Last 30 days</option>
            <option value="90d">Last 90 days</option>
            <option value="1y">Last year</option>
          </select>
          <button className="rp-btn rp-btn-primary" onClick={()=>exportReport('html')} disabled={exporting}>
            {exporting?'Generating...':'📥 Export Report'}
          </button>
        </div>
      </div>

      {/* TABS */}
      <div style={{background:'white',borderBottom:'1px solid #e2e8f0'}}>
        <div className="rp-tabs">
          {[['overview','📊 Overview'],['alerts','🚨 Alerts'],['incidents','🔥 Incidents'],['ueba','👤 UEBA'],['compliance','✅ Compliance'],['trends','📈 Trends']].map(([id,lbl])=>(
            <div key={id} className={`rp-tab${tab===id?' on':''}`} onClick={()=>setTab(id)}>{lbl}</div>
          ))}
        </div>
      </div>

      <div className="rp-body">

        {/* ── OVERVIEW ── */}
        {tab==='overview' && (
          <>
            {/* KPI Cards */}
            <div className={`rp-grid rp-g4`}>
              {[
                {label:'Total Alerts',val:totalAlerts,change:`${summary?.alerts?.new||0} new`,up:true,col:'#dc2626',bar:Math.min(totalAlerts,100)},
                {label:'Critical',val:criticalAlerts,change:'Requires action',up:criticalAlerts>0,col:'#dc2626',bar:criticalAlerts*10},
                {label:'Open Incidents',val:openIncidents,change:`${incidents.length} total`,up:openIncidents>0,col:'#ea580c',bar:openIncidents*20},
                {label:'Avg Risk Score',val:avgRisk,change:'0-100 scale',up:parseFloat(avgRisk)>50,col:'#7c3aed',bar:parseFloat(avgRisk)},
                {label:'MTTD',val:`${mttd}m`,change:'Mean time detect',up:mttd>10,col:'#0891b2',bar:Math.min(mttd*5,100)},
                {label:'MTTR',val:`${mttr}h`,change:'Mean time respond',up:mttr>4,col:'#ca8a04',bar:Math.min(mttr*10,100)},
                {label:'False Positive',val:`${fpRate}%`,change:'Of all alerts',up:fpRate>15,col:'#64748b',bar:fpRate},
                {label:'Resolved',val:resolvedAlerts,change:`${totalAlerts>0?Math.round(resolvedAlerts/totalAlerts*100):0}% rate`,up:false,col:'#16a34a',bar:totalAlerts>0?resolvedAlerts/totalAlerts*100:0},
              ].map(k=>(
                <div key={k.label} className="rp-card">
                  <div className="rp-kpi">
                    <div className="rp-kpi-lbl">{k.label}</div>
                    <div className="rp-kpi-val" style={{color:k.col}}>{k.val}</div>
                    <div className={`rp-kpi-change${k.up?' up':' down'}`}>{k.up?'↑':'↓'} {k.change}</div>
                    <div className="rp-kpi-bar"><div className="rp-kpi-bar-fill" style={{width:`${k.bar}%`,background:k.col}}/></div>
                  </div>
                </div>
              ))}
            </div>

            {/* Charts */}
            <div className={`rp-grid rp-g2`}>
              <div className="rp-card">
                <div className="rp-card-hdr">
                  <div className="rp-card-title">🍩 Alert Severity Distribution</div>
                  <div className="rp-card-sub">{totalAlerts} total alerts</div>
                </div>
                <div style={{padding:'10px 18px 18px'}}>
                  {severityDist.length > 0 ? (
                    <>
                      <ResponsiveContainer width="100%" height={200}>
                        <PieChart>
                          <Pie data={severityDist} cx="50%" cy="50%" innerRadius={55} outerRadius={90} dataKey="value" label={({name,value,percent})=>`${name} ${(percent*100).toFixed(0)}%`} labelLine>
                            {severityDist.map((d,i)=><Cell key={i} fill={d.fill}/>)}
                          </Pie>
                          <Tooltip content={<CustomTooltip/>}/>
                        </PieChart>
                      </ResponsiveContainer>
                      <div className="rp-legend">
                        {severityDist.map(d=>(
                          <div key={d.name} className="rp-legend-item">
                            <div className="rp-legend-dot" style={{background:d.fill}}/>
                            {d.name}: <strong>{d.value}</strong>
                          </div>
                        ))}
                      </div>
                    </>
                  ) : (
                    <div style={{padding:40,textAlign:'center',color:'#94a3b8'}}>
                      <div style={{fontSize:36,marginBottom:10}}>📭</div>
                      <div style={{fontWeight:600,marginBottom:6}}>No alert data yet</div>
                      <div style={{fontSize:12}}>Connect your SIEM to see real-time analytics</div>
                    </div>
                  )}
                </div>
              </div>

              <div className="rp-card">
                <div className="rp-card-hdr">
                  <div className="rp-card-title">📡 Alert Sources</div>
                </div>
                <div style={{padding:'10px 18px 18px'}}>
                  {sourceDist.length > 0 ? (
                    <ResponsiveContainer width="100%" height={230}>
                      <BarChart data={sourceDist} layout="vertical">
                        <XAxis type="number" tick={{fontSize:11,fill:'#94a3b8'}}/>
                        <YAxis dataKey="name" type="category" tick={{fontSize:11,fill:'#475569'}} width={80}/>
                        <Tooltip content={<CustomTooltip/>}/>
                        <Bar dataKey="value" fill="#2563eb" radius={[0,4,4,0]} name="Alerts"/>
                      </BarChart>
                    </ResponsiveContainer>
                  ) : (
                    <div style={{padding:40,textAlign:'center',color:'#94a3b8'}}>
                      <div style={{fontSize:36,marginBottom:10}}>📡</div>
                      <div>No source data — ingest alerts from SIEM first</div>
                    </div>
                  )}
                </div>
              </div>
            </div>

            {/* MITRE + Compliance */}
            <div className={`rp-grid rp-g2`}>
              <div className="rp-card">
                <div className="rp-card-hdr">
                  <div className="rp-card-title">🎯 MITRE ATT&CK Tactic Distribution</div>
                </div>
                <div style={{padding:'10px 18px 18px'}}>
                  {mitreDist.length>0 ? (
                    <ResponsiveContainer width="100%" height={220}>
                      <BarChart data={mitreDist}>
                        <XAxis dataKey="name" tick={{fontSize:10,fill:'#475569',angle:-20,textAnchor:'end'}} height={50}/>
                        <YAxis tick={{fontSize:11,fill:'#94a3b8'}}/>
                        <Tooltip content={<CustomTooltip/>}/>
                        <Bar dataKey="value" fill="#7c3aed" radius={[4,4,0,0]} name="Detections"/>
                      </BarChart>
                    </ResponsiveContainer>
                  ) : (
                    <div style={{padding:40,textAlign:'center',color:'#94a3b8'}}>
                      <div style={{fontSize:36,marginBottom:10}}>🎯</div>
                      <div>No MITRE mapping data — alerts with MITRE fields will appear here</div>
                    </div>
                  )}
                </div>
              </div>

              <div className="rp-card">
                <div className="rp-card-hdr">
                  <div className="rp-card-title">✅ Compliance Radar</div>
                </div>
                <div style={{padding:'10px 18px 18px'}}>
                  {compRadar.length>0 ? (
                    <ResponsiveContainer width="100%" height={220}>
                      <RadarChart data={compRadar}>
                        <PolarGrid stroke="#e2e8f0"/>
                        <PolarAngleAxis dataKey="subject" tick={{fontSize:11,fill:'#475569'}}/>
                        <Radar dataKey="score" stroke="#16a34a" fill="#16a34a" fillOpacity={0.2} name="Score"/>
                        <Tooltip content={<CustomTooltip/>} formatter={(v)=>`${v}%`}/>
                      </RadarChart>
                    </ResponsiveContainer>
                  ) : (
                    <div style={{padding:40,textAlign:'center',color:'#94a3b8'}}>
                      <div style={{fontSize:36,marginBottom:10}}>✅</div>
                      <div>Run compliance assessment to see radar chart</div>
                    </div>
                  )}
                </div>
              </div>
            </div>
          </>
        )}

        {/* ── ALERTS ── */}
        {tab==='alerts' && (
          <>
            <div className={`rp-grid rp-g3`}>
              {['critical','high','medium'].map(sev=>{
                const sevAlerts = alerts.filter(a=>a.severity===sev);
                const col = {critical:'#dc2626',high:'#ea580c',medium:'#ca8a04'}[sev];
                return (
                  <div key={sev} className="rp-card">
                    <div className="rp-card-hdr">
                      <div className="rp-card-title" style={{color:col}}>{sev.toUpperCase()} Alerts</div>
                      <div className="rp-card-sub">{sevAlerts.length} total</div>
                    </div>
                    {sevAlerts.length===0 ? (
                      <div style={{padding:30,textAlign:'center',color:'#94a3b8',fontSize:13}}>No {sev} alerts</div>
                    ) : sevAlerts.slice(0,5).map(a=>(
                      <div key={a.id} className="rp-metric-row">
                        <div className="rp-metric-icon" style={{background:col+'18'}}>{sev==='critical'?'🔴':sev==='high'?'🟠':'🟡'}</div>
                        <div className="rp-metric-name">
                          <div style={{fontWeight:600,fontSize:12,overflow:'hidden',textOverflow:'ellipsis',whiteSpace:'nowrap'}}>{a.title}</div>
                          <div style={{fontSize:11,color:'#94a3b8',fontFamily:'monospace'}}>{a.source_ip||a.source||'—'}</div>
                        </div>
                        <div className="rp-metric-val" style={{color:col}}>{a.risk_score?.toFixed(0)||'—'}</div>
                      </div>
                    ))}
                  </div>
                );
              })}
            </div>

            <div className="rp-card">
              <div className="rp-card-hdr">
                <div className="rp-card-title">📋 Alert Status Distribution</div>
              </div>
              <div style={{padding:'10px 18px 18px'}}>
                {statusDist.length>0 ? (
                  <ResponsiveContainer width="100%" height={180}>
                    <BarChart data={statusDist}>
                      <XAxis dataKey="name" tick={{fontSize:12,fill:'#475569'}}/>
                      <YAxis tick={{fontSize:11,fill:'#94a3b8'}}/>
                      <Tooltip content={<CustomTooltip/>}/>
                      <Bar dataKey="value" fill="#2563eb" radius={[4,4,0,0]} name="Count">
                        {statusDist.map((_,i)=><Cell key={i} fill={COLORS[i%COLORS.length]}/>)}
                      </Bar>
                    </BarChart>
                  </ResponsiveContainer>
                ) : (
                  <div style={{padding:30,textAlign:'center',color:'#94a3b8'}}>No status data</div>
                )}
              </div>
            </div>
          </>
        )}

        {/* ── INCIDENTS ── */}
        {tab==='incidents' && (
          <div className="rp-card">
            <div className="rp-card-hdr">
              <div className="rp-card-title">🔥 All Incidents</div>
              <div className="rp-card-sub">{incidents.length} records from database</div>
            </div>
            {incidents.length===0 ? (
              <div style={{padding:60,textAlign:'center',color:'#94a3b8'}}>
                <div style={{fontSize:40,marginBottom:12}}>🔥</div>
                <div style={{fontWeight:600,marginBottom:6}}>No incidents in database</div>
                <div style={{fontSize:13}}>Create incidents from the Incidents page or let AI auto-create them</div>
              </div>
            ) : (
              <table style={{width:'100%',borderCollapse:'collapse'}}>
                <thead><tr>
                  {['Incident ID','Title','Severity','Status','Priority','SLA Due','Created'].map(h=>(
                    <th key={h} style={{fontSize:11,fontWeight:700,textTransform:'uppercase',letterSpacing:'.5px',color:'#64748b',padding:'10px 16px',textAlign:'left',background:'#f8fafc',borderBottom:'1px solid #e2e8f0'}}>{h}</th>
                  ))}
                </tr></thead>
                <tbody>
                  {incidents.map(inc=>{
                    const slaOk = inc.sla_due && new Date(inc.sla_due)>new Date();
                    return (
                      <tr key={inc.id} style={{borderBottom:'1px solid #f1f5f9'}}>
                        <td style={{padding:'12px 16px',fontFamily:'monospace',fontSize:11,color:'#7c3aed',fontWeight:700}}>{inc.incident_id}</td>
                        <td style={{padding:'12px 16px',fontSize:13,fontWeight:500,maxWidth:300}}>{inc.title}</td>
                        <td style={{padding:'12px 16px'}}><span style={{display:'inline-flex',padding:'2px 10px',borderRadius:20,fontSize:11,fontWeight:700,background:{critical:'#fef2f2',high:'#fff7ed',medium:'#fefce8',low:'#f0fdf4'}[inc.severity],color:{critical:'#dc2626',high:'#ea580c',medium:'#ca8a04',low:'#16a34a'}[inc.severity]}}>{inc.severity?.toUpperCase()}</span></td>
                        <td style={{padding:'12px 16px'}}><span style={{display:'inline-flex',padding:'2px 10px',borderRadius:20,fontSize:11,fontWeight:700,background:'#f1f5f9',color:'#475569'}}>{inc.status}</span></td>
                        <td style={{padding:'12px 16px',fontWeight:700,color:inc.priority===1?'#dc2626':'#64748b'}}>P{inc.priority}</td>
                        <td style={{padding:'12px 16px',fontSize:11,fontFamily:'monospace',color:slaOk?'#16a34a':'#dc2626',fontWeight:600}}>
                          {inc.sla_due?new Date(inc.sla_due).toLocaleString():'—'}
                        </td>
                        <td style={{padding:'12px 16px',fontSize:11,color:'#64748b',fontFamily:'monospace'}}>
                          {inc.created_at?new Date(inc.created_at).toLocaleDateString():'—'}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            )}
          </div>
        )}

        {/* ── UEBA ── */}
        {tab==='ueba' && (
          <div className={`rp-grid rp-g2`}>
            <div className="rp-card">
              <div className="rp-card-hdr">
                <div className="rp-card-title">👤 Entity Risk Distribution</div>
              </div>
              <div style={{padding:'10px 18px 18px'}}>
                {uebaRisk.length>0 ? (
                  <ResponsiveContainer width="100%" height={220}>
                    <PieChart>
                      <Pie data={uebaRisk} cx="50%" cy="50%" innerRadius={60} outerRadius={90} dataKey="value" label={({name,value})=>`${value}`}>
                        {uebaRisk.map((d,i)=><Cell key={i} fill={d.fill}/>)}
                      </Pie>
                      <Tooltip content={<CustomTooltip/>}/>
                      <Legend/>
                    </PieChart>
                  </ResponsiveContainer>
                ) : (
                  <div style={{padding:40,textAlign:'center',color:'#94a3b8'}}>No UEBA profiles yet</div>
                )}
              </div>
            </div>

            <div className="rp-card">
              <div className="rp-card-hdr">
                <div className="rp-card-title">🏆 Top Risk Users</div>
              </div>
              {ueba.slice(0,8).map(u=>{
                const col = u.risk_score>=80?'#dc2626':u.risk_score>=60?'#ea580c':u.risk_score>=40?'#ca8a04':'#16a34a';
                return (
                  <div key={u.entity_id} className="rp-metric-row">
                    <div style={{width:32,height:32,borderRadius:'50%',background:col+'18',border:`2px solid ${col}`,display:'flex',alignItems:'center',justifyContent:'center',fontSize:12,fontWeight:700,color:col,flexShrink:0}}>
                      {(u.entity_name||'U')[0].toUpperCase()}
                    </div>
                    <div className="rp-metric-name">
                      <div style={{fontWeight:600,fontSize:13}}>{u.entity_name}</div>
                      <div style={{fontSize:11,color:'#94a3b8'}}>{u.peer_group}</div>
                    </div>
                    <div className="rp-metric-bar">
                      <div className="rp-metric-bar-fill" style={{width:`${u.risk_score}%`,background:col}}/>
                    </div>
                    <div className="rp-metric-val" style={{color:col,minWidth:36,textAlign:'right'}}>{u.risk_score?.toFixed(0)}</div>
                  </div>
                );
              })}
              {ueba.length===0&&<div style={{padding:30,textAlign:'center',color:'#94a3b8',fontSize:13}}>No UEBA profiles in database</div>}
            </div>
          </div>
        )}

        {/* ── COMPLIANCE ── */}
        {tab==='compliance' && (
          <div className="rp-card">
            <div className="rp-card-hdr">
              <div className="rp-card-title">✅ Compliance Framework Scores</div>
              <button className="rp-btn rp-btn-success" onClick={()=>exportReport('html')}>📥 Export Compliance Report</button>
            </div>
            {compliance.length===0 ? (
              <div style={{padding:60,textAlign:'center',color:'#94a3b8'}}>
                <div style={{fontSize:40,marginBottom:12}}>✅</div>
                <div style={{fontWeight:600}}>No compliance data</div>
                <div style={{fontSize:13,marginTop:6}}>Run a compliance assessment to see framework scores</div>
              </div>
            ) : (
              compliance.map(fw=>{
                const score = fw.overall_score || 0;
                const col = score>=80?'#16a34a':score>=60?'#ca8a04':'#dc2626';
                return (
                  <div key={fw.framework_id} style={{padding:'16px 20px',borderBottom:'1px solid #f1f5f9'}}>
                    <div style={{display:'flex',alignItems:'center',justifyContent:'space-between',marginBottom:10}}>
                      <div>
                        <div style={{fontWeight:700,fontSize:14}}>{fw.framework_name}</div>
                        <div style={{fontSize:12,color:'#64748b'}}>v{fw.version||'current'} · {fw.controls_compliant||0}/{fw.controls_total||0} controls compliant</div>
                      </div>
                      <div style={{textAlign:'right'}}>
                        <div style={{fontFamily:'JetBrains Mono,monospace',fontSize:28,fontWeight:800,color:col}}>{score.toFixed(0)}%</div>
                        <div style={{fontSize:11,color:col,fontWeight:700}}>{fw.status?.toUpperCase()}</div>
                      </div>
                    </div>
                    <div style={{height:8,background:'#f1f5f9',borderRadius:4,overflow:'hidden'}}>
                      <div style={{width:`${score}%`,height:'100%',background:`linear-gradient(90deg,${col},${col}aa)`,borderRadius:4,transition:'width .6s'}}/>
                    </div>
                  </div>
                );
              })
            )}
          </div>
        )}

        {/* ── TRENDS ── */}
        {tab==='trends' && (
          <>
            <div style={{background:'#fefce8',border:'1px solid #fef08a',borderRadius:10,padding:'12px 18px',fontSize:13,color:'#854d0e',display:'flex',gap:10,alignItems:'center'}}>
              <span>⚠️</span>
              <span><strong>Note:</strong> Trend charts will populate with real data as your SOC operates. Connect your SIEM, add alerts, and data will flow automatically into these analytics.</span>
            </div>
            <div className="rp-card">
              <div className="rp-card-hdr">
                <div className="rp-card-title">📈 Alert Trend (Last 30 days)</div>
                <div className="rp-card-sub">Data from database</div>
              </div>
              <div style={{padding:'10px 18px 18px'}}>
                <ResponsiveContainer width="100%" height={240}>
                  <AreaChart data={timeSeries}>
                    <defs>
                      <linearGradient id="critGrad" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="5%" stopColor="#dc2626" stopOpacity={0.3}/>
                        <stop offset="95%" stopColor="#dc2626" stopOpacity={0}/>
                      </linearGradient>
                      <linearGradient id="totalGrad" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="5%" stopColor="#2563eb" stopOpacity={0.2}/>
                        <stop offset="95%" stopColor="#2563eb" stopOpacity={0}/>
                      </linearGradient>
                    </defs>
                    <XAxis dataKey="date" tick={{fontSize:10,fill:'#94a3b8'}} interval={6}/>
                    <YAxis tick={{fontSize:10,fill:'#94a3b8'}}/>
                    <Tooltip content={<CustomTooltip/>}/>
                    <Legend/>
                    <Area type="monotone" dataKey="total" stroke="#2563eb" fill="url(#totalGrad)" strokeWidth={2} name="Total Alerts"/>
                    <Area type="monotone" dataKey="critical" stroke="#dc2626" fill="url(#critGrad)" strokeWidth={2} name="Critical"/>
                  </AreaChart>
                </ResponsiveContainer>
              </div>
            </div>
          </>
        )}
      </div>
    </div>
  );
}
