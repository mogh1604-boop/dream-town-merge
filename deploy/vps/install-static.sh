#!/usr/bin/env bash
set -euo pipefail

# Run as root on Ubuntu 22.04/24.04 or Debian 12 after DNS A/AAAA points to this VPS.
# Usage: DOMAIN=game.example.com SOURCE_DIR=/path/to/Ghazamaza-3.0.0 bash install-static.sh
DOMAIN="${DOMAIN:-}"
SOURCE_DIR="${SOURCE_DIR:-$(cd "$(dirname "$0")/../.." && pwd)}"
WEB_ROOT="/var/www/ghazamaza"

if [[ "${EUID}" -ne 0 ]]; then echo "ERROR: run this script as root (sudo)." >&2; exit 1; fi
if [[ -z "$DOMAIN" || "$DOMAIN" == *"YOUR_DOMAIN"* ]]; then echo "ERROR: set DOMAIN to your real domain first." >&2; exit 1; fi
if [[ ! -f "$SOURCE_DIR/index.html" || ! -f "$SOURCE_DIR/app.mjs" ]]; then echo "ERROR: SOURCE_DIR is not the Ghazamaza project root." >&2; exit 1; fi

apt-get update
apt-get install -y nginx rsync ufw
install -d -m 0755 "$WEB_ROOT"
rsync -a --delete   --exclude '.git/' --exclude 'node_modules/' --exclude '.github/' --exclude 'android/.gradle/'   --exclude 'Ghazamaza-*.zip' --exclude '*.md'   "$SOURCE_DIR/" "$WEB_ROOT/"

cat > "/etc/nginx/sites-available/ghazamaza" <<NGINX
server {
    listen 80;
    listen [::]:80;
    server_name ${DOMAIN};
    root ${WEB_ROOT};
    index index.html;
    server_tokens off;
    add_header X-Content-Type-Options nosniff always;
    add_header Referrer-Policy strict-origin-when-cross-origin always;
    add_header Permissions-Policy "camera=(), microphone=(), geolocation=()" always;
    location / { try_files \$uri \$uri/ /index.html; }
    location ~* \.(?:mjs|js|css|webp|png|jpg|svg|woff2|ogg)$ {
        try_files \$uri =404;
        expires 7d;
        add_header Cache-Control "public, max-age=604800";
    }
    location ~ /\. { deny all; }
}
NGINX
ln -sfn /etc/nginx/sites-available/ghazamaza /etc/nginx/sites-enabled/ghazamaza
rm -f /etc/nginx/sites-enabled/default
nginx -t
systemctl enable --now nginx

echo "Static game deployed at http://${DOMAIN}"
echo "Next: verify DNS/firewall, then run: apt-get install -y certbot python3-certbot-nginx && certbot --nginx -d ${DOMAIN}"
echo "Online identity/leaderboards still require Supabase URL + publishable/anon key and deployed Edge Function + migrations. Never put the Supabase secret/service-role key in the browser."
