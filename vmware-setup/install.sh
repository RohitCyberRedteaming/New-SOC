#!/usr/bin/env bash
# ============================================================
#  Third-EYE-AI-SOC — VMware Ubuntu Auto Installer
#  Tested on: Ubuntu 22.04 LTS / 20.04 LTS
#  Run as: sudo bash install.sh
# ============================================================
set -euo pipefail

# ── Colors ────────────────────────────────────────────────
RED='\033[0;31m'; GREEN='\033[0;32m'; YELLOW='\033[1;33m'
CYAN='\033[0;36m'; WHITE='\033[1;37m'; NC='\033[0m'

banner() {
cat << 'EOF'
╔══════════════════════════════════════════════════════════════╗
║        👁️  Third-EYE-AI-DRIVEN-SOC                          ║
║        Enterprise AI Security Operations Center              ║
║        VMware Ubuntu Auto-Installer v1.0                     ║
╚══════════════════════════════════════════════════════════════╝
EOF
}

log()     { echo -e "${GREEN}[✓]${NC} $1"; }
warn()    { echo -e "${YELLOW}[!]${NC} $1"; }
error()   { echo -e "${RED}[✗]${NC} $1"; exit 1; }
section() { echo -e "\n${CYAN}━━━ $1 ━━━${NC}"; }

# ── Root check ────────────────────────────────────────────
[[ $EUID -ne 0 ]] && error "Run as root: sudo bash install.sh"

banner
echo ""
echo -e "${WHITE}This script will install:${NC}"
echo "  • Python 3.11 + pip"
echo "  • Node.js 20 LTS"
echo "  • Nginx (reverse proxy)"
echo "  • Third-EYE-AI-SOC backend + frontend"
echo "  • systemd services (auto-start on boot)"
echo ""
read -rp "Continue? [y/N]: " confirm
[[ "$confirm" =~ ^[Yy]$ ]] || { echo "Aborted."; exit 0; }

SOC_DIR="/opt/third-eye-soc"
SOC_USER="socer"
LOG_FILE="/var/log/third-eye-install.log"

exec > >(tee -a "$LOG_FILE") 2>&1
echo "Installation started: $(date)"

# ── 1. System update ──────────────────────────────────────
section "System Update"
apt-get update -qq
apt-get upgrade -y -qq
apt-get install -y -qq \
    curl wget git unzip build-essential \
    software-properties-common \
    libssl-dev libffi-dev \
    python3-dev python3-pip python3-venv \
    nginx ufw net-tools htop \
    sqlite3
log "System packages installed"

# ── 2. Python 3.11 ────────────────────────────────────────
section "Python 3.11"
if ! python3.11 --version &>/dev/null 2>&1; then
    add-apt-repository ppa:deadsnakes/ppa -y
    apt-get update -qq
    apt-get install -y -qq python3.11 python3.11-venv python3.11-dev
fi
log "Python $(python3.11 --version) ready"

# ── 3. Node.js 20 ─────────────────────────────────────────
section "Node.js 20 LTS"
if ! node --version &>/dev/null 2>&1; then
    curl -fsSL https://deb.nodesource.com/setup_20.x | bash -
    apt-get install -y -qq nodejs
fi
log "Node.js $(node --version) | npm $(npm --version)"

# ── 4. SOC user ───────────────────────────────────────────
section "SOC System User"
if ! id "$SOC_USER" &>/dev/null; then
    useradd -m -s /bin/bash "$SOC_USER"
    log "User '$SOC_USER' created"
else
    log "User '$SOC_USER' already exists"
fi

# ── 5. Copy project files ─────────────────────────────────
section "Installing Third-EYE-AI-SOC"
SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
PROJECT_ROOT="$(dirname "$SCRIPT_DIR")"

mkdir -p "$SOC_DIR"
cp -r "$PROJECT_ROOT/backend"          "$SOC_DIR/"
cp -r "$PROJECT_ROOT/frontend-react"   "$SOC_DIR/"
cp    "$PROJECT_ROOT/requirements.txt" "$SOC_DIR/"
cp    "$PROJECT_ROOT/run.py"           "$SOC_DIR/"
cp    "$PROJECT_ROOT/.env.example"     "$SOC_DIR/.env" 2>/dev/null || true
mkdir -p "$SOC_DIR/logs" "$SOC_DIR/vector_store"
chown -R "$SOC_USER:$SOC_USER" "$SOC_DIR"
log "Project files installed to $SOC_DIR"

# ── 6. Python virtual environment ────────────────────────
section "Python Virtual Environment"
sudo -u "$SOC_USER" python3.11 -m venv "$SOC_DIR/venv"
sudo -u "$SOC_USER" "$SOC_DIR/venv/bin/pip" install --upgrade pip -q
sudo -u "$SOC_USER" "$SOC_DIR/venv/bin/pip" install -r "$SOC_DIR/requirements.txt" -q
log "Python venv created and dependencies installed"

# ── 7. Frontend build ─────────────────────────────────────
section "React Frontend Build"
cd "$SOC_DIR/frontend-react"
sudo -u "$SOC_USER" npm install --silent
sudo -u "$SOC_USER" npm run build
log "React frontend built"

# ── 8. Environment file ───────────────────────────────────
section "Environment Configuration"
VM_IP=$(hostname -I | awk '{print $1}')
cat > "$SOC_DIR/.env" << ENVEOF
# Third-EYE-AI-SOC Environment
SECRET_KEY=$(python3 -c "import secrets; print(secrets.token_hex(32))")
DATABASE_URL=sqlite:////opt/third-eye-soc/data/third_eye_soc.db
LOG_LEVEL=INFO
DEBUG=false
HOST=127.0.0.1
PORT=8000

