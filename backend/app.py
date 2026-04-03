"""
Third-EYE-AI-SOC — Main FastAPI Application
Enterprise Security Operations Center Platform
"""
import uuid
import json
import logging
import random
from datetime import datetime, timedelta
from typing import Dict, Any, List, Optional

from fastapi import FastAPI, Depends, HTTPException, WebSocket, WebSocketDisconnect, status, Request
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse
from pydantic import BaseModel
from sqlalchemy.orm import Session

from backend.config import settings
from backend.database import get_db, init_db
from backend.models import User, Alert, Incident, AlertStatus, IncidentStatus, AgentControl
from backend.auth.auth import (
    authenticate_user, create_access_token, create_refresh_token,
    get_current_active_user, decode_token, create_default_tenant_and_admin,
)
from backend.auth.roles import require_analyst, require_admin
from backend.brain import soc_brain
from backend.websocket.manager import ws_manager
from backend.memory.context_memory import context_memory
from backend.agents.investigation_agent import investigation_agent
from backend.agents.triage_agent import triage_agent
from backend.agents.soar_agent import soar_agent
from backend.agents.ueba_agent import ueba_agent
from backend.agents.darkweb_agent import darkweb_agent
from backend.agents.compliance_agent import compliance_agent
from backend.agents.threat_hunter_agent import threat_hunter_agent
from backend.agents.auto_remediation_agent import auto_remediation_agent
from backend.modules.threat_intel import threat_intel_engine
from backend.modules.mitre_mapper import mitre_mapper
from backend.modules.anomaly_detection import anomaly_detector
from backend.incidents.incident_manager import incident_manager
from backend.incidents.ticketing import ticketing
from backend.voice.voice import voice_assistant
from backend.saas.multi_tenant_app import multi_tenant_manager
from backend.soc_logging import setup_logging

# Free LLM provider
try:
    from backend.llm.provider import llm_provider as free_llm
    LLM_READY = True
except Exception:
    LLM_READY = False
    free_llm = None

setup_logging(settings.LOG_LEVEL, settings.LOG_FILE)
logger = logging.getLogger(__name__)

