#!/bin/sh
# Bundles the 3D scene. Needs three and esbuild from any project that has them:
#   DEPS=~/some-project/node_modules tools/build.sh
cd "$(dirname "$0")/.." && NODE_PATH="$DEPS" "$DEPS/.bin/esbuild" src/film.js --bundle --minify --format=esm --target=es2022 --outfile=film.js
