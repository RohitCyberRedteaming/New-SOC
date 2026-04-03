import React, { useState, useEffect } from 'react';
import api from '../api';

const CSS = `
@import url('https://fonts.googleapis.com/css2?family=Rajdhani:wght@400;600;700&family=Share+Tech+Mono&family=Orbitron:wght@700;900&family=Exo+2:wght@300;400;600&display=swap');
.soar-root{font-family:'Exo 2',sans-serif;background:#06080f;color:#c8d8f0;min-height:100%;--accent:#00d4ff;--red:#ff2244;--orange:#ff6600;--green:#00ff88;--yellow:#ffd700;--purple:#9945ff;--border:rgba(0,212,255,0.14);--panel:rgba(8,14,28,0.95);}
.soar-root::before{content:'';position:fixed;inset:0;background:repeating-linear-gradient(0deg,transparent,transparent 2px,rgba(0,212,255,.012) 2px,rgba(0,212,255,.012) 4px);pointer-events:none;z-index:0;}
.soar-hdr{position:relative;z-index:1;background:rgba(4,8,18,.98);border-bottom:1px solid rgba(0,212,255,.3);padding:18px 28px;display:flex;align-items:center;justify-content:space-between;box-shadow:0 0 40px rgba(0,212,255,.1);}
.soar-logo{font-family:'Orbitron',monospace;font-size:18px;font-weight:900;color:var(--accent);letter-spacing:3px;text-shadow:0 0 20px rgba(0,212,255,.5);}
.soar-body{position:relative;z-index:1;padding:20px 28px;display:flex;flex-direction:column;gap:18px;}
.soar-panel{background:var(--panel);border:1px solid var(--border);border-radius:10px;overflow:hidden;position:relative;}
.soar-panel::before{content:'';position:absolute;top:0;left:0;right:0;height:1px;background:linear-gradient(90deg,transparent,var(--accent),transparent);opacity:.3;}
.soar-ph{display:flex;align-items:center;justify-content:space-between;padding:12px 18px;border-bottom:1px solid var(--border);}
.soar-pt{font-family:'Rajdhani',sans-serif;font-size:12px;font-weight:700;text-transform:uppercase;letter-spacing:2px;color:var(--accent);display:flex;align-items:center;gap:7px;}
.soar-pt::before{content:'◈';font-size:10px;}
.soar-ptag{font-family:'Share Tech Mono',monospace;font-size:9px;color:#4a6080;border:1px solid var(--border);padding:2px 7px;border-radius:3px;}
.soar-g2{display:grid;grid-template-columns:1fr 1fr;gap:18px;}
.soar-g3{display:grid;grid-template-columns:1fr 1fr 1fr;gap:18px;}
.soar-btn{display:inline-flex;align-items:center;gap:6px;padding:8px 16px;border-radius:6px;font-family:'Share Tech Mono',monospace;font-size:10px;font-weight:700;cursor:pointer;border:none;transition:all .2s;letter-spacing:1px;white-space:nowrap;}
.soar-btn-primary{background:var(--accent);color:#06080f;} .soar-btn-primary:hover{box-shadow:0 0 16px rgba(0,212,255,.4);}
.soar-btn-danger{background:var(--red);color:white;} 
.soar-btn-success{background:var(--green);color:#06080f;}
.soar-btn-ghost{background:rgba(0,212,255,.06);border:1px solid var(--border);color:var(--accent);}
.soar-btn-orange{background:rgba(255,102,0,.1);border:1px solid rgba(255,102,0,.3);color:var(--orange);}
.soar-btn-sm{padding:4px 10px;font-size:9px;}
.soar-btn:disabled{opacity:.4;cursor:not-allowed;}
.soar-tabs{display:flex;gap:4px;padding:14px 18px 0;border-bottom:1px solid var(--border);}
.soar-tab{padding:9px 18px;cursor:pointer;font-family:'Rajdhani',sans-serif;font-size:12px;font-weight:600;color:#4a6080;border-bottom:2px solid transparent;transition:all .2s;letter-spacing:.5px;text-transform:uppercase;}
.soar-tab:hover{color:#c8d8f0;}.soar-tab.on{color:var(--accent);border-bottom-color:var(--accent);}
.soar-table{width:100%;border-collapse:collapse;}
.soar-table th{font-family:'Share Tech Mono',monospace;font-size:9px;color:#4a6080;letter-spacing:1.5px;padding:9px 16px;text-align:left;background:rgba(0,0,0,.3);border-bottom:1px solid var(--border);}
.soar-table td{font-family:'Share Tech Mono',monospace;font-size:11px;padding:10px 16px;border-bottom:1px solid rgba(0,212,255,.04);color:#c8d8f0;}
.soar-table tr:hover td{background:rgba(0,212,255,.04);cursor:pointer;}
.soar-kpi-row{display:grid;grid-template-columns:repeat(5,1fr);gap:12px;}
.soar-kpi{background:rgba(0,0,0,.3);border:1px solid var(--border);border-radius:8px;padding:14px;position:relative;overflow:hidden;}
.soar-kpi-val{font-family:'Orbitron',monospace;font-size:26px;font-weight:700;line-height:1;}
.soar-kpi-lbl{font-family:'Share Tech Mono',monospace;font-size:9px;color:#4a6080;letter-spacing:1.5px;text-transform:uppercase;margin-top:5px;}
.soar-kpi-bar{height:2px;border-radius:1px;margin-top:10px;background:rgba(255,255,255,.1);}
.soar-pb-item{padding:12px 18px;border-bottom:1px solid rgba(0,212,255,.06);}
.soar-pb-name{font-family:'Rajdhani',sans-serif;font-size:14px;font-weight:700;margin-bottom:5px;}
.soar-pb-desc{font-size:12px;color:#4a6080;margin-bottom:10px;line-height:1.5;}
.soar-pb-steps{display:flex;gap:4px;flex-wrap:wrap;margin-bottom:10px;}
.soar-step-pill{font-family:'Share Tech Mono',monospace;font-size:9px;padding:2px 8px;background:rgba(0,212,255,.06);border:1px solid rgba(0,212,255,.15);border-radius:4px;color:var(--accent);}
.soar-exe-item{padding:10px 16px;border-bottom:1px solid rgba(0,212,255,.04);}
.soar-exe-pb{font-family:'Rajdhani',sans-serif;font-size:13px;font-weight:700;}
.soar-exe-meta{font-family:'Share Tech Mono',monospace;font-size:10px;color:#4a6080;margin-top:3px;}
.soar-prog-bar{height:4px;background:rgba(255,255,255,.08);border-radius:2px;overflow:hidden;margin:6px 0;}
.soar-prog-fill{height:100%;border-radius:2px;transition:width .8s;}
.soar-badge{display:inline-flex;align-items:center;padding:2px 8px;border-radius:20px;font-size:10px;font-weight:700;font-family:'Share Tech Mono',monospace;}
.soar-empty{text-align:center;padding:50px;color:#4a6080;}
.soar-spin{width:14px;height:14px;border:2px solid rgba(0,212,255,.2);border-top-color:var(--accent);border-radius:50%;animation:soar-spin .6s linear infinite;display:inline-block;}
@keyframes soar-spin{to{transform:rotate(360deg)}}
.soar-modal-bg{position:fixed;inset:0;background:rgba(0,0,0,.85);z-index:1000;display:flex;align-items:center;justify-content:center;backdrop-filter:blur(8px);}
.soar-modal{background:rgba(6,8,15,.99);border:1px solid var(--accent);border-radius:12px;padding:24px;width:600px;max-width:95vw;max-height:90vh;overflow-y:auto;box-shadow:0 0 60px rgba(0,212,255,.2);}
.soar-modal-title{font-family:'Orbitron',monospace;font-size:14px;font-weight:700;color:var(--accent);margin-bottom:18px;display:flex;align-items:center;justify-content:space-between;}
.soar-inp{width:100%;background:rgba(0,212,255,.04);border:1px solid var(--border);border-radius:6px;padding:9px 14px;color:#c8d8f0;font-size:12px;font-family:'Share Tech Mono',monospace;outline:none;box-sizing:border-box;}
.soar-inp:focus{border-color:var(--accent);}
.soar-lbl{font-family:'Share Tech Mono',monospace;font-size:9px;color:#4a6080;letter-spacing:1.5px;display:block;margin-bottom:6px;}
.soar-field{margin-bottom:14px;}
@media(max-width:1000px){.soar-g2,.soar-g3{grid-template-columns:1fr;}.soar-kpi-row{grid-template-columns:repeat(3,1fr);}}
`;

