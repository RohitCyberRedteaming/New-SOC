"""
Third-EYE-AI-SOC Structured Logging Configuration
"""
import logging
import logging.handlers
import os
import sys
from datetime import datetime


def setup_logging(log_level: str = "INFO", log_file: str = "./logs/third_eye_soc.log"):
    os.makedirs(os.path.dirname(log_file), exist_ok=True)

    fmt = "%(asctime)s | %(levelname)-8s | %(name)-30s | %(message)s"
    datefmt = "%Y-%m-%d %H:%M:%S"

    root = logging.getLogger()
    root.setLevel(getattr(logging, log_level.upper(), logging.INFO))

    # Console handler
    ch = logging.StreamHandler(sys.stdout)
    ch.setFormatter(logging.Formatter(fmt, datefmt))
    root.addHandler(ch)

    # File handler with rotation
    try:
        fh = logging.handlers.RotatingFileHandler(
            log_file, maxBytes=10 * 1024 * 1024, backupCount=5
        )
        fh.setFormatter(logging.Formatter(fmt, datefmt))
        root.addHandler(fh)
    except Exception:
        pass

    # Silence noisy libraries
    for lib in ("uvicorn.access", "sqlalchemy.engine", "apscheduler"):
        logging.getLogger(lib).setLevel(logging.WARNING)

    return root
