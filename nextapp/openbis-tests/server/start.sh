#!/usr/bin/env bash
# Starts a throwaway openBIS server for the tests, see docs/modules/openbis.md.
#
#   openbis-tests/server/start.sh 7.1.0
#   openbis-tests/server/start.sh 20.10.13
#
# OPENBIS_PORT sets another port than 8088, to run both at once.
set -euo pipefail

export OPENBIS_VERSION="${1:?Usage: start.sh <openBIS version>}"
cd "$(dirname "$0")"

docker compose up --detach --wait --wait-timeout 300 database openbis

# The mock data contains scripts, which only the users named here may add.
settings=/etc/openbis/as/service.properties
docker compose exec -T openbis sh -c "
  grep -q '^code-plugins.allowed-editing-users' $settings ||
    echo 'code-plugins.allowed-editing-users = system, admin' >> $settings"
docker compose restart openbis
docker compose up --detach --wait --wait-timeout 300

# The data store and AFS start later than the application server.
url="http://localhost:${OPENBIS_PORT:-8088}"
paths="/openbis/webapp/eln-lims/version.txt /datastore_server/rmi-data-store-server-v3.json"
[[ "$OPENBIS_VERSION" == 20.* ]] || paths="$paths /afs-server/api"
for path in $paths; do
  for attempt in $(seq 60); do
    status=$(curl --silent --output /dev/null --write-out '%{http_code}' "$url$path" || true)
    # Any answer of openBIS itself will do, also that the method is not allowed.
    [[ "$status" != 000 && "$status" != 50[234] ]] && break
    [[ "$attempt" == 60 ]] && { echo "$url$path answers $status" >&2; exit 1; }
    sleep 2
  done
done
echo "openBIS $OPENBIS_VERSION: $url"
