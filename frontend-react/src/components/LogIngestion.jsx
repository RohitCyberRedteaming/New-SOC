import React, { useState } from 'react';

const CSS = `
.li-root{font-family:'Inter',sans-serif;color:#1e293b;background:#f0f2f5;min-height:100%;}
.li-hdr{background:linear-gradient(135deg,#0f172a,#1e293b);padding:28px 32px;color:white;}
.li-title{font-size:24px;font-weight:800;display:flex;align-items:center;gap:12px;margin-bottom:6px;}
.li-sub{font-size:13px;color:#94a3b8;}
.li-body{padding:24px 32px;display:flex;flex-direction:column;gap:20px;}
.li-card{background:white;border:1px solid #e2e8f0;border-radius:12px;overflow:hidden;box-shadow:0 1px 3px rgba(0,0,0,.06);}
.li-card-hdr{padding:14px 20px;border-bottom:1px solid #f1f5f9;display:flex;align-items:center;justify-content:space-between;background:#fafafa;}
.li-card-title{font-size:14px;font-weight:700;display:flex;align-items:center;gap:8px;}
.li-tabs{display:flex;gap:4px;padding:0 20px;border-bottom:1px solid #e2e8f0;background:white;}
.li-tab{padding:10px 18px;cursor:pointer;font-size:13px;font-weight:500;color:#64748b;border-bottom:2px solid transparent;transition:all .15s;white-space:nowrap;}
.li-tab:hover{color:#1e293b;}.li-tab.on{color:#2563eb;border-bottom-color:#2563eb;font-weight:700;}
.li-code{background:#0f172a;border-radius:10px;padding:18px 20px;font-family:'JetBrains Mono',monospace;font-size:12px;color:#e2e8f0;overflow-x:auto;margin:12px 20px;line-height:1.7;white-space:pre;}
.li-section{padding:16px 20px;}
.li-step{display:flex;gap:14px;margin-bottom:20px;}
.li-step-num{width:28px;height:28px;border-radius:50%;background:#2563eb;color:white;display:flex;align-items:center;justify-content:center;font-size:12px;font-weight:800;flex-shrink:0;margin-top:2px;}
.li-step-body{flex:1;}
.li-step-title{font-size:14px;font-weight:700;margin-bottom:6px;}
.li-step-desc{font-size:13px;color:#475569;line-height:1.6;}
.li-note{background:#eff6ff;border:1px solid #bfdbfe;border-radius:8px;padding:12px 16px;font-size:13px;color:#1e40af;margin:12px 20px;display:flex;gap:8px;}
.li-warn{background:#fefce8;border:1px solid #fef08a;border-radius:8px;padding:12px 16px;font-size:13px;color:#854d0e;margin:12px 20px;display:flex;gap:8px;}
.li-grid{display:grid;grid-template-columns:1fr 1fr;gap:14px;padding:14px 20px;}
.li-item{background:#f8fafc;border:1px solid #e2e8f0;border-radius:10px;padding:14px;}
.li-item-title{font-size:13px;font-weight:700;margin-bottom:6px;display:flex;align-items:center;gap:6px;}
.li-item-desc{font-size:12px;color:#64748b;line-height:1.5;}
.li-badge{display:inline-flex;align-items:center;padding:2px 8px;border-radius:20px;font-size:10px;font-weight:700;}
@media(max-width:800px){.li-grid{grid-template-columns:1fr;}}
`;

function injectCSS(){
  if(document.getElementById('li-css'))return;
  const s=document.createElement('style');s.id='li-css';s.textContent=CSS;document.head.appendChild(s);
  const lf=document.createElement('link');lf.rel='stylesheet';
  lf.href='https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700;800&family=JetBrains+Mono:wght@400;600&display=swap';
  document.head.appendChild(lf);
}

function CodeBlock({code}){
  const [copied,setCopied]=useState(false);
  const copy=()=>{navigator.clipboard.writeText(code);setCopied(true);setTimeout(()=>setCopied(false),2000);};
  return (
    <div style={{position:'relative'}}>
      <pre className="li-code">{code}</pre>
      <button onClick={copy} style={{position:'absolute',top:8,right:28,padding:'3px 10px',background:copied?'#16a34a':'rgba(255,255,255,.1)',border:'1px solid rgba(255,255,255,.2)',color:'white',borderRadius:6,fontSize:11,cursor:'pointer',fontFamily:'monospace'}}>
        {copied?'✓ Copied':'Copy'}
      </button>
    </div>
  );
}

