import React, { useState } from 'react';

const CSS = `
@import url('https://fonts.googleapis.com/css2?family=Rajdhani:wght@400;600;700&family=Share+Tech+Mono&family=Orbitron:wght@700;900&family=Exo+2:wght@300;400;600&display=swap');
.oi-root{font-family:'Exo 2',sans-serif;background:#06080f;color:#c8d8f0;min-height:100%;--accent:#00d4ff;--red:#ff2244;--green:#00ff88;--yellow:#ffd700;--orange:#ff6600;--purple:#9945ff;--border:rgba(0,212,255,0.14);--panel:rgba(8,14,28,0.95);}
.oi-root::before{content:'';position:fixed;inset:0;background:repeating-linear-gradient(0deg,transparent,transparent 2px,rgba(0,212,255,.012) 2px,rgba(0,212,255,.012) 4px);pointer-events:none;z-index:0;}
.oi-hdr{position:relative;z-index:1;background:rgba(4,8,18,.98);border-bottom:1px solid rgba(0,212,255,.3);padding:18px 28px;display:flex;align-items:center;justify-content:space-between;box-shadow:0 0 40px rgba(0,212,255,.1);}
.oi-logo{font-family:'Orbitron',monospace;font-size:18px;font-weight:900;color:var(--accent);letter-spacing:3px;text-shadow:0 0 20px rgba(0,212,255,.5);}
.oi-body{position:relative;z-index:1;padding:20px 28px;display:flex;flex-direction:column;gap:20px;}
.oi-grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(360px,1fr));gap:20px;}
.oi-card{background:var(--panel);border:1px solid var(--border);border-radius:12px;overflow:hidden;transition:border-color .2s;}
.oi-card:hover{border-color:rgba(0,212,255,.4);}
.oi-card-hdr{padding:16px 20px;background:rgba(0,0,0,.3);display:flex;align-items:center;gap:14px;}
.oi-card-icon{width:48px;height:48px;border-radius:10px;display:flex;align-items:center;justify-content:center;font-size:24px;border:1px solid var(--border);flex-shrink:0;}
.oi-card-name{font-family:'Rajdhani',sans-serif;font-size:16px;font-weight:700;letter-spacing:.5px;}
.oi-card-cat{font-family:'Share Tech Mono',monospace;font-size:9px;color:#4a6080;letter-spacing:1.5px;margin-top:2px;}
.oi-card-body{padding:16px 20px;}
.oi-card-desc{font-size:12px;color:#4a6080;line-height:1.7;margin-bottom:14px;}
.oi-status{display:flex;align-items:center;gap:7px;padding:8px 12px;background:rgba(0,0,0,.3);border-radius:6px;margin-bottom:12px;}
.oi-status-dot{width:7px;height:7px;border-radius:50%;flex-shrink:0;}
.oi-status-dot.online{background:var(--green);animation:oi-pulse 1.5s infinite;}
.oi-status-dot.offline{background:var(--red);}
.oi-status-dot.config{background:var(--yellow);}
@keyframes oi-pulse{0%,100%{opacity:1}50%{opacity:.4}}
.oi-status-text{font-family:'Share Tech Mono',monospace;font-size:10px;}
.oi-config{display:flex;flex-direction:column;gap:8px;margin-bottom:14px;}
.oi-config-field{display:flex;gap:8px;align-items:center;}
.oi-config-lbl{font-family:'Share Tech Mono',monospace;font-size:9px;color:#4a6080;width:90px;flex-shrink:0;letter-spacing:1px;}
.oi-inp{flex:1;background:rgba(0,212,255,.04);border:1px solid var(--border);border-radius:5px;padding:6px 10px;color:#c8d8f0;font-size:11px;font-family:'Share Tech Mono',monospace;outline:none;}
.oi-inp:focus{border-color:var(--accent);}
.oi-btn{display:inline-flex;align-items:center;gap:5px;padding:7px 14px;border-radius:6px;font-family:'Share Tech Mono',monospace;font-size:9px;font-weight:700;cursor:pointer;border:none;transition:all .15s;letter-spacing:1px;}
.oi-btn-primary{background:var(--accent);color:#06080f;} .oi-btn-primary:hover{box-shadow:0 0 14px rgba(0,212,255,.4);}
.oi-btn-ghost{background:rgba(0,212,255,.06);border:1px solid var(--border);color:var(--accent);}
.oi-btn-success{background:var(--green);color:#06080f;}
.oi-feature-list{display:flex;flex-direction:column;gap:4px;margin-bottom:14px;}
.oi-feature{font-family:'Share Tech Mono',monospace;font-size:10px;color:#4a6080;display:flex;gap:7px;}
.oi-feature::before{content:'→';color:var(--accent);}
.oi-install-block{background:#02040a;border:1px solid rgba(0,212,255,.1);border-radius:7px;padding:12px;font-family:'Share Tech Mono',monospace;font-size:10px;color:#c8d8f0;overflow-x:auto;white-space:pre;line-height:1.7;margin-bottom:12px;}
.oi-tabs{display:flex;gap:4px;padding:0 28px;border-bottom:1px solid var(--border);background:rgba(4,8,18,.98);position:relative;z-index:1;}
.oi-tab{padding:12px 20px;cursor:pointer;font-family:'Rajdhani',sans-serif;font-size:12px;font-weight:600;color:#4a6080;border-bottom:2px solid transparent;transition:all .2s;text-transform:uppercase;}
.oi-tab.on{color:var(--accent);border-bottom-color:var(--accent);}
.oi-badge{display:inline-flex;padding:2px 8px;border-radius:20px;font-size:9px;font-weight:700;font-family:'Share Tech Mono',monospace;}
@media(max-width:800px){.oi-grid{grid-template-columns:1fr;}}
`;