function injectCSS(){if(document.getElementById('soar-css'))return;const s=document.createElement('style');s.id='soar-css';s.textContent=CSS;document.head.appendChild(s);}

const PLAYBOOKS = [
  {id:'ransomware_response',name:'🦠 Ransomware Response',desc:'Full containment playbook for ransomware incidents',severity:'critical',steps:['Detect + Alert','Isolate Host (CrowdStrike)','Kill Malicious Process','Block C2 IPs at Firewall','Snapshot Forensics','Notify CISO + Legal','Restore from Backup','Post-Incident Report'],auto:true,avgTime:'12m',runs:0},
  {id:'phishing_response',name:'🎣 Phishing Email Response',desc:'Automated phishing investigation and remediation',severity:'high',steps:['Extract Email IOCs','Query Threat Intel','Check All Recipients','Delete Phishing Emails','Block Sender Domain','Reset Compromised Creds','Create Jira Ticket'],auto:true,avgTime:'8m',runs:0},
  {id:'brute_force_response',name:'🔐 Brute Force Attack Response',desc:'SSH/RDP/VPN brute force containment',severity:'high',steps:['Count Failed Attempts','Identify Source IPs','Block IP at Firewall','Notify User','Force Password Reset','Enable MFA','Create Ticket'],auto:true,avgTime:'5m',runs:0},
  {id:'data_exfil_response',name:'📤 Data Exfiltration Response',desc:'Large outbound transfer investigation',severity:'critical',steps:['Capture Network Traffic','Identify Destination','Block Outbound IP','Collect File Access Logs','UEBA Check on User','Legal Notification','Evidence Preservation'],auto:false,avgTime:'18m',runs:0},
  {id:'malware_response',name:'🛡️ Malware Infection Response',desc:'Endpoint malware detection and cleanup',severity:'high',steps:['Quarantine File','Run EDR Scan','Kill Process Tree','Extract IOCs','Block Hash','Scan Siblings','Reimage if Needed'],auto:true,avgTime:'10m',runs:0},
  {id:'insider_threat',name:'👤 Insider Threat Response',desc:'Suspicious internal user activity response',severity:'medium',steps:['UEBA Risk Score Check','Capture Activity Logs','Disable Account','Preserve Evidence','HR Notification','Legal Review','Investigation Report'],auto:false,avgTime:'25m',runs:0},
  {id:'ddos_response',name:'🌊 DDoS Attack Response',desc:'Volumetric attack mitigation playbook',severity:'high',steps:['Detect Traffic Spike','Identify Attack Type','Enable Rate Limiting','Null Route Attack IPs','Activate CDN WAF','Notify ISP','Monitor Recovery'],auto:true,avgTime:'7m',runs:0},
  {id:'account_compromise',name:'🔑 Account Compromise Response',desc:'Compromised user account containment',severity:'critical',steps:['Detect Anomalous Login','Verify with User','Disable Account','Revoke Sessions','Reset Password','Enable MFA','Audit Recent Activity'],auto:false,avgTime:'15m',runs:0},
];

