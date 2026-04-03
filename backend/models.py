"""
Third-EYE-AI-SOC Database Models
"""
from sqlalchemy import (
    Column, Integer, String, Text, Boolean, DateTime, Float,
    JSON, ForeignKey, Enum, Index
)
from sqlalchemy.orm import relationship
from sqlalchemy.sql import func
from datetime import datetime
import enum

from backend.database import Base


class UserRole(str, enum.Enum):
    SUPER_ADMIN = "super_admin"
    ADMIN = "admin"
    ANALYST = "analyst"
    VIEWER = "viewer"
    SOC_MANAGER = "soc_manager"


class IncidentSeverity(str, enum.Enum):
    CRITICAL = "critical"
    HIGH = "high"
    MEDIUM = "medium"
    LOW = "low"
    INFO = "info"


class IncidentStatus(str, enum.Enum):
    OPEN = "open"
    IN_PROGRESS = "in_progress"
    CONTAINED = "contained"
    REMEDIATED = "remediated"
    CLOSED = "closed"
    FALSE_POSITIVE = "false_positive"


class AlertStatus(str, enum.Enum):
    NEW = "new"
    ACKNOWLEDGED = "acknowledged"
    INVESTIGATING = "investigating"
    RESOLVED = "resolved"
    SUPPRESSED = "suppressed"


class Tenant(Base):
    __tablename__ = "tenants"

    id = Column(Integer, primary_key=True, index=True)
    name = Column(String(255), unique=True, nullable=False)
    slug = Column(String(100), unique=True, nullable=False)
    api_key = Column(String(512), unique=True)
    is_active = Column(Boolean, default=True)
    plan = Column(String(50), default="enterprise")
    max_users = Column(Integer, default=50)
    settings = Column(JSON, default={})
    created_at = Column(DateTime(timezone=True), server_default=func.now())
    updated_at = Column(DateTime(timezone=True), onupdate=func.now())

    users = relationship("User", back_populates="tenant")
    alerts = relationship("Alert", back_populates="tenant")
    incidents = relationship("Incident", back_populates="tenant")


class User(Base):
    __tablename__ = "users"

    id = Column(Integer, primary_key=True, index=True)
    tenant_id = Column(Integer, ForeignKey("tenants.id"), nullable=False)
    username = Column(String(100), unique=True, nullable=False)
    email = Column(String(255), unique=True, nullable=False)
    hashed_password = Column(String(512), nullable=False)
    full_name = Column(String(255))
    role = Column(String(50), default=UserRole.ANALYST)
    is_active = Column(Boolean, default=True)
    is_mfa_enabled = Column(Boolean, default=False)
    mfa_secret = Column(String(32))
    last_login = Column(DateTime(timezone=True))
    failed_login_attempts = Column(Integer, default=0)
    preferences = Column(JSON, default={})
    created_at = Column(DateTime(timezone=True), server_default=func.now())
    updated_at = Column(DateTime(timezone=True), onupdate=func.now())

    tenant = relationship("Tenant", back_populates="users")
    audit_logs = relationship("AuditLog", back_populates="user")

    __table_args__ = (Index("idx_user_tenant", "tenant_id", "username"),)


class Alert(Base):
    __tablename__ = "alerts"

    id = Column(Integer, primary_key=True, index=True)
    tenant_id = Column(Integer, ForeignKey("tenants.id"), nullable=False)
    alert_id = Column(String(64), unique=True, nullable=False)
    title = Column(String(512), nullable=False)
    description = Column(Text)
    severity = Column(String(20), default=IncidentSeverity.MEDIUM)
    status = Column(String(30), default=AlertStatus.NEW)
    source = Column(String(100))
    source_ip = Column(String(45))
    destination_ip = Column(String(45))
    user_involved = Column(String(255))
    asset_involved = Column(String(255))
    mitre_tactic = Column(String(100))
    mitre_technique = Column(String(100))
    mitre_technique_id = Column(String(20))
    raw_log = Column(Text)
    raw_logs = Column(JSON, default=[])        # up to 5 raw log entries from QRadar/SIEM
    device_chain = Column(JSON, default=[])    # security device path: firewall→IDS→EDR→SIEM
    enrichment_data = Column(JSON, default={})
    risk_score = Column(Float, default=0.0)
    ai_analysis = Column(Text)
    false_positive_score = Column(Float, default=0.0)
    tags = Column(JSON, default=[])
    assigned_to = Column(Integer, ForeignKey("users.id"), nullable=True)
    incident_id = Column(Integer, ForeignKey("incidents.id"), nullable=True)
    created_at = Column(DateTime(timezone=True), server_default=func.now())
    updated_at = Column(DateTime(timezone=True), onupdate=func.now())
    resolved_at = Column(DateTime(timezone=True), nullable=True)

    tenant = relationship("Tenant", back_populates="alerts")
    incident = relationship("Incident", back_populates="alerts")

    __table_args__ = (
        Index("idx_alert_tenant_status", "tenant_id", "status"),
        Index("idx_alert_severity", "severity"),
        Index("idx_alert_created", "created_at"),
    )