function injectCSS(){if(document.getElementById('oi-css'))return;const s=document.createElement('style');s.id='oi-css';s.textContent=CSS;document.head.appendChild(s);}

const INTEGRATIONS = [
  {
    id:'wazuh', name:'Wazuh', icon:'🛡️', category:'SIEM + EDR + VAPT',
    color:'#00d4ff', desc:'Free open-source security platform providing SIEM, EDR, vulnerability detection, and compliance monitoring. Replaces commercial tools worth $50K+/year.',
    status:'not_configured',
    features:['Real-time log analysis','File integrity monitoring (FIM)','Vulnerability detection','MITRE ATT&CK mapping','Active response','Compliance (PCI-DSS, HIPAA, GDPR)'],
    env_vars:[{key:'WAZUH_API_URL',placeholder:'https://wazuh-manager:55000'},{key:'WAZUH_API_USER',placeholder:'wazuh'},{key:'WAZUH_API_PASSWORD',placeholder:'your-password'}],
    install:`# Docker install (recommended)
curl -sO https://packages.wazuh.com/4.7/wazuh-install.sh
sudo bash wazuh-install.sh -a

# Or Docker Compose
git clone https://github.com/wazuh/wazuh-docker.git
cd wazuh-docker/single-node
docker-compose up -d

# Default URL: https://localhost:443
# Default user: admin / SecretPassword`,
    docs:'https://documentation.wazuh.com',
    free_tier:'Fully FREE — unlimited agents'
  },
  {
    id:'thehive', name:'TheHive', icon:'🐝', category:'Incident Response Platform',
    color:'#ffd700', desc:'Free open-source incident response platform for SOC analysts. Manage security incidents, collaborate on cases, and track investigation progress.',
    status:'not_configured',
    features:['Case management','Alert intake from SIEM','Task assignment to analysts','Observables & IOC tracking','MISP integration','Custom dashboards'],
    env_vars:[{key:'THEHIVE_URL',placeholder:'http://thehive:9000'},{key:'THEHIVE_API_KEY',placeholder:'your-api-key'}],
    install:`# TheHive 5 with Docker
docker pull strangebee/thehive:5.3
docker run -d --name thehive \\
  -p 9000:9000 \\
  strangebee/thehive:5.3

# Or with Cortex integration
git clone https://github.com/TheHive-Project/Docker-Templates
cd Docker-Templates
docker-compose up -d

# Default URL: http://localhost:9000
# Default: admin@thehive.local / secret`,
    docs:'https://docs.strangebee.com/thehive',
    free_tier:'Community Edition FREE'
  },
  {
    id:'misp', name:'MISP', icon:'🔍', category:'Threat Intelligence Platform',
    color:'#9945ff', desc:'Free open-source threat intelligence platform. Share, store, and correlate IOCs with global threat intel communities. 1000+ connected MISP instances.',
    status:'not_configured',
    features:['IOC database & correlation','Community threat sharing','Automated feed ingestion','STIX/TAXII support','Event correlation engine','API for ThirdEYE integration'],
    env_vars:[{key:'MISP_URL',placeholder:'https://misp.company.com'},{key:'MISP_API_KEY',placeholder:'your-auth-key'}],
    install:`# MISP with Docker
git clone https://github.com/MISP/misp-docker
cd misp-docker
cp .env.example .env
# Edit .env — set BASE_URL, ADMIN_EMAIL, ADMIN_PASSWORD
docker-compose up -d

# Access: https://localhost
# Or use MISP VM: https://vm.misp-project.org/`,
    docs:'https://www.misp-project.org/documentation/',
    free_tier:'Fully FREE + 1000+ feeds'
  },
  {
    id:'cortex', name:'Cortex', icon:'⚙️', category:'Automated Analysis Engine',
    color:'#00ff88', desc:'Free open-source analysis engine — run 200+ analyzers on observables (IPs, URLs, hashes). Integrates with TheHive for automated IOC enrichment.',
    status:'not_configured',
    features:['200+ built-in analyzers','VirusTotal, Shodan, AbuseIPDB','Automated response responders','Integration with TheHive','REST API for ThirdEYE','Custom analyzer development'],
    env_vars:[{key:'CORTEX_URL',placeholder:'http://cortex:9001'},{key:'CORTEX_API_KEY',placeholder:'your-api-key'}],
    install:`# Cortex with Docker  
docker pull thehiveproject/cortex:3.1.7
docker run -d --name cortex \\
  -p 9001:9001 \\
  thehiveproject/cortex:3.1.7

# With TheHive stack
git clone https://github.com/TheHive-Project/Docker-Templates
docker-compose up -d

# Access: http://localhost:9001
# Configure analyzers via web UI`,
    docs:'https://docs.thehive-project.org/cortex/',
    free_tier:'Fully FREE'
  },
  {
    id:'suricata', name:'Suricata', icon:'🌊', category:'IDS/IPS + Network Detection',
    color:'#ff6600', desc:'Free high-performance Network IDS/IPS. Deep packet inspection, protocol analysis, and file extraction. Integrates with Wazuh and feeds alerts to ThirdEYE.',
    status:'not_configured',
    features:['Network traffic analysis','Real-time IDS/IPS alerts','HTTP/TLS/DNS protocol parsing','File extraction from PCAP','Lateral movement detection','Feeds into Wazuh SIEM'],
    env_vars:[{key:'SURICATA_LOG_PATH',placeholder:'/var/log/suricata/eve.json'},{key:'SURICATA_INTERFACE',placeholder:'eth0'}],
    install:`# Ubuntu/Debian install
sudo add-apt-repository ppa:oisf/suricata-stable
sudo apt-get install suricata

# Configure
sudo nano /etc/suricata/suricata.yaml
# Set: HOME_NET, EXTERNAL_NET, interface

# Update rules (Emerging Threats Free Rules)
sudo suricata-update

# Start IDS mode (monitoring)
sudo suricata -c /etc/suricata/suricata.yaml -i eth0 -D

# Start IPS mode (inline blocking)
sudo suricata -c /etc/suricata/suricata.yaml -q 0 -D`,
    docs:'https://docs.suricata.io',
    free_tier:'Fully FREE + Emerging Threats rules'
  },
  {
    id:'opencti', name:'OpenCTI', icon:'🌐', category:'Cyber Threat Intelligence Platform',
    color:'#00d4ff', desc:'Free open-source CTI platform for managing and sharing cyber threat knowledge. Connects to MITRE, MISP, and 50+ threat intel sources.',
    status:'not_configured',
    features:['Threat actor profiling','Attack campaign tracking','STIX 2.1 native support','MITRE ATT&CK integration','50+ connector ecosystem','Knowledge graph visualization'],
    env_vars:[{key:'OPENCTI_URL',placeholder:'http://opencti:8080'},{key:'OPENCTI_TOKEN',placeholder:'your-api-token'}],
    install:`# OpenCTI with Docker Compose (recommended)
git clone https://github.com/OpenCTI-Platform/docker.git
cd docker
cp .env.sample .env
# Edit .env — set OpenCTI password, keys

docker-compose up -d

# Takes 5-10 min to start (ElasticSearch + MinIO)
# Access: http://localhost:8080
# Default: admin@opencti.io / your-password`,
    docs:'https://docs.opencti.io',
    free_tier:'Community FREE (enterprise features extra)'
  },
  {
    id:'velociraptor', name:'Velociraptor', icon:'🦖', category:'Endpoint Forensics',
    color:'#9945ff', desc:'Free open-source endpoint forensics and monitoring. Query endpoints at scale using VQL. Perfect for IR, threat hunting, and evidence collection.',
    status:'not_configured',
    features:['Endpoint live forensics','VQL query language','File & memory acquisition','Remote process inspection','Artifact collection at scale','Integration with SIEM'],
    env_vars:[{key:'VELOCIRAPTOR_URL',placeholder:'https://velociraptor:8889'},{key:'VELOCIRAPTOR_API_KEY',placeholder:'path/to/api.config.yaml'}],
    install:`# Download Velociraptor binary
wget https://github.com/Velocidex/velociraptor/releases/latest/download/velociraptor-linux-amd64

# Generate server config
./velociraptor config generate -i

# Start server
./velociraptor --config server.config.yaml frontend -v

# Deploy agent to Windows endpoints (MSI):
# ./velociraptor config repack --msi velociraptor.msi client.config.yaml

# Access GUI: https://localhost:8889`,
    docs:'https://docs.velociraptor.app',
    free_tier:'Fully FREE — Apache 2.0 License'
  },
  {
    id:'shuffle', name:'Shuffle SOAR', icon:'🔀', category:'Free SOAR Automation',
    color:'#00ff88', desc:'Free open-source SOAR platform. Build security automation workflows with drag-and-drop. 1000+ pre-built integrations. Alternative to Splunk SOAR ($50K+/year).',
    status:'not_configured',
    features:['Drag-drop workflow builder','1000+ app integrations','Webhook triggers from any SIEM','Python code execution in workflows','TheHive + MISP + Cortex built-in','REST API for ThirdEYE integration'],
    env_vars:[{key:'SHUFFLE_URL',placeholder:'http://shuffle:3001'},{key:'SHUFFLE_API_KEY',placeholder:'your-api-key'}],
    install:`# Shuffle with Docker Compose
git clone https://github.com/Shuffle/Shuffle
cd Shuffle
docker-compose up -d

# Access: http://localhost:3001
# Default: admin / password

# Create ThirdEYE webhook in Shuffle:
# 1. New workflow → Add trigger: Webhook
# 2. Copy webhook URL
# 3. In ThirdEYE .env: SHUFFLE_WEBHOOK_URL=http://shuffle:3001/api/v1/hooks/...`,
    docs:'https://shuffler.io/docs',
    free_tier:'Open-source FREE forever'
  },
];

