"""
Third-EYE-AI-SOC Role-Based Access Control
"""
from functools import wraps
from typing import List
from fastapi import HTTPException, status, Depends
from backend.models import User, UserRole
from backend.auth.auth import get_current_active_user


ROLE_PERMISSIONS = {
    UserRole.SUPER_ADMIN: [
        "read:all", "write:all", "delete:all",
        "manage:tenants", "manage:users", "manage:integrations",
        "view:audit_logs", "run:playbooks", "manage:rules",
    ],
    UserRole.ADMIN: [
        "read:all", "write:alerts", "write:incidents",
        "manage:users", "manage:integrations",
        "view:audit_logs", "run:playbooks",
    ],
    UserRole.SOC_MANAGER: [
        "read:all", "write:alerts", "write:incidents",
        "manage:analysts", "run:playbooks", "view:audit_logs",
    ],
    UserRole.ANALYST: [
        "read:alerts", "read:incidents", "read:threat_intel",
        "read:ueba", "read:compliance", "write:alert_notes",
        "update:alert_status", "update:incident_status",
    ],
    UserRole.VIEWER: [
        "read:alerts", "read:incidents", "read:threat_intel",
        "read:dashboard",
    ],
}


def has_permission(user: User, permission: str) -> bool:
    role_perms = ROLE_PERMISSIONS.get(user.role, [])
    if "write:all" in role_perms or "read:all" in role_perms:
        if permission.startswith("read:") or permission.startswith("write:") or permission.startswith("run:") or permission.startswith("view:"):
            return True
    return permission in role_perms


def require_permission(permission: str):
    """Dependency factory for permission checking."""
    async def permission_checker(current_user: User = Depends(get_current_active_user)):
        if not has_permission(current_user, permission):
            raise HTTPException(
                status_code=status.HTTP_403_FORBIDDEN,
                detail=f"Permission denied: {permission} required"
            )
        return current_user
    return permission_checker


def require_roles(*roles: UserRole):
    """Dependency factory for role checking."""
    async def role_checker(current_user: User = Depends(get_current_active_user)):
        if current_user.role not in roles:
            raise HTTPException(
                status_code=status.HTTP_403_FORBIDDEN,
                detail=f"Role {current_user.role} not authorized. Required: {list(roles)}"
            )
        return current_user
    return role_checker


require_admin = require_roles(UserRole.SUPER_ADMIN, UserRole.ADMIN)
require_analyst = require_roles(UserRole.SUPER_ADMIN, UserRole.ADMIN, UserRole.SOC_MANAGER, UserRole.ANALYST)
require_super_admin = require_roles(UserRole.SUPER_ADMIN)