class Incident(Base):
    __tablename__ = "incidents"

    id = Column(Integer, primary_key=True, index=True)
    tenant_id = Column(Integer, ForeignKey("tenants.id"), nullable=False)
    incident_id = Column(String(64), unique=True, nullable=False)
    title = Column(String(512), nullable=False)
    description = Column(Text)
    severity = Column(String(20), default=IncidentSeverity.MEDIUM)
    status = Column(String(30), default=IncidentStatus.OPEN)
    priority = Column(Integer, default=2)
    affected_assets = Column(JSON, default=[])
    affected_users = Column(JSON, default=[])
    attack_vector = Column(String(255))
    attack_surface = Column(String(255))
    mitre_attack_chain = Column(JSON, default=[])
    iocs = Column(JSON, default=[])
    timeline = Column(JSON, default=[])
    containment_actions = Column(JSON, default=[])
    remediation_plan = Column(Text)
    lessons_learned = Column(Text)
    assigned_to = Column(Integer, ForeignKey("users.id"), nullable=True)
    ticket_id = Column(String(100))
    ticket_url = Column(String(512))
    ai_summary = Column(Text)
    ai_recommendations = Column(Text)
    sla_due = Column(DateTime(timezone=True))
    created_at = Column(DateTime(timezone=True), server_default=func.now())
    updated_at = Column(DateTime(timezone=True), onupdate=func.now())
    closed_at = Column(DateTime(timezone=True), nullable=True)

    tenant = relationship("Tenant", back_populates="incidents")
    alerts = relationship("Alert", back_populates="incident")
    timeline_events = relationship("TimelineEvent", back_populates="incident")

    __table_args__ = (
        Index("idx_incident_tenant_status", "tenant_id", "status"),
        Index("idx_incident_severity", "severity"),
    )


class TimelineEvent(Base):
    __tablename__ = "timeline_events"

    id = Column(Integer, primary_key=True, index=True)
    incident_id = Column(Integer, ForeignKey("incidents.id"), nullable=False)
    event_type = Column(String(100))
    description = Column(Text)
    actor = Column(String(255))
    event_meta = Column(JSON, default={})   # renamed: 'metadata' is reserved in SQLAlchemy
    timestamp = Column(DateTime(timezone=True), server_default=func.now())

    incident = relationship("Incident", back_populates="timeline_events")


class ThreatIntelFeed(Base):
    __tablename__ = "threat_intel_feeds"

    id = Column(Integer, primary_key=True, index=True)
    ioc_type = Column(String(50))
    ioc_value = Column(String(512), index=True)
    threat_type = Column(String(100))
    confidence = Column(Float, default=0.0)
    severity = Column(String(20))
    source = Column(String(100))
    tags = Column(JSON, default=[])
    mitre_techniques = Column(JSON, default=[])
    first_seen = Column(DateTime(timezone=True))
    last_seen = Column(DateTime(timezone=True))
    expiry = Column(DateTime(timezone=True))
    raw_data = Column(JSON, default={})
    is_active = Column(Boolean, default=True)
    created_at = Column(DateTime(timezone=True), server_default=func.now())

    __table_args__ = (Index("idx_ioc_value_type", "ioc_value", "ioc_type"),)


