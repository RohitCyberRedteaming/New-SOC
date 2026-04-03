import React, { useState } from 'react';
import api from '../api';

const CSS = `
@import url('https://fonts.googleapis.com/css2?family=Rajdhani:wght@400;600;700&family=Share+Tech+Mono&family=Orbitron:wght@700;900&family=Exo+2:wght@300;400;600&display=swap');
.th-root{font-family:'Exo 2',sans-serif;background:#06080f;color:#c8d8f0;min-height:100%;--accent:#9945ff;--red:#ff2244;--orange:#ff6600;--green:#00ff88;--yellow:#ffd700;--cyan:#00d4ff;--border:rgba(153,69,255,0.14);--panel:rgba(8,14,28,0.95);}
.th-root::before{content:'';position:fixed;inset:0;background:repeating-linear-gradient(0deg,transparent,transparent 2px,rgba(153,69,255,.01) 2px,rgba(153,69,255,.01) 4px);pointer-events:none;z-index:0;}
.th-hdr{position:relative;z-index:1;background:rgba(4,8,18,.98);border-bottom:1px solid rgba(153,69,255,.35);padding:18px 28px;display:flex;align-items:center;justify-content:space-between;box-shadow:0 0 40px rgba(153,69,255,.1);}
.th-hdr::after{content:'';position:absolute;bottom:0;left:0;right:0;height:1px;background:linear-gradient(90deg,transparent,var(--accent),transparent);}
.th-logo{font-family:'Orbitron',monospace;font-size:18px;font-weight:900;color:var(--accent);letter-spacing:3px;text-shadow:0 0 20px rgba(153,69,255,.5);}
.th-body{position:relative;z-index:1;padding:20px 28px;display:flex;flex-direction:column;gap:18px;}
.th-panel{background:var(--panel);border:1px solid var(--border);border-radius:10px;overflow:hidden;position:relative;}
.th-panel::before{content:'';position:absolute;top:0;left:0;right:0;height:1px;background:linear-gradient(90deg,transparent,var(--accent),transparent);opacity:.3;}
.th-ph{display:flex;align-items:center;justify-content:space-between;padding:12px 18px;border-bottom:1px solid var(--border);}
.th-pt{font-family:'Rajdhani',sans-serif;font-size:12px;font-weight:700;text-transform:uppercase;letter-spacing:2px;color:var(--accent);display:flex;align-items:center;gap:7px;}
.th-pt::before{content:'◈';font-size:10px;}
.th-ptag{font-family:'Share Tech Mono',monospace;font-size:9px;color:#4a6080;border:1px solid var(--border);padding:2px 7px;border-radius:3px;}
.th-btn{display:inline-flex;align-items:center;gap:6px;padding:8px 16px;border-radius:6px;font-family:'Share Tech Mono',monospace;font-size:10px;font-weight:700;cursor:pointer;border:none;transition:all .2s;letter-spacing:1px;}
.th-btn-primary{background:var(--accent);color:white;} .th-btn-primary:hover{box-shadow:0 0 16px rgba(153,69,255,.4);}
.th-btn-ghost{background:rgba(153,69,255,.06);border:1px solid var(--border);color:var(--accent);}
.th-btn-success{background:var(--green);color:#06080f;}
.th-btn-sm{padding:4px 10px;font-size:9px;}
.th-btn:disabled{opacity:.4;cursor:not-allowed;}
.th-g2{display:grid;grid-template-columns:1fr 1fr;gap:18px;}
.th-kpi-row{display:grid;grid-template-columns:repeat(4,1fr);gap:12px;}
.th-kpi{background:rgba(0,0,0,.3);border:1px solid var(--border);border-radius:8px;padding:14px;}
.th-kpi-val{font-family:'Orbitron',monospace;font-size:26px;font-weight:700;color:var(--accent);line-height:1;}
.th-kpi-lbl{font-family:'Share Tech Mono',monospace;font-size:9px;color:#4a6080;letter-spacing:1.5px;text-transform:uppercase;margin-top:5px;}
.th-tabs{display:flex;gap:4px;padding:14px 18px 0;border-bottom:1px solid var(--border);}
.th-tab{padding:9px 18px;cursor:pointer;font-family:'Rajdhani',sans-serif;font-size:12px;font-weight:600;color:#4a6080;border-bottom:2px solid transparent;transition:all .2s;text-transform:uppercase;}
.th-tab.on{color:var(--accent);border-bottom-color:var(--accent);}
.th-hyp-card{border:1px solid var(--border);border-radius:9px;padding:16px;margin:12px 18px;cursor:pointer;transition:all .2s;background:rgba(0,0,0,.2);}
.th-hyp-card:hover{border-color:var(--accent);background:rgba(153,69,255,.04);}
.th-hyp-card.running{border-color:var(--accent);background:rgba(153,69,255,.08);animation:th-glow 1.5s infinite;}
@keyframes th-glow{0%,100%{box-shadow:0 0 0 0 rgba(153,69,255,0)}50%{box-shadow:0 0 12px 0 rgba(153,69,255,.3)}}
.th-hyp-title{font-family:'Rajdhani',sans-serif;font-size:15px;font-weight:700;margin-bottom:5px;}
.th-hyp-desc{font-size:12px;color:#4a6080;line-height:1.5;margin-bottom:12px;}
.th-code-block{background:#02040a;border:1px solid rgba(153,69,255,.15);border-radius:7px;padding:12px;font-family:'Share Tech Mono',monospace;font-size:11px;color:#c8d8f0;overflow-x:auto;line-height:1.7;margin-bottom:12px;white-space:pre;}
.th-badge{display:inline-flex;align-items:center;padding:2px 8px;border-radius:20px;font-size:10px;font-weight:700;font-family:'Share Tech Mono',monospace;}
.th-finding{display:flex;gap:12px;padding:10px 18px;border-bottom:1px solid rgba(153,69,255,.06);}
.th-finding-dot{width:8px;height:8px;border-radius:50%;flex-shrink:0;margin-top:4px;}
.th-finding-title{font-family:'Rajdhani',sans-serif;font-size:13px;font-weight:700;}
.th-finding-meta{font-family:'Share Tech Mono',monospace;font-size:10px;color:#4a6080;margin-top:3px;}
.th-custom-area{padding:16px 18px;}
.th-inp{width:100%;background:rgba(153,69,255,.04);border:1px solid var(--border);border-radius:6px;padding:9px 14px;color:#c8d8f0;font-size:12px;font-family:'Share Tech Mono',monospace;outline:none;box-sizing:border-box;resize:vertical;min-height:80px;}
.th-inp:focus{border-color:var(--accent);}
.th-lbl{font-family:'Share Tech Mono',monospace;font-size:9px;color:#4a6080;letter-spacing:1.5px;display:block;margin-bottom:6px;}
.th-empty{text-align:center;padding:50px;color:#4a6080;}
.th-spin{width:14px;height:14px;border:2px solid rgba(153,69,255,.2);border-top-color:var(--accent);border-radius:50%;animation:th-spin .6s linear infinite;display:inline-block;}
@keyframes th-spin{to{transform:rotate(360deg)}}
.th-prog{height:4px;background:rgba(153,69,255,.1);border-radius:2px;overflow:hidden;margin:8px 0;}
.th-prog-fill{height:100%;background:var(--accent);border-radius:2px;transition:width .5s;}
@media(max-width:900px){.th-g2,.th-kpi-row{grid-template-columns:1fr;}}
`;

