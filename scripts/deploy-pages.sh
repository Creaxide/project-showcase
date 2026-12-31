#!/usr/bin/env bash
# Build the static site and publish dist/ to the GitHub Pages branch (gh-pages).
# GitHub Pages is configured with "Deploy from a branch": gh-pages / (root).
set -euo pipefail

cd "$(dirname "$0")/.."

REPO_URL="${REPO_URL:-$(git remote get-url origin)}"
PAGES_DIR=".pages-deploy"

npm run build

rm -rf "$PAGES_DIR"
mkdir -p "$PAGES_DIR"
cp -a dist/. "$PAGES_DIR"/
cp "$PAGES_DIR/index.html" "$PAGES_DIR/404.html"
touch "$PAGES_DIR/.nojekyll"

cd "$PAGES_DIR"
git init -q -b gh-pages
git add -A
PAGES_AUTHOR_NAME="${PAGES_AUTHOR_NAME:-Creaxide}"
PAGES_AUTHOR_EMAIL="${PAGES_AUTHOR_EMAIL:-Creaxide@users.noreply.github.com}"
git -c user.name="$PAGES_AUTHOR_NAME" -c user.email="$PAGES_AUTHOR_EMAIL" \
  commit -q -m "Deploy Project Showcase CSSE to GitHub Pages"
git push --force "$REPO_URL" gh-pages

cd ..
rm -rf "$PAGES_DIR"
echo "Published to GitHub Pages branch gh-pages from dist/."
