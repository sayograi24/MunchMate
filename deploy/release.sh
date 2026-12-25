#!/usr/bin/env bash
# Run as ubuntu after updating main.
set -euo pipefail
cd /var/www/munchmate
test "$(id -un)" = ubuntu
test -x /usr/bin/node
test -f backend/.env
test -s /var/lib/grab24/grab24.db
test -d frontend/dist && test ! -L frontend/dist || { echo 'Check the live frontend path.'; exit 1; }
git diff --quiet HEAD -- backend frontend deploy || { echo 'Review tracked VPS changes before deploying.'; exit 1; }
pm2 describe grab24-api >/dev/null
sudo nginx -t
cd backend
node --input-type=module -e 'import "dotenv/config"; if (process.env.DB_PATH !== "/var/lib/grab24/grab24.db") throw Error("Check DB_PATH")'
npm run build
sudo install -d -m 0700 -o ubuntu -g ubuntu /var/backups/grab24
sudo install -m 0644 ../deploy/grab24-backup.{service,timer} /etc/systemd/system/
sudo systemctl daemon-reload
sudo systemctl start grab24-backup.service
sudo systemctl enable --now grab24-backup.timer
systemctl list-timers grab24-backup.timer
node --input-type=module -e 'import "dotenv/config"; if (process.env.APP_ORIGIN !== "https://grab24vendings.com") throw Error("Check APP_ORIGIN for password reset links")'
npm run ops:email || { echo 'Release stopped before migration. Check backend SMTP configuration.'; exit 1; }
cd ../frontend
stage=$(mktemp -d "$PWD/.release-XXXXXXXX")
chmod 755 "$stage"
VITE_SITE_URL=https://grab24vendings.com SEO_CATALOG_API_URL=http://127.0.0.1:5000/api/machines npm run build -- --outDir "$stage"
test -s "$stage/index.html"
test -s "$stage/spa.html"
(cd ../backend && npm run migrate)
pm2 restart grab24-api
curl --retry 8 --retry-connrefused --retry-delay 1 --max-time 10 -fsS http://127.0.0.1:5000/api/health
previous="$stage-previous"
mv -T dist "$previous"
if ! mv -T "$stage" dist; then
  mv -T "$previous" dist
  exit 1
fi
echo "Previous frontend retained at $previous"
for route in / /contact /login /admin/login/ /api/health /api/machines /api/settings/public; do
  curl --resolve grab24vendings.com:443:127.0.0.1 -fsSL --max-time 15 -o /dev/null -w "$route %{http_code}\n" "https://grab24vendings.com$route"
done