function ExecuteModal({playbook, onClose, onExecuted}){
  const [dryRun,setDryRun]=useState(true);
  const [alertId,setAlertId]=useState('');
  const [targetIp,setTargetIp]=useState('');
  const [loading,setLoading]=useState(false);
  const [result,setResult]=useState(null);

  const execute=async()=>{
    setLoading(true);
    try{
      const r=await api.post('/api/soar/execute',{playbook_id:playbook.id,dry_run:dryRun,trigger_data:{alert_id:alertId,source_ip:targetIp}});
      setResult(r.data);
      onExecuted();
    }catch(e){
      setResult({error:e.response?.data?.detail||'Execution failed'});
    }
    setLoading(false);
  };

  return(
    <div className="soar-modal-bg" onClick={e=>e.target===e.currentTarget&&onClose()}>
      <div className="soar-modal">
        <div className="soar-modal-title">
          ⚙️ Execute Playbook
          <button className="soar-btn soar-btn-ghost soar-btn-sm" onClick={onClose}>✕ Close</button>
        </div>

        <div style={{background:'rgba(0,212,255,.04)',border:'1px solid rgba(0,212,255,.15)',borderRadius:8,padding:14,marginBottom:18}}>
          <div style={{fontFamily:'Rajdhani,sans-serif',fontWeight:700,fontSize:14,marginBottom:4}}>{playbook.name}</div>
          <div style={{fontFamily:'Share Tech Mono,monospace',fontSize:11,color:'#4a6080'}}>{playbook.desc}</div>
        </div>

        <div className="soar-field">
          <label className="soar-lbl">Alert ID (optional)</label>
          <input className="soar-inp" placeholder="ALT-2024-001" value={alertId} onChange={e=>setAlertId(e.target.value)}/>
        </div>
        <div className="soar-field">
          <label className="soar-lbl">Target IP / Asset</label>
          <input className="soar-inp" placeholder="192.168.1.100" value={targetIp} onChange={e=>setTargetIp(e.target.value)}/>
        </div>

        <div className="soar-field">
          <div style={{display:'flex',gap:12}}>
            <label style={{display:'flex',alignItems:'center',gap:8,cursor:'pointer',fontFamily:'Share Tech Mono,monospace',fontSize:11}}>
              <input type="checkbox" checked={dryRun} onChange={e=>setDryRun(e.target.checked)} style={{accentColor:'var(--accent)'}}/>
              <span style={{color:dryRun?'var(--yellow)':'#4a6080'}}>DRY RUN (no actual changes)</span>
            </label>
          </div>
          {!dryRun&&(
            <div style={{background:'rgba(255,34,68,.06)',border:'1px solid rgba(255,34,68,.2)',borderRadius:6,padding:10,marginTop:10,fontSize:12,color:'var(--red)'}}>
              ⚠️ LIVE EXECUTION: This will make real changes to your environment. Confirm before proceeding.
            </div>
          )}
        </div>

        <div style={{marginBottom:14}}>
          <div className="soar-lbl">Execution Steps Preview</div>
          {playbook.steps.map((step,i)=>(
            <div key={i} style={{display:'flex',gap:10,padding:'5px 0',fontFamily:'Share Tech Mono,monospace',fontSize:11}}>
              <span style={{color:'var(--accent)',minWidth:18}}>{i+1}.</span>
              <span style={{color:'#c8d8f0'}}>{step}</span>
            </div>
          ))}
        </div>

        {result&&(
          <div style={{background:result.error?'rgba(255,34,68,.06)':'rgba(0,255,136,.06)',border:`1px solid ${result.error?'rgba(255,34,68,.3)':'rgba(0,255,136,.3)'}`,borderRadius:8,padding:14,marginBottom:14,fontFamily:'Share Tech Mono,monospace',fontSize:11}}>
            {result.error?`❌ ${result.error}`:`✅ ${dryRun?'Dry run':'Execution'} ${result.status||'completed'}`}
          </div>
        )}

        <div style={{display:'flex',gap:10,justifyContent:'flex-end'}}>
          <button className="soar-btn soar-btn-ghost" onClick={onClose}>Cancel</button>
          <button className={`soar-btn ${dryRun?'soar-btn-ghost soar-btn-orange':'soar-btn-danger'}`} onClick={execute} disabled={loading}>
            {loading?<><div className="soar-spin"/>EXECUTING...</>:dryRun?'🧪 Dry Run':'⚡ Execute LIVE'}
          </button>
        </div>
      </div>
    </div>
  );
}

