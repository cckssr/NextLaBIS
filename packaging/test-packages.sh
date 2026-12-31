#!/usr/bin/env bash
# Installs the packages like the guide says and signs in to a real openBIS
# server. Before: build-archive.sh, and openbis-tests/server/start.sh.
#
#   packaging/test-packages.sh 7.1.0
set -euo pipefail

openbis="${1:?Usage: test-packages.sh <version of the running openBIS server>}"
cd "$(dirname "$0")/dist"
version=$(node --print "require('../../nextapp/package.json').version")
image="ghcr.io/cckssr/nextlabis:$version"
work=$(mktemp -d)
server=""
cleanup() {
  [[ -z "$server" ]] || kill "$server" 2>/dev/null || true
  docker compose --project-directory "$work/container" down 2>/dev/null || true
  rm -rf "$work"
}
trap cleanup EXIT

fail() {
  echo "✗ $1" >&2
  # The log of the server says why.
  tail -n 20 "$work/log" >&2 || true
  docker compose --project-directory "$work/container" logs --tail 20 >&2 2>/dev/null || true
  exit 1
}

# Signs in and opens a page, as a browser does.
check() {
  local name="$1" url="$2" status
  for _ in $(seq 30); do
    curl --silent --fail "$url/api/health" > "$work/health" && break
    sleep 1
  done
  grep -q "\"version\":\"$version\"" "$work/health" || fail "$name: no health or wrong version"
  curl --silent --fail "$url/api/health/openbis" > /dev/null || fail "$name: does not reach openBIS"
  curl --silent --fail --cookie-jar "$work/cookies" --header 'Content-Type: application/json' \
    --data '{"userId":"admin","password":"nextlabis-test"}' "$url/api/session" || fail "$name: login"
  status=$(curl --silent --cookie "$work/cookies" --output "$work/page" --write-out '%{http_code}' "$url/dashboard")
  [[ "$status" == 200 ]] || fail "$name: the dashboard answers $status"
  grep -q "/space/" "$work/page" || fail "$name: the dashboard shows no spaces"
  curl --silent --fail --output /dev/null "$url$(grep -oE '/_next/static/[^"?]+\.js' "$work/page" | head -1)" ||
    fail "$name: scripts are missing"
  echo "✓ $name"
}

tar --extract --gzip --file "nextlabis-$version.tar.gz" --directory "$work"
app="$work/nextlabis-$version"

# Codes that only the mock data has.
if grep -rqE 'QD_CHAR_2024|QD_PL_SCINT_001' "$app/.next"; then fail "The build contains mock data"; fi
echo "✓ No mock data"

if env -u OPENBIS_URL node "$app/server.js" > "$work/log" 2>&1; then fail "Starts without OPENBIS_URL"; fi
grep -q "OPENBIS_URL is not set" "$work/log" || fail "Does not say that OPENBIS_URL is missing"
echo "✓ Does not start without OPENBIS_URL"

OPENBIS_URL=http://localhost:8088 HOSTNAME=127.0.0.1 PORT=3100 node "$app/server.js" > "$work/log" 2>&1 &
server=$!
check "Archive" http://localhost:3100

docker build --quiet --file ../Dockerfile --tag "$image" "$app" > /dev/null
mkdir "$work/container"
cp "$app/examples/compose.yaml" "$app/examples/nextlabis.env" "$work/container/"
sed -i 's#^OPENBIS_URL=.*#OPENBIS_URL=http://web#' "$work/container/nextlabis.env"
# Only here: the container reaches the test server by its Docker network.
cat > "$work/container/compose.override.yaml" <<YAML
networks:
  default:
    external: true
    name: nextlabis-openbis-${openbis//./}_default
YAML
docker compose --project-directory "$work/container" up --detach --wait --wait-timeout 60 2> "$work/log" ||
  fail "The container does not get healthy"
check "Container" http://localhost:3000
