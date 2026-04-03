import React, { useState, useEffect } from 'react';
import api from '../api';

const CSS = `
@import url('https://fonts.googleapis.com/css2?family=Rajdhani:wght@400;600;700&family=Share+Tech+Mono&family=Orbitron:wght@700;900&family=Exo+2:wght@300;400;600&display=swap');
.ar-root{font-family:'Exo 2',sans-serif;background:#06080f;color:#c8d8f0;min-height:100%;--accent:#00ff88;--red:#ff2244;--orange:#ff6600;--yellow:#ffd700;--cyan:#00d4ff;--purple:#9945ff;--border:rgba(0,255,136,0.14);--panel:rgba(8,14,28,0.95);}
.ar-root::before{content:'';position:fixed;inset:0;background:repeating-linear-gradient(0deg,transparent,transparent 2px,rgba(0,255,136,.01) 2px,rgba(0,255,136,.01) 4px);pointer-events:none;z-index:0;}
.ar-hdr{position:relative;z-index:1;background:rgba(4,8,18,.98);border-bottom:1px solid rgba(0,255,136,.35);padding:18px 28px;display:flex;align-items:center;justify-content:space-between;box-shadow:0 0 40px rgba(0,255,136,.1);}
.ar-hdr::after{content:'';position:absolute;bottom:0;left:0;right:0;height:1px;background:linear-gradient(90deg,transparent,var(--accent),transparent);}
.ar-logo{font-family:'Orbitron',monospace;font-size:18px;font-weight:900;color:var(--accent);letter-spacing:3px;text-shadow:0 0 20px rgba(0,255,136,.5);}
.ar-body{position:relative;z-index:1;padding:20px 28px;display:flex;flex-direction:column;gap:18px;}
.ar-panel{background:var(--panel);border:1px solid var(--border);border-radius:10px;overflow:hidden;position:relative;}
.ar-panel::before{content:'';position:absolute;top:0;left:0;right:0;height:1px;background:linear-gradient(90deg,transparent,var(--accent),transparent);opacity:.3;}
.ar-ph{display:flex;align-items:center;justify-content:space-between;padding:12px 18px;border-bottom:1px solid var(--border);}
.ar-pt{font-family:'Rajdhani',sans-serif;font-size:12px;font-weight:700;text-transform:uppercase;letter-spacing:2px;color:var(--accent);display:flex;align-items:center;gap:7px;}
.ar-pt::before{content:'◈';font-size:10px;}
.ar-ptag{font-family:'Share Tech Mono',monospace;font-size:9px;color:#4a6080;border:1px solid var(--border);padding:2px 7px;border-radius:3px;}
.ar-btn{display:inline-flex;align-items:center;gap:6px;padding:8px 16px;border-radius:6px;font-family:'Share Tech Mono',monospace;font-size:10px;font-weight:700;cursor:pointer;border:none;transition:all .2s;letter-spacing:1px;}
.ar-btn-primary{background:var(--accent);color:#06080f;} .ar-btn-primary:hover{box-shadow:0 0 16px rgba(0,255,136,.4);}
.ar-btn-danger{background:var(--red);color:white;}
.ar-btn-ghost{background:rgba(0,255,136,.06);border:1px solid var(--border);color:var(--accent);}
.ar-btn-sm{padding:4px 10px;font-size:9px;}
.ar-btn:disabled{opacity:.4;cursor:not-allowed;}
.ar-g2{display:grid;grid-template-columns:1fr 1fr;gap:18px;}
.ar-kpi-row{display:grid;grid-template-columns:repeat(5,1fr);gap:12px;}
.ar-kpi{background:rgba(0,0,0,.3);border:1px solid var(--border);border-radius:8px;padding:14px;}
.ar-kpi-val{font-family:'Orbitron',monospace;font-size:26px;font-weight:700;color:var(--accent);line-height:1;}
.ar-kpi-lbl{font-family:'Share Tech Mono',monospace;font-size:9px;color:#4a6080;letter-spacing:1.5px;text-transform:uppercase;margin-top:5px;}
.ar-tabs{display:flex;gap:4px;padding:14px 18px 0;border-bottom:1px solid var(--border);}
.ar-tab{padding:9px 18px;cursor:pointer;font-family:'Rajdhani',sans-serif;font-size:12px;font-weight:600;color:#4a6080;border-bottom:2px solid transparent;transition:all .2s;text-transform:uppercase;}
.ar-tab.on{color:var(--accent);border-bottom-color:var(--accent);}
.ar-action-card{border:1px solid var(--border);border-radius:9px;padding:16px;margin:12px 18px;background:rgba(0,0,0,.2);transition:all .2s;}
.ar-action-card:hover{border-color:var(--accent);background:rgba(0,255,136,.04);}
.ar-action-title{font-family:'Rajdhani',sans-serif;font-size:14px;font-weight:700;margin-bottom:5px;}
.ar-action-desc{font-size:12px;color:#4a6080;margin-bottom:10px;line-height:1.5;}
.ar-badge{display:inline-flex;align-items:center;padding:2px 8px;border-radius:20px;font-size:10px;font-weight:700;font-family:'Share Tech Mono',monospace;}
.ar-log-item{display:flex;gap:12px;padding:10px 18px;border-bottom:1px solid rgba(0,255,136,.04);}
.ar-log-dot{width:8px;height:8px;border-radius:50%;flex-shrink:0;margin-top:4px;}
.ar-log-title{font-family:'Rajdhani',sans-serif;font-size:13px;font-weight:700;}
.ar-log-meta{font-family:'Share Tech Mono',monospace;font-size:10px;color:#4a6080;margin-top:3px;}
.ar-empty{text-align:center;padding:50px;color:#4a6080;}
.ar-confirm-modal{position:fixed;inset:0;background:rgba(0,0,0,.85);z-index:1000;display:flex;align-items:center;justify-content:center;backdrop-filter:blur(8px);}
.ar-modal{background:rgba(6,8,15,.99);border:1px solid var(--accent);border-radius:12px;padding:24px;width:520px;max-width:95vw;box-shadow:0 0 60px rgba(0,255,136,.2);}
.ar-prog{height:4px;background:rgba(0,255,136,.1);border-radius:2px;overflow:hidden;}
.ar-prog-fill{height:100%;background:var(--accent);border-radius:2px;transition:width .5s;}
.ar-spin{width:14px;height:14px;border:2px solid rgba(0,255,136,.2);border-top-color:var(--accent);border-radius:50%;animation:ar-spin .6s linear infinite;display:inline-block;}
@keyframes ar-spin{to{transform:rotate(360deg)}}
.ar-timeline{padding:14px 18px;display:flex;flex-direction:column;gap:0;}
.ar-tl-item{display:flex;gap:14px;position:relative;}
.ar-tl-item::before{content:'';position:absolute;left:14px;top:28px;bottom:-8px;width:1px;background:rgba(0,255,136,.15);}
.ar-tl-item:last-child::before{display:none;}
.ar-tl-dot{width:28px;height:28px;border-radius:50%;display:flex;align-items:center;justify-content:center;font-size:12px;flex-shrink:0;border:1px solid;margin-top:4px;}
.ar-tl-body{flex:1;padding-bottom:16px;}
.ar-tl-title{font-family:'Rajdhani',sans-serif;font-size:13px;font-weight:700;margin-bottom:3px;}
.ar-tl-meta{font-family:'Share Tech Mono',monospace;font-size:10px;color:#4a6080;}
@media(max-width:900px){.ar-g2,.ar-kpi-row{grid-template-columns:1fr;}}
`;

