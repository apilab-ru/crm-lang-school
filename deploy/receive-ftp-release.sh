#!/bin/bash
# Called by the VPS systemd timer, using only the installed deployment scripts.
set -euo pipefail
shopt -s nullglob
inbox=/srv/crm-deploy/incoming
status=/srv/crm-deploy/status
work=/var/lib/crm-deploy

for marker in "$inbox"/*.ready; do
    release=$(basename "$marker" .ready)
    [[ "$release" =~ ^[a-f0-9]{40}-[0-9]+-[0-9]+$ ]] || continue
    if [[ -e "$status/$release" ]]; then
        continue
    fi
    stage=$(mktemp -d "$work/release.XXXXXXXX")
    (
        set -euo pipefail
        cd "$stage"
        cp -- "$marker" manifest
        read -r api_hash frontend_hash extra < manifest
        [[ "$api_hash" =~ ^[a-f0-9]{64}$ && "$frontend_hash" =~ ^[a-f0-9]{64}$ && -z "$extra" ]]
        cp -- "$inbox/$release.api.tar.gz" api.tar.gz
        cp -- "$inbox/$release.frontend.tar.gz" frontend.tar.gz
        printf '%s  api.tar.gz\n%s  frontend.tar.gz\n' "$api_hash" "$frontend_hash" | sha256sum -c -
        # Reject links, special files and paths outside the release directory.
        python3 - api.tar.gz frontend.tar.gz <<'PY'
import sys
import tarfile
from pathlib import PurePosixPath

for archive in sys.argv[1:]:
    with tarfile.open(archive, 'r:gz') as tar:
        for member in tar:
            path = PurePosixPath(member.name)
            if path.is_absolute() or '..' in path.parts or not (member.isfile() or member.isdir()):
                raise ValueError(f'Unsafe archive entry: {member.name}')
            if path.parts and path.parts[0] in {'.env.local', 'var'}:
                raise ValueError(f'Reserved archive entry: {member.name}')
PY
        bash /usr/local/lib/crm-deploy/install-release.sh "$release"
        curl --fail --silent --show-error --resolve crm-api.apilab.ru:443:127.0.0.1 https://crm-api.apilab.ru/api/health | python3 -c 'import json, sys; assert json.load(sys.stdin)["database"] == "ok"'
        curl --fail --silent --show-error --resolve crm-lang.apilab.ru:443:127.0.0.1 https://crm-lang.apilab.ru/ -o /dev/null
    ) &
    if wait "$!"; then
        result=success
    else
        result=failed
    fi
    printf '%s\n' "$result" > "$status/$release.tmp"
    chmod 0644 "$status/$release.tmp"
    mv -T "$status/$release.tmp" "$status/$release"
    rm -rf -- "$stage"
    rm -f -- "$marker" "$inbox/$release.api.tar.gz" "$inbox/$release.frontend.tar.gz"
done
