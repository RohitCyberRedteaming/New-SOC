"""
Third-EYE-AI-SOC Database Configuration
SQLAlchemy async engine with multi-tenant support
"""
from sqlalchemy import create_engine, event, text
from sqlalchemy.ext.declarative import declarative_base
from sqlalchemy.orm import sessionmaker, Session
from sqlalchemy.pool import StaticPool
from contextlib import contextmanager
from typing import Generator
import logging

from backend.config import settings

logger = logging.getLogger(__name__)

# SQLite uses StaticPool for in-memory / single-file mode
connect_args = {}
kwargs = {}

if "sqlite" in settings.DATABASE_URL:
    connect_args = {"check_same_thread": False}
    kwargs = {"poolclass": StaticPool}

engine = create_engine(
    settings.DATABASE_URL,
    connect_args=connect_args,
    **kwargs,
    echo=settings.DEBUG,
)

SessionLocal = sessionmaker(autocommit=False, autoflush=False, bind=engine)

Base = declarative_base()


def get_db() -> Generator[Session, None, None]:
    """Dependency for FastAPI routes."""
    db = SessionLocal()
    try:
        yield db
    except Exception as e:
        db.rollback()
        logger.error(f"Database session error: {e}")
        raise
    finally:
        db.close()


@contextmanager
def get_db_context() -> Generator[Session, None, None]:
    """Context manager for non-route usage."""
    db = SessionLocal()
    try:
        yield db
        db.commit()
    except Exception as e:
        db.rollback()
        logger.error(f"Database context error: {e}")
        raise
    finally:
        db.close()


def init_db():
    """Initialize database tables."""
    from backend import models  # noqa: F401
    Base.metadata.create_all(bind=engine)
    logger.info("Database initialized successfully")


def check_db_health() -> bool:
    """Check database connectivity."""
    try:
        with engine.connect() as conn:
            conn.execute(text("SELECT 1"))
        return True
    except Exception as e:
        logger.error(f"Database health check failed: {e}")
        return False