export default function SOARDashboard(){
  injectCSS();
  const [tab,setTab]=useState('playbooks');
  const [executions,setExecutions]=useState([]);
  const [loading,setLoading]=useState(true);
  const [selectedPB,setSelectedPB]=useState(null);
  const [playbookRuns,setPlaybookRuns]=useState({});
  const [loadingExe,setLoadingExe]=useState(false);

  useEffect(()=>{loadExecutions();},[]);

  const loadExecutions=async()=>{
    setLoading(true);
    try{const r=await api.get('/api/soar/playbooks');
      if(r.data?.executions) setExecutions(r.data.executions);
    }catch{}
    setLoading(false);
  };

  const totalRuns=executions.length;
  const successRuns=executions.filter(e=>e.status==='completed').length;
  const runningRuns=executions.filter(e=>e.status==='running').length;
  const autoBlocked=executions.filter(e=>e.playbook_name?.includes('brute')||e.playbook_name?.includes('ransom')).length;

  const sevCol=(s)=>({critical:'var(--red)',high:'var(--orange)',medium:'var(--yellow)',low:'var(--green)'}[s]||'var(--accent)');

  return(
    <div className="soar-root">
      {selectedPB&&<ExecuteModal playbook={selectedPB} onClose={()=>setSelectedPB(null)} onExecuted={()=>{setSelectedPB(null);loadExecutions();}}/>}

      {/* HEADER */}
      <div className="soar-hdr">
        <div>
          <div className="soar-logo">⚙️ SOAR Playbooks</div>
          <div style={{fontFamily:'Share Tech Mono,monospace',fontSize:10,color:'#4a6080',letterSpacing:'2px',marginTop:2}}>SECURITY ORCHESTRATION · AUTOMATION · RESPONSE</div>
        </div>
        <div style={{display:'flex',gap:18}}>
          {[{val:PLAYBOOKS.length,lbl:'PLAYBOOKS',col:'var(--accent)'},{val:runningRuns,lbl:'RUNNING',col:'var(--green)'},{val:totalRuns,lbl:'TOTAL RUNS',col:'var(--yellow)'}].map(s=>(
            <div key={s.lbl} style={{textAlign:'center',fontFamily:'Share Tech Mono,monospace'}}>
              <div style={{fontSize:20,fontWeight:700,color:s.col}}>{s.val}</div>
              <div style={{fontSize:9,color:'#4a6080',letterSpacing:'1px'}}>{s.lbl}</div>
            </div>
          ))}
        </div>
      </div>

      <div className="soar-body">
        {/* KPI */}
        <div className="soar-kpi-row">
          {[
            {lbl:'Total Playbooks',val:PLAYBOOKS.length,col:'var(--accent)'},
            {lbl:'Auto-Execute',val:PLAYBOOKS.filter(p=>p.auto).length,col:'var(--green)'},
            {lbl:'Requires Approval',val:PLAYBOOKS.filter(p=>!p.auto).length,col:'var(--yellow)'},
            {lbl:'Executions Today',val:totalRuns,col:'var(--accent)'},
            {lbl:'Success Rate',val:totalRuns>0?`${Math.round(successRuns/totalRuns*100)}%`:'—',col:'var(--green)'},
          ].map(k=>(
            <div key={k.lbl} className="soar-kpi">
              <div className="soar-kpi-val" style={{color:k.col}}>{k.val}</div>
              <div className="soar-kpi-lbl">{k.lbl}</div>
              <div className="soar-kpi-bar" style={{background:k.col+'33'}}><div style={{height:'100%',width:'60%',background:k.col,borderRadius:1}}/></div>
            </div>
          ))}
        </div>

        {/* TABS */}
        <div className="soar-panel" style={{border:'none',background:'transparent'}}>
          <div className="soar-tabs" style={{paddingTop:0}}>
            {[['playbooks','📋 All Playbooks'],['executions','⏱️ Execution History'],['configure','⚙️ Configure']].map(([id,lbl])=>(
              <div key={id} className={`soar-tab${tab===id?' on':''}`} onClick={()=>setTab(id)}>{lbl}</div>
            ))}
          </div>
        </div>

        {/* PLAYBOOKS */}
        {tab==='playbooks'&&(
          <div className="soar-panel">
            <div className="soar-ph"><div className="soar-pt">SOAR Playbooks Library</div><div className="soar-ptag">{PLAYBOOKS.length} PLAYBOOKS</div></div>
            {PLAYBOOKS.map(pb=>(
              <div key={pb.id} className="soar-pb-item">
                <div style={{display:'flex',alignItems:'flex-start',justifyContent:'space-between'}}>
                  <div style={{flex:1}}>
                    <div style={{display:'flex',alignItems:'center',gap:10,marginBottom:6}}>
                      <div className="soar-pb-name">{pb.name}</div>
                      <span className="soar-badge" style={{background:sevCol(pb.severity)+'18',color:sevCol(pb.severity),border:`1px solid ${sevCol(pb.severity)}44`}}>{pb.severity.toUpperCase()}</span>
                      {pb.auto&&<span className="soar-badge" style={{background:'rgba(0,255,136,.08)',color:'var(--green)',border:'1px solid rgba(0,255,136,.2)'}}>AUTO</span>}
                    </div>
                    <div className="soar-pb-desc">{pb.desc}</div>
                    <div className="soar-pb-steps">
                      {pb.steps.map((step,i)=><span key={i} className="soar-step-pill">{i+1}. {step}</span>)}
                    </div>
                    <div style={{fontFamily:'Share Tech Mono,monospace',fontSize:10,color:'#4a6080'}}>
                      Avg Time: {pb.avgTime} | {pb.auto?'Fully Automated':'Requires Confirmation'}
                    </div>
                  </div>
                  <div style={{display:'flex',gap:8,flexShrink:0,marginLeft:16}}>
                    <button className="soar-btn soar-btn-primary" onClick={()=>setSelectedPB(pb)}>▶ Execute</button>
                    <button className="soar-btn soar-btn-ghost soar-btn-sm">📋 Edit</button>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}

        {/* EXECUTIONS */}
        {tab==='executions'&&(
          <div className="soar-panel">
            <div className="soar-ph">
              <div className="soar-pt">Execution History</div>
              <button className="soar-btn soar-btn-ghost soar-btn-sm" onClick={loadExecutions}>🔄 Refresh</button>
            </div>
            {loading?(
              <div style={{padding:40,textAlign:'center',color:'#4a6080'}}><div className="soar-spin" style={{width:24,height:24,margin:'0 auto 12px'}}/><br/>Loading from database...</div>
            ):executions.length===0?(
              <div className="soar-empty">
                <div style={{fontSize:36,marginBottom:12,opacity:.4}}>⚙️</div>
                <div>No executions yet — run a playbook to see history</div>
              </div>
            ):(
              <table className="soar-table">
                <thead><tr><th>PLAYBOOK</th><th>STATUS</th><th>TRIGGER</th><th>DURATION</th><th>ACTIONS</th></tr></thead>
                <tbody>
                  {executions.map((exe,i)=>(
                    <tr key={i}>
                      <td><div style={{fontFamily:'Rajdhani,sans-serif',fontWeight:700,fontSize:12}}>{exe.playbook_name}</div><div style={{fontSize:10,color:'#4a6080',marginTop:2}}>{exe.trigger_id}</div></td>
                      <td><span className="soar-badge" style={{background:exe.status==='completed'?'rgba(0,255,136,.08)':exe.status==='running'?'rgba(0,212,255,.08)':'rgba(255,34,68,.08)',color:exe.status==='completed'?'var(--green)':exe.status==='running'?'var(--accent)':'var(--red)',border:`1px solid ${exe.status==='completed'?'rgba(0,255,136,.3)':exe.status==='running'?'rgba(0,212,255,.3)':'rgba(255,34,68,.3)'}`}}>{exe.status?.toUpperCase()}</span></td>
                      <td style={{color:'#4a6080'}}>{exe.trigger_type}</td>
                      <td>{exe.duration_seconds?`${exe.duration_seconds}s`:'—'}</td>
                      <td><button className="soar-btn soar-btn-ghost soar-btn-sm">📋 Logs</button></td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </div>
        )}

        {/* CONFIGURE */}
        {tab==='configure'&&(
          <div className="soar-panel">
            <div className="soar-ph"><div className="soar-pt">SOAR Integrations Configuration</div></div>
            <div style={{padding:'16px 18px'}}>
              {[
                {name:'CrowdStrike EDR',desc:'Auto-isolate hosts, kill processes',icon:'🦅',configured:false},
                {name:'Palo Alto Firewall',desc:'Auto-block IPs, domains, URLs',icon:'🔥',configured:false},
                {name:'Jira',desc:'Auto-create incident tickets',icon:'📋',configured:false},
                {name:'PagerDuty',desc:'Auto-page on-call analyst',icon:'📟',configured:false},
                {name:'Active Directory',desc:'Disable/enable user accounts',icon:'👤',configured:false},
                {name:'Shuffle SOAR',desc:'Open-source SOAR orchestration',icon:'🔀',configured:false},
              ].map(i=>(
                <div key={i.name} style={{display:'flex',alignItems:'center',gap:14,padding:'12px 0',borderBottom:'1px solid rgba(0,212,255,.06)'}}>
                  <div style={{width:36,height:36,borderRadius:8,background:'rgba(0,212,255,.06)',border:'1px solid var(--border)',display:'flex',alignItems:'center',justifyContent:'center',fontSize:18,flexShrink:0}}>{i.icon}</div>
                  <div style={{flex:1}}>
                    <div style={{fontFamily:'Rajdhani,sans-serif',fontWeight:700,fontSize:13}}>{i.name}</div>
                    <div style={{fontFamily:'Share Tech Mono,monospace',fontSize:10,color:'#4a6080'}}>{i.desc}</div>
                  </div>
                  <div style={{display:'flex',alignItems:'center',gap:8}}>
                    <span style={{fontFamily:'Share Tech Mono,monospace',fontSize:10,color:i.configured?'var(--green)':'var(--red)'}}>{i.configured?'● CONNECTED':'● NOT CONFIGURED'}</span>
                    <button className="soar-btn soar-btn-ghost soar-btn-sm">Configure</button>
                  </div>
                </div>
              ))}
              <div style={{marginTop:16,padding:14,background:'rgba(0,212,255,.04)',border:'1px solid rgba(0,212,255,.1)',borderRadius:8,fontFamily:'Share Tech Mono,monospace',fontSize:11,color:'#4a6080',lineHeight:1.8}}>
                Add API keys to your .env file to enable integrations.<br/>
                CROWDSTRIKE_CLIENT_ID | CROWDSTRIKE_SECRET | PALO_ALTO_URL | PALO_ALTO_KEY | JIRA_URL | JIRA_API_TOKEN
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
