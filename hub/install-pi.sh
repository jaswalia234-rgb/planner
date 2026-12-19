#!/bin/sh
# Run once on the Pi: sh install-pi.sh
set -e
curl -fsSL https://ollama.com/install.sh | sh
ollama pull llama3.2:3b
echo "Done. Test: ollama run llama3.2:3b 'say hi'"

# Hub brain as a service (starts on boot, restarts on crash)
DIR="$(cd "$(dirname "$0")/.." && pwd)"
NODE="$(command -v node)" || { echo "Install node first: sudo apt install -y nodejs"; exit 1; }
ENVF=/etc/hub.env
if [ ! -f "$ENVF" ]; then
  printf "Notion key: "; stty -echo; read NK; stty echo; echo
  printf "Passcode: "; stty -echo; read PC; stty echo; echo
  printf "NOTION_KEY=%s\nAPP_PASSCODE=%s\nPORT=8787\n" "$NK" "$PC" | sudo tee $ENVF >/dev/null
  sudo chmod 600 $ENVF
fi
sudo tee /etc/systemd/system/hub.service >/dev/null <<UNIT
[Unit]
Description=Hub brain
After=network-online.target
Wants=network-online.target

[Service]
User=$USER
WorkingDirectory=$DIR
EnvironmentFile=$ENVF
ExecStart=$NODE hub/server.js
Restart=always
RestartSec=3

[Install]
WantedBy=multi-user.target
UNIT
sudo systemctl daemon-reload
sudo systemctl enable --now hub
sleep 2
systemctl is-active hub && echo "Hub running on port 8787. Logs: journalctl -u hub -f"
