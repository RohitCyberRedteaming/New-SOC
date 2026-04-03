#!/usr/bin/env bash
# Third-EYE-AI-SOC — Update Script
# Run: sudo bash vmware-setup/update.sh
set -euo pipefail

SOC_DIR="/opt/third-eye-soc"
SOC_USER="socer"

echo "=== Updating Third-EYE-AI-SOC ==="

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
PROJECT_ROOT="$(dirname "$SCRIPT_DIR")"

# Stop backend
systemctl stop third-eye-backend

# Update backend files
cp -r "$PROJECT_ROOT/backend"          "$SOC_DIR/"
cp    "$PROJECT_ROOT/requirements.txt" "$SOC_DIR/"
cp    "$PROJECT_ROOT/run.py"           "$SOC_DIR/"

# Update Python deps
sudo -u "$SOC_USER" "$SOC_DIR/venv/bin/pip" install -r "$SOC_DIR/requirements.txt" -q

# Rebuild frontend
cp -r "$PROJECT_ROOT/frontend-react" "$SOC_DIR/"
cd "$SOC_DIR/frontend-react"
sudo -u "$SOC_USER" npm install --silent
sudo -u "$SOC_USER" npm run build

chown -R "$SOC_USER:$SOC_USER" "$SOC_DIR"

# Restart
systemctl start third-eye-backend
systemctl reload nginx

echo "✅ Update complete!"
echo "Access: http://$(hostname -I | awk '{print $1}')/"