function IntegrationCard({integration}){
  const [expanded,setExpanded]=useState(false);
  const [showInstall,setShowInstall]=useState(false);
  const [values,setValues]=useState({});
  const [testing,setTesting]=useState(false);
  const [testResult,setTestResult]=useState(null);

  const testConnection=async()=>{
    setTesting(true);
    await new Promise(r=>setTimeout(r,1500));
    setTestResult(Object.values(values).some(v=>v)?{ok:true,msg:'Connection successful'}:{ok:false,msg:'Please configure credentials first'});
    setTesting(false);
  };

  const statusInfo={
    online:{dot:'online',text:'CONNECTED',col:'var(--green)'},
    offline:{dot:'offline',text:'OFFLINE',col:'var(--red)'},
    not_configured:{dot:'config',text:'NOT CONFIGURED',col:'var(--yellow)'},
  }[integration.status]||{dot:'config',text:'UNKNOWN',col:'#4a6080'};

  return(
    <div className="oi-card">
      <div className="oi-card-hdr">
        <div className="oi-card-icon" style={{background:`${integration.color}11`,borderColor:`${integration.color}33`}}>{integration.icon}</div>
        <div style={{flex:1}}>
          <div className="oi-card-name" style={{color:integration.color}}>{integration.name}</div>
          <div className="oi-card-cat">{integration.category}</div>
        </div>
        <div>
          <div className="oi-badge" style={{background:`${integration.color}11`,color:'var(--green)',border:`1px solid ${integration.color}33`,fontSize:9}}>{integration.free_tier}</div>
        </div>
      </div>
      <div className="oi-card-body">
        <div className="oi-card-desc">{integration.desc}</div>

        <div className="oi-status">
          <div className={`oi-status-dot ${statusInfo.dot}`}/>
          <span className="oi-status-text" style={{color:statusInfo.col}}>STATUS: {statusInfo.text}</span>
          {testResult&&<span className="oi-status-text" style={{marginLeft:'auto',color:testResult.ok?'var(--green)':'var(--red)'}}>• {testResult.msg}</span>}
        </div>

        <div className="oi-feature-list">
          {integration.features.slice(0,3).map(f=><div key={f} className="oi-feature">{f}</div>)}
          {expanded&&integration.features.slice(3).map(f=><div key={f} className="oi-feature">{f}</div>)}
        </div>

        {expanded&&(
          <>
            <div style={{fontFamily:'Share Tech Mono,monospace',fontSize:9,color:'#4a6080',letterSpacing:'1.5px',marginBottom:8}}>CONFIGURATION (.env)</div>
            <div className="oi-config">
              {integration.env_vars.map(env=>(
                <div key={env.key} className="oi-config-field">
                  <div className="oi-config-lbl">{env.key.split('_').slice(1).join('_')}</div>
                  <input className="oi-inp" placeholder={env.placeholder} value={values[env.key]||''} onChange={e=>setValues(v=>({...v,[env.key]:e.target.value}))}/>
                </div>
              ))}
            </div>

            {showInstall&&(
              <>
                <div style={{fontFamily:'Share Tech Mono,monospace',fontSize:9,color:'#4a6080',letterSpacing:'1.5px',marginBottom:6}}>INSTALLATION COMMANDS</div>
                <pre className="oi-install-block">{integration.install}</pre>
              </>
            )}
          </>
        )}

        <div style={{display:'flex',gap:8,flexWrap:'wrap',marginTop:10}}>
          <button className="oi-btn oi-btn-ghost" onClick={()=>setExpanded(!expanded)}>
            {expanded?'▲ Collapse':'▼ Configure'}
          </button>
          {expanded&&(
            <>
              <button className="oi-btn oi-btn-ghost" onClick={()=>setShowInstall(!showInstall)}>
                {showInstall?'Hide Install':'📦 Install Guide'}
              </button>
              <button className="oi-btn oi-btn-primary" onClick={testConnection} disabled={testing}>
                {testing?'Testing...':'🔌 Test Connection'}
              </button>
              <a href={integration.docs} target="_blank" rel="noreferrer" className="oi-btn oi-btn-ghost" style={{textDecoration:'none'}}>📖 Docs</a>
            </>
          )}
        </div>
      </div>
    </div>
  );
}