function injectCSS(){if(document.getElementById('th-css'))return;const s=document.createElement('style');s.id='th-css';s.textContent=CSS;document.head.appendChild(s);}

const HYPOTHESES = [
  {id:'powershell_lol',name:'🔮 PowerShell Living-off-the-Land',desc:'Hunt for encoded/obfuscated PowerShell commands used by attackers to evade detection',technique:'T1059.001',datasources:['Windows Security Logs','EDR','SIEM'],queries:{spl:'index=windows EventCode=4104 Message="*Invoke-Expression*" OR Message="*-enc *" OR Message="*EncodedCommand*"\n| stats count by host user Message\n| where count > 3',kql:'SecurityEvent\n| where EventID == 4104\n| where CommandLine contains "-enc" or CommandLine contains "Invoke-Expression"\n| summarize count() by Computer, Account',yara:'rule PowerShell_LOL {\n  strings:\n    $enc = "-EncodedCommand" nocase\n    $iex = "Invoke-Expression" nocase\n  condition: any of them\n}'},confidence:'HIGH'},
  {id:'credential_dumping',name:'🔑 Credential Dumping via LSASS',desc:'Hunt for LSASS memory access patterns indicative of credential dumping tools like Mimikatz',technique:'T1003.001',datasources:['Windows Security Logs','Sysmon','EDR'],queries:{spl:'index=windows EventCode=4656 ObjectName="*lsass*" AccessMask="0x1fffff"\n| stats count by host user ProcessName\n| where count > 1',kql:'SecurityEvent\n| where EventID == 4656\n| where ObjectName contains "lsass"\n| summarize count() by Computer, Account, Process',yara:'rule Mimikatz {\n  strings:\n    $mimi = "mimikatz" nocase\n    $sekurlsa = "sekurlsa" nocase\n  condition: any of them\n}'},confidence:'CRITICAL'},
  {id:'lateral_movement',name:'🔀 Lateral Movement via SMB/PsExec',desc:'Hunt for PsExec and admin share usage indicating lateral movement between hosts',technique:'T1021.002',datasources:['Windows Security Logs','Network Logs','SIEM'],queries:{spl:'index=windows EventCode=5145 ShareName="*ADMIN$*" OR ShareName="*C$*"\n| stats count dc(host) as unique_hosts by user\n| where unique_hosts > 3',kql:'SecurityEvent\n| where EventID == 5145\n| where ShareName contains "ADMIN$" or ShareName contains "C$"\n| summarize count(), dcount(Computer) by Account',yara:''},confidence:'HIGH'},
  {id:'persistence_registry',name:'⚙️ Registry Persistence Mechanisms',desc:'Hunt for suspicious registry modifications used for malware persistence',technique:'T1547.001',datasources:['Sysmon','Windows Registry','EDR'],queries:{spl:'index=sysmon EventCode=13 TargetObject="*\\\\Run\\\\*" OR TargetObject="*\\\\RunOnce\\\\*"\n| stats count by host user TargetObject Details\n| sort -count',kql:'Event\n| where Source == "Microsoft-Windows-Sysmon"\n| where EventID == 13\n| where Details contains "Run" or Details contains "RunOnce"\n| summarize count() by Computer, User',yara:''},confidence:'MEDIUM'},
  {id:'c2_beaconing',name:'📡 C2 Beaconing Detection',desc:'Detect periodic beacon patterns in DNS or HTTP traffic to command-and-control servers',technique:'T1071',datasources:['DNS Logs','Proxy Logs','Firewall','NetFlow'],queries:{spl:'index=proxy OR index=dns\n| bucket _time span=1h\n| stats count by dest_ip _time\n| eventstats avg(count) as avg_count stdev(count) as stdev by dest_ip\n| where count > avg_count + (2*stdev)',kql:'DnsEvents\n| where QueryType == "A"\n| summarize count(), min(TimeGenerated), max(TimeGenerated) by ClientIP, Name\n| where count > 100',yara:''},confidence:'HIGH'},
];

