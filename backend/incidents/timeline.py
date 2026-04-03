"""
Third-EYE-AI-SOC Incident Timeline
"""
from typing import Dict, Any, List, Optional
from datetime import datetime
from sqlalchemy.orm import Session
from backend.models import TimelineEvent, Incident


class TimelineManager:
    def get_timeline(self, db: Session, incident_id: int, tenant_id: int) -> List[Dict[str, Any]]:
        incident = db.query(Incident).filter(
            Incident.id == incident_id,
            Incident.tenant_id == tenant_id,
        ).first()
        if not incident:
            return []

        events = db.query(TimelineEvent).filter(
            TimelineEvent.incident_id == incident_id
        ).order_by(TimelineEvent.timestamp.asc()).all()

        return [
            {
                "id": e.id,
                "event_type": e.event_type,
                "description": e.description,
                "actor": e.actor,
                "metadata": e.event_meta,   # column renamed to event_meta
                "timestamp": e.timestamp.isoformat() if e.timestamp else None,
            }
            for e in events
        ]

    def add_event(
        self,
        db: Session,
        incident_id: int,
        event_type: str,
        description: str,
        actor: str = "system",
        metadata: Optional[Dict] = None,
    ) -> TimelineEvent:
        event = TimelineEvent(
            incident_id=incident_id,
            event_type=event_type,
            description=description,
            actor=actor,
            event_meta=metadata or {},   # column renamed to event_meta
        )
        db.add(event)
        db.commit()
        db.refresh(event)
        return event


timeline_manager = TimelineManager()