# Add your API keys below:
OPENAI_API_KEY=
VIRUSTOTAL_API_KEY=
ABUSEIPDB_API_KEY=
ENVEOF
mkdir -p "$SOC_DIR/data"
chown -R "$SOC_USER:$SOC_USER" "$SOC_DIR"
log "Environment configured (edit $SOC_DIR/.env to add API keys)"

# ── 9. systemd — Backend service ─────────────────────────
section "systemd Backend Service"
cat > /etc/systemd/system/third-eye-backend.service << SVCEOF
[Unit]
Description=Third-EYE-AI-SOC Backend (FastAPI)
After=network.target
Wants=network-online.target

[Service]
Type=simple
User=${SOC_USER}
WorkingDirectory=${SOC_DIR}
Environment="PATH=${SOC_DIR}/venv/bin:/usr/local/bin:/usr/bin:/bin"
EnvironmentFile=${SOC_DIR}/.env
ExecStart=${SOC_DIR}/venv/bin/uvicorn backend.app:app --host 127.0.0.1 --port 8000 --workers 2
Restart=always
RestartSec=5
StandardOutput=append:/var/log/third-eye-backend.log
StandardError=append:/var/log/third-eye-backend.log

[Install]
WantedBy=multi-user.target
SVCEOF
log "Backend systemd service created"

# ── 10. Nginx config ──────────────────────────────────────
section "Nginx Reverse Proxy"
cat > /etc/nginx/sites-available/third-eye-soc << NGEOF
server {
    listen 80 default_server;
    server_name _;

    client_max_body_size 50M;
    gzip on;
    gzip_types text/plain application/json application/javascript text/css;

    # React frontend (static files)
    location / {
        root ${SOC_DIR}/frontend-react/build;
        index index.html;
        try_files \$uri \$uri/ /index.html;
        expires 1h;
        add_header Cache-Control "public, no-transform";
    }

    # FastAPI backend
    location /api/ {
        proxy_pass http://127.0.0.1:8000;
        proxy_http_version 1.1;
        proxy_set_header Host \$host;
        proxy_set_header X-Real-IP \$remote_addr;
        proxy_set_header X-Forwarded-For \$proxy_add_x_forwarded_for;
        proxy_read_timeout 120s;
    }

    # WebSocket support
    location /ws/ {
        proxy_pass http://127.0.0.1:8000;
        proxy_http_version 1.1;
        proxy_set_header Upgrade \$http_upgrade;
        proxy_set_header Connection "Upgrade";
        proxy_set_header Host \$host;
        proxy_read_timeout 3600s;
    }

    # API Docs
    location /api/docs {
        proxy_pass http://127.0.0.1:8000/api/docs;
        proxy_set_header Host \$host;
    }
}
NGEOF

rm -f /etc/nginx/sites-enabled/default
ln -sf /etc/nginx/sites-available/third-eye-soc /etc/nginx/sites-enabled/
nginx -t
log "Nginx configured"

# ── 11. Firewall ──────────────────────────────────────────
section "Firewall (UFW)"
ufw --force enable
ufw allow ssh
ufw allow 80/tcp
ufw allow 443/tcp
log "Firewall configured (SSH + HTTP/HTTPS)"

# ── 12. Start services ────────────────────────────────────
section "Starting Services"
systemctl daemon-reload
systemctl enable third-eye-backend
systemctl start  third-eye-backend
sleep 3
systemctl restart nginx
log "Services started"

# ── 13. Health check ──────────────────────────────────────
section "Health Check"
sleep 5
if curl -sf http://127.0.0.1:8000/api/health > /dev/null; then
    log "Backend API healthy ✓"
else
    warn "Backend may still be starting — check: sudo journalctl -u third-eye-backend -f"
fi

# ── Done ──────────────────────────────────────────────────
VM_IP=$(hostname -I | awk '{print $1}')
echo ""
echo -e "${GREEN}╔══════════════════════════════════════════════════════════════╗${NC}"
echo -e "${GREEN}║  ✅  INSTALLATION COMPLETE!                                  ║${NC}"
echo -e "${GREEN}╚══════════════════════════════════════════════════════════════╝${NC}"
echo ""
echo -e "${WHITE}🌐 Access your SOC Platform:${NC}"
echo -e "   Dashboard : ${CYAN}http://${VM_IP}/${NC}"
echo -e "   API Docs  : ${CYAN}http://${VM_IP}/api/docs${NC}"
echo ""
echo -e "${WHITE}🔐 Default Login:${NC}"
echo -e "   Username  : ${YELLOW}admin${NC}"
echo -e "   Password  : ${YELLOW}Admin@ThirdEye2024!${NC}"
echo ""
echo -e "${WHITE}⚙️  Add API Keys (optional):${NC}"
echo -e "   sudo nano ${SOC_DIR}/.env"
echo -e "   sudo systemctl restart third-eye-backend"
echo ""
echo -e "${WHITE}📋 Useful Commands:${NC}"
echo -e "   Status  : sudo systemctl status third-eye-backend"
echo -e "   Logs    : sudo journalctl -u third-eye-backend -f"
echo -e "   Restart : sudo systemctl restart third-eye-backend"
echo ""
echo "Installation log: $LOG_FILE"
