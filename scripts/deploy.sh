#!/bin/bash
# Build the app and publish landing page (root) plus web app (/app) to the gh-pages branch.
set -e
cd "$(dirname "$0")/.."
npx vite build >/dev/null
rm -rf /tmp/ghp && mkdir -p /tmp/ghp/app && cp -r landing/. /tmp/ghp/ && cp -r dist/. /tmp/ghp/app/ && touch /tmp/ghp/.nojekyll
[ -f landing/CNAME ] && cp landing/CNAME /tmp/ghp/CNAME
cd /tmp/ghp && git init -q && git checkout -q -b gh-pages && git add -A && git -c user.name="Leon Fivian" -c user.email="leofiv123@users.noreply.github.com" commit -q -m Deploy
git remote add origin "$(git -C "$OLDPWD" remote get-url origin)" && git push -q -f origin gh-pages 2>&1 | grep -v negotiat || true