class UEBAProfile(Base):
    __tablename__ = "ueba_profiles"

    id = Column(Integer, primary_key=True, index=True)
    tenant_id = Column(Integer, ForeignKey("tenants.id"), nullable=False)
    entity_type = Column(String(50))
    entity_id = Column(String(255))
    entity_name = Column(String(255))
    baseline_data = Column(JSON, default={})
    risk_score = Column(Float, default=0.0)
    anomaly_count = Column(Integer, default=0)
    last_activity = Column(DateTime(timezone=True))
    behavioral_flags = Column(JSON, default=[])
    peer_group = Column(String(100))
    is_privileged = Column(Boolean, default=False)
    created_at = Column(DateTime(timezone=True), server_default=func.now())
    updated_at = Column(DateTime(timezone=True), onupdate=func.now())

    __table_args__ = (Index("idx_ueba_entity", "tenant_id", "entity_type", "entity_id"),)


class ComplianceRecord(Base):
    __tablename__ = "compliance_records"

    id = Column(Integer, primary_key=True, index=True)
    tenant_id = Column(Integer, ForeignKey("tenants.id"), nullable=False)
    framework = Column(String(50))
    control_id = Column(String(100))
    control_name = Column(String(512))
    status = Column(String(50))
    evidence = Column(Text)
    score = Column(Float, default=0.0)
    last_assessed = Column(DateTime(timezone=True))
    next_review = Column(DateTime(timezone=True))
    notes = Column(Text)
    created_at = Column(DateTime(timezone=True), server_default=func.now())


class DarkWebFinding(Base):
    __tablename__ = "darkweb_findings"

    id = Column(Integer, primary_key=True, index=True)
    tenant_id = Column(Integer, ForeignKey("tenants.id"), nullable=False)
    finding_type = Column(String(100))
    title = Column(String(512))
    description = Column(Text)
    source_url = Column(String(1024))
    severity = Column(String(20))
    keywords_matched = Column(JSON, default=[])
    data_found = Column(JSON, default={})
    is_verified = Column(Boolean, default=False)
    raw_content = Column(Text)
    created_at = Column(DateTime(timezone=True), server_default=func.now())


class AuditLog(Base):
    __tablename__ = "audit_logs"

    id = Column(Integer, primary_key=True, index=True)
    tenant_id = Column(Integer, nullable=True)
    user_id = Column(Integer, ForeignKey("users.id"), nullable=True)
    action = Column(String(255), nullable=False)
    resource_type = Column(String(100))
    resource_id = Column(String(100))
    old_value = Column(JSON)
    new_value = Column(JSON)
    ip_address = Column(String(45))
    user_agent = Column(String(512))
    status = Column(String(20), default="success")
    details = Column(Text)
    created_at = Column(DateTime(timezone=True), server_default=func.now())

    user = relationship("User", back_populates="audit_logs")

    __table_args__ = (Index("idx_audit_tenant_action", "tenant_id", "action"),)


class AgentControl(Base):
    """Toggle switch for AI agents — controlled from dashboard."""
    __tablename__ = "agent_control"

    id = Column(Integer, primary_key=True, index=True)
    tenant_id = Column(Integer, ForeignKey("tenants.id"), nullable=False)
    agent_name = Column(String(100), nullable=False)
    is_active = Column(Boolean, default=True)
    auto_mode = Column(Boolean, default=True)
    last_toggled_at = Column(DateTime(timezone=True), onupdate=func.now())
    created_at = Column(DateTime(timezone=True), server_default=func.now())

    __table_args__ = (Index("idx_agent_ctrl_tenant", "tenant_id", "agent_name"),)


class SOARPlaybookExecution(Base):
    __tablename__ = "soar_executions"

    id = Column(Integer, primary_key=True, index=True)
    tenant_id = Column(Integer, nullable=False)
    playbook_name = Column(String(255))
    trigger_type = Column(String(100))
    trigger_id = Column(String(100))
    status = Column(String(50))
    steps_completed = Column(JSON, default=[])
    steps_failed = Column(JSON, default=[])
    execution_log = Column(Text)
    started_at = Column(DateTime(timezone=True), server_default=func.now())
    completed_at = Column(DateTime(timezone=True), nullable=True)
    duration_seconds = Column(Float)
