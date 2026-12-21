#!/bin/bash
# Run as root with the files in this directory and the new FTP password on stdin.
set -euo pipefail
read -r password
[[ "$password" =~ ^[a-f0-9]{64}$ ]]
if ! id crm-deploy >/dev/null 2>&1; then
    useradd --home-dir /srv/crm-deploy --shell /bin/false --user-group crm-deploy
fi
printf 'crm-deploy:%s\n' "$password" | chpasswd
unset password
install -d -m 0755 -o root -g root /srv/crm-deploy /srv/crm-deploy/status
install -d -m 0700 -o crm-deploy -g crm-deploy /srv/crm-deploy/incoming
install -d -m 0700 -o root -g root /var/lib/crm-deploy
install -d -m 0755 -o root -g root /usr/local/lib/crm-deploy
install -m 0755 install-release.sh receive-ftp-release.sh /usr/local/lib/crm-deploy/
install -m 0644 crm-ftps.conf /etc/crm-ftps.conf
printf 'crm-deploy\n' > /etc/crm-ftps.users
cat > /etc/pam.d/crm-ftps <<'PAM'
auth required pam_listfile.so item=user sense=allow file=/etc/crm-ftps.users onerr=fail
@include common-auth
@include common-account
@include common-session
PAM
install -m 0644 crm-ftps.service crm-deploy.service crm-deploy.timer /etc/systemd/system/
# Ensure certificates loaded by vsftpd are refreshed after renewal.
cat > /etc/letsencrypt/renewal-hooks/deploy/reload-crm-ftps <<'HOOK'
#!/bin/sh
systemctl try-restart crm-ftps.service
HOOK
chmod 0755 /etc/letsencrypt/renewal-hooks/deploy/reload-crm-ftps
systemctl daemon-reload
systemctl enable --now crm-ftps.service crm-deploy.timer
systemctl restart crm-ftps.service