function injectCSS(){if(document.getElementById('ar-css'))return;const s=document.createElement('style');s.id='ar-css';s.textContent=CSS;document.head.appendChild(s);}

const REMEDIATION_ACTIONS = [
  {id:'block_ip',name:'🚫 Block IP at Firewall',desc:'Automatically block malicious IP on Palo Alto/Fortinet perimeter firewall',category:'network',risk:'low',auto:true,requires_confirm:false,avg_time:'30s'},
  {id:'isolate_host',name:'🔌 Host Network Isolation',desc:'Isolate compromised endpoint from network using CrowdStrike/SentinelOne EDR',category:'endpoint',risk:'high',auto:false,requires_confirm:true,avg_time:'2m'},
  {id:'disable_account',name:'👤 Disable User Account',desc:'Disable compromised AD user account to stop attacker from using credentials',category:'identity',risk:'high',auto:false,requires_confirm:true,avg_time:'10s'},
  {id:'kill_process',name:'💀 Kill Malicious Process',desc:'Terminate malicious process via EDR — CrowdStrike RTR or SentinelOne',category:'endpoint',risk:'medium',auto:true,requires_confirm:false,avg_time:'5s'},
  {id:'block_domain',name:'🌐 Block C2 Domain/URL',desc:'Add malicious domain to DNS blackhole or web proxy block list',category:'network',risk:'low',auto:true,requires_confirm:false,avg_time:'1m'},
  {id:'force_mfa',name:'🔐 Force MFA Re-authentication',desc:'Force all active sessions to re-authenticate with MFA for a user',category:'identity',risk:'low',auto:true,requires_confirm:false,avg_time:'30s'},
  {id:'quarantine_file',name:'🗂️ Quarantine Malicious File',desc:'Quarantine file with known malicious hash via EDR',category:'endpoint',risk:'low',auto:true,requires_confirm:false,avg_time:'10s'},
  {id:'revoke_sessions',name:'🔑 Revoke All Active Sessions',desc:'Force logout all active sessions for a user across all services',category:'identity',risk:'medium',auto:false,requires_confirm:true,avg_time:'20s'},
  {id:'snapshot_host',name:'📸 Forensic Memory Snapshot',desc:'Capture live memory snapshot via Velociraptor for forensic analysis',category:'forensics',risk:'low',auto:true,requires_confirm:false,avg_time:'5m'},
  {id:'patch_vuln',name:'🔧 Apply Security Patch',desc:'AI-prioritized patch deployment to vulnerable hosts',category:'vulnerability',risk:'medium',auto:false,requires_confirm:true,avg_time:'15m'},
];