export default function LogIngestion(){
  injectCSS();
  const[tab,setTab]=useState('qradar');
  const SIEM_API = 'http://YOUR-SERVER-IP:8000';

  return (
    <div className="li-root">
      <div className="li-hdr">
        <div className="li-title"><span>📡</span>Log Ingestion Guide</div>
        <div className="li-sub">How to send logs from your security tools to ThirdEYE AI SOC</div>
      </div>

      <div className="li-body">
        {/* API Info */}
        <div className="li-card">
          <div className="li-card-hdr"><div className="li-card-title">🔑 ThirdEYE API Endpoint</div></div>
          <div className="li-section">
            <p style={{fontSize:13,color:'#475569',marginBottom:12}}>All logs are sent to the ThirdEYE REST API as alerts. First get your JWT token:</p>
          </div>
          <CodeBlock code={`# Step 1: Get JWT Token
curl -X POST ${SIEM_API}/api/auth/login \\
  -H "Content-Type: application/json" \\
  -d '{"username":"admin","password":"Admin@ThirdEye2024!"}'

# Response contains access_token — use it in all subsequent calls

# Step 2: Create Alert
curl -X POST ${SIEM_API}/api/alerts \\
  -H "Authorization: Bearer YOUR_ACCESS_TOKEN" \\
  -H "Content-Type: application/json" \\
  -d '{
    "title": "Suspicious Login Detected",
    "description": "Multiple failed logins from 192.168.1.100",
    "severity": "high",
    "source": "QRadar",
    "source_ip": "192.168.1.100",
    "destination_ip": "10.0.0.5",
    "user_involved": "jsmith",
    "asset_involved": "SRV-DC01",
    "raw_log": "<original log line here>",
    "tags": ["brute_force","authentication"]
  }'`}/>
        </div>

        {/* Source Tabs */}
        <div className="li-card">
          <div className="li-tabs">
            {[['qradar','🔵 QRadar'],['splunk','🟢 Splunk'],['windows','🪟 Windows'],['linux','🐧 Linux'],['debian','🟣 Debian/Ubuntu'],['soar','⚙️ SOAR/Ticketing']].map(([id,lbl])=>(
              <div key={id} className={`li-tab${tab===id?' on':''}`} onClick={()=>setTab(id)}>{lbl}</div>
            ))}
          </div>

          {/* QRADAR */}
          {tab==='qradar'&&(
            <div>
              <div className="li-section">
                <div style={{fontSize:15,fontWeight:700,marginBottom:6}}>IBM QRadar → ThirdEYE Integration</div>
                <p style={{fontSize:13,color:'#475569',lineHeight:1.6}}>Use QRadar Custom Actions or the REST API to forward offenses to ThirdEYE.</p>
              </div>
              <div className="li-note"><span>ℹ️</span><span>Method 1 (Recommended): Use QRadar Offense Custom Action to call ThirdEYE API automatically when offense is created.</span></div>
              <CodeBlock code={`# Method 1: QRadar Custom Action Script (Python)
# Place this in QRadar custom actions

import requests, json

THIRDEYE_URL = "${SIEM_API}"
THIRDEYE_TOKEN = "YOUR_JWT_TOKEN"

def create_thirdeye_alert(offense):
    payload = {
        "title": f"QRadar Offense #{offense['id']}: {offense['description'][:200]}",
        "severity": map_magnitude(offense['magnitude']),
        "source": "QRadar",
        "source_ip": offense.get('source_network',''),
        "description": offense.get('description',''),
        "raw_log": json.dumps(offense),
        "tags": ["qradar", f"offense_{offense['id']}"]
    }
    headers = {"Authorization": f"Bearer {THIRDEYE_TOKEN}", "Content-Type": "application/json"}
    r = requests.post(f"{THIRDEYE_URL}/api/alerts", json=payload, headers=headers, verify=False)
    return r.json()

def map_magnitude(mag):
    if mag >= 8: return "critical"
    if mag >= 6: return "high"
    if mag >= 4: return "medium"
    return "low"

# Method 2: QRadar AQL + Scheduled Export
# Run this AQL query every 5 minutes and push results
AQL = """
SELECT QIDNAME(qid) as EventName, sourceip, destinationip, username,
       magnitude, CATEGORYNAME(category) as Category, starttime, endtime
FROM events
WHERE INOFFENSE(true) AND magnitude >= 4
LAST 5 MINUTES
"""

# Method 3: Use ThirdEYE backend QRadar integration
# Add to .env:
# QRADAR_URL=https://your-qradar.company.com
# QRADAR_TOKEN=your-sec-token
# ThirdEYE will auto-pull offenses every hour via scheduler`}/>

              <div className="li-section">
                <div className="li-step">
                  <div className="li-step-num">1</div>
                  <div className="li-step-body">
                    <div className="li-step-title">Add QRadar credentials to .env</div>
                    <div className="li-step-desc">Edit your .env file and add QRADAR_URL and QRADAR_TOKEN</div>
                  </div>
                </div>
                <div className="li-step">
                  <div className="li-step-num">2</div>
                  <div className="li-step-body">
                    <div className="li-step-title">Create QRadar Custom Action</div>
                    <div className="li-step-desc">Admin → Custom Actions → Add Action → Python Script → paste the script above</div>
                  </div>
                </div>
                <div className="li-step">
                  <div className="li-step-num">3</div>
                  <div className="li-step-body">
                    <div className="li-step-title">Create QRadar Rule to trigger action</div>
                    <div className="li-step-desc">Offenses → Rules → New Rule → "When offense magnitude >= 4" → Execute Custom Action</div>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* SPLUNK */}
          {tab==='splunk'&&(
            <div>
              <div className="li-section">
                <div style={{fontSize:15,fontWeight:700,marginBottom:6}}>Splunk → ThirdEYE Integration</div>
              </div>
              <CodeBlock code={`# Splunk Alert Action Script
# Save as: $SPLUNK_HOME/bin/scripts/thirdeye_alert.py

import sys, json, requests

THIRDEYE_URL = "${SIEM_API}"
TOKEN = "YOUR_JWT_TOKEN"

def main():
    payload = json.loads(sys.stdin.read())
    results = payload.get('result', {})
    
    alert = {
        "title": f"Splunk Alert: {payload.get('search_name','Unknown')}",
        "severity": map_severity(results.get('urgency','medium')),
        "source": "Splunk",
        "source_ip": results.get('src_ip', results.get('src','')),
        "destination_ip": results.get('dest_ip', results.get('dest','')),
        "user_involved": results.get('user', results.get('src_user','')),
        "description": f"Splunk triggered: {payload.get('search_name')}",
        "raw_log": json.dumps(results),
        "tags": ["splunk", payload.get('search_name','').lower().replace(' ','_')]
    }
    
    r = requests.post(f"{THIRDEYE_URL}/api/alerts",
                      json=alert,
                      headers={"Authorization": f"Bearer {TOKEN}"},
                      timeout=10, verify=False)
    print(f"ThirdEYE: {r.status_code} - {r.text[:100]}")

def map_severity(urgency):
    return {"critical":"critical","high":"high","medium":"medium","low":"low"}.get(urgency,"medium")

if __name__ == "__main__":
    main()

# ─────────────────────────────────────────────────────
# Splunk Alert Configuration:
# 1. Save search → Alert → Trigger Actions → Run Script
# 2. Script: thirdeye_alert.py
# 3. Or use Splunk HTTP Event Collector (HEC) → syslog to ThirdEYE`}/>
            </div>
          )}

          {/* WINDOWS */}
          {tab==='windows'&&(
            <div>
              <div className="li-section">
                <div style={{fontSize:15,fontWeight:700,marginBottom:6}}>Windows Event Logs → ThirdEYE</div>
              </div>
              <div className="li-warn"><span>⚠️</span><span>Run PowerShell as Administrator on Windows hosts or use WinRM for remote collection.</span></div>
              <CodeBlock code={`# PowerShell Script: Send Windows Events to ThirdEYE
# Schedule with Task Scheduler to run every 5 minutes

$THIRDEYE_URL = "${SIEM_API}"
$TOKEN = "YOUR_JWT_TOKEN"
$HEADERS = @{"Authorization"="Bearer $TOKEN"; "Content-Type"="application/json"}

# Critical Event IDs to monitor
$CRITICAL_EVENTS = @{
    4624 = "Successful Login";    4625 = "Failed Login";
    4648 = "Login with Explicit Creds"; 4672 = "Admin Logon";
    4688 = "Process Created";     4698 = "Scheduled Task Created";
    4720 = "User Account Created"; 4732 = "User Added to Admin Group";
    7045 = "Service Installed";   1102 = "Audit Log Cleared";
}

# Get events from last 5 minutes
$startTime = (Get-Date).AddMinutes(-5)

foreach ($EventID in $CRITICAL_EVENTS.Keys) {
    $events = Get-WinEvent -FilterHashtable @{
        LogName='Security'; Id=$EventID; StartTime=$startTime
    } -ErrorAction SilentlyContinue | Select-Object -First 10
    
    foreach ($event in $events) {
        $xml = [xml]$event.ToXml()
        $eventData = $xml.Event.EventData.Data
        
        # Map severity
        $severity = if ($EventID -in @(4625,7045,1102,4732)) {"high"}
                    elseif ($EventID -in @(4688,4698,4720)) {"medium"} else {"low"}
        
        $body = @{
            title       = "Windows: $($CRITICAL_EVENTS[$EventID]) (Event $EventID)"
            severity    = $severity
            source      = "Windows-Security-Log"
            source_ip   = $env:COMPUTERNAME
            user_involved = ($eventData | Where-Object {$_.Name -eq "TargetUserName"})."#text"
            description = "EventID $EventID on $env:COMPUTERNAME at $($event.TimeCreated)"
            raw_log     = $event.Message -replace '\s+', ' '
            tags        = @("windows", "event-$EventID")
        } | ConvertTo-Json
        
        try {
            Invoke-RestMethod -Uri "$THIRDEYE_URL/api/alerts" -Method POST -Headers $HEADERS -Body $body
        } catch { Write-Warning "Failed: $_" }
    }
}

Write-Host "ThirdEYE sync complete: $(Get-Date)"

# ─────────────────────────────────────────────────────
# Task Scheduler Setup:
# schtasks /create /sc minute /mo 5 /tn "ThirdEYE-Sync" /tr "powershell -File C:\thirdeye\sync.ps1" /ru SYSTEM`}/>
            </div>
          )}

          {/* LINUX */}
          {tab==='linux'&&(
            <div>
              <div className="li-section">
                <div style={{fontSize:15,fontWeight:700,marginBottom:6}}>Linux Syslog → ThirdEYE</div>
              </div>
              <CodeBlock code={`#!/bin/bash
# Linux Log Forwarder for ThirdEYE
# /opt/thirdeye/forward-logs.sh

THIRDEYE_URL="${SIEM_API}"
TOKEN="YOUR_JWT_TOKEN"
HOSTNAME=$(hostname)
LAST_RUN_FILE="/tmp/thirdeye_last_run"

# Get last run time
LAST_RUN=$(cat "$LAST_RUN_FILE" 2>/dev/null || echo "5 minutes ago")
date +%s > "$LAST_RUN_FILE"

send_alert() {
    local TITLE="$1" SEV="$2" DESC="$3" SRC_IP="$4" LOG="$5"
    curl -s -X POST "$THIRDEYE_URL/api/alerts" \\
      -H "Authorization: Bearer $TOKEN" \\
      -H "Content-Type: application/json" \\
      -d "{
        \"title\": \"$TITLE\",
        \"severity\": \"$SEV\",
        \"source\": \"Linux-Syslog\",
        \"source_ip\": \"$HOSTNAME\",
        \"description\": \"$DESC\",
        \"raw_log\": $(echo "$LOG" | head -c 500 | python3 -c 'import sys,json;print(json.dumps(sys.stdin.read()))'),
        \"tags\": [\"linux\",\"syslog\"]
      }"
}

# Monitor auth failures (brute force)
grep "Failed password" /var/log/auth.log | \\
  awk -v d="$(date -d "$LAST_RUN" +'%b %_d %H:%M')" '$0 > d' | while read line; do
    SRC=$(echo "$line" | grep -oP 'from \\K[0-9.]+')
    USER=$(echo "$line" | grep -oP 'for \\K\\S+')
    send_alert "Linux: SSH Failed Login from $SRC" "medium" \\
               "User $USER failed login from $SRC on $HOSTNAME" "$SRC" "$line"
done

# Monitor sudo usage
grep "sudo:" /var/log/auth.log | \\
  awk -v d="$(date -d "$LAST_RUN" +'%b %_d %H:%M')" '$0 > d' | while read line; do
    send_alert "Linux: Sudo Command Executed" "low" "$line" "$HOSTNAME" "$line"
done

# Monitor new user creation
grep "useradd\\|adduser" /var/log/auth.log | \\
  awk -v d="$(date -d "$LAST_RUN" +'%b %_d %H:%M')" '$0 > d' | while read line; do
    send_alert "Linux: New User Created" "high" "$line" "$HOSTNAME" "$line"
done

# Cron setup:
# */5 * * * * root /opt/thirdeye/forward-logs.sh >> /var/log/thirdeye-forward.log 2>&1

# ─── Using rsyslog (recommended for production) ────────────────────────────
# /etc/rsyslog.d/99-thirdeye.conf:
# *.warning action(type="omhttp" 
#   server="YOUR-SERVER-IP" serverport="8000"
#   restpath="/api/ingest/syslog"
#   template="RSYSLOG_JSON")`}/>
            </div>
          )}

          {/* DEBIAN/UBUNTU */}
          {tab==='debian'&&(
            <div>
              <div className="li-section">
                <div style={{fontSize:15,fontWeight:700,marginBottom:6}}>Debian/Ubuntu → ThirdEYE</div>
              </div>
              <CodeBlock code={`# Install and configure on Debian/Ubuntu

# 1. Install ThirdEYE forwarder agent
sudo apt update && sudo apt install -y python3 python3-pip curl
pip3 install requests watchdog

# 2. Create forwarder service
sudo tee /opt/thirdeye-agent/agent.py << 'PYEOF'
#!/usr/bin/env python3
"""ThirdEYE Linux Agent — Monitors logs and forwards to SOC"""
import re, time, json, requests
from pathlib import Path

THIRDEYE_URL = "${SIEM_API}"
TOKEN = "YOUR_JWT_TOKEN"
HOSTNAME = Path("/etc/hostname").read_text().strip()

WATCH_FILES = {
    "/var/log/auth.log": "auth",
    "/var/log/syslog": "syslog",
    "/var/log/kern.log": "kernel",
    "/var/log/apache2/access.log": "apache",
    "/var/log/nginx/access.log": "nginx",
}

PATTERNS = [
    (r"Failed password for.*from (\\S+)", "SSH Brute Force", "high"),
    (r"Accepted password for (\\S+) from (\\S+)", "SSH Login", "low"),
    (r"sudo:\\s+(\\S+).*COMMAND=(.*)", "Sudo Command", "medium"),
    (r"useradd|adduser", "User Created", "high"),
    (r"ERROR|CRITICAL|FATAL", "System Error", "medium"),
    (r"iptables.*DPT=(22|3389|445|1433)", "Port Scan Detected", "high"),
]

def send_alert(title, severity, log_line, source_file):
    try:
        requests.post(f"{THIRDEYE_URL}/api/alerts",
            headers={"Authorization": f"Bearer {TOKEN}"},
            json={
                "title": f"Linux Agent: {title}",
                "severity": severity,
                "source": f"Linux-Agent/{Path(source_file).name}",
                "source_ip": HOSTNAME,
                "description": f"Pattern match on {HOSTNAME}: {log_line[:200]}",
                "raw_log": log_line[:500],
                "tags": ["linux", "agent", Path(source_file).stem],
            }, timeout=5, verify=False)
    except Exception as e:
        print(f"Send failed: {e}")

def tail_file(filepath):
    try:
        with open(filepath) as f:
            f.seek(0, 2)
            while True:
                line = f.readline()
                if not line:
                    time.sleep(1); continue
                for pattern, title, severity in PATTERNS:
                    if re.search(pattern, line, re.IGNORECASE):
                        send_alert(title, severity, line.strip(), filepath)
                        break
    except FileNotFoundError:
        pass

import threading
for filepath in WATCH_FILES:
    t = threading.Thread(target=tail_file, args=(filepath,), daemon=True)
    t.start()

print(f"ThirdEYE Agent started on {HOSTNAME}")
while True: time.sleep(60)
PYEOF

# 3. Create systemd service
sudo tee /etc/systemd/system/thirdeye-agent.service << 'EOF'
[Unit]
Description=ThirdEYE SOC Agent
After=network.target

[Service]
Type=simple
ExecStart=/usr/bin/python3 /opt/thirdeye-agent/agent.py
Restart=always
RestartSec=10
Environment=THIRDEYE_TOKEN=YOUR_JWT_TOKEN

[Install]
WantedBy=multi-user.target
EOF

sudo systemctl daemon-reload
sudo systemctl enable thirdeye-agent
sudo systemctl start thirdeye-agent
sudo systemctl status thirdeye-agent`}/>
            </div>
          )}

          {/* SOAR/TICKETING */}
          {tab==='soar'&&(
            <div>
              <div className="li-section">
                <div style={{fontSize:15,fontWeight:700,marginBottom:6}}>SOAR, Ticketing & Webhook Integration</div>
              </div>
              <CodeBlock code={`# ─── Jira Integration ─────────────────────────────────────────────────────
# Add to .env:
JIRA_URL=https://your-org.atlassian.net
JIRA_API_TOKEN=your-base64-token
# ThirdEYE auto-creates Jira tickets from incidents via /api/incidents/{id}/ticket

# ─── PagerDuty ─────────────────────────────────────────────────────────────
PAGERDUTY_KEY=your-routing-key
# Auto-triggered on critical incidents via SOAR playbook

# ─── ServiceNow ────────────────────────────────────────────────────────────
SERVICENOW_URL=https://your-org.service-now.com
# Configure REST API credentials in .env

# ─── Generic Webhook (SIEM, SOAR, any tool) ────────────────────────────────
# POST to ThirdEYE from any tool:

curl -X POST ${SIEM_API}/api/alerts \\
  -H "Authorization: Bearer YOUR_TOKEN" \\
  -H "Content-Type: application/json" \\
  -d '{
    "title": "Alert from My Tool",
    "severity": "high",
    "source": "MySOAR",
    "description": "Automated alert from integration",
    "raw_log": "original log data",
    "tags": ["webhook", "automated"]
  }'

# ─── Receive ThirdEYE Webhooks (outbound) ──────────────────────────────────
# ThirdEYE sends real-time alerts via WebSocket to your dashboard
# For external webhooks, add your endpoint to Settings > Integrations

# ─── SOAR Playbook Execution ───────────────────────────────────────────────
curl -X POST ${SIEM_API}/api/soar/execute \\
  -H "Authorization: Bearer YOUR_TOKEN" \\
  -d '{
    "playbook_id": "ransomware_response",
    "trigger_data": {"alert_id": "ALT-001", "source_ip": "192.168.1.100"},
    "dry_run": false
  }'`}/>

              <div className="li-section">
                <div style={{fontSize:14,fontWeight:700,marginBottom:12}}>Quick Reference — All Integrations</div>
                <div className="li-grid">
                  {[
                    {icon:'🔵',name:'IBM QRadar',status:'Built-in',desc:'Auto-pulls offenses. Set QRADAR_URL + QRADAR_TOKEN in .env'},
                    {icon:'🟢',name:'Splunk',status:'Script',desc:'Use alert action script or SPL scheduled search + REST API'},
                    {icon:'🔵',name:'Microsoft Sentinel',status:'Built-in',desc:'Set SENTINEL_WORKSPACE_ID + SENTINEL_SHARED_KEY in .env'},
                    {icon:'🟠',name:'CrowdStrike EDR',status:'Built-in',desc:'Set CROWDSTRIKE_CLIENT_ID + CROWDSTRIKE_SECRET in .env'},
                    {icon:'🔴',name:'Palo Alto FW',status:'Built-in',desc:'Set PALO_ALTO_URL + PALO_ALTO_KEY in .env'},
                    {icon:'🟣',name:'Jira',status:'Built-in',desc:'Set JIRA_URL + JIRA_API_TOKEN. Auto-ticket creation.'},
                    {icon:'🟡',name:'PagerDuty',status:'Built-in',desc:'Set PAGERDUTY_KEY. Auto-page on critical incidents.'},
                    {icon:'⚫',name:'Any SIEM/Tool',status:'REST API',desc:'POST to /api/alerts with JWT token. Universal webhook.'},
                  ].map(i=>(
                    <div key={i.name} className="li-item">
                      <div className="li-item-title">
                        <span>{i.icon}</span>{i.name}
                        <span className="li-badge" style={{background:i.status==='Built-in'?'#f0fdf4':'#eff6ff',color:i.status==='Built-in'?'#16a34a':'#2563eb'}}>{i.status}</span>
                      </div>
                      <div className="li-item-desc">{i.desc}</div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
