#!/usr/bin/env python3
"""
Third-EYE-AI-SOC Quick Setup Script
Run: python setup.py
"""
import os, sys, subprocess, shutil

def run(cmd, check=True):
    print(f"  >> {cmd}")
    result = subprocess.run(cmd, shell=True, capture_output=True, text=True)
    if check and result.returncode != 0:
        print(f"  ERROR: {result.stderr}")
    else:
        if result.stdout.strip():
            print(f"  {result.stdout.strip()[:200]}")
    return result.returncode == 0

print("""
╔══════════════════════════════════════════════════════╗
║     Third-EYE-AI-SOC — Quick Setup                  ║
╚══════════════════════════════════════════════════════╝
""")

# Create .env if not exists
if not os.path.exists('.env'):
    shutil.copy('.env.example', '.env')
    print("✅ Created .env from .env.example")
    print("   → Edit .env to add your OPENAI_API_KEY and other API keys\n")
else:
    print("✅ .env already exists\n")

# Create directories
for d in ['logs', 'vector_store']:
    os.makedirs(d, exist_ok=True)
print("✅ Created logs/ and vector_store/ directories\n")

# Check Python version
v = sys.version_info
if v.major < 3 or (v.major == 3 and v.minor < 9):
    print(f"❌ Python 3.9+ required. Found: {v.major}.{v.minor}")
    sys.exit(1)
print(f"✅ Python {v.major}.{v.minor}.{v.micro}\n")

# Install deps
print("📦 Installing Python dependencies (this may take 1-2 minutes)...")
ok = run(f"{sys.executable} -m pip install -r requirements.txt -q")
if ok:
    print("✅ Dependencies installed\n")
else:
    print("⚠️  Some dependencies failed — trying minimal install...")
    run(f"{sys.executable} -m pip install fastapi uvicorn sqlalchemy passlib python-jose pydantic pydantic-settings python-multipart aiohttp httpx apscheduler -q")

print("""
══════════════════════════════════════════════════════
✅ Setup complete!

To start the backend:
    python run.py

To start the frontend (new terminal):
    cd frontend-react
    npm install
    npm start

Default login:
    URL:      http://localhost:3000
    Username: admin
    Password: Admin@ThirdEye2024!

API Docs:  http://localhost:8000/api/docs
══════════════════════════════════════════════════════
""")