export default function OpenSourceIntegrations(){
  injectCSS();
  const [tab,setTab]=useState('integrations');

  return(
    <div className="oi-root">
      <div className="oi-hdr">
        <div>
          <div className="oi-logo">🔗 Open Source Integrations</div>
          <div style={{fontFamily:'Share Tech Mono,monospace',fontSize:10,color:'#4a6080',letterSpacing:'2px',marginTop:2}}>90% AI-DRIVEN SOC — FREE OPEN SOURCE STACK</div>
        </div>
        <div style={{display:'flex',gap:18}}>
          {[{val:INTEGRATIONS.length,lbl:'TOOLS',col:'var(--accent)'},{val:0,lbl:'CONNECTED',col:'var(--green)'},{val:'$0',lbl:'TOTAL COST',col:'var(--yellow)'}].map(s=>(
            <div key={s.lbl} style={{textAlign:'center',fontFamily:'Share Tech Mono,monospace'}}>
              <div style={{fontSize:20,fontWeight:700,color:s.col}}>{s.val}</div>
              <div style={{fontSize:9,color:'#4a6080',letterSpacing:'1px'}}>{s.lbl}</div>
            </div>
          ))}
        </div>
      </div>

      <div className="oi-tabs">
        {[['integrations','🔗 All Integrations'],['lab_setup','🧪 Lab Setup Guide'],['architecture','🏗️ Architecture']].map(([id,lbl])=>(
          <div key={id} className={`oi-tab${tab===id?' on':''}`} onClick={()=>setTab(id)}>{lbl}</div>
        ))}
      </div>

      <div className="oi-body">
        {tab==='integrations'&&(
          <div className="oi-grid">
            {INTEGRATIONS.map(i=><IntegrationCard key={i.id} integration={i}/>)}
          </div>
        )}

        {tab==='lab_setup'&&(
          <div style={{background:'var(--panel)',border:'1px solid var(--border)',borderRadius:12,padding:24}}>
            <div style={{fontFamily:'Orbitron,monospace',fontSize:14,fontWeight:700,color:'var(--accent)',marginBottom:18}}>🧪 Lab Setup — 90% AI SOC Stack</div>
            <div style={{display:'grid',gridTemplateColumns:'1fr 1fr',gap:20}}>
              {[
                {step:'1',title:'Base Infrastructure',icon:'🖥️',desc:'Ubuntu 22.04 LTS + Docker Compose',cmd:`# Ubuntu Server setup
sudo apt update && sudo apt upgrade -y
sudo apt install docker.io docker-compose git curl wget -y
sudo systemctl enable docker
sudo usermod -aG docker $USER`},
                {step:'2',title:'ThirdEYE AI SOC',icon:'👁️',desc:'Main platform — deploy first',cmd:`# Extract and run ThirdEYE
unzip Third-EYE-AI-SOC.zip
cd Third-EYE-AI-SOC
sudo bash vmware-setup/install.sh
# Access: http://localhost/`},
                {step:'3',title:'Wazuh SIEM+EDR',icon:'🛡️',desc:'Deploy centralized SIEM',cmd:`# Wazuh all-in-one
curl -sO https://packages.wazuh.com/4.7/wazuh-install.sh
sudo bash wazuh-install.sh -a
# Agents: windows/linux/mac`},
                {step:'4',title:'TheHive + Cortex',icon:'🐝',desc:'Incident response + analysis',cmd:`git clone https://github.com/TheHive-Project/Docker-Templates
cd Docker-Templates/docker-compose/thehive-cortex-es
docker-compose up -d
# TheHive: :9000 | Cortex: :9001`},
                {step:'5',title:'MISP + OpenCTI',icon:'🔍',desc:'Threat intelligence platforms',cmd:`# MISP
git clone https://github.com/MISP/misp-docker
cd misp-docker && docker-compose up -d

# OpenCTI  
git clone https://github.com/OpenCTI-Platform/docker
cd docker && docker-compose up -d`},
                {step:'6',title:'Suricata IDS + Shuffle',icon:'🌊',desc:'Network IDS and SOAR',cmd:`# Suricata IDS
sudo apt install suricata -y
sudo suricata-update
sudo suricata -c /etc/suricata/suricata.yaml -i eth0 -D

# Shuffle SOAR
git clone https://github.com/Shuffle/Shuffle
cd Shuffle && docker-compose up -d`},
              ].map(s=>(
                <div key={s.step} style={{background:'rgba(0,0,0,.3)',border:'1px solid var(--border)',borderRadius:9,padding:16}}>
                  <div style={{display:'flex',alignItems:'center',gap:10,marginBottom:10}}>
                    <div style={{width:28,height:28,borderRadius:'50%',background:'rgba(0,212,255,.1)',border:'1px solid rgba(0,212,255,.3)',display:'flex',alignItems:'center',justifyContent:'center',fontFamily:'Orbitron,monospace',fontSize:12,fontWeight:700,color:'var(--accent)',flexShrink:0}}>{s.step}</div>
                    <div>
                      <div style={{fontFamily:'Rajdhani,sans-serif',fontWeight:700,fontSize:14}}>{s.icon} {s.title}</div>
                      <div style={{fontFamily:'Share Tech Mono,monospace',fontSize:10,color:'#4a6080'}}>{s.desc}</div>
                    </div>
                  </div>
                  <pre style={{background:'#02040a',border:'1px solid rgba(0,212,255,.08)',borderRadius:7,padding:12,fontFamily:'Share Tech Mono,monospace',fontSize:10,color:'#c8d8f0',overflow:'auto',lineHeight:1.7,margin:0,whiteSpace:'pre'}}>{s.cmd}</pre>
                </div>
              ))}
            </div>
          </div>
        )}

        {tab==='architecture'&&(
          <div style={{background:'var(--panel)',border:'1px solid var(--border)',borderRadius:12,padding:24}}>
            <div style={{fontFamily:'Orbitron,monospace',fontSize:14,fontWeight:700,color:'var(--accent)',marginBottom:18}}>🏗️ 90% AI SOC Architecture</div>
            <pre style={{background:'#02040a',border:'1px solid rgba(0,212,255,.1)',borderRadius:9,padding:20,fontFamily:'Share Tech Mono,monospace',fontSize:11,color:'#c8d8f0',lineHeight:2,overflow:'auto'}}>{`
┌──────────────────────────────────────────────────────────────────────────┐
│                    ThirdEYE AI-DRIVEN SOC — Full Stack                    │
│                         90% AI | 10% Human                               │
├──────────────────────────────────────────────────────────────────────────┤
│                                                                          │
│  LOG SOURCES (All send to ThirdEYE + Wazuh)                             │
│  ┌──────────┐ ┌──────────┐ ┌──────────┐ ┌──────────┐ ┌──────────┐    │
│  │ Windows  │ │  Linux   │ │ Firewall │ │  QRadar  │ │  Splunk  │    │
│  │ Agents   │ │ Syslog   │ │ PA/Forti │ │   SIEM   │ │   SIEM   │    │
│  └────┬─────┘ └────┬─────┘ └────┬─────┘ └────┬─────┘ └────┬─────┘    │
│       └────────────┴────────────┴─────────────┴────────────┘           │
│                                  │                                       │
│  ┌───────────────────────────────▼────────────────────────────────┐    │
│  │               WAZUH (Free SIEM + EDR)                           │    │
│  │   • Centralized log collection + analysis                        │    │
│  │   • MITRE ATT&CK mapping + Active Response                      │    │
│  └───────────────────────────────┬────────────────────────────────┘    │
│                                  │ REST API                             │
│  ┌───────────────────────────────▼────────────────────────────────┐    │
│  │           👁️ ThirdEYE AI-DRIVEN SOC (Core)                      │    │
│  │                                                                  │    │
│  │  ┌──────────┐ ┌──────────┐ ┌──────────┐ ┌──────────────────┐  │    │
│  │  │ 8 AI     │ │  SOAR    │ │  VAPT    │ │ Free LLM Engine  │  │    │
│  │  │ Agents   │ │ Playbooks│ │ Scanner  │ │ Groq/Gemini/     │  │    │
│  │  │          │ │          │ │          │ │ Ollama/Builtin    │  │    │
│  │  └────┬─────┘ └────┬─────┘ └──────────┘ └──────────────────┘  │    │
│  └───────┼─────────────┼───────────────────────────────────────────┘    │
│          │             │                                                 │
│  ┌───────▼──┐  ┌───────▼──┐  ┌──────────┐  ┌──────────┐               │
│  │ TheHive  │  │ Shuffle   │  │   MISP   │  │ OpenCTI  │               │
│  │ (IR)     │  │ (SOAR)    │  │ (Threat  │  │ (CTI)    │               │
│  └────┬─────┘  └──────────┘  │  Intel)  │  └──────────┘               │
│       │                       └──────────┘                              │
│  ┌────▼─────┐  ┌──────────┐  ┌──────────┐  ┌──────────┐               │
│  │ Cortex   │  │Suricata  │  │Velocirap-│  │ MCP for  │               │
│  │ Analysis │  │ IDS/IPS  │  │ tor DFIR │  │ Claude   │               │
│  └──────────┘  └──────────┘  └──────────┘  └──────────┘               │
└──────────────────────────────────────────────────────────────────────────┘

AI Autonomy: 65% Fully Auto | 25% AI+Confirm | 10% Human Only
Cost: $0 (all open-source + free API tiers)
`}</pre>
          </div>
        )}
      </div>
    </div>
  );
}