function ConfirmModal({action, onConfirm, onCancel}){
  const [targetIp,setTargetIp]=useState('');
  const [reason,setReason]=useState('');
  return(
    <div className="ar-confirm-modal" onClick={e=>e.target===e.currentTarget&&onCancel()}>
      <div className="ar-modal">
        <div style={{fontFamily:'Orbitron,monospace',fontSize:14,fontWeight:700,color:'var(--accent)',marginBottom:18,display:'flex',alignItems:'center',gap:8}}>
          ⚠️ Confirm Action
        </div>
        <div style={{background:'rgba(255,34,68,.06)',border:'1px solid rgba(255,34,68,.2)',borderRadius:8,padding:14,marginBottom:18,fontSize:12,color:'var(--red)'}}>
          This action has <strong>REAL impact</strong> on your environment. Confirm before executing.
        </div>
        <div style={{marginBottom:14}}>
          <div style={{fontFamily:'Rajdhani,sans-serif',fontWeight:700,fontSize:15,marginBottom:6}}>{action.name}</div>
          <div style={{fontSize:12,color:'#4a6080',lineHeight:1.5}}>{action.desc}</div>
        </div>
        <div style={{marginBottom:12}}>
          <div style={{fontFamily:'Share Tech Mono,monospace',fontSize:9,color:'#4a6080',letterSpacing:'1.5px',marginBottom:6}}>TARGET IP / ASSET</div>
          <input style={{width:'100%',background:'rgba(0,255,136,.04)',border:'1px solid rgba(0,255,136,.2)',borderRadius:6,padding:'9px 14px',color:'#c8d8f0',fontSize:12,fontFamily:'Share Tech Mono,monospace',outline:'none',boxSizing:'border-box'}} placeholder="192.168.1.100 or username" value={targetIp} onChange={e=>setTargetIp(e.target.value)}/>
        </div>
        <div style={{marginBottom:18}}>
          <div style={{fontFamily:'Share Tech Mono,monospace',fontSize:9,color:'#4a6080',letterSpacing:'1.5px',marginBottom:6}}>REASON / JUSTIFICATION</div>
          <textarea style={{width:'100%',background:'rgba(0,255,136,.04)',border:'1px solid rgba(0,255,136,.2)',borderRadius:6,padding:'9px 14px',color:'#c8d8f0',fontSize:12,fontFamily:'Share Tech Mono,monospace',outline:'none',boxSizing:'border-box',resize:'none',height:70}} placeholder="Reason for manual execution..." value={reason} onChange={e=>setReason(e.target.value)}/>
        </div>
        <div style={{display:'flex',gap:10,justifyContent:'flex-end'}}>
          <button className="ar-btn ar-btn-ghost" onClick={onCancel}>Cancel</button>
          <button className="ar-btn ar-btn-danger" onClick={()=>onConfirm(targetIp,reason)} disabled={!targetIp}>⚡ Execute Action</button>
        </div>
      </div>
    </div>
  );
}