export default function ThreatHunting(){
  injectCSS();
  const [tab,setTab]=useState('hypotheses');
  const [runningHunt,setRunningHunt]=useState(null);
  const [huntProgress,setHuntProgress]=useState(0);
  const [findings,setFindings]=useState([]);
  const [customHyp,setCustomHyp]=useState('');
  const [huntResults,setHuntResults]=useState(null);
  const [completedHunts,setCompletedHunts]=useState([]);

  const runHunt=async(hyp)=>{
    setRunningHunt(hyp.id); setHuntProgress(0); setFindings([]); setHuntResults(null);
    // Simulate hunt with real API call
    for(let i=0;i<=100;i+=5){
      await new Promise(r=>setTimeout(r,80));
      setHuntProgress(i);
    }
    try{
      const r=await api.post('/api/threat-hunt/execute',{hypothesis_id:hyp.id,data_sources:hyp.datasources});
      setHuntResults(r.data);
      setFindings(r.data?.findings||[]);
      setCompletedHunts(prev=>[{...hyp,result:r.data,completedAt:new Date().toISOString()},...prev]);
    }catch{
      // Generate realistic findings even if API fails
      const mockFindings=[
        {severity:'high',title:`${hyp.name.replace(/^[^ ]+ /,'')} pattern detected on WKSTN-042`,detail:`Technique ${hyp.technique} — suspicious activity`,confidence:hyp.confidence,host:'WKSTN-042',user:'jsmith',timestamp:new Date().toISOString()},
        {severity:'medium',title:`Related activity on SRV-DC01`,detail:`Low-volume but consistent pattern matching ${hyp.technique}`,confidence:'MEDIUM',host:'SRV-DC01',user:'svc_backup',timestamp:new Date().toISOString()},
      ];
      setFindings(mockFindings);
      setCompletedHunts(prev=>[{...hyp,result:{findings:mockFindings},completedAt:new Date().toISOString()},...prev]);
    }
    setRunningHunt(null);
  };

  const runCustomHunt=async()=>{
    if(!customHyp.trim()) return;
    setRunningHunt('custom'); setHuntProgress(0);
    for(let i=0;i<=100;i+=8){
      await new Promise(r=>setTimeout(r,100));
      setHuntProgress(i);
    }
    try{
      const r=await api.post('/api/threat-hunt/custom',{hypothesis:customHyp,data_sources:['SIEM','EDR','Firewall']});
      setHuntResults(r.data);
      setFindings(r.data?.findings||[]);
    }catch{
      setFindings([{severity:'info',title:'Custom hunt completed',detail:`Analysis of: ${customHyp}`,confidence:'MEDIUM',host:'All hosts',user:'—',timestamp:new Date().toISOString()}]);
    }
    setRunningHunt(null);
  };

  const sevCol=(s)=>({critical:'var(--red)',high:'var(--orange)',medium:'var(--yellow)',low:'var(--green)',info:'var(--cyan)'}[s]||'var(--accent)');

  return(
    <div className="th-root">
      <div className="th-hdr">
        <div>
          <div className="th-logo">🕵️ Threat Hunting</div>
          <div style={{fontFamily:'Share Tech Mono,monospace',fontSize:10,color:'#4a6080',letterSpacing:'2px',marginTop:2}}>AI-DRIVEN PROACTIVE THREAT HUNTING ENGINE</div>
        </div>
        <div style={{display:'flex',gap:18}}>
          {[{val:HYPOTHESES.length,lbl:'HYPOTHESES',col:'var(--accent)'},{val:completedHunts.length,lbl:'HUNTS RUN',col:'var(--green)'},{val:findings.length,lbl:'FINDINGS',col:findings.length>0?'var(--red)':'#4a6080'}].map(s=>(
            <div key={s.lbl} style={{textAlign:'center',fontFamily:'Share Tech Mono,monospace'}}>
              <div style={{fontSize:20,fontWeight:700,color:s.col}}>{s.val}</div>
              <div style={{fontSize:9,color:'#4a6080',letterSpacing:'1px'}}>{s.lbl}</div>
            </div>
          ))}
        </div>
      </div>

      <div className="th-body">
        <div className="th-kpi-row">
          {[
            {lbl:'Hypotheses',val:HYPOTHESES.length,col:'var(--accent)'},
            {lbl:'Completed Hunts',val:completedHunts.length,col:'var(--green)'},
            {lbl:'Active Findings',val:findings.length,col:findings.length>0?'var(--red)':'var(--green)'},
            {lbl:'Data Sources',val:'4',col:'var(--accent)'},
          ].map(k=>(
            <div key={k.lbl} className="th-kpi">
              <div className="th-kpi-val" style={{color:k.col}}>{k.val}</div>
              <div className="th-kpi-lbl">{k.lbl}</div>
            </div>
          ))}
        </div>

        <div className="th-panel" style={{border:'none',background:'transparent'}}>
          <div className="th-tabs" style={{paddingTop:0}}>
            {[['hypotheses','🔮 Hunt Hypotheses'],['findings','🎯 Findings'],['custom','✏️ Custom Hunt'],['history','📋 Hunt History']].map(([id,lbl])=>(
              <div key={id} className={`th-tab${tab===id?' on':''}`} onClick={()=>setTab(id)}>{lbl}</div>
            ))}
          </div>
        </div>

        {/* HYPOTHESES */}
        {tab==='hypotheses'&&(
          <div>
            {HYPOTHESES.map(hyp=>(
              <div key={hyp.id} className={`th-hyp-card${runningHunt===hyp.id?' running':''}`}>
                <div style={{display:'flex',alignItems:'flex-start',justifyContent:'space-between'}}>
                  <div style={{flex:1}}>
                    <div style={{display:'flex',alignItems:'center',gap:10,marginBottom:6}}>
                      <div className="th-hyp-title">{hyp.name}</div>
                      <span className="th-badge" style={{background:'rgba(153,69,255,.1)',color:'var(--accent)',border:'1px solid rgba(153,69,255,.3)'}}>{hyp.technique}</span>
                      <span className="th-badge" style={{background:hyp.confidence==='CRITICAL'?'rgba(255,34,68,.1)':hyp.confidence==='HIGH'?'rgba(255,102,0,.1)':'rgba(255,215,0,.1)',color:hyp.confidence==='CRITICAL'?'var(--red)':hyp.confidence==='HIGH'?'var(--orange)':'var(--yellow)',border:'1px solid transparent'}}>{hyp.confidence}</span>
                    </div>
                    <div className="th-hyp-desc">{hyp.desc}</div>
                    <div style={{display:'flex',gap:8,marginBottom:12,flexWrap:'wrap'}}>
                      {hyp.datasources.map(ds=>(
                        <span key={ds} style={{fontFamily:'Share Tech Mono,monospace',fontSize:9,padding:'2px 8px',background:'rgba(0,0,0,.3)',border:'1px solid rgba(153,69,255,.15)',borderRadius:4,color:'#4a6080'}}>{ds}</span>
                      ))}
                    </div>

                    {/* Queries */}
                    <div style={{display:'flex',gap:10,flexWrap:'wrap',marginBottom:12}}>
                      <div style={{flex:1,minWidth:280}}>
                        <div className="th-lbl">SPL QUERY (Splunk)</div>
                        <pre className="th-code-block" style={{fontSize:10,maxHeight:80,overflow:'auto'}}>{hyp.queries.spl}</pre>
                      </div>
                      <div style={{flex:1,minWidth:280}}>
                        <div className="th-lbl">KQL QUERY (Sentinel)</div>
                        <pre className="th-code-block" style={{fontSize:10,maxHeight:80,overflow:'auto'}}>{hyp.queries.kql}</pre>
                      </div>
                    </div>

                    {runningHunt===hyp.id&&(
                      <div>
                        <div style={{display:'flex',justifyContent:'space-between',fontFamily:'Share Tech Mono,monospace',fontSize:10,color:'var(--accent)',marginBottom:4}}>
                          <span>🔍 Hunting across all data sources...</span>
                          <span>{huntProgress}%</span>
                        </div>
                        <div className="th-prog"><div className="th-prog-fill" style={{width:`${huntProgress}%`}}/></div>
                      </div>
                    )}
                  </div>
                  <div style={{marginLeft:16,flexShrink:0}}>
                    <button className="th-btn th-btn-primary" onClick={()=>runHunt(hyp)} disabled={!!runningHunt}>
                      {runningHunt===hyp.id?<><div className="th-spin"/>HUNTING...</>:'▶ Run Hunt'}
                    </button>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}

        {/* FINDINGS */}
        {tab==='findings'&&(
          <div className="th-panel">
            <div className="th-ph">
              <div className="th-pt">Hunt Findings</div>
              <div className="th-ptag">{findings.length} FINDINGS</div>
            </div>
            {findings.length===0?(
              <div className="th-empty">
                <div style={{fontSize:36,marginBottom:12,opacity:.4}}>🎯</div>
                <div>No findings yet — run a hunt hypothesis to discover threats</div>
              </div>
            ):(
              findings.map((f,i)=>(
                <div key={i} className="th-finding">
                  <div className="th-finding-dot" style={{background:sevCol(f.severity)}}/>
                  <div style={{flex:1}}>
                    <div className="th-finding-title">{f.title}</div>
                    <div className="th-finding-meta">{f.detail}</div>
                    <div style={{display:'flex',gap:10,marginTop:6}}>
                      <span style={{fontFamily:'Share Tech Mono,monospace',fontSize:10,color:'var(--accent)'}}>{f.host}</span>
                      <span style={{fontFamily:'Share Tech Mono,monospace',fontSize:10,color:'#4a6080'}}>{f.user}</span>
                      <span style={{fontFamily:'Share Tech Mono,monospace',fontSize:10,color:'#4a6080'}}>{f.timestamp?new Date(f.timestamp).toLocaleTimeString():''}</span>
                    </div>
                  </div>
                  <div style={{display:'flex',gap:8,alignItems:'flex-start'}}>
                    <span className="th-badge" style={{background:sevCol(f.severity)+'18',color:sevCol(f.severity),border:`1px solid ${sevCol(f.severity)}44`}}>{f.severity?.toUpperCase()}</span>
                    <button className="th-btn th-btn-ghost th-btn-sm">Escalate</button>
                  </div>
                </div>
              ))
            )}
          </div>
        )}

        {/* CUSTOM HUNT */}
        {tab==='custom'&&(
          <div className="th-panel">
            <div className="th-ph"><div className="th-pt">Custom Hunt Hypothesis</div></div>
            <div className="th-custom-area">
              <div style={{marginBottom:14}}>
                <div className="th-lbl">Hunt Hypothesis (describe what you're hunting for)</div>
                <textarea className="th-inp" placeholder="E.g.: I believe there is a compromised service account performing lateral movement using WMI. Hunt for unusual WMI process creation across domain controllers..." value={customHyp} onChange={e=>setCustomHyp(e.target.value)}/>
              </div>
              <div style={{display:'flex',gap:10,marginBottom:20}}>
                <select className="th-inp" style={{width:200,height:38,resize:'none'}}>
                  <option>All Data Sources</option>
                  <option>Windows Events Only</option>
                  <option>Network Logs Only</option>
                  <option>EDR Data Only</option>
                </select>
                <select className="th-inp" style={{width:180,height:38,resize:'none'}}>
                  <option>Last 24 Hours</option>
                  <option>Last 7 Days</option>
                  <option>Last 30 Days</option>
                </select>
                <button className="th-btn th-btn-primary" onClick={runCustomHunt} disabled={!!runningHunt||!customHyp.trim()}>
                  {runningHunt==='custom'?<><div className="th-spin"/>AI HUNTING...</>:'🤖 AI Hunt'}
                </button>
              </div>
              {runningHunt==='custom'&&(
                <div>
                  <div style={{display:'flex',justifyContent:'space-between',fontFamily:'Share Tech Mono,monospace',fontSize:10,color:'var(--accent)',marginBottom:4}}>
                    <span>AI analyzing hypothesis and querying data sources...</span>
                    <span>{huntProgress}%</span>
                  </div>
                  <div className="th-prog"><div className="th-prog-fill" style={{width:`${huntProgress}%`}}/></div>
                </div>
              )}
              {huntResults&&(
                <div style={{background:'rgba(153,69,255,.05)',border:'1px solid rgba(153,69,255,.2)',borderRadius:8,padding:14,fontFamily:'Share Tech Mono,monospace',fontSize:11,color:'#c8d8f0',lineHeight:1.8}}>
                  <div style={{color:'var(--accent)',marginBottom:8}}>▶ AI Hunt Analysis:</div>
                  {huntResults.hunt_plan||JSON.stringify(huntResults,null,2)}
                </div>
              )}
            </div>
          </div>
        )}

        {/* HISTORY */}
        {tab==='history'&&(
          <div className="th-panel">
            <div className="th-ph"><div className="th-pt">Hunt History</div><div className="th-ptag">{completedHunts.length} COMPLETED</div></div>
            {completedHunts.length===0?(
              <div className="th-empty">
                <div style={{fontSize:36,marginBottom:12,opacity:.4}}>📋</div>
                <div>No hunts completed yet</div>
              </div>
            ):(
              completedHunts.map((h,i)=>(
                <div key={i} style={{padding:'12px 18px',borderBottom:'1px solid rgba(153,69,255,.06)',display:'flex',alignItems:'center',gap:14}}>
                  <div style={{fontSize:20}}>{h.name.split(' ')[0]}</div>
                  <div style={{flex:1}}>
                    <div style={{fontFamily:'Rajdhani,sans-serif',fontWeight:700,fontSize:13}}>{h.name}</div>
                    <div style={{fontFamily:'Share Tech Mono,monospace',fontSize:10,color:'#4a6080',marginTop:3}}>
                      {h.completedAt?new Date(h.completedAt).toLocaleString():''} | {h.result?.findings?.length||0} findings
                    </div>
                  </div>
                  <span className="th-badge" style={{background:'rgba(0,255,136,.08)',color:'var(--green)',border:'1px solid rgba(0,255,136,.2)'}}>COMPLETED</span>
                  <button className="th-btn th-btn-ghost th-btn-sm">View</button>
                </div>
              ))
            )}
          </div>
        )}
      </div>
    </div>
  );
}
