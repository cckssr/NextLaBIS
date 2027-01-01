#!/usr/bin/env bash
# Packs the app after "npm run build" into packaging/dist/. The version comes
# from nextapp/package.json. The container image is built from the same folder.
set -euo pipefail
cd "$(dirname "$0")"

version=$(node --print "require('../nextapp/package.json').version")
name="nextlabis-$version"
site="https://cckssr.github.io/NextLaBIS"

rm -rf dist
mkdir -p dist
cp -r ../nextapp/.next/standalone "dist/$name"
cp -r examples "dist/$name/examples"
cp -r ../nextapp/branding-example "dist/$name/examples/branding"
# Without the settings for development.
sed "/^# --- /,\$d" ../nextapp/.env.example > "dist/$name/examples/nextlabis.env"
cp ../LICENSE ../CHANGELOG.md "dist/$name/"
# The guide of this version. Its links lead to the website.
node build-guide.mjs ../docs/operation/installation.md "$site" > "dist/$name/INSTALL.md"
# The example names the version it comes with.
sed -i.bak "s/:VERSION\$/:$version/" "dist/$name/examples/compose.yaml"
rm "dist/$name/examples/compose.yaml.bak"

tar --create --gzip --owner=0 --group=0 --directory dist --file "dist/$name.tar.gz" "$name"
echo "packaging/dist/$name.tar.gz"
