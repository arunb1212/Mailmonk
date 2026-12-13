#!/usr/bin/env bash
set -euo pipefail

# Bootstrap MailMonk on an Oracle Cloud Ubuntu VPS (ARM64 Ampere A1 or AMD Micro).
# Usage (run from repo root): sudo bash deploy/oracle-setup.sh trymailmonk.com

DOMAIN="${1:-trymailmonk.com}"
APP_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
APP_USER="${SUDO_USER:-$USER}"

echo "==> Setting up Oracle VPS for $DOMAIN in $APP_DIR (user: $APP_USER)"

# 1. Add 4G swap if total RAM < 3 GB (prevents OOM during next build on 1 GB Micro VMs)
TOTAL_MEM_MB="$(awk '/MemTotal/ { printf "%d", $2 / 1024 }' /proc/meminfo)"
if [ "$TOTAL_MEM_MB" -lt 3072 ] && [ ! -f /swapfile ]; then
	echo "==> Creating 4G swapfile (detected ${TOTAL_MEM_MB}MB RAM)"
	fallocate -l 4G /swapfile
	chmod 600 /swapfile
	mkswap /swapfile
	swapon /swapfile
	grep -q '/swapfile' /etc/fstab || echo '/swapfile none swap sw 0 0' >> /etc/fstab
fi

# 2. Install Node.js 22 LTS, Caddy (automatic HTTPS), PM2, and netfilter-persistent
apt-get update -y
DEBIAN_FRONTEND=noninteractive apt-get install -y curl ca-certificates gnupg debian-keyring debian-archive-keyring apt-transport-https iptables-persistent

if ! command -v node >/dev/null 2>&1 || [ "$(node -v | sed 's/v\([0-9]*\).*/\1/')" -lt 22 ]; then
	echo "==> Installing Node.js 22 LTS"
	curl -fsSL https://deb.nodesource.com/setup_22.x | bash -
	apt-get install -y nodejs
fi

if ! command -v caddy >/dev/null 2>&1; then
	echo "==> Installing Caddy"
	curl -1sLf 'https://dl.cloudsmith.io/public/caddy/stable/gpg.key' | gpg --dearmor -o /usr/share/keyrings/caddy-stable-archive-keyring.gpg
	curl -1sLf 'https://dl.cloudsmith.io/public/caddy/stable/debian.deb.txt' | tee /etc/apt/sources.list.d/caddy-stable.list >/dev/null
	apt-get update -y
	apt-get install -y caddy
fi

if ! command -v pm2 >/dev/null 2>&1; then
	echo "==> Installing PM2"
	npm install -g pm2
fi

# 3. Open ports 80 and 443 in Oracle Ubuntu iptables BEFORE any REJECT rule (VCN Security List 80/443 must also be open in OCI Console)
echo "==> Opening HTTP (80) and HTTPS (443) in iptables"
iptables -C INPUT -m state --state NEW -p tcp --dport 80 -j ACCEPT 2>/dev/null || iptables -I INPUT 2 -m state --state NEW -p tcp --dport 80 -j ACCEPT
iptables -C INPUT -m state --state NEW -p tcp --dport 443 -j ACCEPT 2>/dev/null || iptables -I INPUT 2 -m state --state NEW -p tcp --dport 443 -j ACCEPT
netfilter-persistent save

# 4. Write Caddyfile & reload Caddy
echo "==> Configuring Caddy for $DOMAIN -> 127.0.0.1:3000"
cat >/etc/caddy/Caddyfile <<EOF
$DOMAIN {
	encode zstd gzip
	reverse_proxy 127.0.0.1:3000
}

www.$DOMAIN {
	redir https://$DOMAIN{uri} permanent
}
EOF
systemctl enable caddy
systemctl reload caddy || systemctl restart caddy

# 5. Install app dependencies, build, and launch PM2 if .env.local exists
if [ -f "$APP_DIR/.env.local" ]; then
	echo "==> Installing dependencies & building MailMonk"
	sudo -u "$APP_USER" bash -lc "cd '$APP_DIR' && npm ci && (NODE_OPTIONS='--max-old-space-size=1536' npm run build || NODE_OPTIONS='--max-old-space-size=1536' npm run build)"
	sudo -u "$APP_USER" bash -lc "cd '$APP_DIR' && (pm2 reload mailmonk || pm2 start deploy/ecosystem.config.cjs) && pm2 save"

	# 6. Install cron jobs for /api/cron/* if CRON_SECRET is set
	CRON_SECRET="$(grep -E '^CRON_SECRET=' "$APP_DIR/.env.local" | cut -d= -f2- | tr -d '\"'\''\r' || true)"
	APP_URL="$(grep -E '^APP_URL=' "$APP_DIR/.env.local" | cut -d= -f2- | tr -d '\"'\''\r' || true)"
	APP_URL="${APP_URL:-https://$DOMAIN}"
	if [ -n "$CRON_SECRET" ]; then
		echo "==> Configuring /etc/cron.d/mailmonk for background maintenance jobs"
		cat >/etc/cron.d/mailmonk <<CRON
0 * * * * root curl -fsS -H "Authorization: Bearer $CRON_SECRET" "$APP_URL/api/cron/hourly" >/dev/null 2>&1
15 2 * * * root curl -fsS -H "Authorization: Bearer $CRON_SECRET" "$APP_URL/api/cron/postmaster" >/dev/null 2>&1
0 */6 * * * root curl -fsS -H "Authorization: Bearer $CRON_SECRET" "$APP_URL/api/cron/list-hygiene" >/dev/null 2>&1
CRON
		chmod 644 /etc/cron.d/mailmonk
	fi
else
	echo "==> Skipping build & PM2 start: create $APP_DIR/.env.local first, then run:"
	echo "    cd '$APP_DIR' && bash deploy/oracle-deploy.sh"
fi

echo "==> Setup complete. Also run 'pm2 startup' as $APP_USER to enable reboot persistence."
