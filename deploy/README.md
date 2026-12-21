# CRM deployment

Production runs on `107.173.165.46`.

- API: https://crm-api.apilab.ru/api/health
- Frontend: https://crm-lang.apilab.ru
- The Angular client calls `/api/` on its own domain. Nginx forwards both domains to the same Symfony application.
- PHP 8.6.1 runs inside `apilab-php-fpm` on port 9073. PostgreSQL 17 listens locally.
- Nginx serves a Let's Encrypt certificate for both domains, with automatic renewal through Certbot.

## Automatic deployment

GitHub Actions runs the [Deploy CRM workflow](../.github/workflows/deploy.yml) on pushes to `master` that change either app or the workflow. It also supports manual runs. It builds both applications, uploads the release archives and a checksum manifest through explicit FTPS on `crm-api.apilab.ru:2121`, then waits for the VPS to activate the release and verifies the public endpoints.

The GitHub Actions repository secret `CRM_FTP_PASSWORD` authenticates the restricted `crm-deploy` FTP account. The account can upload to `/srv/crm-deploy/incoming` and read deployment results from `/srv/crm-deploy/status`. A systemd timer validates archives and invokes the server-installed release script. The FTP server uses the CRM Let's Encrypt certificate, with passive ports 50001–50010. The FTP receiver and scheduled service configuration are in this directory.

## Manual release

Build the frontend with Node 10 (`apps/crm/.nvmrc`) and the API with PHP 8.4+ and Composer. Run from the repository root with the desired committed revision checked out. Finish any local changes before packaging so the API and client use the same source revision.

```sh
release=$(git rev-parse --short HEAD)-$(date -u +%Y%m%dT%H%M%SZ)
stage=$(mktemp -d)
chmod 700 "$stage"

git archive HEAD apps/api | tar -xf - -C "$stage"
(cd "$stage/apps/api" && APP_ENV=prod composer install --no-dev --prefer-dist --no-interaction --optimize-autoloader --no-scripts)
(cd apps/crm && nvm use && npm run build)

tar -czf "$stage/api.tar.gz" --exclude=./tests --exclude=./.env.test --exclude=./.env.dev -C "$stage/apps/api" .
tar -czf "$stage/frontend.tar.gz" -C apps/crm/dist/crm-lang-school .
cp deploy/install-release.sh "$stage/"

tar -cf - -C "$stage" api.tar.gz frontend.tar.gz install-release.sh | \
  ssh root@107.173.165.46 "umask 077; mkdir -p /root/crm-deployment-$release; tar --no-same-owner -xf - -C /root/crm-deployment-$release; cd /root/crm-deployment-$release; bash install-release.sh '$release'"

curl -fsS https://crm-api.apilab.ru/api/health
curl -fsS https://crm-lang.apilab.ru/api/health
curl -fsS https://crm-lang.apilab.ru/ -o /dev/null
```

The first deployment imported the local PostgreSQL `crm` database, excluding token data. Later releases preserve the production database, back it up in `/var/backups/crm-lang-school`, and run Doctrine migrations. Production credentials reside in `/var/www/crm-api.apilab.ru/shared/.env.local` on the server.

The API and frontend release directories are under `/var/www/crm-api.apilab.ru/releases` and `/var/www/crm-lang.apilab.ru/releases`. The active paths are `/var/www/api` and `/var/www/crm-lang.apilab.ru/current`.

## First-time server setup

The installer expects the PHP-FPM container, PostgreSQL, Nginx and Certbot from the `server-config` infrastructure project. The first release must also include a PostgreSQL custom-format `crm.dump` containing the application schema and data. The install script generates the production credentials and initializes the database only when it is absent.

Use `nginx-http.conf` for initial ACME validation. Point both A records at the VPS, obtain the certificate with `certbot certonly --webroot -w /var/www/html --cert-name crm-lang-school -d crm-api.apilab.ru -d crm-lang.apilab.ru`, then install `nginx-https.conf` as `/etc/nginx/conf.d/crm-lang-school.conf`. Validate with `nginx -t` before reloading Nginx.

To provision the FTPS receiver, copy the deployment directory to the server and run `provision-ftp.sh` as root from that directory. Pass a randomly generated 64-character hexadecimal password on stdin and save the same password as the `CRM_FTP_PASSWORD` GitHub secret. Run provisioning again when updating the server-side deployment scripts.
