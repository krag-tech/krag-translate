#!/bin/sh
# Puts the page and the current switcher together in site/dist.
set -e
cd "$(dirname "$0")"
rm -rf dist && cp -R public dist && cp ../krag-translate.js dist/ && cp -R ../flags dist/
