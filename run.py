#!/usr/bin/env python3
"""
Third-EYE-AI-SOC — Application Entry Point
Run with: python run.py
"""
import os
import sys
import uvicorn

# Ensure project root is on path
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))

from backend.config import settings


def main():
    print("""
╔══════════════════════════════════════════════════════════════╗
║          Third-EYE-AI-SOC  —  Enterprise SOC Platform       ║
║          Version: 1.0.0  |  AI-Powered Security Ops         ║
╚══════════════════════════════════════════════════════════════╝

  🌐 API:       http://localhost:8000/api/docs
  🔐 Login:     admin / Admin@ThirdEye2024!
  🚀 Frontend:  http://localhost:3000  (npm start in frontend-react/)
  📡 WebSocket: ws://localhost:8000/ws/{tenant_id}/{user_id}

  Configure .env for AI features (OPENAI_API_KEY, etc.)

""")

    uvicorn.run(
        "backend.app:app",
        host=settings.HOST,
        port=settings.PORT,
        reload=settings.DEBUG,
        log_level=settings.LOG_LEVEL.lower(),
        access_log=True,
    )


if __name__ == "__main__":
    main()