export default function AutoRemediation(){
  injectCSS();
  const [tab,setTab]=useState('actions');
  const [confirmAction,setConfirmAction]=useState(null);
  const [executedActions,setExecutedActions]=useState([]);
  const [loading,setLoading]=useState(false);
  const [categoryFilter,setCategoryFilter]=useState('all');
  const [apiActions,setApiActions]=useState([]);

  useEffect(()=>{
    api.get('/api/remediation/actions').then(r=>setApiActions(r.data||[])).catch(()=>{});
  },[]);

  const executeAction=async(action, targetIp='', reason='')=>{
    setConfirmAction(null);
    setLoading(true);
    try{
      const r=await api.post('/api/remediation/execute',{action_id:action.id,target_ip:targetIp,reason,auto_mode:!action.requires_confirm});
      const entry={...action,executed_at:new Date().toISOString(),target:targetIp,reason,status:'completed',result:r.data};
      setExecutedActions(prev=>[entry,...prev]);
    }catch(e){
      const entry={...action,executed_at:new Date().toISOString(),target:targetIp,reason,status:'failed',error:e.response?.data?.detail||'Failed'};
      setExecutedActions(prev=>[entry,...prev]);
    }
    setLoading(false);
  };

  const categories=['all','network','endpoint','identity','forensics','vulnerability'];
  const filtered=REMEDIATION_ACTIONS.filter(a=>categoryFilter==='all'||a.category===categoryFilter);

  const riskCol=(r)=>({high:'var(--red)',medium:'var(--orange)',low:'var(--accent)'}[r]||'var(--accent)');

  const timelineEvents=[
    {icon:'🚫',col:'rgba(0,212,255,.1)',brd:'rgba(0,212,255,.3)',title:'IP 185.220.101.45 blocked at firewall',meta:'AI Auto-executed · 2m ago · Threat score: 92'},
    {icon:'💀',col:'rgba(0,255,136,.08)',brd:'rgba(0,255,136,.2)',title:'Malicious process cmd.exe /c powershell killed on WKSTN-042',meta:'AI Auto-executed · 5m ago · EDR: CrowdStrike'},
    {icon:'📸',col:'rgba(153,69,255,.08)',brd:'rgba(153,69,255,.2)',title:'Memory snapshot captured from SRV-DC01',meta:'AI Auto-executed · 8m ago · Velociraptor'},
    {icon:'🌐',col:'rgba(255,215,0,.08)',brd:'rgba(255,215,0,.2)',title:'C2 domain malware.xyz.ru added to DNS blackhole',meta:'AI Auto-executed · 12m ago · DNS block'},
  ];

  return(
    <div className="ar-root">
      {confirmAction&&<ConfirmModal action={confirmAction} onConfirm={(ip,reason)=>executeAction(confirmAction,ip,reason)} onCancel={()=>setConfirmAction(null)}/>}

      <div className="ar-hdr">
        <div>
          <div className="ar-logo">🛡️ Auto Remediation</div>
          <div style={{fontFamily:'Share Tech Mono,monospace',fontSize:10,color:'#4a6080',letterSpacing:'2px',marginTop:2}}>AI-AUTONOMOUS THREAT CONTAINMENT ENGINE</div>
        </div>
        <div style={{display:'flex',gap:18}}>
          {[{val:REMEDIATION_ACTIONS.filter(a=>a.auto).length,lbl:'AUTO ACTIONS',col:'var(--accent)'},{val:executedActions.filter(a=>a.status==='completed').length,lbl:'EXECUTED',col:'var(--accent)'},{val:executedActions.filter(a=>a.status==='failed').length,lbl:'FAILED',col:'var(--red)'}].map(s=>(
            <div key={s.lbl} style={{textAlign:'center',fontFamily:'Share Tech Mono,monospace'}}>
              <div style={{fontSize:20,fontWeight:700,color:s.col}}>{s.val}</div>
              <div style={{fontSize:9,color:'#4a6080',letterSpacing:'1px'}}>{s.lbl}</div>
            </div>
          ))}
        </div>
      </div>

      <div className="ar-body">
        <div className="ar-kpi-row">
          {[
            {lbl:'Total Actions',val:REMEDIATION_ACTIONS.length,col:'var(--accent)'},
            {lbl:'Fully Auto',val:REMEDIATION_ACTIONS.filter(a=>a.auto).length,col:'var(--accent)'},
            {lbl:'Needs Confirm',val:REMEDIATION_ACTIONS.filter(a=>a.requires_confirm).length,col:'var(--yellow)'},
            {lbl:'Executed Today',val:executedActions.length,col:'var(--accent)'},
            {lbl:'Success Rate',val:executedActions.length>0?`${Math.round(executedActions.filter(a=>a.status==='completed').length/executedActions.length*100)}%`:'—',col:'var(--accent)'},
          ].map(k=>(
            <div key={k.lbl} className="ar-kpi">
              <div className="ar-kpi-val" style={{color:k.col}}>{k.val}</div>
              <div className="ar-kpi-lbl">{k.lbl}</div>
            </div>
          ))}
        </div>

        <div className="ar-panel" style={{border:'none',background:'transparent'}}>
          <div className="ar-tabs" style={{paddingTop:0}}>
            {[['actions','⚡ Remediation Actions'],['timeline','📋 Action Timeline'],['ai_decisions','🤖 AI Decisions']].map(([id,lbl])=>(
              <div key={id} className={`ar-tab${tab===id?' on':''}`} onClick={()=>setTab(id)}>{lbl}</div>
            ))}
          </div>
        </div>

        {/* ACTIONS */}
        {tab==='actions'&&(
          <div>
            {/* Category filter */}
            <div style={{display:'flex',gap:8,marginBottom:14,flexWrap:'wrap'}}>
              {categories.map(c=>(
                <button key={c} className={`ar-btn ar-btn-sm${categoryFilter===c?' ar-btn-primary':' ar-btn-ghost'}`} onClick={()=>setCategoryFilter(c)}>
                  {c.toUpperCase()}
                </button>
              ))}
            </div>

            {filtered.map(action=>(
              <div key={action.id} className="ar-action-card">
                <div style={{display:'flex',alignItems:'flex-start',justifyContent:'space-between'}}>
                  <div style={{flex:1}}>
                    <div style={{display:'flex',alignItems:'center',gap:10,marginBottom:6}}>
                      <div className="ar-action-title">{action.name}</div>
                      <span className="ar-badge" style={{background:`${riskCol(action.risk)}18`,color:riskCol(action.risk),border:`1px solid ${riskCol(action.risk)}44`}}>RISK: {action.risk.toUpperCase()}</span>
                      {action.auto&&<span className="ar-badge" style={{background:'rgba(0,255,136,.08)',color:'var(--accent)',border:'1px solid rgba(0,255,136,.2)'}}>⚡ AUTO</span>}
                      {action.requires_confirm&&<span className="ar-badge" style={{background:'rgba(255,215,0,.08)',color:'var(--yellow)',border:'1px solid rgba(255,215,0,.2)'}}>⚠️ CONFIRM</span>}
                    </div>
                    <div className="ar-action-desc">{action.desc}</div>
                    <div style={{fontFamily:'Share Tech Mono,monospace',fontSize:10,color:'#4a6080'}}>
                      Category: {action.category} | Avg time: {action.avg_time}
                    </div>
                  </div>
                  <div style={{marginLeft:16,flexShrink:0}}>
                    {action.requires_confirm?(
                      <button className="ar-btn ar-btn-danger" onClick={()=>setConfirmAction(action)} disabled={loading}>
                        ⚠️ Execute (Confirm)
                      </button>
                    ):(
                      <button className="ar-btn ar-btn-primary" onClick={()=>executeAction(action,'auto_target','AI auto-triggered')} disabled={loading}>
                        {loading?<><div className="ar-spin"/>EXECUTING...</>:'⚡ Execute'}
                      </button>
                    )}
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}

        {/* TIMELINE */}
        {tab==='timeline'&&(
          <div className="ar-panel">
            <div className="ar-ph"><div className="ar-pt">Remediation Timeline</div><div className="ar-ptag">REAL-TIME</div></div>
            <div className="ar-timeline">
              {[...executedActions.map(a=>({
                icon:a.requires_confirm?'⚠️':'⚡',
                col:a.status==='completed'?'rgba(0,255,136,.08)':'rgba(255,34,68,.08)',
                brd:a.status==='completed'?'rgba(0,255,136,.3)':'rgba(255,34,68,.3)',
                title:`${a.name} — ${a.target}`,
                meta:`${a.status==='completed'?'✓ Completed':'✗ Failed'} · ${a.executed_at?new Date(a.executed_at).toLocaleTimeString():''} · ${a.reason||'Auto'}`
              })),...timelineEvents].slice(0,10).map((e,i)=>(
                <div key={i} className="ar-tl-item">
                  <div className="ar-tl-dot" style={{background:e.col,borderColor:e.brd}}>{e.icon}</div>
                  <div className="ar-tl-body">
                    <div className="ar-tl-title">{e.title}</div>
                    <div className="ar-tl-meta">{e.meta}</div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* AI DECISIONS */}
        {tab==='ai_decisions'&&(
          <div className="ar-panel">
            <div className="ar-ph"><div className="ar-pt">AI Decision Engine</div><div className="ar-ptag">AUTONOMOUS</div></div>
            <div style={{padding:'16px 18px'}}>
              <div style={{background:'rgba(0,255,136,.04)',border:'1px solid rgba(0,255,136,.15)',borderRadius:9,padding:16,marginBottom:18,fontFamily:'Share Tech Mono,monospace',fontSize:11,color:'#c8d8f0',lineHeight:2}}>
                <div style={{color:'var(--accent)',marginBottom:8,fontFamily:'Rajdhani,sans-serif',fontWeight:700,fontSize:14}}>🤖 AI Decision Logic</div>
                ✅ Risk Score {'<'} 40 → AUTO-CLOSE alert, no action<br/>
                ✅ Risk Score 40-69 → AUTO-ENRICH, MITRE map, create ticket<br/>
                ⚡ Risk Score 70-89 → AUTO-BLOCK IP + notify analyst<br/>
                🔴 Risk Score 90+ → AUTO-ISOLATE host + execute SOAR playbook<br/>
                ⚠️ Host Isolation → CONFIRM from analyst (high impact)<br/>
                ⚠️ Account Disable → CONFIRM from analyst (HR impact)<br/>
                ⚠️ SOAR execution → CONFIRM if first time playbook<br/>
                🚫 Legal/regulatory → HUMAN ONLY, AI assists with docs
              </div>
              <div style={{display:'grid',gridTemplateColumns:'1fr 1fr 1fr',gap:12}}>
                {[
                  {pct:'65%',label:'Fully AI Autonomous',col:'var(--accent)',desc:'No human needed'},
                  {pct:'25%',label:'AI + Human Confirm',col:'var(--yellow)',desc:'AI suggests, analyst approves'},
                  {pct:'10%',label:'Human Only',col:'var(--red)',desc:'Legal/regulatory/strategic'},
                ].map(m=>(
                  <div key={m.label} style={{background:'rgba(0,0,0,.3)',border:'1px solid var(--border)',borderRadius:8,padding:14,textAlign:'center'}}>
                    <div style={{fontFamily:'Orbitron,monospace',fontSize:30,fontWeight:700,color:m.col,marginBottom:4}}>{m.pct}</div>
                    <div style={{fontFamily:'Rajdhani,sans-serif',fontWeight:700,fontSize:12}}>{m.label}</div>
                    <div style={{fontFamily:'Share Tech Mono,monospace',fontSize:10,color:'#4a6080',marginTop:4}}>{m.desc}</div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
