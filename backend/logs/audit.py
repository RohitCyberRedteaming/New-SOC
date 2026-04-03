"""
Third-EYE-AI-SOC Audit Logger
Immutable audit trail for all SOC actions
"""
from __future__ import annotations
import logging
from typing import Dict, Any, Optional
from datetime import datetime

from sqlalchemy.orm import Session
from backend.models import AuditLog

logger = logging.getLogger(__name__)


class AuditLogger:
    """Records all SOC actions to immutable audit log."""

    def log(
        self,
        db: Session,
        action: str,
        user_id: Optional[int] = None,
        tenant_id: Optional[int] = None,
        resource_type: Optional[str] = None,
        resource_id: Optional[str] = None,
        old_value: Optional[Dict] = None,
        new_value: Optional[Dict] = None,
        ip_address: Optional[str] = None,
        user_agent: Optional[str] = None,
        status: str = "success",
        details: Optional[str] = None,
    ):
        """Write an audit log entry."""
        entry = AuditLog(
            tenant_id=tenant_id,
            user_id=user_id,
            action=action,
            resource_type=resource_type,
            resource_id=str(resource_id) if resource_id else None,
            old_value=old_value,
            new_value=new_value,
            ip_address=ip_address,
            user_agent=user_agent,
            status=status,
            details=details,
        )
        try:
            db.add(entry)
            db.commit()
        except Exception as e:
            logger.error(f"Audit log write failed: {e}")
            db.rollback()

    def get_audit_logs(
        self,
        db: Session,
        tenant_id: int,
        limit: int = 100,
        offset: int = 0,
        action_filter: Optional[str] = None,
    ):
        query = db.query(AuditLog).filter(AuditLog.tenant_id == tenant_id)
        if action_filter:
            query = query.filter(AuditLog.action.ilike(f"%{action_filter}%"))
        return query.order_by(AuditLog.created_at.desc()).offset(offset).limit(limit).all()


audit_logger = AuditLogger()
