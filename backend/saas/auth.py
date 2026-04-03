"""
Third-EYE-AI-SOC SaaS Auth helpers
API key authentication for external integrations
"""
from __future__ import annotations
import logging
from typing import Optional
from fastapi import HTTPException, Header
from sqlalchemy.orm import Session
from backend.models import Tenant
from backend.database import get_db

logger = logging.getLogger(__name__)


async def verify_api_key(x_api_key: str = Header(...), db: Session = None) -> Tenant:
    """Validate API key header and return tenant."""
    from fastapi import Depends
    if not x_api_key:
        raise HTTPException(status_code=401, detail="API key required")
    tenant = db.query(Tenant).filter(Tenant.api_key == x_api_key, Tenant.is_active == True).first()
    if not tenant:
        raise HTTPException(status_code=401, detail="Invalid API key")
    return tenant
