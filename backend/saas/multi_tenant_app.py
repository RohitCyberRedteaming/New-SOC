"""
Third-EYE-AI-SOC Multi-Tenant SaaS Module
Tenant management and isolation
"""
from __future__ import annotations
import logging
import secrets
from typing import Dict, Any, List, Optional
from datetime import datetime
from sqlalchemy.orm import Session

from backend.models import Tenant, User
from backend.auth.auth import get_password_hash, generate_api_key

logger = logging.getLogger(__name__)


class MultiTenantManager:
    """Manages multi-tenant SaaS operations."""

    def create_tenant(
        self,
        db: Session,
        name: str,
        slug: str,
        plan: str = "enterprise",
        admin_email: str = "",
        admin_password: str = "",
    ) -> Dict[str, Any]:
        existing = db.query(Tenant).filter(Tenant.slug == slug).first()
        if existing:
            return {"error": f"Tenant slug '{slug}' already exists"}

        tenant = Tenant(
            name=name,
            slug=slug,
            api_key=generate_api_key(),
            plan=plan,
            is_active=True,
            settings={},
        )
        db.add(tenant)
        db.flush()

        admin = None
        if admin_email and admin_password:
            admin = User(
                tenant_id=tenant.id,
                username=f"admin_{slug}",
                email=admin_email,
                hashed_password=get_password_hash(admin_password),
                full_name=f"{name} Administrator",
                role="admin",
                is_active=True,
            )
            db.add(admin)

        db.commit()
        db.refresh(tenant)
        logger.info(f"Tenant created: {name} ({slug})")

        return {
            "tenant_id": tenant.id,
            "name": tenant.name,
            "slug": tenant.slug,
            "api_key": tenant.api_key,
            "admin_created": admin is not None,
            "created_at": tenant.created_at.isoformat() if tenant.created_at else datetime.utcnow().isoformat(),
        }

    def get_tenant(self, db: Session, tenant_id: int) -> Optional[Tenant]:
        return db.query(Tenant).filter(Tenant.id == tenant_id, Tenant.is_active == True).first()

    def list_tenants(self, db: Session) -> List[Dict[str, Any]]:
        tenants = db.query(Tenant).filter(Tenant.is_active == True).all()
        return [
            {
                "id": t.id,
                "name": t.name,
                "slug": t.slug,
                "plan": t.plan,
                "user_count": len(t.users),
                "created_at": t.created_at.isoformat() if t.created_at else None,
            }
            for t in tenants
        ]

    def deactivate_tenant(self, db: Session, tenant_id: int) -> bool:
        tenant = db.query(Tenant).filter(Tenant.id == tenant_id).first()
        if not tenant:
            return False
        tenant.is_active = False
        db.commit()
        logger.info(f"Tenant deactivated: {tenant.name}")
        return True

    def rotate_api_key(self, db: Session, tenant_id: int) -> Optional[str]:
        tenant = db.query(Tenant).filter(Tenant.id == tenant_id).first()
        if not tenant:
            return None
        tenant.api_key = generate_api_key()
        db.commit()
        return tenant.api_key

    def get_tenant_stats(self, db: Session, tenant_id: int) -> Dict[str, Any]:
        from backend.models import Alert, Incident
        tenant = self.get_tenant(db, tenant_id)
        if not tenant:
            return {}
        return {
            "tenant_id": tenant_id,
            "name": tenant.name,
            "plan": tenant.plan,
            "total_users": db.query(User).filter(User.tenant_id == tenant_id).count(),
            "total_alerts": db.query(Alert).filter(Alert.tenant_id == tenant_id).count(),
            "total_incidents": db.query(Incident).filter(Incident.tenant_id == tenant_id).count(),
            "open_alerts": db.query(Alert).filter(Alert.tenant_id == tenant_id, Alert.status == "new").count(),
            "open_incidents": db.query(Incident).filter(Incident.tenant_id == tenant_id, Incident.status == "open").count(),
        }


multi_tenant_manager = MultiTenantManager()
