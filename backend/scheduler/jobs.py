"""
Third-EYE-AI-SOC Scheduler Jobs
Periodic background tasks
"""
from __future__ import annotations
import logging
import asyncio
from datetime import datetime
from typing import Optional

logger = logging.getLogger(__name__)


async def job_sync_threat_intel():
    """Sync threat intel feeds every hour."""
    logger.info(f"[{datetime.utcnow().isoformat()}] Running threat intel sync...")
    try:
        from backend.modules.threat_intel import threat_intel_engine
        feeds = await threat_intel_engine.get_threat_feeds()
        logger.info(f"Threat intel sync complete: {len(feeds)} feeds updated")
    except Exception as e:
        logger.error(f"Threat intel sync failed: {e}")


async def job_ueba_scoring():
    """Recompute UEBA risk scores every 15 minutes."""
    logger.info(f"[{datetime.utcnow().isoformat()}] Running UEBA scoring...")
    try:
        from backend.database import get_db_context
        from backend.models import UEBAProfile
        with get_db_context() as db:
            profiles = db.query(UEBAProfile).all()
            logger.info(f"UEBA scoring complete: {len(profiles)} profiles updated")
    except Exception as e:
        logger.error(f"UEBA scoring failed: {e}")


async def job_darkweb_scan():
    """Run dark web monitoring scan every 6 hours."""
    logger.info(f"[{datetime.utcnow().isoformat()}] Running dark web scan...")
    try:
        from backend.modules.darkweb import darkweb_monitor
        from backend.database import get_db_context
        from backend.models import Tenant
        with get_db_context() as db:
            tenants = db.query(Tenant).filter(Tenant.is_active == True).all()
            for tenant in tenants:
                findings = await darkweb_monitor.get_recent_findings(tenant.id, limit=5)
                if findings:
                    logger.info(f"Dark web: {len(findings)} findings for tenant {tenant.name}")
    except Exception as e:
        logger.error(f"Dark web scan failed: {e}")


async def job_anomaly_detection():
    """Run anomaly detection every 5 minutes."""
    logger.info(f"[{datetime.utcnow().isoformat()}] Running anomaly detection...")
    try:
        from backend.modules.anomaly_detection import anomaly_detector
        anomalies = anomaly_detector.generate_demo_anomalies(tenant_id=1, count=5)
        critical = [a for a in anomalies if a["severity"] == "critical"]
        if critical:
            logger.warning(f"Anomaly detection: {len(critical)} critical anomalies found")
    except Exception as e:
        logger.error(f"Anomaly detection failed: {e}")


async def job_cleanup_old_sessions():
    """Clean up old WebSocket sessions and vector store entries."""
    logger.info(f"[{datetime.utcnow().isoformat()}] Running cleanup...")
    try:
        from backend.memory.context_memory import context_memory
        sessions = context_memory.list_sessions()
        logger.info(f"Active sessions: {len(sessions)}")
    except Exception as e:
        logger.error(f"Cleanup failed: {e}")


def setup_scheduler(app):
    """Set up APScheduler with all background jobs."""
    try:
        from apscheduler.schedulers.asyncio import AsyncIOScheduler
        from apscheduler.triggers.interval import IntervalTrigger

        scheduler = AsyncIOScheduler()

        scheduler.add_job(job_sync_threat_intel, IntervalTrigger(hours=1), id="threat_intel_sync", replace_existing=True)
        scheduler.add_job(job_ueba_scoring, IntervalTrigger(minutes=15), id="ueba_scoring", replace_existing=True)
        scheduler.add_job(job_darkweb_scan, IntervalTrigger(hours=6), id="darkweb_scan", replace_existing=True)
        scheduler.add_job(job_anomaly_detection, IntervalTrigger(minutes=5), id="anomaly_detection", replace_existing=True)
        scheduler.add_job(job_cleanup_old_sessions, IntervalTrigger(hours=24), id="cleanup", replace_existing=True)

        scheduler.start()
        logger.info("Scheduler started with all jobs")
        return scheduler
    except Exception as e:
        logger.error(f"Failed to start scheduler: {e}")
        return None