app = FastAPI(
    title="Third-EYE-AI-SOC",
    description="Enterprise AI-Powered Security Operations Center",
    version=settings.APP_VERSION,
    docs_url="/api/docs",
    redoc_url="/api/redoc",
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=settings.CORS_ORIGINS,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


@app.on_event("startup")
async def startup():
    logger.info("=== Third-EYE-AI-SOC Starting Up ===")
    init_db()
    with __import__("backend.database", fromlist=["get_db_context"]).get_db_context() as db:
        create_default_tenant_and_admin(db)
        _init_agent_controls(db)
    try:
        from backend.scheduler.jobs import setup_scheduler
        setup_scheduler(app)
    except Exception as e:
        logger.warning(f"Scheduler not started: {e}")
    logger.info("=== Third-EYE-AI-SOC Ready ===")


def _init_agent_controls(db):
    """Seed AgentControl table with default agents if empty."""
    DEFAULT_AGENTS = ["triage", "investigator", "soar", "ueba",
                      "darkweb", "compliance", "threat_hunter", "auto_remediation"]
    try:
        tenant = db.query(__import__("backend.models", fromlist=["Tenant"]).Tenant).filter_by(slug="default").first()
        if not tenant:
            return
        existing = db.query(AgentControl).filter_by(tenant_id=tenant.id).count()
        if existing == 0:
            for name in DEFAULT_AGENTS:
                db.add(AgentControl(
                    tenant_id=tenant.id,
                    agent_name=name,
                    is_active=True,
                    auto_mode=True,
                ))
            db.commit()
            logger.info(f"AgentControl: seeded {len(DEFAULT_AGENTS)} default agents")
    except Exception as e:
        logger.warning(f"AgentControl init failed: {e}")


@app.on_event("shutdown")
async def shutdown():
    from backend.memory.vector_store import vector_store
    vector_store.save()
    logger.info("Third-EYE-AI-SOC shutdown complete")


# ─── Health ───────────────────────────────────────────────────────────────────

@app.get("/api/health")
async def health():
    from backend.database import check_db_health
    return {
        "status": "healthy",
        "service": "Third-EYE-AI-SOC",
        "version": settings.APP_VERSION,
        "db": "ok" if check_db_health() else "error",
        "timestamp": datetime.utcnow().isoformat(),
    }


# ─── Auth ─────────────────────────────────────────────────────────────────────

class LoginRequest(BaseModel):
    username: str
    password: str


@app.post("/api/auth/login")
async def login(body: LoginRequest, db: Session = Depends(get_db)):
    user = authenticate_user(db, body.username, body.password)
    if not user:
        raise HTTPException(status_code=401, detail="Invalid credentials")
    access_token = create_access_token({"sub": str(user.id), "tenant_id": user.tenant_id, "role": user.role})
    refresh_token = create_refresh_token({"sub": str(user.id)})
    return {
        "access_token": access_token,
        "refresh_token": refresh_token,
        "token_type": "bearer",
        "user": {
            "id": user.id,
            "username": user.username,
            "email": user.email,
            "full_name": user.full_name,
            "role": user.role,
            "tenant_id": user.tenant_id,
        },
    }


@app.post("/api/auth/refresh")
async def refresh_token(body: Dict[str, str], db: Session = Depends(get_db)):
    token = body.get("refresh_token", "")
    payload = decode_token(token)
    if payload.get("type") != "refresh":
        raise HTTPException(status_code=401, detail="Invalid refresh token")
    user = db.query(User).filter(User.id == int(payload["sub"])).first()
    if not user:
        raise HTTPException(status_code=401, detail="User not found")
    access_token = create_access_token({"sub": str(user.id), "tenant_id": user.tenant_id, "role": user.role})
    return {"access_token": access_token, "token_type": "bearer"}


@app.get("/api/auth/me")
async def get_me(current_user: User = Depends(get_current_active_user)):
    return {
        "id": current_user.id,
        "username": current_user.username,
        "email": current_user.email,
        "full_name": current_user.full_name,
        "role": current_user.role,
        "tenant_id": current_user.tenant_id,
    }


# ─── Dashboard ────────────────────────────────────────────────────────────────

@app.get("/api/dashboard/summary")
async def dashboard_summary(
    current_user: User = Depends(get_current_active_user),
    db: Session = Depends(get_db),
):
    tenant_id = current_user.tenant_id
    alerts = db.query(Alert).filter(Alert.tenant_id == tenant_id)
    incidents = db.query(Incident).filter(Incident.tenant_id == tenant_id)

    return {
        "alerts": {
            "total": alerts.count(),
            "new": alerts.filter(Alert.status == "new").count(),
            "critical": alerts.filter(Alert.severity == "critical").count(),
            "high": alerts.filter(Alert.severity == "high").count(),
            "medium": alerts.filter(Alert.severity == "medium").count(),
            "low": alerts.filter(Alert.severity == "low").count(),
        },
        "incidents": {
            "total": incidents.count(),
            "open": incidents.filter(Incident.status == "open").count(),
            "in_progress": incidents.filter(Incident.status == "in_progress").count(),
            "critical": incidents.filter(Incident.severity == "critical", Incident.status != "closed").count(),
        },
        "threat_level": "HIGH",
        "last_updated": datetime.utcnow().isoformat(),
        "tenant_id": tenant_id,
    }


@app.get("/api/dashboard/metrics")
async def dashboard_metrics(current_user: User = Depends(get_current_active_user)):
    return {
        "mttr_hours": round(random.uniform(1.5, 8.0), 1),
        "mttd_minutes": round(random.uniform(3, 25), 1),
        "false_positive_rate": round(random.uniform(5, 20), 1),
        "alerts_last_24h": random.randint(20, 120),
        "incidents_last_7d": random.randint(3, 25),
        "top_attack_vectors": [
            {"vector": "Phishing", "count": random.randint(5, 30)},
            {"vector": "Brute Force", "count": random.randint(3, 20)},
            {"vector": "Exploit", "count": random.randint(1, 10)},
            {"vector": "Insider Threat", "count": random.randint(0, 5)},
        ],
        "soc_efficiency_score": round(random.uniform(70, 95), 1),
    }


# ─── Alerts ───────────────────────────────────────────────────────────────────

class AlertCreate(BaseModel):
    title: str
    description: Optional[str] = ""
    severity: str = "medium"
    source: Optional[str] = ""
    source_ip: Optional[str] = ""
    destination_ip: Optional[str] = ""
    user_involved: Optional[str] = ""
    asset_involved: Optional[str] = ""
    raw_log: Optional[str] = ""
    tags: Optional[List[str]] = []


@app.get("/api/alerts")
async def list_alerts(
    status: Optional[str] = None,
    severity: Optional[str] = None,
    limit: int = 50,
    offset: int = 0,
    current_user: User = Depends(get_current_active_user),
    db: Session = Depends(get_db),
):
    query = db.query(Alert).filter(Alert.tenant_id == current_user.tenant_id)
    if status:
        query = query.filter(Alert.status == status)
    if severity:
        query = query.filter(Alert.severity == severity)
    alerts = query.order_by(Alert.created_at.desc()).offset(offset).limit(limit).all()

    # If no real alerts, return demo data
    if not alerts:
        return _generate_demo_alerts(current_user.tenant_id, limit=min(limit, 20))

    return [_alert_to_dict(a) for a in alerts]


@app.post("/api/alerts")
async def create_alert(
    body: AlertCreate,
    current_user: User = Depends(get_current_active_user),
    db: Session = Depends(get_db),
):
    alert = Alert(
        tenant_id=current_user.tenant_id,
        alert_id=f"ALT-{uuid.uuid4().hex[:8].upper()}",
        title=body.title,
        description=body.description,
        severity=body.severity,
        status=AlertStatus.NEW,
        source=body.source,
        source_ip=body.source_ip,
        destination_ip=body.destination_ip,
        user_involved=body.user_involved,
        asset_involved=body.asset_involved,
        raw_log=body.raw_log,
        tags=body.tags,
        risk_score=50.0,
    )
    db.add(alert)
    db.commit()
    db.refresh(alert)

    alert_dict = _alert_to_dict(alert)
    await ws_manager.broadcast_alert(str(current_user.tenant_id), alert_dict)
    return alert_dict


@app.get("/api/alerts/{alert_id}")
async def get_alert(
    alert_id: int,
    current_user: User = Depends(get_current_active_user),
    db: Session = Depends(get_db),
):
    alert = db.query(Alert).filter(Alert.id == alert_id, Alert.tenant_id == current_user.tenant_id).first()
    if not alert:
        raise HTTPException(status_code=404, detail="Alert not found")
    return _alert_to_dict(alert)


@app.patch("/api/alerts/{alert_id}/status")
async def update_alert_status(
    alert_id: int,
    body: Dict[str, str],
    current_user: User = Depends(get_current_active_user),
    db: Session = Depends(get_db),
):
    alert = db.query(Alert).filter(Alert.id == alert_id, Alert.tenant_id == current_user.tenant_id).first()
    if not alert:
        raise HTTPException(status_code=404, detail="Alert not found")
    alert.status = body.get("status", alert.status)
    db.commit()
    return {"id": alert_id, "status": alert.status}


@app.post("/api/alerts/{alert_id}/investigate")
async def investigate_alert(
    alert_id: int,
    current_user: User = Depends(get_current_active_user),
    db: Session = Depends(get_db),
):
    alert = db.query(Alert).filter(Alert.id == alert_id, Alert.tenant_id == current_user.tenant_id).first()
    if not alert:
        raise HTTPException(status_code=404, detail="Alert not found")
    alert_data = _alert_to_dict(alert)
    result = await investigation_agent.investigate(
        alert_data,
        tenant_id=current_user.tenant_id,
    )
    # Persist AI analysis, raw logs, device chain back to DB
    alert.ai_analysis = result.get("ai_analysis", "")
    alert.risk_score = result.get("risk_score", alert.risk_score)
    alert.raw_logs = result.get("raw_logs", [])
    alert.device_chain = result.get("device_chain", [])
    db.commit()
    return result


@app.post("/api/alerts/{alert_id}/triage")
async def triage_alert_endpoint(
    alert_id: int,
    current_user: User = Depends(get_current_active_user),
    db: Session = Depends(get_db),
):
    alert = db.query(Alert).filter(Alert.id == alert_id, Alert.tenant_id == current_user.tenant_id).first()
    if not alert:
        raise HTTPException(status_code=404, detail="Alert not found")
    return triage_agent.triage_alert(_alert_to_dict(alert))


# ─── Incidents ────────────────────────────────────────────────────────────────

class IncidentCreate(BaseModel):
    title: str
    description: Optional[str] = ""
    severity: str = "medium"
    alert_ids: Optional[List[int]] = []
    assigned_to: Optional[int] = None


@app.get("/api/incidents")
async def list_incidents(
    status: Optional[str] = None,
    severity: Optional[str] = None,
    limit: int = 50,
    offset: int = 0,
    current_user: User = Depends(get_current_active_user),
    db: Session = Depends(get_db),
):
    incidents = incident_manager.list_incidents(db, current_user.tenant_id, status, severity, limit, offset)
    if not incidents:
        return _generate_demo_incidents(current_user.tenant_id)
    return [_incident_to_dict(i) for i in incidents]


@app.post("/api/incidents")
async def create_incident(
    body: IncidentCreate,
    current_user: User = Depends(get_current_active_user),
    db: Session = Depends(get_db),
):
    incident = incident_manager.create_incident(
        db, body.title, body.description, body.severity,
        current_user.tenant_id, body.alert_ids, body.assigned_to,
    )
    d = _incident_to_dict(incident)
    await ws_manager.broadcast_incident_update(str(current_user.tenant_id), d)
    return d


@app.get("/api/incidents/{incident_id}")
async def get_incident(
    incident_id: int,
    current_user: User = Depends(get_current_active_user),
    db: Session = Depends(get_db),
):
    inc = incident_manager.get_incident(db, incident_id, current_user.tenant_id)
    if not inc:
        raise HTTPException(status_code=404, detail="Incident not found")
    return _incident_to_dict(inc)


@app.patch("/api/incidents/{incident_id}")
async def update_incident(
    incident_id: int,
    body: Dict[str, Any],
    current_user: User = Depends(get_current_active_user),
    db: Session = Depends(get_db),
):
    inc = incident_manager.update_incident(db, incident_id, current_user.tenant_id, body, current_user.username)
    if not inc:
        raise HTTPException(status_code=404, detail="Incident not found")
    return _incident_to_dict(inc)


@app.post("/api/incidents/{incident_id}/analyze")
async def analyze_incident(
    incident_id: int,
    current_user: User = Depends(get_current_active_user),
    db: Session = Depends(get_db),
):
    return await incident_manager.auto_analyze_incident(db, incident_id, current_user.tenant_id)


@app.post("/api/incidents/{incident_id}/ticket")
async def create_ticket(
    incident_id: int,
    body: Dict[str, str],
    current_user: User = Depends(get_current_active_user),
    db: Session = Depends(get_db),
):
    inc = incident_manager.get_incident(db, incident_id, current_user.tenant_id)
    if not inc:
        raise HTTPException(status_code=404, detail="Incident not found")
    system = body.get("system", "jira")
    inc_data = _incident_to_dict(inc)
    if system == "jira":
        result = await ticketing.create_jira_ticket(inc_data)
    else:
        result = await ticketing.create_servicenow_ticket(inc_data)
    incident_manager.update_incident(db, incident_id, current_user.tenant_id, {
        "ticket_id": result.get("ticket_id"),
        "ticket_url": result.get("ticket_url"),
    })
    return result


# ─── AI Chat ──────────────────────────────────────────────────────────────────

class ChatRequest(BaseModel):
    message: str
    session_id: Optional[str] = None
    context: Optional[Dict[str, Any]] = {}


@app.post("/api/chat")
async def chat(
    body: ChatRequest,
    current_user: User = Depends(get_current_active_user),
):
    session_id = body.session_id or f"session_{current_user.id}"
    history = context_memory.get_history(session_id)
    result = await soc_brain.chat(body.message, history, body.context, current_user.tenant_id)
    context_memory.add_message(session_id, "user", body.message)
    context_memory.add_message(session_id, "assistant", result["response"])
    return {
        "response": result["response"],
        "session_id": session_id,
        "tokens_used": result.get("tokens_used", 0),
        "model": result.get("model", "builtin"),
        "timestamp": result.get("timestamp"),
    }


@app.delete("/api/chat/{session_id}")
async def clear_chat(session_id: str, current_user: User = Depends(get_current_active_user)):
    context_memory.clear_session(session_id)
    return {"cleared": True, "session_id": session_id}


# ─── Threat Intelligence ──────────────────────────────────────────────────────

@app.get("/api/threat-intel/feeds")
async def threat_feeds(current_user: User = Depends(get_current_active_user)):
    return await threat_intel_engine.get_threat_feeds()


@app.post("/api/threat-intel/enrich")
async def enrich_ioc(body: Dict[str, str], current_user: User = Depends(get_current_active_user)):
    ioc = body.get("ioc", "")
    ioc_type = body.get("type")
    if not ioc:
        raise HTTPException(status_code=400, detail="IOC value required")
    return await threat_intel_engine.enrich_ioc(ioc, ioc_type)


@app.post("/api/threat-intel/bulk-enrich")
async def bulk_enrich(body: Dict[str, List[str]], current_user: User = Depends(get_current_active_user)):
    iocs = body.get("iocs", [])
    return await threat_intel_engine.bulk_enrich(iocs)


# ─── MITRE ATT&CK ─────────────────────────────────────────────────────────────

@app.get("/api/mitre/tactics")
async def mitre_tactics(current_user: User = Depends(get_current_active_user)):
    return mitre_mapper.get_all_tactics()


@app.get("/api/mitre/techniques")
async def mitre_techniques(current_user: User = Depends(get_current_active_user)):
    return mitre_mapper.get_all_techniques()


@app.get("/api/mitre/techniques/{technique_id}")
async def get_technique(technique_id: str, current_user: User = Depends(get_current_active_user)):
    t = mitre_mapper.get_technique(technique_id)
    if not t:
        raise HTTPException(status_code=404, detail="Technique not found")
    return t


@app.post("/api/mitre/map")
async def map_to_mitre(body: Dict[str, Any], current_user: User = Depends(get_current_active_user)):
    return mitre_mapper.map_alert_to_mitre(body)


# ─── UEBA ─────────────────────────────────────────────────────────────────────

@app.get("/api/ueba/profiles")
async def ueba_profiles(
    limit: int = 20,
    current_user: User = Depends(get_current_active_user),
):
    return ueba_agent.get_profiles(current_user.tenant_id, limit)


@app.get("/api/ueba/anomalies")
async def ueba_anomalies(
    limit: int = 20,
    current_user: User = Depends(get_current_active_user),
):
    return anomaly_detector.generate_demo_anomalies(current_user.tenant_id, limit)


# ─── Dark Web ─────────────────────────────────────────────────────────────────

@app.get("/api/darkweb/findings")
async def darkweb_findings(current_user: User = Depends(get_current_active_user)):
    return await darkweb_agent.recent_findings(current_user.tenant_id)


@app.post("/api/darkweb/scan")
async def darkweb_scan(
    body: Dict[str, Any],
    current_user: User = Depends(get_current_active_user),
):
    keywords = body.get("keywords", settings.DARKWEB_MONITOR_KEYWORDS)
    return await darkweb_agent.scan(keywords, current_user.tenant_id)


@app.post("/api/darkweb/check-email")
async def check_email(body: Dict[str, str], current_user: User = Depends(get_current_active_user)):
    email = body.get("email", "")
    if not email:
        raise HTTPException(status_code=400, detail="Email required")
    return await darkweb_agent.check_email(email)


@app.post("/api/darkweb/check-domain")
async def check_domain(body: Dict[str, str], current_user: User = Depends(get_current_active_user)):
    domain = body.get("domain", "")
    if not domain:
        raise HTTPException(status_code=400, detail="Domain required")
    return await darkweb_agent.check_domain(domain)


# ─── Compliance ───────────────────────────────────────────────────────────────

@app.get("/api/compliance/frameworks")
async def compliance_frameworks(current_user: User = Depends(get_current_active_user)):
    return compliance_agent.all_frameworks(current_user.tenant_id)


@app.get("/api/compliance/{framework_id}")
async def compliance_assessment(
    framework_id: str,
    current_user: User = Depends(get_current_active_user),
):
    return compliance_agent.assess(framework_id.upper(), current_user.tenant_id)


@app.get("/api/compliance/{framework_id}/gap-report")
async def compliance_gap_report(
    framework_id: str,
    current_user: User = Depends(get_current_active_user),
):
    return compliance_agent.gap_report(framework_id.upper(), current_user.tenant_id)


# ─── SOAR ─────────────────────────────────────────────────────────────────────

@app.get("/api/soar/playbooks")
async def list_playbooks(current_user: User = Depends(get_current_active_user)):
    return soar_agent.get_available_playbooks()


@app.post("/api/soar/execute")
async def execute_playbook(
    body: Dict[str, Any],
    current_user: User = Depends(get_current_active_user),
):
    playbook_id = body.get("playbook_id")
    trigger_data = body.get("trigger_data", {})
    dry_run = body.get("dry_run", False)
    if not playbook_id:
        raise HTTPException(status_code=400, detail="playbook_id required")
    return await soar_agent.execute_playbook(playbook_id, trigger_data, current_user.tenant_id, dry_run)


# ─── Threat Hunting ───────────────────────────────────────────────────────────

@app.get("/api/threat-hunt/hypotheses")
async def hunt_hypotheses(current_user: User = Depends(get_current_active_user)):
    return threat_hunter_agent.get_hypotheses()


@app.post("/api/threat-hunt/execute")
async def execute_hunt(
    body: Dict[str, Any],
    current_user: User = Depends(get_current_active_user),
):
    hypothesis_id = body.get("hypothesis_id")
    context = body.get("context", {})
    if not hypothesis_id:
        raise HTTPException(status_code=400, detail="hypothesis_id required")
    return await threat_hunter_agent.run_hunt(hypothesis_id, current_user.tenant_id, context)


@app.post("/api/threat-hunt/custom")
async def custom_hunt(
    body: Dict[str, Any],
    current_user: User = Depends(get_current_active_user),
):
    hypothesis = body.get("hypothesis", "")
    data_sources = body.get("data_sources", [])
    if not hypothesis:
        raise HTTPException(status_code=400, detail="hypothesis required")
    return await threat_hunter_agent.custom_hunt(hypothesis, data_sources, current_user.tenant_id)


# ─── Auto Remediation ─────────────────────────────────────────────────────────

@app.get("/api/remediation/actions")
async def remediation_actions(current_user: User = Depends(get_current_active_user)):
    return auto_remediation_agent.get_available_actions()


@app.post("/api/remediation/execute")
async def execute_remediation(
    body: Dict[str, Any],
    current_user: User = Depends(get_current_active_user),
):
    return await auto_remediation_agent.remediate(
        action=body.get("action", ""),
        target=body.get("target", ""),
        context=body.get("context", {}),
        approved_by=current_user.username,
        tenant_id=current_user.tenant_id,
    )


# ─── Voice ────────────────────────────────────────────────────────────────────

class VoiceRequest(BaseModel):
    transcript: str


@app.post("/api/voice/command")
async def voice_command(
    body: VoiceRequest,
    current_user: User = Depends(get_current_active_user),
):
    return await voice_assistant.process_voice_command(
        body.transcript, current_user.tenant_id, current_user.id
    )


# ─── Users ────────────────────────────────────────────────────────────────────

class UserCreate(BaseModel):
    username: str
    email: str
    password: str
    full_name: Optional[str] = ""
    role: str = "analyst"


@app.get("/api/users")
async def list_users(
    current_user: User = Depends(get_current_active_user),
    db: Session = Depends(get_db),
):
    users = db.query(User).filter(User.tenant_id == current_user.tenant_id).all()
    return [{"id": u.id, "username": u.username, "email": u.email, "role": u.role, "is_active": u.is_active} for u in users]


@app.post("/api/users")
async def create_user(
    body: UserCreate,
    current_user: User = Depends(require_admin),
    db: Session = Depends(get_db),
):
    from backend.auth.auth import get_password_hash
    existing = db.query(User).filter(User.username == body.username).first()
    if existing:
        raise HTTPException(status_code=400, detail="Username already exists")
    user = User(
        tenant_id=current_user.tenant_id,
        username=body.username,
        email=body.email,
        hashed_password=get_password_hash(body.password),
        full_name=body.full_name,
        role=body.role,
        is_active=True,
    )
    db.add(user)
    db.commit()
    db.refresh(user)
    return {"id": user.id, "username": user.username, "email": user.email, "role": user.role}


# ─── Agent Management ─────────────────────────────────────────────────────────

@app.patch("/api/users/{user_id}")
async def update_user(
    user_id: int,
    body: Dict[str, Any],
    current_user: User = Depends(require_admin),
    db: Session = Depends(get_db),
):
    target = db.query(User).filter(User.id == user_id, User.tenant_id == current_user.tenant_id).first()
    if not target:
        raise HTTPException(status_code=404, detail="User not found")
    if "role" in body and body["role"] == "super_admin" and current_user.role != "super_admin":
        raise HTTPException(status_code=403, detail="Only super_admin can assign super_admin role")
    allowed = ["role", "is_active", "full_name"]
    for k, v in body.items():
        if k in allowed:
            setattr(target, k, v)
    db.commit()
    return {"id": target.id, "username": target.username, "role": target.role, "is_active": target.is_active}


@app.delete("/api/users/{user_id}")
async def delete_user(
    user_id: int,
    current_user: User = Depends(require_super_admin),
    db: Session = Depends(get_db),
):
    target = db.query(User).filter(User.id == user_id, User.tenant_id == current_user.tenant_id).first()
    if not target:
        raise HTTPException(status_code=404, detail="User not found")
    if target.id == current_user.id:
        raise HTTPException(status_code=400, detail="Cannot delete yourself")
    db.delete(target)
    db.commit()
    return {"deleted": True, "user_id": user_id}


@app.get("/api/audit-logs")
async def get_audit_logs(
    limit: int = 100,
    current_user: User = Depends(get_current_active_user),
    db: Session = Depends(get_db),
):
    from backend.models import AuditLog
    logs = db.query(AuditLog).filter(AuditLog.tenant_id == current_user.tenant_id).order_by(AuditLog.created_at.desc()).limit(limit).all()
    return [{"id":l.id,"action":l.action,"user_id":l.user_id,"resource_type":l.resource_type,"resource_id":l.resource_id,"status":l.status,"created_at":l.created_at.isoformat() if l.created_at else None} for l in logs]



async def get_agent_statuses(
    current_user: User = Depends(get_current_active_user),
    db: Session = Depends(get_db),
):
    """Get ON/OFF status of all AI agents for current tenant."""
    agents = db.query(AgentControl).filter(
        AgentControl.tenant_id == current_user.tenant_id
    ).all()
    return [
        {
            "id": a.id,
            "agent_name": a.agent_name,
            "is_active": a.is_active,
            "auto_mode": a.auto_mode,
            "last_toggled_at": a.last_toggled_at.isoformat() if a.last_toggled_at else None,
        }
        for a in agents
    ]


class AgentToggleRequest(BaseModel):
    agent_name: str
    is_active: bool
    auto_mode: Optional[bool] = None


@app.post("/api/management/agents/toggle")
async def toggle_agent(
    body: AgentToggleRequest,
    current_user: User = Depends(get_current_active_user),
    db: Session = Depends(get_db),
):
    """Enable or disable a specific AI agent."""
    agent = db.query(AgentControl).filter(
        AgentControl.tenant_id == current_user.tenant_id,
        AgentControl.agent_name == body.agent_name,
    ).first()

    if not agent:
        # Auto-create if missing
        agent = AgentControl(
            tenant_id=current_user.tenant_id,
            agent_name=body.agent_name,
            is_active=body.is_active,
            auto_mode=body.auto_mode if body.auto_mode is not None else True,
        )
        db.add(agent)
    else:
        agent.is_active = body.is_active
        if body.auto_mode is not None:
            agent.auto_mode = body.auto_mode

    db.commit()
    db.refresh(agent)

    # Broadcast updated status to all tenant WS clients
    all_agents = db.query(AgentControl).filter(
        AgentControl.tenant_id == current_user.tenant_id
    ).all()
    await ws_manager.broadcast_agent_status(
        str(current_user.tenant_id),
        [{"agent_name": a.agent_name, "is_active": a.is_active, "auto_mode": a.auto_mode} for a in all_agents],
    )

    action = "enabled" if body.is_active else "disabled"
    logger.info(f"Agent '{body.agent_name}' {action} by {current_user.username}")
    return {
        "agent_name": agent.agent_name,
        "is_active": agent.is_active,
        "auto_mode": agent.auto_mode,
        "message": f"Agent '{body.agent_name}' has been {action}",
    }



# ─── AI Correlation Engine ─────────────────────────────────────────────────────

@app.post("/api/correlation/analyze")
async def correlate_alert(
    body: Dict[str, Any],
    current_user: User = Depends(get_current_active_user),
    db: Session = Depends(get_db),
):
    """Correlate an alert with recent alerts to detect campaigns."""
    try:
        from backend.modules.correlation_engine import correlation_engine
        from datetime import timedelta
        alert_id = body.get("alert_id")
        if alert_id:
            alert_obj = db.query(Alert).filter(Alert.id==alert_id,Alert.tenant_id==current_user.tenant_id).first()
            if alert_obj:
                alert_dict = {"id":alert_obj.id,"title":alert_obj.title,"source_ip":alert_obj.source_ip,"severity":alert_obj.severity,"mitre_tactic":alert_obj.mitre_tactic,"mitre_technique_id":alert_obj.mitre_technique_id,"user_involved":alert_obj.user_involved,"asset_involved":alert_obj.asset_involved,"created_at":alert_obj.created_at.isoformat() if alert_obj.created_at else ""}
                cutoff = datetime.utcnow() - timedelta(hours=24)
                recent = db.query(Alert).filter(Alert.tenant_id==current_user.tenant_id,Alert.created_at>=cutoff,Alert.id!=alert_id).limit(50).all()
                recent_dicts=[{"id":a.id,"title":a.title,"source_ip":a.source_ip,"user_involved":a.user_involved,"asset_involved":a.asset_involved,"mitre_tactic":a.mitre_tactic,"mitre_technique_id":a.mitre_technique_id,"severity":a.severity,"created_at":a.created_at.isoformat() if a.created_at else ""} for a in recent]
                return correlation_engine.correlate_alerts(alert_dict,recent_dicts)
    except Exception as e:
        logger.error(f"Correlation: {e}")
    return {"error":"Correlation unavailable"}


@app.get("/api/correlation/risk-score")
async def get_composite_risk_score(
    current_user: User = Depends(get_current_active_user),
    db: Session = Depends(get_db),
):
    """AI composite risk score for the tenant."""
    try:
        from backend.modules.correlation_engine import predictive_scorer
        from backend.models import UEBAProfile, DarkWebFinding
        from datetime import timedelta
        cutoff = datetime.utcnow()-timedelta(hours=24)
        alerts = db.query(Alert).filter(Alert.tenant_id==current_user.tenant_id,Alert.created_at>=cutoff).all()
        ueba = db.query(UEBAProfile).filter(UEBAProfile.tenant_id==current_user.tenant_id).all()
        dw = db.query(DarkWebFinding).filter(DarkWebFinding.tenant_id==current_user.tenant_id).all()
        return predictive_scorer.calculate_composite_risk_score(alert_count=len(alerts),critical_count=sum(1 for a in alerts if a.severity=="critical"),ueba_scores=[u.risk_score for u in ueba if u.risk_score],dark_web_findings=len(dw),kill_chain_stage=1,soar_executions=0)
    except Exception as e:
        logger.error(f"Risk score: {e}")
        return {"composite_risk_score":0,"risk_level":"UNKNOWN","error":str(e)}


@app.post("/api/correlation/predict")
async def predict_next_attack(
    current_user: User = Depends(get_current_active_user),
    db: Session = Depends(get_db),
):
    """Predict next attack step based on current TTPs."""
    try:
        from backend.modules.correlation_engine import predictive_scorer
        from datetime import timedelta
        cutoff = datetime.utcnow()-timedelta(hours=48)
        alerts = db.query(Alert).filter(Alert.tenant_id==current_user.tenant_id,Alert.created_at>=cutoff).all()
        tactics = list(set(a.mitre_tactic for a in alerts if a.mitre_tactic))
        return predictive_scorer.predict_next_step(tactics,[])
    except Exception as e:
        return {"predictions":[],"error":str(e)}


# ─── Free LLM Providers ───────────────────────────────────────────────────────

@app.get("/api/llm/providers")
async def get_llm_providers(current_user: User = Depends(get_current_active_user)):
    """Get status of all configured free LLM providers."""
    if LLM_READY and free_llm:
        return free_llm.get_available_providers()
    return [{"provider": "builtin", "available": True, "model": "rule-engine", "cost": "FREE", "note": "Add GROQ_API_KEY to .env for full AI"}]


@app.post("/api/llm/test")
async def test_llm(
    body: Dict[str, str],
    current_user: User = Depends(get_current_active_user),
):
    """Test LLM connectivity."""
    if not LLM_READY:
        return {"error": "LLM provider not available"}
    result = await free_llm.chat(body.get("message", "Hello, are you working?"))
    return {"status": "ok", "provider": result.get("provider"), "model": result.get("model"), "response_preview": result["response"][:200]}


# ─── WebSocket ────────────────────────────────────────────────────────────────

@app.websocket("/ws/{tenant_id}/{user_id}")
async def websocket_endpoint(websocket: WebSocket, tenant_id: str, user_id: str):
    await ws_manager.connect(websocket, tenant_id, user_id)
    try:
        while True:
            data = await websocket.receive_text()
            msg = json.loads(data) if data else {}
            if msg.get("type") == "ping":
                await ws_manager.send_personal(websocket, {"type": "pong", "timestamp": datetime.utcnow().isoformat()})
            elif msg.get("type") == "chat":
                result = await soc_brain.chat(msg.get("message", ""))
                await ws_manager.send_personal(websocket, {"type": "chat_response", "data": result})
    except WebSocketDisconnect:
        await ws_manager.disconnect(websocket)
    except Exception as e:
        logger.error(f"WebSocket error: {e}")
        await ws_manager.disconnect(websocket)


@app.get("/api/ws/stats")
async def ws_stats(current_user: User = Depends(get_current_active_user)):
    return ws_manager.get_stats()


# ─── Helper functions ─────────────────────────────────────────────────────────

def _alert_to_dict(alert: Alert) -> Dict[str, Any]:
    return {
        "id": alert.id,
        "alert_id": alert.alert_id,
        "title": alert.title,
        "description": alert.description,
        "severity": alert.severity,
        "status": alert.status,
        "source": alert.source,
        "source_ip": alert.source_ip,
        "destination_ip": alert.destination_ip,
        "user_involved": alert.user_involved,
        "asset_involved": alert.asset_involved,
        "mitre_tactic": alert.mitre_tactic,
        "mitre_technique": alert.mitre_technique,
        "mitre_technique_id": alert.mitre_technique_id,
        "risk_score": alert.risk_score,
        "ai_analysis": alert.ai_analysis,
        "false_positive_score": alert.false_positive_score,
        "tags": alert.tags or [],
        "raw_logs": alert.raw_logs or [],          # ← NEW: 5 captured raw logs
        "device_chain": alert.device_chain or [],  # ← NEW: security device path
        "enrichment_data": alert.enrichment_data or {},
        "assigned_to": alert.assigned_to,
        "incident_id": alert.incident_id,
        "created_at": alert.created_at.isoformat() if alert.created_at else None,
        "updated_at": alert.updated_at.isoformat() if alert.updated_at else None,
    }


def _incident_to_dict(incident: Incident) -> Dict[str, Any]:
    return {
        "id": incident.id,
        "incident_id": incident.incident_id,
        "title": incident.title,
        "description": incident.description,
        "severity": incident.severity,
        "status": incident.status,
        "priority": incident.priority,
        "affected_assets": incident.affected_assets or [],
        "affected_users": incident.affected_users or [],
        "mitre_attack_chain": incident.mitre_attack_chain or [],
        "iocs": incident.iocs or [],
        "timeline": incident.timeline or [],
        "containment_actions": incident.containment_actions or [],
        "remediation_plan": incident.remediation_plan,
        "assigned_to": incident.assigned_to,
        "ticket_id": incident.ticket_id,
        "ticket_url": incident.ticket_url,
        "ai_summary": incident.ai_summary,
        "ai_recommendations": incident.ai_recommendations,
        "sla_due": incident.sla_due.isoformat() if incident.sla_due else None,
        "created_at": incident.created_at.isoformat() if incident.created_at else None,
        "closed_at": incident.closed_at.isoformat() if incident.closed_at else None,
    }


def _generate_demo_alerts(tenant_id: int, limit: int = 20) -> List[Dict[str, Any]]:
    """Return empty list — no dummy data. Real alerts come from SIEM integrations."""
    return []


def _generate_demo_incidents(tenant_id: int) -> List[Dict[str, Any]]:
    """Return empty list — no dummy data. Real incidents come from analyst workflow."""
    return []
