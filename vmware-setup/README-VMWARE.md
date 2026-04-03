# 👁️ Third-EYE-AI-SOC — VMware Setup Guide

## What You Need

| Item | Download Link |
|------|--------------|
| VMware Workstation / Player | vmware.com/products/workstation-player |
| Ubuntu Server 22.04 ISO | ubuntu.com/download/server |
| This ZIP file | Already downloaded ✓ |

---

## Step 1 — Create VM in VMware

1. Open **VMware Workstation / Player**
2. Click **"Create a New Virtual Machine"**
3. Select: **"Installer disc image file (iso)"** → browse Ubuntu 22.04 ISO
4. Set these VM specs:

| Setting | Recommended |
|---------|-------------|
| RAM | 4 GB (minimum 2 GB) |
| CPU | 2 cores |
| Disk | 40 GB (thin provisioned) |
| Network | NAT or Bridged |

5. Click **Finish** → VM will boot

---

## Step 2 — Install Ubuntu

During Ubuntu installation:
- Language: **English**
- Install type: **Ubuntu Server (minimized)** ✓
- Network: Leave default (DHCP)
- Storage: **Use entire disk** ✓
- Username: anything (e.g. `socer`)
- Password: remember it
- **OpenSSH server: YES** ✓ (install it)
- Snap packages: Skip all → **Done**

Wait for installation to finish (~5 min) → Reboot

---

## Step 3 — Transfer & Run Installer

### Option A — USB / VMware Shared Folder (Easiest)

1. In VMware: **VM → Settings → Options → Shared Folders**
2. Add your Downloads folder as shared
3. Inside VM, the ZIP will be at: `/mnt/hgfs/Downloads/Third-EYE-AI-SOC.zip`

```bash
# Inside the VM terminal:
sudo apt install unzip -y
cp /mnt/hgfs/Downloads/Third-EYE-AI-SOC.zip ~/
cd ~/
unzip Third-EYE-AI-SOC.zip
cd Third-EYE-AI-SOC
sudo bash vmware-setup/install.sh
```

### Option B — SCP from your Windows/Mac

```bash
# On your main machine (replace IP with VM's IP):
scp Third-EYE-AI-SOC.zip socer@192.168.x.x:~/

# Then SSH into VM:
ssh socer@192.168.x.x
unzip Third-EYE-AI-SOC.zip
cd Third-EYE-AI-SOC
sudo bash vmware-setup/install.sh
```

### Option C — wget from GitHub (if you upload it)

```bash
wget https://github.com/your-repo/Third-EYE-AI-SOC/archive/main.zip
unzip main.zip
cd Third-EYE-AI-SOC-main
sudo bash vmware-setup/install.sh
```

---

## Step 4 — Access SOC Platform

After install completes, find your VM's IP:
```bash
hostname -I
# Example output: 192.168.181.128
```

Open your **host machine's browser** and go to:

```
http://192.168.181.128/
```

**Login:**
- Username: `admin`
- Password: `Admin@ThirdEye2024!`

---

## Step 5 — Add OpenAI API Key (Optional but Recommended)

```bash
sudo nano /opt/third-eye-soc/.env
```

Add your key:
```
OPENAI_API_KEY=sk-your-key-here
```

Save (Ctrl+X → Y → Enter), then restart:
```bash
sudo systemctl restart third-eye-backend
```

---

## VM Management Commands

```bash
# Check backend status
sudo systemctl status third-eye-backend

# View live logs
sudo journalctl -u third-eye-backend -f

# Restart backend
sudo systemctl restart third-eye-backend

# Stop everything
sudo systemctl stop third-eye-backend nginx

# Check nginx
sudo systemctl status nginx
sudo nginx -t

# Check who's on port 80
sudo ss -tlnp | grep :80
```

---

## Troubleshooting

### "Can't access from browser"
```bash
# Check VM IP
hostname -I

# Make sure services are running
sudo systemctl status third-eye-backend
sudo systemctl status nginx

# Check firewall
sudo ufw status
sudo ufw allow 80
```

### "Backend not starting"
```bash
# Check detailed logs
sudo journalctl -u third-eye-backend -n 50

# Try manual start to see errors
cd /opt/third-eye-soc
sudo -u socer ./venv/bin/python run.py
```

### "502 Bad Gateway in browser"
```bash
# Backend crashed — restart it
sudo systemctl restart third-eye-backend
sleep 3
curl http://localhost:8000/api/health
```

### "npm build failed"
```bash
cd /opt/third-eye-soc/frontend-react
sudo npm install
sudo npm run build
sudo systemctl restart nginx
```

---

## VM Snapshot (Recommended)

After successful install, take a VMware snapshot:
- **VM → Snapshot → Take Snapshot**
- Name: `Third-EYE-SOC-Working`

This way if anything breaks, you can restore in 30 seconds.

---

## Network Modes

| Mode | When to Use |
|------|-------------|
| **NAT** | VM gets its own IP, can access internet. Host accesses via VM's NAT IP |
| **Bridged** | VM on same network as host. Others on network can also access SOC |
| **Host-only** | VM only accessible from host machine |

For a lab SOC → **NAT** is recommended.

---

## Port Reference

| Port | Service | Accessible From |
|------|---------|----------------|
| 80 | Nginx (Dashboard + API) | Any machine on network |
| 8000 | FastAPI (internal only) | Localhost only |
| 22 | SSH | Any machine |

---

## Hardware Requirements

| Resource | Minimum | Recommended |
|----------|---------|-------------|
| RAM | 2 GB | 4-8 GB |
| CPU | 2 cores | 4 cores |
| Disk | 20 GB | 40 GB |
| Network | NAT | Bridged |
