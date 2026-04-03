"""
Third-EYE-AI-SOC Incident Manager
Full incident lifecycle management
"""
from __future__ import annotations
import uuid
import logging
from typing import Dict, Any, List, Optional
from datetime import datetime, timedelta

from sqlalchemy.orm import Session

from backend.models import Incident, Alert, TimelineEvent, IncidentSeverity, IncidentStatus
from backend.brain import soc_brain

logger = logging.getLogger(__name__)


class IncidentManager:
    """Manages the full incident lifecycle."""

    def create_incident(
        self,
        db: Session,
        title: str,
        description: str,
        severity: str,
        tenant_id: int,
        alert_ids: Optional[List[int]] = None,
        assigned_to: Optional[int] = None,
    ) -> Incident:
        incident_id = f"INC-{datetime.utcnow().strftime('%Y%m%d')}-{uuid.uuid4().hex[:6].upper()}"

        sla_hours = {"critical": 1, "high": 4, "medium": 24, "low": 72, "info": 168}
        sla_due = datetime.utcnow() + timedelta(hours=sla_hours.get(severity, 24))

        incident = Incident(
            tenant_id=tenant_id,
            incident_id=incident_id,
            title=title,
            description=description,
            severity=severity,
            status=IncidentStatus.OPEN,
            assigned_to=assigned_to,
            sla_due=sla_due,
            timeline=[{
                "event": "Incident Created",
                "timestamp": datetime.utcnow().isoformat(),
                "actor": "system",
            }],
        )
        db.add(incident)
        db.flush()

        if alert_ids:
            db.query(Alert).filter(
                Alert.id.in_(alert_ids),
                Alert.tenant_id == tenant_id,
            ).update({"incident_id": incident.id}, synchronize_session=False)

        self._add_timeline_event(db, incident.id, "incident_created",
                                  f"Incident {incident_id} created with severity {severity}")
        db.commit()
        db.refresh(incident)
        logger.info(f"Incident created: {incident_id}")
        return incident

    def update_incident(
        self,
        db: Session,
        incident_id: int,
        tenant_id: int,
        updates: Dict[str, Any],
        actor: str = "system",
    ) -> Optional[Incident]:
        incident = db.query(Incident).filter(
            Incident.id == incident_id,
            Incident.tenant_id == tenant_id,
        ).first()

        if not incident:
            return None

        allowed_fields = [
            "title", "description", "severity", "status",
            "affected_assets", "affected_users", "mitre_attack_chain",
            "iocs", "containment_actions", "remediation_plan",
            "lessons_learned", "assigned_to", "ticket_id", "ticket_url",
            "ai_summary", "ai_recommendations",
        ]

        for field, value in updates.items():
            if field in allowed_fields:
                setattr(incident, field, value)

        if "status" in updates:
            self._add_timeline_event(
                db, incident.id, "status_change",
                f"Status changed to {updates['status']} by {actor}",
            )
            if updates["status"] == IncidentStatus.CLOSED:
                incident.closed_at = datetime.utcnow()

        db.commit()
        db.refresh(incident)
        return incident

    def _add_timeline_event(
        self,
        db: Session,
        incident_id: int,
        event_type: str,
        description: str,
        actor: str = "system",
        metadata: Optional[Dict] = None,
    ):
        event = TimelineEvent(
            incident_id=incident_id,
            event_type=event_type,
            description=description,
            actor=actor,
            event_meta=metadata or {},   # column renamed to event_meta
        )
        db.add(event)

    def get_incident(self, db: Session, incident_id: int, tenant_id: int) -> Optional[Incident]:
        return db.query(Incident).filter(
            Incident.id == incident_id,
            Incident.tenant_id == tenant_id,
        ).first()

    def list_incidents(
        self,
        db: Session,
        tenant_id: int,
        status: Optional[str] = None,
        severity: Optional[str] = None,
        limit: int = 50,
        offset: int = 0,
    ) -> List[Incident]:
        query = db.query(Incident).filter(Incident.tenant_id == tenant_id)
        if status:
            query = query.filter(Incident.status == status)
        if severity:
            query = query.filter(Incident.severity == severity)
        return query.order_by(Incident.created_at.desc()).offset(offset).limit(limit).all()

    async def auto_analyze_incident(
        self,
        db: Session,
        incident_id: int,
        tenant_id: int,
    ) -> Dict[str, Any]:
        """Use AI to analyze incident and generate recommendations."""
        incident = self.get_incident(db, incident_id, tenant_id)
        if not incident:
            return {"error": "Incident not found"}

        incident_data = {
            "id": incident.incident_id,
            "title": incident.title,
            "description": incident.description,
            "severity": incident.severity,
            "status": incident.status,
            "affected_assets": incident.affected_assets,
            "iocs": incident.iocs,
            "mitre_attack_chain": incident.mitre_attack_chain,
        }

        summary = await soc_brain.generate_incident_summary(incident_data)

        incident.ai_summary = summary
        db.commit()

        return {
            "incident_id": incident.incident_id,
            "ai_summary": summary,
            "analyzed_at": datetime.utcnow().isoformat(),
        }

    def get_incident_metrics(self, db: Session, tenant_id: int) -> Dict[str, Any]:
        total = db.query(Incident).filter(Incident.tenant_id == tenant_id).count()
        open_count = db.query(Incident).filter(
            Incident.tenant_id == tenant_id,
            Incident.status == IncidentStatus.OPEN,
        ).count()
        critical = db.query(Incident).filter(
            Incident.tenant_id == tenant_id,
            Incident.severity == IncidentSeverity.CRITICAL,
            Incident.status != IncidentStatus.CLOSED,
        ).count()

        return {
            "total": total,
            "open": open_count,
            "critical_open": critical,
            "in_progress": db.query(Incident).filter(
                Incident.tenant_id == tenant_id,
                Incident.status == IncidentStatus.IN_PROGRESS,
            ).count(),
        }


incident_manager = IncidentManager()
