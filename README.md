<div align="center">

```
 ████████╗██╗  ██╗██╗██████╗ ██████╗      ███████╗██╗   ██╗███████╗
    ██╔══╝██║  ██║██║██╔══██╗██╔══██╗     ██╔════╝╚██╗ ██╔╝██╔════╝
    ██║   ███████║██║██████╔╝██║  ██║     █████╗   ╚████╔╝ █████╗  
    ██║   ██╔══██║██║██╔══██╗██║  ██║     ██╔══╝    ╚██╔╝  ██╔══╝  
    ██║   ██║  ██║██║██║  ██║██████╔╝     ███████╗   ██║   ███████╗ 
    ╚═╝   ╚═╝  ╚═╝╚═╝╚═╝  ╚═╝╚═════╝      ╚══════╝   ╚═╝   ╚══════╝
```

# 👁️ THIRD-EYE AI-DRIVEN SOC v3.0

### 90% AI-Autonomous Enterprise Security Operations Center

[![Python](https://img.shields.io/badge/Python-3.11-3776AB?style=flat&logo=python)](https://python.org)
[![FastAPI](https://img.shields.io/badge/FastAPI-0.111-009688?style=flat&logo=fastapi)](https://fastapi.tiangolo.com)
[![React](https://img.shields.io/badge/React-18.2-61DAFB?style=flat&logo=react)](https://react.dev)
[![AI](https://img.shields.io/badge/AI-Groq%2FGemini%2FOllama-purple?style=flat)](https://groq.com)
[![Cost](https://img.shields.io/badge/Cost-$0%20Free%20Stack-green?style=flat)]()

**8 AI Agents • 20+ MCP Tools • Nexpose-level Scanner • SOAR • Threat Hunting • Auto Remediation**

</div>

---

## 🚀 Quick Start

```bash
# 1. Extract
unzip Third-EYE-AI-SOC.zip && cd Third-EYE-AI-SOC

# 2. Setup
pip install -r requirements.txt

# 3. Add free AI (REQUIRED for full AI)
# Edit .env → add GROQ_API_KEY=gsk_xxx (free: groq.com)

# 4. Start backend
python run.py

# 5. Start frontend (new terminal)
cd frontend-react && npm install && npm start

# Login: http://localhost:3000
# admin / Admin@ThirdEye2024!
```

---

## 🤖 Free AI Setup

| Provider | Free Limit | Speed | Get Key |
|---|---|---|---|
| **Groq** ⭐ Best | 6,000 req/day | Ultra-fast | groq.com |
| **Gemini** | 1M tokens/day | Fast | aistudio.google.com |
| **Mistral** | Free tier | Fast | console.mistral.ai |
| **Ollama** | Unlimited (local) | GPU needed | ollama.ai |

Add to `.env`:
```env
GROQ_API_KEY=gsk_your_key_here
GEMINI_API_KEY=AIza_your_key_here
```

Auto-fallback: Groq → Gemini → Mistral → Ollama → Built-in Rules

---

## 🏗️ What's Included

### ✅ All Dashboards
| Dashboard | Description |
|---|---|
| 👁️ **AI Command Centre** | XDR dark dashboard, 6 themes (Pearl White new!), Siri orb |
| 🔬 **ThirdEYE Scanner** | Nexpose-level VAPT, CVE database, AI analysis, reports |
| ⚙️ **SOAR Dashboard** | 8 playbooks, execution history, live status |
| 🕵️ **Threat Hunting** | 5 hypotheses, custom hunts, SPL/KQL queries |
| 🛡️ **Auto Remediation** | 10 actions, AI decision engine, 65%/25%/10% split |
| 📊 **Advanced Reports** | PowerBI-style, real data, export HTML |
| 📡 **Log Ingestion** | QRadar, Splunk, Windows, Linux, Debian guides |
| 🔗 **Open Source Tools** | Wazuh, TheHive, MISP, Cortex, Suricata, OpenCTI |
| 👥 **User Management** | Full RBAC, 5 roles, audit log |
| 🚨 **Live Alerts** | Click for AI investigation |
| 🔥 **Incidents** | SLA tracking, AI analysis |

### 🤖 8 AI Agents (All Autonomous)
- Investigation Agent — Full alert investigation pipeline
- Triage Agent — P1-P5 prioritization, false positive scoring
- SOAR Agent — Automated playbook execution
- Threat Hunter — Proactive hypothesis hunting
- UEBA Agent — Behavioral baseline + anomaly scoring
- Dark Web Agent — Credential leak monitoring
- Compliance Agent — 6-framework assessment
- AutoFix Agent — Autonomous remediation

### 🔗 Open Source Stack (90% AI SOC, $0 Cost)
```
Wazuh       → Free SIEM + EDR + Vulnerability Scanner
TheHive     → Free Incident Response Platform
MISP        → Free Threat Intelligence Platform
Cortex      → Free Automated Analysis Engine (200+ analyzers)
Suricata    → Free IDS/IPS + Network Detection
OpenCTI     → Free CTI Platform
Velociraptor → Free Endpoint Forensics
Shuffle     → Free SOAR Automation
```

---

## 🔌 MCP Server (Claude Desktop / Cursor)

```bash
pip install mcp httpx
python mcp-server/server.py
```

Add to Claude Desktop config (`%APPDATA%\Claude\claude_desktop_config.json`):
```json
{
  "mcpServers": {
    "third-eye-soc": {
      "command": "python",
      "args": ["mcp-server/server.py"],
      "cwd": "C:\\path\\to\\Third-EYE-AI-SOC",
      "env": {
        "SOC_API_URL": "http://localhost:8000",
        "SOC_MCP_TOKEN": "your_jwt_token"
      }
    }
  }
}
```

---

## 💻 VMware Lab Deployment

```bash
# Ubuntu 22.04 VM (4GB RAM, 2CPU, 40GB disk)
cd Third-EYE-AI-SOC
sudo bash vmware-setup/install.sh

# Access: http://YOUR_VM_IP/
```

---

## 📡 Log Ingestion — Quick Reference

| Source | Method |
|---|---|
| **QRadar** | QRADAR_URL + QRADAR_TOKEN in .env → auto-pull |
| **Splunk** | Alert action script → POST /api/alerts |
| **Windows** | PowerShell agent + Task Scheduler (5 min) |
| **Linux/Debian** | Python agent + systemd service |
| **Any Tool** | POST /api/alerts with JWT Bearer token |
| **Wazuh** | WAZUH_API_URL in .env → auto-integration |

---

## 🔐 RBAC Roles

| Role | Capabilities |
|---|---|
| `super_admin` | Everything — create super_admin, delete users |
| `admin` | Manage users, all SOC operations |
| `soc_manager` | Lead analysts, run playbooks, export reports |
| `analyst` | Investigate alerts, update incidents, VAPT |
| `viewer` | Read-only dashboard and alerts |

**Default Login:** `admin` / `Admin@ThirdEye2024!`

---

## 📊 AI Autonomy Breakdown

```
65% Fully Autonomous (0% human needed)
  → Alert triage, IOC enrichment, MITRE mapping
  → IP blocking, evidence collection, ticket creation
  → Low-risk alert closure, reporting

25% AI + Human Confirmation
  → Host isolation, account disable
  → SOAR playbook execution (first time)
  → Incident severity escalation

10% Human Only
  → Case closure, legal decisions
  → Public breach notification
```

---

## 🛠️ Troubleshooting

```bash
# bcrypt error → fix
pip uninstall bcrypt passlib -y && pip install bcrypt==4.1.3

# npm react-scripts missing
cd frontend-react && rm -rf node_modules && npm install

# SQLAlchemy metadata error
# Already fixed in models.py (event_meta column)

# Backend not starting
python -c "from backend.app import app; print('OK')"
```

---

## 📦 Tech Stack

**Backend:** FastAPI 0.111 · SQLAlchemy 2.0 · SQLite/PostgreSQL · WebSocket · APScheduler

**AI:** Groq (llama-3.1-70b) · Gemini (1.5-flash) · Ollama · Built-in Rules

**Frontend:** React 18 · Recharts · 6 Dark Themes · CSS-in-JS

**Security:** JWT · bcrypt · RBAC · Audit Logs · Rate Limiting

---

<div align="center">

**👁️ Third-EYE AI SOC — 90% Autonomous | $0 Cost | Lab Ready**

`Groq` • `Gemini` • `Wazuh` • `TheHive` • `MISP` • `Suricata` • `OpenCTI`

</div>
