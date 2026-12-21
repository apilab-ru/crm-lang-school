#!/bin/bash
# Run as root on the Apilab VPS with the release archives in the working directory.
set -euo pipefail
umask 022
release="${1:?Release identifier required}"
[[ "$release" =~ ^[a-zA-Z0-9._-]+$ ]]
api=/var/www/crm-api.apilab.ru
web=/var/www/crm-lang.apilab.ru
api_release="$api/releases/$release"
web_release="$web/releases/$release"
container=apilab-php-fpm

exec 9>/var/lock/crm-lang-deploy.lock
flock -n 9 || { echo 'Another CRM deployment is running.' >&2; exit 1; }
test -f api.tar.gz
test -f frontend.tar.gz
for path in /var/www/api "$web/current"; do
    if [[ -e "$path" && ! -L "$path" ]]; then
        echo "$path already exists and is not a release symlink" >&2
        exit 1
    fi
done
if [[ -e "$api_release" || -e "$web_release" ]]; then
    echo 'Release identifier already exists. Use a new identifier.' >&2
    exit 1
fi

# The database is initialized once from the provided dump. Keep the same DB and
# credentials for subsequent releases and run pending migrations.
install -d -m 0755 "$api/releases" "$web/releases"
install -d -m 0750 -o root -g www-data "$api/shared"
if [[ ! -f "$api/shared/.env.local" ]]; then
    test -r crm.dump
    if runuser -u postgres -- psql -Atc "SELECT 1 FROM pg_database WHERE datname='crm'" | grep -qx 1; then
        echo 'CRM database already exists; inspect before initializing credentials.' >&2
        exit 1
    fi
    if runuser -u postgres -- psql -Atc "SELECT 1 FROM pg_roles WHERE rolname='crm'" | grep -qx 1; then
        echo 'CRM database role already exists; inspect before proceeding.' >&2
        exit 1
    fi
    password=$(openssl rand -hex 32)
    secret=$(openssl rand -hex 32)
    printf "CREATE ROLE crm LOGIN PASSWORD '%s';\nCREATE DATABASE crm OWNER crm;\n" "$password" | runuser -u postgres -- psql -v ON_ERROR_STOP=1 >/dev/null
    if ! runuser -u postgres -- pg_restore -d crm --role=crm --no-owner --no-acl --single-transaction --exit-on-error < crm.dump; then
        echo 'Database restoration failed; inspect the database before retrying.' >&2
        exit 1
    fi
    (
        umask 027
        printf 'APP_ENV=prod\nAPP_DEBUG=0\nAPP_SECRET=%s\nDEFAULT_URI=https://crm-api.apilab.ru\nDATABASE_URL="postgresql://crm:%s@127.0.0.1:5432/crm?serverVersion=17&charset=utf8"\n' "$secret" "$password" > "$api/shared/.env.local"
    )
    chown root:www-data "$api/shared/.env.local"
    unset password secret
else
    # Preserve a database backup before running schema changes.
    install -d -m 0700 /var/backups/crm-lang-school
    (umask 077; runuser -u postgres -- pg_dump -Fc crm > "/var/backups/crm-lang-school/$release.dump")
fi

install -d -m 0755 "$api_release" "$web_release"
tar --no-same-owner --no-same-permissions -xzf api.tar.gz -C "$api_release"
tar --no-same-owner --no-same-permissions -xzf frontend.tar.gz -C "$web_release"
ln -sfn "$api/shared/.env.local" "$api_release/.env.local"
install -d -m 0750 -o www-data -g www-data "$api_release/var"
docker exec --user www-data "$container" php "$api_release/bin/console" cache:warmup --env=prod --no-interaction
docker exec --user www-data "$container" php "$api_release/bin/console" doctrine:migrations:migrate --env=prod --no-interaction

# Use atomic symlink replacement so requests do not see a partial release.
ln -sfn "$api_release" /var/www/api.next
mv -Tf /var/www/api.next /var/www/api
ln -sfn "$web_release" "$web/current.next"
mv -Tf "$web/current.next" "$web/current"
