#!/usr/bin/env bash
# Third-EYE-AI-SOC — Quick Start (No systemd, just run it)
# Run: bash vmware-setup/quick-start.sh
set -euo pipefail

GREEN='\033[0;32m'; CYAN='\033[0;36m'; NC='\033[0m'
log() { echo -e "${GREEN}[✓]${NC} $1"; }

echo -e "${CYAN}=== Third-EYE-AI-SOC Quick Start ===${NC}"

PROJECT="$(cd "$(dirname "${BASH_SOURCE[0]}")" && cd .. && pwd)"
cd "$PROJECT"

# Check Python
python3 --version || { echo "Install Python 3.9+"; exit 1; }

# Create venv if not exists
if [ ! -d "venv" ]; then
    python3 -m venv venv
    log "Virtual environment created"
fi
source venv/bin/activate

# Install deps
pip install -r requirements.txt -q
log "Dependencies installed"

# Create dirs + env
mkdir -p logs vector_store
[ ! -f .env ] && cp .env.example .env 2>/dev/null || true

log "Starting backend on http://0.0.0.0:8000 ..."
echo ""
echo "  Dashboard API : http://$(hostname -I | awk '{print $1}'):8000/api/docs"
echo "  Login         : admin / Admin@ThirdEye2024!"
echo "  Stop          : Ctrl+C"
echo ""

python run.py
